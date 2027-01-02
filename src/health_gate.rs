//! The post-deploy health gate: after a deploy starts the new container,
//! wait until it is actually serving before calling the deploy a success.
//! When it isn't, the deploy engine puts the previous image back
//! (`deploy::do_deploy`). The server does this on its own, so a broken
//! build can't stay live because nobody looked.
//!
//! Healthy means, within the timeout:
//! - the container is running and hasn't exited or restarted, and
//! - its port accepts a TCP connection, or, when the app has a health check
//!   path (`lh health-check set`), `GET <path>` answers 2xx or 3xx, and
//! - it is still running a moment later.
//!
//! Per-app env vars: `LITEHOUSE_HEALTH_CHECK=off` skips the gate (for an
//! app that doesn't listen on its port), `LITEHOUSE_HEALTH_TIMEOUT_SECS`
//! (default 60) gives a slow starter longer.

use std::time::{Duration, Instant};

use bollard::Docker;

use crate::models::EnvVar;

pub const HEALTH_CHECK_ENV_VAR: &str = "LITEHOUSE_HEALTH_CHECK";
pub const HEALTH_TIMEOUT_ENV_VAR: &str = "LITEHOUSE_HEALTH_TIMEOUT_SECS";
pub const DEFAULT_TIMEOUT: Duration = Duration::from_secs(60);
const MAX_TIMEOUT: Duration = Duration::from_secs(600);
/// How long a container must stay up after its first good answer.
const SETTLE: Duration = Duration::from_secs(2);

#[derive(Debug, Clone, PartialEq, Eq)]
pub enum Probe {
    Off,
    Tcp,
    Http(String),
}

#[derive(Debug, Clone, PartialEq, Eq)]
pub struct Plan {
    pub probe: Probe,
    pub timeout: Duration,
}

/// What to check for an app, from its env vars and health check path.
pub fn plan(env: &[EnvVar], health_check_path: Option<&str>) -> Plan {
    let get = |key: &str| {
        env.iter()
            .find(|e| e.key == key)
            .map(|e| e.value.trim().to_string())
    };
    let off = get(HEALTH_CHECK_ENV_VAR).is_some_and(|v| {
        matches!(
            v.to_ascii_lowercase().as_str(),
            "off" | "false" | "0" | "no" | "none"
        )
    });
    let probe = if off {
        Probe::Off
    } else {
        match health_check_path.filter(|p| p.starts_with('/')) {
            Some(path) => Probe::Http(path.to_string()),
            None => Probe::Tcp,
        }
    };
    let timeout = get(HEALTH_TIMEOUT_ENV_VAR)
        .and_then(|v| v.parse::<u64>().ok())
        .filter(|s| *s > 0)
        .map(Duration::from_secs)
        .unwrap_or(DEFAULT_TIMEOUT)
        .min(MAX_TIMEOUT);
    Plan { probe, timeout }
}

/// The container's state as the gate cares about it.
#[derive(Debug, Clone, PartialEq, Eq)]
pub struct ContainerFacts {
    pub status: String,
    pub exit_code: Option<i64>,
    pub restart_count: i64,
    pub ip: Option<String>,
}

/// `Some(reason)` when the container has already failed: exited, dead, or
/// restarted by its restart policy (a crash loop).
pub fn failed(facts: &ContainerFacts) -> Option<String> {
    let code = facts
        .exit_code
        .map(|c| format!(" (exit code {c})"))
        .unwrap_or_default();
    match facts.status.as_str() {
        "exited" | "dead" => Some(format!("the container stopped{code}")),
        _ if facts.restart_count > 0 || facts.status == "restarting" => {
            Some(format!("the container crashed and was restarted{code}"))
        }
        _ => None,
    }
}

async fn inspect(docker: &Docker, container: &str) -> Result<ContainerFacts, String> {
    // Bounded, so a stuck Docker daemon can't hold the app's deploy lock.
    let info = tokio::time::timeout(
        Duration::from_secs(10),
        docker.inspect_container(container, None),
    )
    .await
    .map_err(|_| "Docker didn't answer an inspect in 10s".to_string())?
    .map_err(|e| format!("couldn't inspect the container: {e}"))?;
    let state = info.state.unwrap_or_default();
    let ip = info
        .network_settings
        .and_then(|n| n.networks)
        .and_then(|nets| {
            let mut ips: Vec<(String, String)> = nets
                .into_iter()
                .filter_map(|(name, ep)| {
                    ep.ip_address
                        .filter(|ip| !ip.is_empty())
                        .map(|ip| (name, ip))
                })
                .collect();
            // Prefer litehouse's own network, where the server lives.
            ips.sort_by_key(|(name, _)| name != "litehouse-network");
            ips.into_iter().next().map(|(_, ip)| ip)
        });
    Ok(ContainerFacts {
        status: state
            .status
            .map(|s| s.to_string())
            .unwrap_or_else(|| "unknown".into()),
        exit_code: state.exit_code,
        restart_count: info.restart_count.unwrap_or(0),
        ip,
    })
}

