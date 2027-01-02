use crate::models::{App, EnvVar};
use bollard::Docker;
use bollard::auth::DockerCredentials;
use bollard::image::CreateImageOptions;
use futures_util::StreamExt;
use std::pin::Pin;
use tracing::{info, instrument};

type Result<T> = std::result::Result<T, DockerError>;

#[derive(Debug, thiserror::Error)]
pub enum DockerError {
    #[error("Build error: {0}")]
    BuildError(String),
    #[error("Log error: {0}")]
    LogError(String),
    #[error("Failed to list images: {0}")]
    ListImagesError(String),
    #[error("Pull error: {0}")]
    PullError(String),
    #[error("{0}")]
    PlatformMismatch(String),
    #[error("Bollard error: {0}")]
    BollardError(#[from] bollard::errors::Error),
    #[error("IO error: {0}")]
    IoError(#[from] std::io::Error),
    #[error("Path strip prefix error: {0}")]
    StripPrefixError(#[from] std::path::StripPrefixError),
}

/// Default per-app container memory cap in megabytes, applied unless the
/// app overrides it via `LITEHOUSE_MEMORY_LIMIT_MB` (see
/// `commands::start::resolve_memory_limit_mb`). 7 apps x 256MB = 1.8GB
/// worst case, leaving headroom for litehouse-server/caddy/OS on a 1.9GB
/// box. See `docs/superpowers/specs/2026-07-16-server-hardening-design.md`.
pub const DEFAULT_APP_MEMORY_LIMIT_MB: i64 = 256;

pub async fn connect() -> Result<Docker> {
    let docker = Docker::connect_with_unix(
        &resolve_docker_socket_path()?,
        120,
        bollard::API_DEFAULT_VERSION,
    )?;
    Ok(docker)
}

/// Pick the HTTP-facing port from a set of EXPOSEd ports.
///
/// Only considers TCP ports (keys ending in "/tcp", or a bare port with no
/// "/" since Docker defaults to tcp) — UDP ports (e.g. WebRTC media ports)
/// must never be routed to by Caddy as an HTTP upstream. Among the TCP
/// candidates, picks the lowest numeric port for determinism (HashMap
/// iteration order is not stable). Falls back to "3000" if there are no
/// TCP ports.
fn pick_http_port<'a>(exposed: impl Iterator<Item = &'a String>) -> String {
    exposed
        .filter_map(|key| {
            let (port_str, proto) = match key.split_once('/') {
                Some((p, proto)) => (p, proto),
                None => (key.as_str(), "tcp"),
            };
            if proto != "tcp" {
                return None;
            }
            port_str.parse::<u32>().ok()
        })
        .min()
        .map(|p| p.to_string())
        .unwrap_or_else(|| "3000".to_string())
}

/// Get the exposed port from a Docker image
///
/// Inspects the Docker image and returns the lowest EXPOSEd TCP port.
/// Defaults to "3000" if no TCP EXPOSE directive is found. UDP-only ports
/// (e.g. WebRTC media ranges) are never selected, since this port becomes
/// Caddy's HTTP upstream.
#[instrument]
pub async fn get_exposed_port(image_tag: &str) -> Result<String> {
    let docker = connect().await?;

    let image_inspect = docker.inspect_image(image_tag).await?;
    let exposed_ports = image_inspect
        .config
        .and_then(|c| c.exposed_ports)
        .unwrap_or_default();

    let port = pick_http_port(exposed_ports.keys());

    info!("Detected exposed port {} for image {}", port, image_tag);
    Ok(port)
}

/// Build 1:1 host bindings for every EXPOSEd UDP port ("5000/udp" -> host 5000).
/// TCP ports are intentionally skipped — they are reached through Caddy.
fn udp_port_bindings<'a>(
    exposed: impl Iterator<Item = &'a String>,
) -> Option<bollard::models::PortMap> {
    let map: bollard::models::PortMap = exposed
        .filter_map(|key| {
            let (port, proto) = key.split_once('/')?;
            if proto != "udp" {
                return None;
            }
            Some((
                key.clone(),
                Some(vec![bollard::models::PortBinding {
                    host_ip: Some("0.0.0.0".to_string()),
                    host_port: Some(port.to_string()),
                }]),
            ))
        })
        .collect();

    if map.is_empty() { None } else { Some(map) }
}

/// Env var an app can set (via `lh env`) to open raw TCP ports on the host,
/// e.g. `LITEHOUSE_PUBLISH_TCP_PORTS=7881`. For protocols Caddy can't proxy,
/// such as WebRTC media over TCP.
///
/// TCP is opt-in, unlike EXPOSEd UDP, because nearly every image EXPOSEs its
/// HTTP port and that one must stay behind Caddy.
pub const PUBLISH_TCP_ENV_VAR: &str = "LITEHOUSE_PUBLISH_TCP_PORTS";

/// Host TCP ports apps can't take: SSH, Caddy (80/443, dev 9090/9443), Caddy's
/// old admin port, and litehouse-server itself.
const RESERVED_TCP_PORTS: [u16; 7] = [22, 80, 443, 2019, 3030, 9090, 9443];

/// Parse a comma-separated [`PUBLISH_TCP_ENV_VAR`] value. Blank means none.
pub fn parse_publish_tcp_ports(value: &str) -> std::result::Result<Vec<u16>, String> {
    let mut ports = Vec::new();
    for part in value.split(',').map(str::trim).filter(|p| !p.is_empty()) {
        let port = part.parse::<u16>().ok().filter(|p| *p > 0).ok_or_else(|| {
            format!("'{part}' is not a TCP port (use e.g. \"7881\" or \"7881,7882\")")
        })?;
        if RESERVED_TCP_PORTS.contains(&port) {
            return Err(format!("TCP port {port} is reserved by the server"));
        }
        if !ports.contains(&port) {
            ports.push(port);
        }
    }
    Ok(ports)
}

/// 1:1 host bindings for the given TCP ports.
fn tcp_port_bindings(ports: &[u16]) -> bollard::models::PortMap {
    ports
        .iter()
        .map(|port| {
            (
                format!("{port}/tcp"),
                Some(vec![bollard::models::PortBinding {
                    host_ip: Some("0.0.0.0".to_string()),
                    host_port: Some(port.to_string()),
                }]),
            )
        })
        .collect()
}

#[instrument]
pub async fn run(
    name: &str,
    image_tag: &str,
    env_vars: Vec<EnvVar>,
    volume_binds: Vec<String>,
    memory_limit_mb: i64,
) -> Result<()> {
    // Validate input parameters
    if name.trim().is_empty() {
        return Err(DockerError::BuildError(
            "App name cannot be empty".to_string(),
        ));
    }

    info!("Running app: {}", name);

    let docker = Docker::connect_with_unix(
        &resolve_docker_socket_path()?,
        120,
        bollard::API_DEFAULT_VERSION,
    )?;

    let container_name = format!("/{}-container", name);

    // Check if the container already exists and is running
    let options = Some(bollard::container::ListContainersOptions::<String> {
        all: true,
        ..Default::default()
    });
    let all_containers = docker.list_containers::<String>(options).await?;
    info!(
        "Found {} containers, looking for container name: {}",
        all_containers.len(),
        container_name
    );

    for container in all_containers {
        if let Some(names) = &container.names {
            info!("Checking container names: {:?}", names);
            info!("Looking for container name: {}", container_name);
            if names.iter().any(|n| n == &container_name) {
                // Check if the container is running or has been started before
                if let Some(state) = &container.state {
                    info!("Found container '{}' with state: {}", container_name, state);
                    if state == "running" {
                        info!(
                            "Container '{}' is already {} (ID: {}). Skipping startup.",
                            container_name,
                            state,
                            container.id.as_ref().unwrap_or(&"unknown".to_string())
                        );
                        return Ok(());
                    }
                }

                // If container exists but is in an unexpected state, remove it to recreate
                info!(
                    "Container '{}' exists but is in unexpected state. Removing it to recreate.",
                    container_name
                );
                if let Some(id) = &container.id {
                    info!("Attempting to remove container with ID: {}", id);
                    let remove_result = docker.remove_container(id, None).await;
                    match remove_result {
                        Ok(_) => {
                            info!("Successfully removed existing container with ID: {}", id);
                        }
                        Err(e) => {
                            info!("Failed to remove container {}: {:?}", id, e);
                            // Continue anyway, the container creation might still work
                        }
                    }

                    // Wait a moment for the removal to complete
                    tokio::time::sleep(tokio::time::Duration::from_millis(100)).await;
                }
                break;
            }
        }
    }

    // UDP ports the image EXPOSEs get published 1:1 on the host. TCP traffic
    // rides through Caddy over the docker network and is only published for
    // ports the operator lists in LITEHOUSE_PUBLISH_TCP_PORTS, but
    // media servers (WebRTC SFUs etc.) need direct UDP reachability — NAT
    // hole-punching through docker's masquerade "works" only by conntrack
    // luck and fails for clients on strict NATs.
    let udp_bindings = docker
        .inspect_image(image_tag)
        .await
        .ok()
        .and_then(|img| img.config)
        .and_then(|cfg| cfg.exposed_ports)
        .and_then(|ports| udp_port_bindings(ports.keys()));

    // The value is validated when it's set, so a bad one here predates that
    // check: run the app without the ports rather than not at all.
    let tcp_ports = env_vars
        .iter()
        .find(|e| e.key == PUBLISH_TCP_ENV_VAR)
        .map(|e| parse_publish_tcp_ports(&e.value))
        .transpose()
        .unwrap_or_else(|e| {
            tracing::warn!("Ignoring {} for {}: {}", PUBLISH_TCP_ENV_VAR, name, e);
            None
        })
        .unwrap_or_default();

    let mut port_bindings = udp_bindings.unwrap_or_default();
    port_bindings.extend(tcp_port_bindings(&tcp_ports));
    // Docker only publishes ports the container exposes, and the image may
    // not EXPOSE the TCP ones.
    let exposed_ports: std::collections::HashMap<String, std::collections::HashMap<(), ()>> =
        port_bindings
            .keys()
            .map(|port| (port.clone(), Default::default()))
            .collect();

    // Configure volume binds, restart policy, and network mode
    let host_config = {
        use bollard::models::HostConfig;

        let mut config = HostConfig::default();

        // Cap container memory with swap disabled beyond the cap
        // (memory_swap == memory) so an OOMing app is contained rather
        // than swapping the host into unresponsiveness. See
        // docs/superpowers/specs/2026-07-16-server-hardening-design.md.
        let memory_bytes = memory_limit_mb * 1024 * 1024;
        config.memory = Some(memory_bytes);
        config.memory_swap = Some(memory_bytes);

        if !port_bindings.is_empty() {
            info!("Publishing on the host 1:1: {:?}", port_bindings.keys());
            config.port_bindings = Some(port_bindings);
        }

        // Add volume binds if provided
        if !volume_binds.is_empty() {
            info!("Mounting {} volume(s)", volume_binds.len());
            for bind in &volume_binds {
                info!("  - {}", bind);
            }
            config.binds = Some(volume_binds.clone());
        }

        // unless-stopped, not always: Docker brings an `always` container back
        // whenever the daemon starts (host reboot, a docker.io security
        // update), even one the operator stopped on purpose. unless-stopped
        // still restarts crashes and survives reboots for running apps, but
        // leaves a `lh stop`-ed container stopped.
        config.restart_policy = Some(APP_RESTART_POLICY.clone());

        // Connect to the litehouse network for inter-container communication
        config.network_mode = Some("litehouse-network".to_string());

        Some(config)
    };

    // Format environment variables for container
    let env: Option<Vec<String>> = if env_vars.is_empty() {
        None
    } else {
        Some(
            env_vars
                .iter()
                .map(|ev| format!("{}={}", ev.key, ev.value))
                .collect(),
        )
    };

    info!(
        "Container environment: {} variables",
        env.as_ref().map(|e| e.len()).unwrap_or(0)
    );

    let container_config = bollard::container::Config {
        image: Some(image_tag.to_string()),
        host_config,
        env,
        exposed_ports: (!exposed_ports.is_empty()).then_some(exposed_ports),
        ..Default::default()
    };

    info!("Creating container: {}", container_name);
    let container_info = docker
        .create_container::<String, String>(
            Some(bollard::container::CreateContainerOptions {
                name: container_name.clone(),
                ..Default::default()
            }),
            container_config,
        )
        .await?;

    info!("Starting container: {}", container_info.id);
    docker
        .start_container::<String>(&container_info.id, None)
        .await?;

    info!("Container {} started successfully", container_name);

    Ok(())
}

/// Restart policy for every app container. See [`run`].
pub static APP_RESTART_POLICY: std::sync::LazyLock<bollard::models::RestartPolicy> =
    std::sync::LazyLock::new(|| bollard::models::RestartPolicy {
        name: Some(bollard::models::RestartPolicyNameEnum::UNLESS_STOPPED),
        maximum_retry_count: None,
    });

/// What [`enforce_desired_state`] had to change on an app's container.
#[derive(Debug, Default, PartialEq, Eq)]
pub struct DesiredStateFix {
    pub restart_policy_updated: bool,
    pub stopped: bool,
}

/// Bring an existing app container in line with the app's desired state on
/// server boot:
///
/// - Containers created before the switch to `unless-stopped` still carry
///   `always`; move them over in place (`docker update --restart`).
/// - If the operator stopped the app (`desired_stopped`) but the container
///   is running anyway — e.g. Docker restarted an old `always` container
///   after a reboot — stop it again. A stop through the API also sets
///   Docker's "manually stopped" flag, so `unless-stopped` keeps it down on
///   every later reboot.
///
/// A missing container is fine (never deployed, or removed): nothing to do.
#[instrument(skip(docker))]
pub async fn enforce_desired_state(
    docker: &Docker,
    app_name: &str,
    desired_stopped: bool,
) -> Result<DesiredStateFix> {
    let container_name = format!("{}-container", app_name);
    let inspect = match docker.inspect_container(&container_name, None).await {
        Ok(i) => i,
        Err(e) if e.to_string().contains("404") => return Ok(DesiredStateFix::default()),
        Err(e) => return Err(e.into()),
    };

    let mut fix = DesiredStateFix::default();

    let current_policy = inspect
        .host_config
        .as_ref()
        .and_then(|h| h.restart_policy.as_ref())
        .and_then(|p| p.name);
    if current_policy != APP_RESTART_POLICY.name {
        docker
            .update_container(
                &container_name,
                bollard::container::UpdateContainerOptions::<String> {
                    restart_policy: Some(APP_RESTART_POLICY.clone()),
                    ..Default::default()
                },
            )
            .await?;
        info!(
            "Updated restart policy of '{}' to unless-stopped",
            container_name
        );
        fix.restart_policy_updated = true;
    }

    let running = inspect
        .state
        .and_then(|s| s.status)
        .is_some_and(|s| s.as_ref().eq_ignore_ascii_case("running"));
    if desired_stopped && running {
        docker.stop_container(&container_name, None).await?;
        info!(
            "Stopped '{}': the app is stopped in litehouse",
            container_name
        );
        fix.stopped = true;
    }

    Ok(fix)
}

#[instrument]
pub async fn remove(tag: &str) -> Result<()> {
    info!("Removing container image with tag: {}", tag);

    let docker = Docker::connect_with_unix(
        &resolve_docker_socket_path()?,
        120,
        bollard::API_DEFAULT_VERSION,
    )?;

    match docker.remove_image(tag, None, None).await {
        Ok(_) => {
            info!("Successfully removed image: {}", tag);
            Ok(())
        }
        Err(e) => {
            info!("Failed to remove image {}: {}", tag, e);
            Err(e.into())
        }
    }
}

#[instrument]
pub async fn logs_stream(
    app_name: &str,
    lines: usize,
    follow: bool,
) -> Result<Pin<Box<dyn futures_util::Stream<Item = Result<String>> + Send>>> {
    info!("Getting logs stream for app: {}", app_name);

    let docker = Docker::connect_with_unix(
        &resolve_docker_socket_path()?,
        120,
        bollard::API_DEFAULT_VERSION,
    )?;
    let container_name = format!("{}-container", app_name);

    // Check if container exists (include stopped containers)
    let options = Some(bollard::container::ListContainersOptions::<String> {
        all: true,
        ..Default::default()
    });
    let all_containers = docker.list_containers::<String>(options).await?;

    let mut container_found = false;
    for container in all_containers {
        if let Some(names) = &container.names {
            // Use contains() because Docker returns names with leading "/" (e.g., "/app-container")
            if names.iter().any(|n| n.contains(&container_name)) {
                container_found = true;
                break;
            }
        }
    }

    if !container_found {
        return Err(DockerError::LogError(format!(
            "Container '{}' not found for app '{}'",
            container_name, app_name
        )));
    }

    // Create logs options
    let mut logs_opts = bollard::container::LogsOptions::<String> {
        stdout: true,
        stderr: true,
        follow,
        ..Default::default()
    };

    // Set tail if lines > 0 (tail expects a String, not Option<String>)
    if lines > 0 {
        logs_opts.tail = lines.to_string();
    }

    // Create the Docker logs stream once
    let logs_stream = docker.logs::<String>(&container_name, Some(logs_opts));

    // Map the stream to extract log messages
    let mapped_stream = logs_stream.map(|result| match result {
        Ok(log_result) => {
            let log_string = match log_result {
                bollard::container::LogOutput::StdOut { message } => {
                    String::from_utf8_lossy(&message).to_string()
                }
                bollard::container::LogOutput::StdErr { message } => {
                    String::from_utf8_lossy(&message).to_string()
                }
                _ => String::new(),
            };
            Ok(log_string)
        }
        Err(e) => Err(DockerError::BollardError(e)),
    });

    Ok(Box::pin(mapped_stream))
}

#[instrument]
pub async fn stop(app: &App) -> Result<()> {
    info!("Stopping app: {}", app.name);

    let docker = Docker::connect_with_unix(
        &resolve_docker_socket_path()?,
        120,
        bollard::API_DEFAULT_VERSION,
    )?;
    let container_name = format!("{}-container", app.name);

    let options = Some(bollard::container::ListContainersOptions::<String> {
        all: true,
        ..Default::default()
    });
    let all_containers = docker.list_containers::<String>(options).await?;

    for container in all_containers {
        if let Some(names) = &container.names
            && names.iter().any(|name| name.contains(&container_name))
        {
            info!(
                "Stopping container: {}",
                container.id.as_ref().unwrap_or(&"unknown".to_string())
            );

            if let Some(id) = &container.id {
                // Check if the container is already stopped
                if let Some(state) = &container.state
                    && (state == "exited" || state == "stopped")
                {
                    info!(
                        "Container {} is already {} (ID: {})",
                        container_name, state, id
                    );
                    continue;
                }

                match docker.stop_container(id, None).await {
                    Ok(_) => {
                        info!("Successfully stopped container: {}", id);
                    }
                    Err(e) => {
                        // If the container is already stopped, that's fine
                        if e.to_string().contains("304") {
                            info!(
                                "Container {} was already stopped (ID: {})",
                                container_name, id
                            );
                        } else {
                            return Err(e.into());
                        }
                    }
                }
            }
        }
    }

    Ok(())
}

fn resolve_docker_socket_path() -> Result<String> {
    // User-provided override via environment variable
    if let Ok(sock) = std::env::var("DOCKER_HOST") {
        if let Some(path) = sock.strip_prefix("unix://") {
            info!("Using DOCKER_HOST: {}", path);
            return Ok(path.to_string());
        }
        info!("Using DOCKER_HOST: {}", sock);
        return Ok(sock);
    }

    // Standard Docker socket path
    let docker_sock = "/var/run/docker.sock";
    if std::path::Path::new(docker_sock).exists() {
        info!("Using Docker socket: {}", docker_sock);
        return Ok(docker_sock.to_string());
    }

    // Fallback to default
    info!("Using default Docker socket path: {}", docker_sock);
    Ok(docker_sock.to_string())
}

/// Check if a Docker image with the given tag exists
#[instrument]
pub async fn image_exists(tag: &str) -> Result<bool> {
    let docker = connect().await?;
    let images = docker
        .list_images::<String>(None)
        .await
        .map_err(|e| DockerError::ListImagesError(e.to_string()))?;

    Ok(images
        .iter()
        .any(|image| image.repo_tags.iter().any(|t| t == tag)))
}

/// Pull an image. For ghcr.io private images pass a GitHub token with read:packages.
#[instrument(skip(docker, registry_token))]
pub async fn pull(docker: &Docker, image: &str, registry_token: Option<&str>) -> Result<()> {
    let credentials = registry_token.map(|token| DockerCredentials {
        username: Some("litehouse".to_string()), // GHCR accepts any username with a PAT
        password: Some(token.to_string()),
        ..Default::default()
    });
    let (from_image, tag) = split_image_ref(image);
    let options = CreateImageOptions {
        from_image,
        tag,
        ..Default::default()
    };
    let mut stream = docker.create_image(Some(options), None, credentials);
    while let Some(progress) = stream.next().await {
        progress.map_err(|e| DockerError::PullError(format!("pull {image} failed: {e}")))?;
    }
    Ok(())
}

/// Split an image reference into the `fromImage` and `tag` the pull API
/// takes. A reference with no tag gets `latest`: given an empty tag, Docker
/// pulls *every* tag of the repository (for `gcr.io/distroless/cc-debian12`,
/// hundreds of them, which hung the first artifact deploy). A digest
/// reference (`name@sha256:...`) goes through whole, with no tag.
pub fn split_image_ref(image: &str) -> (&str, &str) {
    if image.contains('@') {
        return (image, "");
    }
    let last_slash = image.rfind('/').map_or(0, |i| i + 1);
    match image[last_slash..].rfind(':') {
        Some(i) => (&image[..last_slash + i], &image[last_slash + i + 1..]),
        None => (image, "latest"),
    }
}

/// Normalise a Docker/Go architecture name (`uname -m` spellings included)
/// to the GOARCH form Docker uses in image manifests (`amd64`, `arm64`).
fn normalize_arch(arch: &str) -> String {
    match arch {
        "x86_64" => "amd64".to_string(),
        "aarch64" => "arm64".to_string(),
        other => other.to_string(),
    }
}

/// The Docker host's platform as `os/arch` (e.g. `linux/arm64`), as reported
/// by the daemon. This is the platform app images must be built for; `None`
/// if the daemon doesn't say.
#[instrument(skip(docker))]
pub async fn host_platform(docker: &Docker) -> Option<String> {
    let version = docker.version().await.ok()?;
    let os = version.os.unwrap_or_else(|| "linux".to_string());
    let arch = normalize_arch(&version.arch?);
    Some(format!("{os}/{arch}"))
}

/// Fail if a pulled `image` was built for a different CPU architecture than
/// the Docker host. Docker happily pulls a single-arch image for the wrong
/// platform (it only warns), and the container then dies at start with
/// "exec format error" — after the previous container has already been
/// removed. Checking right after the pull keeps the old deploy running.
#[instrument(skip(docker))]
pub async fn ensure_image_matches_host(docker: &Docker, image: &str) -> Result<()> {
    let Some(host) = host_platform(docker).await else {
        return Ok(());
    };
    let inspect = docker.inspect_image(image).await?;
    let Some(image_arch) = inspect.architecture.as_deref().map(normalize_arch) else {
        return Ok(());
    };
    let host_arch = host.rsplit('/').next().unwrap_or_default();
    if image_arch != host_arch {
        return Err(DockerError::PlatformMismatch(format!(
            "image {image} is built for {image_arch}, but this server is {host}. \
             Rebuild it for {host} (re-run `lh create <app> --rotate-token` to \
             regenerate the deploy workflow for this server's architecture)"
        )));
    }
    Ok(())
}

/// Stop and remove the container for `app_name` (i.e. `{app_name}-container`),
/// tolerating the case where it's already stopped or doesn't exist at all
/// (e.g. an app's first deploy). Used by the deploy engine to unconditionally
/// replace a container with a freshly-created one running a new image.
#[instrument(skip(docker))]
pub async fn stop_and_remove_container(docker: &Docker, app_name: &str) -> Result<()> {
    let container_name = format!("{}-container", app_name);

    match docker.stop_container(&container_name, None).await {
        Ok(_) => {
            info!("Stopped container '{}'", container_name);
        }
        Err(e) => {
            // 404 = no such container, 304 = already stopped. Both fine here.
            let msg = e.to_string();
            if msg.contains("404") || msg.contains("304") {
                info!(
                    "Container '{}' not running or absent: {}",
                    container_name, msg
                );
            } else {
                return Err(e.into());
            }
        }
    }

    match docker.remove_container(&container_name, None).await {
        Ok(_) => {
            info!("Removed container '{}'", container_name);
        }
        Err(e) => {
            let msg = e.to_string();
            if msg.contains("404") {
                info!("Container '{}' already absent", container_name);
            } else {
                return Err(e.into());
            }
        }
    }

    Ok(())
}

/// Map a raw Docker container status string (from Bollard's
/// `ContainerStateStatusEnum` / `docker inspect`) to an [`AppState`] for
/// display purposes.
///
/// "running" → Running; everything else ("exited", "created", "paused",
/// "dead", "restarting", or an absent container) → Stopped. This is a
/// read-through mapping: it reflects the live container, not the desired
/// state stored in the DB.
fn map_docker_status(status: &str) -> crate::models::AppState {
    match status {
        "running" => crate::models::AppState::Running,
        _ => crate::models::AppState::Stopped,
    }
}

/// Inspect the live Docker container backing `app_name` and return its
/// current [`AppState`].
///
/// The container name follows the `{app-name}-container` convention. A
/// missing container (404) maps to `Stopped`, matching the behavior of a
/// container that has exited. Any other Docker error is propagated.
#[instrument]
pub async fn live_state(app_name: &str) -> Result<crate::models::AppState> {
    let docker = connect().await?;
    let container_name = format!("{}-container", app_name);

    match docker.inspect_container(&container_name, None).await {
        Ok(inspect) => {
            let status = inspect
                .state
                .and_then(|s| s.status)
                .map(|s| s.as_ref().to_lowercase())
                .unwrap_or_default();
            Ok(map_docker_status(&status))
        }
        Err(e) => {
            // 404 = no such container → treat as stopped.
            if e.to_string().contains("404") {
                Ok(crate::models::AppState::Stopped)
            } else {
                Err(e.into())
            }
        }
    }
}

#[cfg(test)]
pub(crate) mod test_helpers {
    use anyhow::Result;
    use std::process::Command;