/// One probe of the app. `Err` says what didn't answer.
async fn answers(host: &str, port: &str, probe: &Probe) -> Result<(), String> {
    let addr = format!("{host}:{port}");
    match probe {
        Probe::Off => Ok(()),
        Probe::Tcp => {
            match tokio::time::timeout(
                Duration::from_secs(2),
                tokio::net::TcpStream::connect(&addr),
            )
            .await
            {
                Ok(Ok(_)) => Ok(()),
                Ok(Err(e)) => Err(format!("nothing accepted connections on port {port} ({e})")),
                Err(_) => Err(format!("port {port} didn't accept a connection in 2s")),
            }
        }
        Probe::Http(path) => {
            let client = reqwest::Client::builder()
                .redirect(reqwest::redirect::Policy::none())
                .timeout(Duration::from_secs(5))
                .no_proxy()
                .build()
                .map_err(|e| e.to_string())?;
            let resp = client
                .get(format!("http://{addr}{path}"))
                .send()
                .await
                .map_err(|e| format!("GET {path} on port {port} failed ({e})"))?;
            let status = resp.status();
            if status.is_success() || status.is_redirection() {
                Ok(())
            } else {
                Err(format!("GET {path} answered {status}"))
            }
        }
    }
}

/// Wait for the app's new container to be healthy. `Err` is the reason it
/// isn't, for the deploy log.
pub async fn wait_healthy(
    docker: &Docker,
    app_name: &str,
    port: &str,
    plan: &Plan,
) -> Result<(), String> {
    if plan.probe == Probe::Off {
        return Ok(());
    }
    let container = format!("{app_name}-container");
    let started = Instant::now();
    let mut last = "the container never started".to_string();
    loop {
        let facts = inspect(docker, &container).await?;
        if let Some(reason) = failed(&facts) {
            return Err(reason);
        }
        if facts.status == "running" {
            let host = facts.ip.clone().unwrap_or_else(|| container.clone());
            // Docker Desktop (a dev Mac) can't reach container IPs from the
            // host, so there the gate only checks the container stays up.
            let probe = if cfg!(target_os = "macos") {
                &Probe::Off
            } else {
                &plan.probe
            };
            match answers(&host, port, probe).await {
                Ok(()) => {
                    tokio::time::sleep(SETTLE).await;
                    let after = inspect(docker, &container).await?;
                    return match failed(&after) {
                        Some(reason) => Err(reason),
                        None => Ok(()),
                    };
                }
                Err(why) => last = why,
            }
        }
        if started.elapsed() >= plan.timeout {
            return Err(format!(
                "not healthy after {}s: {last}",
                plan.timeout.as_secs()
            ));
        }
        tokio::time::sleep(Duration::from_secs(1)).await;
    }
}

#[cfg(test)]
mod tests {
    use super::*;

    fn env(pairs: &[(&str, &str)]) -> Vec<EnvVar> {
        pairs.iter().map(|(k, v)| EnvVar::new("a", k, v)).collect()
    }

    #[test]
    fn plans() {
        assert_eq!(
            plan(&[], None),
            Plan {
                probe: Probe::Tcp,
                timeout: DEFAULT_TIMEOUT
            }
        );
        assert_eq!(
            plan(&[], Some("/healthz")).probe,
            Probe::Http("/healthz".into())
        );
        assert_eq!(
            plan(&env(&[(HEALTH_CHECK_ENV_VAR, "OFF")]), Some("/x")).probe,
            Probe::Off
        );
        assert_eq!(
            plan(&env(&[(HEALTH_TIMEOUT_ENV_VAR, "120")]), None).timeout,
            Duration::from_secs(120)
        );
        assert_eq!(
            plan(&env(&[(HEALTH_TIMEOUT_ENV_VAR, "0")]), None).timeout,
            DEFAULT_TIMEOUT
        );
        assert_eq!(
            plan(&env(&[(HEALTH_TIMEOUT_ENV_VAR, "99999")]), None).timeout,
            MAX_TIMEOUT
        );
    }

    #[test]
    fn failures() {
        let facts = |status: &str, restarts: i64| ContainerFacts {
            status: status.into(),
            exit_code: Some(1),
            restart_count: restarts,
            ip: None,
        };
        assert_eq!(failed(&facts("running", 0)), None);
        assert_eq!(failed(&facts("created", 0)), None);
        assert!(failed(&facts("exited", 0)).unwrap().contains("exit code 1"));
        assert!(failed(&facts("running", 2)).unwrap().contains("restarted"));
        assert!(failed(&facts("restarting", 0)).is_some());
    }

    #[tokio::test]
    async fn probes_a_real_listener() {
        let listener = tokio::net::TcpListener::bind("127.0.0.1:0").await.unwrap();
        let port = listener.local_addr().unwrap().port().to_string();
        tokio::spawn(async move {
            use tokio::io::{AsyncReadExt, AsyncWriteExt};
            loop {
                let (mut sock, _) = listener.accept().await.unwrap();
                let mut buf = [0u8; 1024];
                let n = sock.read(&mut buf).await.unwrap_or(0);
                let req = String::from_utf8_lossy(&buf[..n]);
                let reply = if req.starts_with("GET /ok ") {
                    "HTTP/1.1 200 OK\r\ncontent-length: 0\r\n\r\n"
                } else {
                    "HTTP/1.1 500 Internal Server Error\r\ncontent-length: 0\r\n\r\n"
                };
                let _ = sock.write_all(reply.as_bytes()).await;
            }
        });
        assert!(answers("127.0.0.1", &port, &Probe::Tcp).await.is_ok());
        assert!(
            answers("127.0.0.1", &port, &Probe::Http("/ok".into()))
                .await
                .is_ok()
        );
        let err = answers("127.0.0.1", &port, &Probe::Http("/bad".into()))
            .await
            .unwrap_err();
        assert!(err.contains("500"), "{err}");
        // A port nobody listens on.
        let closed = std::net::TcpListener::bind("127.0.0.1:0").unwrap();
        let closed_port = closed.local_addr().unwrap().port().to_string();
        drop(closed);
        assert!(
            answers("127.0.0.1", &closed_port, &Probe::Tcp)
                .await
                .is_err()
        );
    }
}