    /// Check if a container exists and was started by calling docker ps -a
    pub fn is_container_started(container_name: &str) -> Result<bool> {
        let output = Command::new("docker")
            .args([
                "ps",
                "-a", // Show all containers, including stopped ones
                "--filter",
                &format!("name={}", container_name),
                "--format",
                "{{.Names}}\t{{.Status}}",
            ])
            .output()?;

        if !output.status.success() {
            return Ok(false);
        }

        let stdout = String::from_utf8_lossy(&output.stdout);
        Ok(!stdout.trim().is_empty() && stdout.contains(container_name))
    }

    /// Clean up a test container by stopping and removing it
    pub fn cleanup_container(container_name: &str) -> Result<()> {
        // Stop the container
        let stop_result = docker_stop(container_name);

        if let Err(e) = stop_result {
            println!(
                "Warning: Failed to stop container {}: {:?}",
                container_name, e
            );
        }

        // Remove the container
        let remove_result = docker_rm(container_name);

        if let Err(e) = remove_result {
            println!(
                "Warning: Failed to remove container {}: {:?}",
                container_name, e
            );
        }

        Ok(())
    }

    /// Stop a container using docker
    pub fn docker_stop(container_name: &str) -> Result<()> {
        let output = Command::new("docker")
            .args(["stop", container_name])
            .output()?;

        if !output.status.success() {
            return Err(anyhow::anyhow!(
                "Failed to stop container: {}",
                container_name
            ));
        }

        Ok(())
    }

    /// Remove a container using docker (force-remove so this works even if the
    /// container is running or stuck in a restart loop, e.g. left over from a
    /// previous failed/interrupted test run).
    pub fn docker_rm(container_name: &str) -> Result<()> {
        let output = Command::new("docker")
            .args(["rm", "-f", container_name])
            .output()?;

        if !output.status.success() {
            return Err(anyhow::anyhow!(
                "Failed to remove container: {}",
                container_name
            ));
        }

        Ok(())
    }

    /// Get container state using docker ps
    pub fn get_container_state(container_name: &str) -> Result<String> {
        let output = Command::new("docker")
            .args([
                "ps",
                "-a",
                "--filter",
                &format!("name={}", container_name),
                "--format",
                "{{.State}}",
            ])
            .output()?;

        if !output.status.success() {
            return Err(anyhow::anyhow!(
                "Failed to get container state for: {}",
                container_name
            ));
        }

        let stdout = String::from_utf8_lossy(&output.stdout);
        Ok(stdout.trim().to_string())
    }
}

#[cfg(test)]
mod tests {

    #[test]
    fn split_image_ref_defaults_to_latest() {
        assert_eq!(
            split_image_ref("gcr.io/distroless/cc-debian12"),
            ("gcr.io/distroless/cc-debian12", "latest")
        );
        assert_eq!(split_image_ref("alpine:3.24"), ("alpine", "3.24"));
        assert_eq!(
            split_image_ref("localhost:5000/app"),
            ("localhost:5000/app", "latest")
        );
        assert_eq!(
            split_image_ref("localhost:5000/app:v1"),
            ("localhost:5000/app", "v1")
        );
        assert_eq!(
            split_image_ref("ghcr.io/o/a@sha256:abc"),
            ("ghcr.io/o/a@sha256:abc", "")
        );
    }
    use super::test_helpers::{cleanup_container, is_container_started};
    use super::*;
    use anyhow::Result;

    /// A container from before the `unless-stopped` switch (policy `always`)
    /// that Docker brought back up for a stopped app gets migrated and
    /// stopped on boot; a second pass is a no-op. Requires Docker:
    ///   DOCKER_API_VERSION=1.42 cargo test enforce_desired_state -- --ignored
    #[tokio::test]
    #[ignore]
    async fn enforce_desired_state_migrates_policy_and_stops() {
        use bollard::models::{HostConfig, RestartPolicy, RestartPolicyNameEnum};
        let docker = connect().await.unwrap();
        let app = "desired-state-test";
        let name = format!("{app}-container");
        let _ = cleanup_container(&name);
        docker
            .create_container(
                Some(bollard::container::CreateContainerOptions {
                    name: name.clone(),
                    ..Default::default()
                }),
                bollard::container::Config {
                    image: Some("alpine:3".to_string()),
                    cmd: Some(vec!["sleep".to_string(), "300".to_string()]),
                    host_config: Some(HostConfig {
                        restart_policy: Some(RestartPolicy {
                            name: Some(RestartPolicyNameEnum::ALWAYS),
                            maximum_retry_count: None,
                        }),
                        ..Default::default()
                    }),
                    ..Default::default()
                },
            )
            .await
            .unwrap();
        docker.start_container::<String>(&name, None).await.unwrap();

        // Desired running: only the policy changes.
        let fix = enforce_desired_state(&docker, app, false).await.unwrap();
        assert_eq!(
            fix,
            DesiredStateFix {
                restart_policy_updated: true,
                stopped: false
            }
        );
        assert_eq!(
            super::test_helpers::get_container_state(&name).unwrap(),
            "running"
        );

        // Desired stopped: the running container is stopped.
        let fix = enforce_desired_state(&docker, app, true).await.unwrap();
        assert_eq!(
            fix,
            DesiredStateFix {
                restart_policy_updated: false,
                stopped: true
            }
        );
        let inspect = docker.inspect_container(&name, None).await.unwrap();
        assert_eq!(
            inspect
                .host_config
                .and_then(|h| h.restart_policy)
                .and_then(|p| p.name),
            Some(RestartPolicyNameEnum::UNLESS_STOPPED)
        );
        assert_eq!(
            super::test_helpers::get_container_state(&name).unwrap(),
            "exited"
        );

        // Idempotent.
        let fix = enforce_desired_state(&docker, app, true).await.unwrap();
        assert_eq!(fix, DesiredStateFix::default());

        // Missing container is fine.
        let fix = enforce_desired_state(&docker, "desired-state-absent", true)
            .await
            .unwrap();
        assert_eq!(fix, DesiredStateFix::default());

        cleanup_container(&name).unwrap();
    }

    #[test]
    fn map_docker_status_running_is_running() {
        assert_eq!(
            map_docker_status("running"),
            crate::models::AppState::Running
        );
    }

    #[test]
    fn map_docker_status_non_running_is_stopped() {
        for s in ["exited", "created", "paused", "dead", "restarting", ""] {
            assert_eq!(
                map_docker_status(s),
                crate::models::AppState::Stopped,
                "status {s:?} should map to Stopped"
            );
        }
    }

    #[test]
    fn pick_http_port_prefers_tcp_over_udp() {
        let ports = [
            "4000/tcp".to_string(),
            "50000/udp".to_string(),
            "50099/udp".to_string(),
        ];
        assert_eq!(pick_http_port(ports.iter()), "4000");
    }

    #[test]
    fn pick_http_port_picks_lowest_tcp_port() {
        let ports = ["8080/tcp".to_string(), "3000/tcp".to_string()];
        assert_eq!(pick_http_port(ports.iter()), "3000");
    }

    #[test]
    fn pick_http_port_falls_back_when_only_udp() {
        let ports = ["50000/udp".to_string()];
        assert_eq!(pick_http_port(ports.iter()), "3000");
    }

    #[test]
    fn pick_http_port_falls_back_when_empty() {
        let ports: Vec<String> = vec![];
        assert_eq!(pick_http_port(ports.iter()), "3000");
    }

    // `run()` always sets the container restart policy to `always` (production
    // behavior, not test-configurable). `alpine:latest`'s default command
    // (`/bin/sh` with no attached stdin) exits immediately, so under a restart
    // policy the container enters a restart loop, and any subsequent Docker
    // API call against it (start/stop/logs/inspect) can race a 409 "container
    // is restarting" error. Tests that need a container to actually stay
    // running use a long-lived default command instead (`redis-server`, which
    // runs in the foreground indefinitely) to sidestep the restart loop
    // entirely. Tests that only exercise error paths (invalid image, empty
    // name, etc.) don't start a real container and are unaffected, so they
    // keep using `alpine:latest`.
    const TEST_IMAGE: &str = "redis:7.4-alpine";

    #[test]
    fn normalize_arch_maps_uname_names_to_docker_names() {
        assert_eq!(normalize_arch("x86_64"), "amd64");
        assert_eq!(normalize_arch("aarch64"), "arm64");
        assert_eq!(normalize_arch("arm64"), "arm64");
        assert_eq!(normalize_arch("amd64"), "amd64");
    }

    /// Build a `FROM scratch` image for `platform` without touching a
    /// registry, tagged `tag`.
    fn build_scratch_image(tag: &str, platform: &str) -> Result<()> {
        let dir = tempfile::tempdir()?;
        std::fs::write(dir.path().join("marker"), "x")?;
        std::fs::write(
            dir.path().join("Dockerfile"),
            "FROM scratch\nCOPY marker /marker\n",
        )?;
        let status = std::process::Command::new("docker")
            .args(["build", "--platform", platform, "-t", tag])
            .arg(dir.path())
            .status()?;
        anyhow::ensure!(status.success(), "docker build for {platform} failed");
        Ok(())
    }

    // A single-arch image for the wrong CPU is rejected right after the pull
    // (before the running container is replaced); a matching one passes.
    #[tokio::test]
    async fn test_ensure_image_matches_host() -> Result<()> {
        let docker = connect().await?;
        let host = host_platform(&docker)
            .await
            .expect("daemon reports a platform");
        let other = if host.ends_with("/amd64") {
            "linux/arm64"
        } else {
            "linux/amd64"
        };

        build_scratch_image("lh-arch-test:host", &host)?;
        build_scratch_image("lh-arch-test:other", other)?;

        assert!(
            ensure_image_matches_host(&docker, "lh-arch-test:host")
                .await
                .is_ok()
        );
        let err = ensure_image_matches_host(&docker, "lh-arch-test:other")
            .await
            .expect_err("wrong-arch image must be rejected");
        assert!(
            err.to_string().contains(&host),
            "error names the host platform: {err}"
        );

        let _ = std::process::Command::new("docker")
            .args(["rmi", "lh-arch-test:host", "lh-arch-test:other"])
            .output();
        Ok(())
    }

    // Test the happy path: run function creates and starts a container, then verify it's running
    #[tokio::test]
    async fn test_run_function_happy_path() -> Result<()> {
        let app_name = "test-run-app";
        let image_tag = TEST_IMAGE;
        let container_name = format!("{}-container", app_name);

        // Clean up any existing test container first
        let _ = cleanup_container(&container_name);

        // Step 1: Call the run function
        let run_result = run(
            app_name,
            image_tag,
            vec![],
            vec![],
            DEFAULT_APP_MEMORY_LIMIT_MB,
        )
        .await;
        assert!(
            run_result.is_ok(),
            "Run function should succeed: {:?}",
            run_result
        );

        // Step 2: Verify the container was created and started by calling podman
        let is_started = is_container_started(&container_name)?;
        assert!(
            is_started,
            "Container should exist and have been started after run function"
        );

        // Clean up: stop and remove the test container
        cleanup_container(&container_name)?;

        Ok(())
    }

    // Test that the run function handles existing containers correctly
    #[tokio::test]
    async fn test_run_function_handles_existing_containers() -> Result<()> {
        let app_name = "existing-container-test";
        let image_tag = TEST_IMAGE;
        let container_name = format!("{}-container", app_name);

        // Clean up any leftover container from a previous failed/interrupted run
        let _ = cleanup_container(&container_name);

        // First run: create a container
        let first_run = run(
            app_name,
            image_tag,
            vec![],
            vec![],
            DEFAULT_APP_MEMORY_LIMIT_MB,
        )
        .await;
        if let Err(e) = &first_run {
            println!("First run failed with error: {:?}", e);
        }
        assert!(first_run.is_ok());

        // Verify container exists
        assert!(is_container_started(&container_name)?);

        // Second run: should skip startup since container already exists
        let second_run = run(
            app_name,
            image_tag,
            vec![],
            vec![],
            DEFAULT_APP_MEMORY_LIMIT_MB,
        )
        .await;
        if let Err(e) = &second_run {
            println!("Second run failed with error: {:?}", e);
        }
        assert!(second_run.is_ok());

        // Verify we still have the same container
        assert!(is_container_started(&container_name)?);

        cleanup_container(&container_name)?;
        Ok(())
    }

    // Test error handling with invalid image
    #[tokio::test]
    async fn test_run_function_with_invalid_image() -> Result<()> {
        let result = run(
            "invalid-test",
            "nonexistent-image:latest",
            vec![],
            vec![],
            DEFAULT_APP_MEMORY_LIMIT_MB,
        )
        .await;
        assert!(result.is_err(), "Should fail with invalid image");
        Ok(())
    }

    // Test error handling with empty app name
    #[tokio::test]
    async fn test_run_function_with_empty_app_name() -> Result<()> {
        let result = run(
            "",
            "alpine:latest",
            vec![],
            vec![],
            DEFAULT_APP_MEMORY_LIMIT_MB,
        )
        .await;
        assert!(result.is_err(), "Should fail with empty app name");
        Ok(())
    }

    // Test container naming convention
    #[test]
    fn test_run_function_container_naming_convention() {
        let test_cases = vec![
            ("simple-app", "simple-app-container"),
            ("app-with-dashes", "app-with-dashes-container"),
            ("app_with_underscores", "app_with_underscores-container"),
        ];

        for (app_name, expected_container_name) in test_cases {
            let actual = format!("{}-container", app_name);
            assert_eq!(actual, expected_container_name);
        }
    }

    // Test concurrent execution of the same app
    #[tokio::test]
    async fn test_run_function_concurrent_execution() -> Result<()> {
        let app_name = "concurrent-test";
        let image_tag = TEST_IMAGE;
        let container_name = format!("{}-container", app_name);

        // Clean up any leftover container from a previous failed/interrupted run
        let _ = cleanup_container(&container_name);

        // Run multiple instances concurrently
        let handles: Vec<_> = (0..3)
            .map(|_| {
                let app = app_name.to_string();
                let image = image_tag.to_string();
                tokio::spawn(async move {
                    run(&app, &image, vec![], vec![], DEFAULT_APP_MEMORY_LIMIT_MB).await
                })
            })
            .collect();

        // Wait for all to complete
        for handle in handles {
            let result = handle.await?;
            // At least one should succeed, others might fail due to conflicts
            println!("Concurrent run result: {:?}", result);
        }

        // Clean up
        cleanup_container(&container_name)?;
        Ok(())
    }

    // Test cleanup on failure
    #[tokio::test]
    async fn test_run_function_cleanup_on_failure() -> Result<()> {
        let app_name = "cleanup-test";
        let container_name = format!("{}-container", app_name);

        // Try to run with invalid image (should fail)
        let result = run(
            app_name,
            "invalid-image:latest",
            vec![],
            vec![],
            DEFAULT_APP_MEMORY_LIMIT_MB,
        )
        .await;
        assert!(result.is_err());

        // Verify no container was left behind
        let container_exists = is_container_started(&container_name)?;
        assert!(
            !container_exists,
            "No container should exist after failed run"
        );

        Ok(())
    }

    // Test that the run function skips startup if container is already running
    #[tokio::test]
    async fn test_run_function_skips_if_already_running() -> Result<()> {
        let app_name = "skip-test";
        let image_tag = TEST_IMAGE;
        let container_name = format!("{}-container", app_name);

        // Clean up any leftover container from a previous failed/interrupted run
        let _ = cleanup_container(&container_name);

        // First run: create and start a container
        let first_run = run(
            app_name,
            image_tag,
            vec![],
            vec![],
            DEFAULT_APP_MEMORY_LIMIT_MB,
        )
        .await;
        assert!(first_run.is_ok());

        // Verify container exists
        assert!(is_container_started(&container_name)?);

        // Wait a moment for the container to be fully registered in podman
        tokio::time::sleep(tokio::time::Duration::from_millis(500)).await;

        // Second run: should skip startup and return immediately
        let start_time = std::time::Instant::now();
        let second_run = run(
            app_name,
            image_tag,
            vec![],
            vec![],
            DEFAULT_APP_MEMORY_LIMIT_MB,
        )
        .await;
        let duration = start_time.elapsed();

        assert!(second_run.is_ok());

        // The second run should be very fast since it skips startup
        assert!(
            duration.as_millis() < 100,
            "Second run should be fast when skipping startup"
        );

        cleanup_container(&container_name)?;
        Ok(())
    }

    // Test the stop function with a running container
    #[tokio::test]
    async fn test_stop_function_stops_running_container() -> Result<()> {
        let app_name = "stop-test-app";
        let image_tag = TEST_IMAGE;
        let container_name = format!("{}-container", app_name);

        // Clean up any leftover container from a previous failed/interrupted run
        let _ = cleanup_container(&container_name);

        // First, create and start a container
        let run_result = run(
            app_name,
            image_tag,
            vec![],
            vec![],
            DEFAULT_APP_MEMORY_LIMIT_MB,
        )
        .await;
        assert!(run_result.is_ok());

        // Verify container exists
        assert!(is_container_started(&container_name)?);

        // Create an App instance for testing
        let app = App::new(app_name)?;

        // Stop the container
        let stop_result = stop(&app).await;
        if let Err(e) = &stop_result {
            println!("Stop function failed with error: {:?}", e);
        }
        assert!(stop_result.is_ok());

        // Verify the container was stopped
        let state = test_helpers::get_container_state(&container_name)?;
        assert!(
            state == "exited" || state == "stopped",
            "Container should be stopped, got: {}",
            state
        );

        // Clean up
        cleanup_container(&container_name)?;
        Ok(())
    }

    // Test the stop function with a non-existent container
    #[tokio::test]
    async fn test_stop_function_with_nonexistent_container() -> Result<()> {
        let app_name = "nonexistent-stop-test";

        // Create an App instance for testing
        let app = App::new(app_name)?;

        // Stop should succeed even if no container exists
        let stop_result = stop(&app).await;
        assert!(stop_result.is_ok());

        Ok(())
    }

    // Test the stop function with multiple containers
    #[tokio::test]
    async fn test_stop_function_with_multiple_containers() -> Result<()> {
        let app_name = "multi-stop-test";
        let image_tag = TEST_IMAGE;
        let container_name = format!("{}-container", app_name);
        let container2_name = format!("{}-2-container", app_name);

        // Clean up any leftover containers from a previous failed/interrupted run
        let _ = cleanup_container(&container_name);
        let _ = cleanup_container(&container2_name);

        // Create multiple containers with similar names
        let run_result1 = run(
            app_name,
            image_tag,
            vec![],
            vec![],
            DEFAULT_APP_MEMORY_LIMIT_MB,
        )
        .await;
        assert!(run_result1.is_ok());

        // Create a second container with a slightly different name
        let run_result2 = run(
            &format!("{}-2", app_name),
            image_tag,
            vec![],
            vec![],
            DEFAULT_APP_MEMORY_LIMIT_MB,
        )
        .await;
        assert!(run_result2.is_ok());

        // Verify both containers exist
        assert!(is_container_started(&container_name)?);
        assert!(is_container_started(&format!("{}-2-container", app_name))?);

        // Create an App instance for testing
        let app = App::new(app_name)?;

        // Stop should only stop containers matching the exact app name
        let stop_result = stop(&app).await;
        assert!(stop_result.is_ok());

        // Verify only the first container was stopped
        let state1 = test_helpers::get_container_state(&container_name)?;
        let state2 = test_helpers::get_container_state(&container2_name)?;

        assert!(
            state1 == "exited" || state1 == "stopped",
            "First container should be stopped, got: {}",
            state1
        );
        assert!(
            state2 == "running" || state2 == "exited",
            "Second container should not be affected, got: {}",
            state2
        );

        // Clean up both containers
        cleanup_container(&container_name)?;
        cleanup_container(&container2_name)?;
        Ok(())
    }

    // Test the stop function timeout behavior
    #[tokio::test]
    async fn test_stop_function_timeout_behavior() -> Result<()> {
        let app_name = "timeout-stop-test";
        let image_tag = TEST_IMAGE;
        let container_name = format!("{}-container", app_name);

        // Clean up any leftover container from a previous failed/interrupted run
        let _ = cleanup_container(&container_name);

        // Create and start a container
        let run_result = run(
            app_name,
            image_tag,
            vec![],
            vec![],
            DEFAULT_APP_MEMORY_LIMIT_MB,
        )
        .await;
        assert!(run_result.is_ok());

        // Verify container exists
        assert!(is_container_started(&container_name)?);

        // Create an App instance for testing
        let app = App::new(app_name)?;

        // Stop the container and measure time
        let start_time = std::time::Instant::now();
        let stop_result = stop(&app).await;
        let duration = start_time.elapsed();

        assert!(stop_result.is_ok());

        // The stop operation should complete within a reasonable time
        assert!(
            duration.as_millis() < 5000,
            "Stop operation took too long: {}ms",
            duration.as_millis()
        );

        // Clean up
        cleanup_container(&container_name)?;
        Ok(())
    }

    // Test the remove function with existing image
    #[tokio::test]
    async fn test_remove_function_with_existing_image() -> Result<()> {
        // Test the remove function
        let remove_result = remove("test-remove-image:latest").await;

        // The remove might fail due to no podman or image not existing, but we're testing the function structure
        if let Err(e) = remove_result {
            println!("Remove function test result: {:?}", e);
            // Expected to fail due to no podman or missing image, but function should complete
        }

        Ok(())
    }

    // Test the remove function with non-existent image
    #[tokio::test]
    async fn test_remove_function_with_nonexistent_image() -> Result<()> {
        // Test the remove function with a non-existent image
        let remove_result = remove("nonexistent-image:latest").await;

        // The remove should fail, but we're testing that the function handles the error gracefully
        if let Err(e) = remove_result {
            println!("Remove function with non-existent image result: {:?}", e);
            // Expected to fail due to missing image, but function should complete
        }

        Ok(())
    }

    // Test the remove function with invalid image tag
    #[tokio::test]
    async fn test_remove_function_with_invalid_image_tag() -> Result<()> {
        // Test the remove function with an invalid image tag
        let remove_result = remove("invalid:tag:format").await;

        // The remove should fail, but we're testing that the function handles the error gracefully
        if let Err(e) = remove_result {
            println!("Remove function with invalid tag result: {:?}", e);
            // Expected to fail due to invalid tag, but function should complete
        }

        Ok(())
    }

    // Test the remove function with empty image tag
    #[tokio::test]
    async fn test_remove_function_with_empty_image_tag() -> Result<()> {
        // Test the remove function with an empty image tag
        let remove_result = remove("").await;

        // The remove should fail, but we're testing that the function handles the error gracefully
        if let Err(e) = remove_result {
            println!("Remove function with empty tag result: {:?}", e);
            // Expected to fail due to empty tag, but function should complete
        }

        Ok(())
    }

    // Test that logs_stream doesn't repeat logs (fixes the unfold bug)
    #[tokio::test]
    async fn test_logs_stream_no_duplicates() -> Result<()> {
        use futures_util::StreamExt;
        use std::collections::HashSet;
        use std::time::Duration;
        use tokio::time::timeout;

        let app_name = "test-logs-app";
        let image_tag = TEST_IMAGE;
        let container_name = format!("{}-container", app_name);

        // Clean up any existing test container first
        let _ = cleanup_container(&container_name);

        // Create and start a container that will produce some logs
        run(
            app_name,
            image_tag,
            vec![],
            vec![],
            DEFAULT_APP_MEMORY_LIMIT_MB,
        )
        .await?;

        // Wait a moment for container to start
        tokio::time::sleep(Duration::from_millis(500)).await;

        // Generate some unique log lines by running commands in the container
        let docker = connect().await?;
        let exec_config = bollard::exec::CreateExecOptions {
            cmd: Some(vec![
                "sh",
                "-c",
                "echo 'log-line-1'; echo 'log-line-2'; echo 'log-line-3'",
            ]),
            attach_stdout: Some(true),
            attach_stderr: Some(true),
            ..Default::default()
        };

        // Execute commands to generate logs
        let exec_id = docker.create_exec(&container_name, exec_config).await?.id;
        docker.start_exec(&exec_id, None).await?;

        // Wait for logs to be written
        tokio::time::sleep(Duration::from_millis(500)).await;

        // Get logs stream
        let mut stream = logs_stream(app_name, 10, false).await?;

        // Collect all log lines
        let mut log_lines = Vec::new();
        let mut seen_lines = HashSet::new();

        // Read logs with timeout to avoid hanging
        let timeout_duration = Duration::from_secs(5);
        loop {
            match timeout(timeout_duration, stream.next()).await {
                Ok(Some(Ok(line))) => {
                    let trimmed = line.trim().to_string();
                    if !trimmed.is_empty() {
                        log_lines.push(trimmed.clone());
                        seen_lines.insert(trimmed);
                    }
                }
                Ok(Some(Err(e))) => {
                    // Log error but continue - might be end of stream
                    tracing::debug!("Log stream error: {}", e);
                    break;
                }
                Ok(None) => {
                    // Stream ended
                    break;
                }
                Err(_) => {
                    // Timeout - assume stream is done
                    break;
                }
            }
        }

        // Verify we got some logs
        assert!(
            !log_lines.is_empty(),
            "Should receive at least some log lines"
        );

        // Verify no duplicates: each line should only appear once
        let unique_lines: HashSet<String> = log_lines.iter().cloned().collect();
        assert_eq!(
            log_lines.len(),
            unique_lines.len(),
            "Log stream should not contain duplicates. Got {} total lines but only {} unique lines. Logs: {:?}",
            log_lines.len(),
            unique_lines.len(),
            log_lines
        );

        // Verify each line in seen_lines appears exactly once in log_lines
        for line in &seen_lines {
            let count = log_lines
                .iter()
                .filter(|l| l.as_str() == line.as_str())
                .count();
            assert_eq!(
                count, 1,
                "Log line '{}' should appear exactly once, but appeared {} times",
                line, count
            );
        }

        // Clean up
        cleanup_container(&container_name)?;

        Ok(())
    }

    // Test that logs_stream handles non-existent container gracefully
    #[tokio::test]
    async fn test_logs_stream_nonexistent_container() {
        let result = logs_stream("nonexistent-app", 10, false).await;
        assert!(
            result.is_err(),
            "Should return error for non-existent container"
        );

        if let Err(DockerError::LogError(msg)) = result {
            assert!(
                msg.contains("not found"),
                "Error message should mention 'not found', got: {}",
                msg
            );
        } else {
            panic!("Expected LogError for non-existent container");
        }
    }

    // Test pulling a public image from Docker Hub with no registry credentials
    #[test]
    fn udp_port_bindings_publishes_udp_one_to_one_and_skips_tcp() {
        let exposed = [
            "4000/tcp".to_string(),
            "50000/udp".to_string(),
            "50001/udp".to_string(),
        ];
        let map = udp_port_bindings(exposed.iter()).unwrap();
        assert_eq!(map.len(), 2);
        let binding = &map["50000/udp"].as_ref().unwrap()[0];
        assert_eq!(binding.host_port.as_deref(), Some("50000"));
        assert_eq!(binding.host_ip.as_deref(), Some("0.0.0.0"));
        assert!(!map.contains_key("4000/tcp"));
    }

    #[test]
    fn udp_port_bindings_none_when_no_udp() {
        let exposed = ["8080/tcp".to_string()];
        assert!(udp_port_bindings(exposed.iter()).is_none());
    }

    #[test]
    fn publish_tcp_ports_parse_and_bind() {
        assert_eq!(
            parse_publish_tcp_ports("7881, 5349,7881,").unwrap(),
            vec![7881, 5349]
        );
        assert!(parse_publish_tcp_ports("").unwrap().is_empty());
        for bad in ["0", "70000", "7881/tcp", "443", "22", "3030"] {
            assert!(
                parse_publish_tcp_ports(bad).is_err(),
                "{bad} should be refused"
            );
        }
        let map = tcp_port_bindings(&[7881]);
        let binding = &map["7881/tcp"].as_ref().unwrap()[0];
        assert_eq!(binding.host_port.as_deref(), Some("7881"));
        assert_eq!(binding.host_ip.as_deref(), Some("0.0.0.0"));
    }

    #[tokio::test]
    async fn run_publishes_only_the_requested_tcp_port() {
        let name = "test-publish-tcp";
        let container = format!("{name}-container");
        let docker = connect().await.unwrap();
        let force = Some(bollard::container::RemoveContainerOptions {
            force: true,
            ..Default::default()
        });
        let _ = docker.remove_container(&container, force).await;
        let env = vec![EnvVar::new("app-1", PUBLISH_TCP_ENV_VAR, "17881")];
        let run_result = run(
            name,
            "nginx:alpine",
            env,
            vec![],
            DEFAULT_APP_MEMORY_LIMIT_MB,
        )
        .await;
        let inspected = docker.inspect_container(&container, None).await;
        let _ = docker.remove_container(&container, force).await;
        run_result.unwrap();
        // nginx EXPOSEs 80, which must stay unpublished.
        let bindings = inspected
            .unwrap()
            .host_config
            .unwrap()
            .port_bindings
            .unwrap();
        assert_eq!(bindings.keys().collect::<Vec<_>>(), vec!["17881/tcp"]);
    }

    #[tokio::test]
    async fn test_pull_public_image() {
        let docker = connect().await.unwrap();
        pull(&docker, "alpine:3.24", None).await.unwrap();
        assert!(image_exists("alpine:3.24").await.unwrap());
    }
}
