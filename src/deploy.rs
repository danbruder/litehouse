//! Deploy engine: pull an image, replace an app's running container with it,
//! sync Caddy, and record the outcome in the `deploy` table.
//!
//! This is the single code path behind both the public GitHub deploy hook
//! (`POST /hooks/deploy`) and the admin-triggered redeploy
//! (`POST /apps/:name/deploy`).

use anyhow::{Context, Result};
use bollard::Docker;
use sqlx::{Pool, Sqlite};

use crate::commands::start::start_container;
use crate::models::{App, Deploy};
use crate::{caddy, db, docker};

/// Returns true when `provided` hashes to the app's stored deploy-token hash.
/// A missing or empty stored hash never authorizes anything.
pub fn verify_deploy_token(provided: &str, stored_hash: Option<&str>) -> bool {
    match stored_hash {
        Some(hash) if !hash.is_empty() => {
            crate::auth::constant_time_eq(&crate::auth::hash_token(provided), hash)
        }
        _ => false,
    }
}

/// True when `image` belongs to the app's own GHCR namespace derived from
/// `repo` (`"owner/name"`). Guards the public deploy hook: a per-app deploy
/// token lives as a GitHub Actions secret, so a leaked token must only be able
/// to (re)deploy *that app's own* images — not an arbitrary registry
/// reference that would run attacker code under the app's identity and volume.
///
/// GHCR image paths are always lowercase (GitHub enforces it), matching what
/// the committed workflow pushes: `ghcr.io/{owner}/{repo}:{tag|@digest}`.
/// A missing/empty `repo` cannot be validated and is therefore rejected.
pub fn image_matches_repo(image: &str, repo: Option<&str>) -> bool {
    let Some(repo) = repo.filter(|r| !r.is_empty()) else {
        return false;
    };
    let expected = format!("ghcr.io/{}", repo.to_lowercase());
    match image.strip_prefix(&expected) {
        // Exact match (no tag), or the next char begins a tag / digest. The
        // char check prevents `ghcr.io/o/app-evil` from matching `.../app`.
        Some("") => true,
        Some(rest) => rest.starts_with(':') || rest.starts_with('@'),
        None => false,
    }
}

/// Pull `image`, recreate the app container, sync Caddy, and record the
/// deploy. The old container keeps running until the new image has been
/// pulled successfully — a failed pull leaves the previous deploy untouched.
/// A new container that doesn't pass the health gate
/// (`crate::health_gate`) is replaced by the previous image again and the
/// deploy fails, saying so.
///
/// Always returns `Ok(Deploy)`; inspect `Deploy.status` ("succeeded" or
/// "failed") to determine the outcome. Only a genuine inability to look up
/// the app or persist the deploy record returns `Err`.
pub async fn deploy_app(
    pool: &Pool<Sqlite>,
    docker_conn: &Docker,
    app_name: &str,
    image: &str,
    git_sha: Option<&str>,
) -> Result<Deploy> {
    let app = db::app::get_by_name(pool, app_name)
        .await?
        .with_context(|| format!("unknown app '{app_name}'"))?;

    let mut record = Deploy::new(&app.id, image, git_sha);
    db::deploy::insert(pool, &record).await?;
    db::deploy::append_log(pool, &record.id, &format!("Starting deploy of {image}")).await?;

    let result = do_deploy(pool, docker_conn, &app, image, &record.id).await;
    match &result {
        Ok(()) => {
            db::deploy::append_log(pool, &record.id, "Deploy succeeded").await?;
            db::deploy::set_status(pool, &record.id, "succeeded", None).await?;
            record.status = "succeeded".into();
        }
        Err(e) => {
            let message = format!("{e:#}");
            db::deploy::append_log(pool, &record.id, &format!("Deploy failed: {message}")).await?;
            db::deploy::set_status(pool, &record.id, "failed", Some(&message)).await?;
            record.status = "failed".into();
            record.error = Some(message);
        }
    }
    record.log = db::deploy::get_by_id(pool, &record.id)
        .await?
        .map(|d| d.log)
        .unwrap_or(record.log);

    Ok(record)
}

async fn do_deploy(
    pool: &Pool<Sqlite>,
    docker_conn: &Docker,
    app: &App,
    image: &str,
    deploy_id: &str,
) -> Result<()> {
    let ghcr_token = db::system_config::get_ghcr_token(pool).await?;
    if crate::artifacts::parse_image_tag(image).is_some() {
        db::deploy::append_log(
            pool,
            deploy_id,
            &format!("Building image {image} from its artifact"),
        )
        .await?;
        crate::artifacts::ensure_image(pool, docker_conn, image, None).await?;
        db::deploy::append_log(pool, deploy_id, "Image ready").await?;
    } else {
        db::deploy::append_log(pool, deploy_id, &format!("Pulling image {image}")).await?;
        crate::artifacts::ensure_image(pool, docker_conn, image, ghcr_token.as_deref()).await?;
        db::deploy::append_log(pool, deploy_id, "Image pulled").await?;
    }
    docker::ensure_image_matches_host(docker_conn, image).await?;

    let exposed_port = docker::get_exposed_port(image)
        .await
        .context("failed to inspect image for EXPOSE port")?;

    // Point of no return: the pull succeeded, so it's now safe to replace the
    // running container. Unconditionally stop+remove first (rather than
    // relying on `docker::run`'s "already running" shortcut) because that
    // shortcut matches on container *name*, not image — it would otherwise
    // silently keep the old image running under a new image tag.
    db::deploy::append_log(pool, deploy_id, "Stopping existing container").await?;
    docker::stop_and_remove_container(docker_conn, &app.name)
        .await
        .context("failed to remove existing container")?;

    db::deploy::append_log(pool, deploy_id, "Starting new container").await?;
    let started = start_container(pool, docker_conn, app, image)
        .await
        .context("failed to start new container");

    // The health gate: the new version must be serving before the deploy
    // counts. If it isn't, put the previous image back (see health_gate).
    let verdict = match started {
        Ok(()) => {
            let env = db::env_var::get_by_app(pool, &app.id).await?;
            let plan = crate::health_gate::plan(&env, app.health_check_path.as_deref());
            if plan.probe != crate::health_gate::Probe::Off {
                db::deploy::append_log(
                    pool,
                    deploy_id,
                    &format!(
                        "Waiting up to {}s for the new container to be healthy",
                        plan.timeout.as_secs()
                    ),
                )
                .await?;
            }
            crate::health_gate::wait_healthy(docker_conn, &app.name, &exposed_port, &plan).await
        }
        Err(e) => Err(format!("{e:#}")),
    };
    if let Err(reason) = verdict {
        let tail = recent_logs(&app.name).await;
        if !tail.is_empty() {
            db::deploy::append_log(pool, deploy_id, &format!("Last lines of its log:\n{tail}"))
                .await?;
        }
        let previous = app.image.as_deref().filter(|prev| *prev != image);
        let Some(previous) = previous else {
            anyhow::bail!(
                "the new version isn't healthy: {reason}. No earlier version to roll back to"
            );
        };
        db::deploy::append_log(
            pool,
            deploy_id,
            &format!("Unhealthy ({reason}); rolling back to {previous}"),
        )
        .await?;
        match roll_back(pool, docker_conn, app, previous).await {
            Ok(()) => {
                db::deploy::append_log(pool, deploy_id, &format!("Rolled back to {previous}"))
                    .await?;
                anyhow::bail!("the new version isn't healthy: {reason}. Rolled back to {previous}")
            }
            Err(e) => anyhow::bail!(
                "the new version isn't healthy: {reason}. Rolling back to {previous} also failed: {e:#}"
            ),
        }
    }

    db::app::set_deployed(pool, &app.id, image, &exposed_port).await?;

    // Caddy sync failure must not fail the deploy: the container is up and
    // serving on the litehouse network either way, and an operator can
    // re-sync Caddy independently. Failing the deploy here would make a
    // perfectly good container replacement look like a broken deploy.
    db::deploy::append_log(pool, deploy_id, "Syncing Caddy configuration").await?;
    if let Err(e) = caddy::sync_configuration(docker_conn, pool).await {
        let message = format!("Caddy sync failed (container is up, routing may be stale): {e:#}");
        db::deploy::append_log(pool, deploy_id, &message).await?;
        tracing::warn!("{} (app '{}')", message, app.name);
    }

    Ok(())
}

/// Put `previous` back after a failed health gate: replace the unhealthy
/// container, restore the app record, resync Caddy. Database migrations
/// the new version already ran are not undone.
async fn roll_back(
    pool: &Pool<Sqlite>,
    docker_conn: &Docker,
    app: &App,
    previous: &str,
) -> Result<()> {
    docker::stop_and_remove_container(docker_conn, &app.name)
        .await
        .context("failed to remove the unhealthy container")?;
    let ghcr_token = db::system_config::get_ghcr_token(pool).await?;
    crate::artifacts::ensure_image(pool, docker_conn, previous, ghcr_token.as_deref()).await?;
    start_container(pool, docker_conn, app, previous)
        .await
        .context("failed to start the previous image")?;
    let port = match app.exposed_port.clone() {
        Some(p) => p,
        None => docker::get_exposed_port(previous).await?,
    };
    db::app::set_deployed(pool, &app.id, previous, &port).await?;
    if let Err(e) = caddy::sync_configuration(docker_conn, pool).await {
        tracing::warn!("Caddy sync after rollback of '{}' failed: {e:#}", app.name);
    }
    Ok(())
}

/// The last lines the app's container wrote, for a failed deploy's log.
async fn recent_logs(app_name: &str) -> String {
    use futures_util::StreamExt;
    let Ok(stream) = docker::logs_stream(app_name, 20, false).await else {
        return String::new();
    };
    let lines: Vec<String> = stream.filter_map(|r| async move { r.ok() }).collect().await;
    let text = lines.concat();
    let text = text.trim_end();
    // Keep the log bounded: the tail is what matters.
    let start = text.len().saturating_sub(4000);
    let start = (start..text.len())
        .find(|i| text.is_char_boundary(*i))
        .unwrap_or(0);
    text[start..].to_string()
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn verify_deploy_token_correct() {
        let hash = crate::auth::hash_token("secret");
        assert!(verify_deploy_token("secret", Some(&hash)));
    }

    #[test]
    fn verify_deploy_token_wrong() {
        let hash = crate::auth::hash_token("secret");
        assert!(!verify_deploy_token("wrong", Some(&hash)));
    }

    #[test]
    fn verify_deploy_token_no_hash() {
        assert!(!verify_deploy_token("anything", None));
    }

    #[test]
    fn verify_deploy_token_empty_hash() {
        assert!(!verify_deploy_token("anything", Some("")));
        assert!(!verify_deploy_token("", Some("")));
    }

    #[test]
    fn image_matches_repo_accepts_own_namespace() {
        let repo = Some("danbruder/hello");
        assert!(image_matches_repo("ghcr.io/danbruder/hello:latest", repo));
        assert!(image_matches_repo(
            "ghcr.io/danbruder/hello:abc123sha",
            repo
        ));
        assert!(image_matches_repo(
            "ghcr.io/danbruder/hello@sha256:deadbeef",
            repo
        ));
        assert!(image_matches_repo("ghcr.io/danbruder/hello", repo));
    }

    #[test]
    fn image_matches_repo_lowercases_repo() {
        // app.repo may be stored with the GitHub owner's original casing;
        // GHCR paths are lowercase, so the comparison must normalize.
        assert!(image_matches_repo(
            "ghcr.io/danbruder/hello:latest",
            Some("DanBruder/Hello")
        ));
    }

    #[test]
    fn image_matches_repo_rejects_foreign_and_prefix_confusion() {
        let repo = Some("danbruder/hello");
        // Different registry / owner / repo.
        assert!(!image_matches_repo("ghcr.io/attacker/evil:latest", repo));
        assert!(!image_matches_repo("docker.io/library/nginx:latest", repo));
        // Prefix-confusion: a repo that merely starts with ours.
        assert!(!image_matches_repo(
            "ghcr.io/danbruder/hello-evil:latest",
            repo
        ));
        assert!(!image_matches_repo("ghcr.io/danbruder/helloworld", repo));
        // Registry-host confusion.
        assert!(!image_matches_repo(
            "ghcr.io.attacker.com/danbruder/hello:latest",
            repo
        ));
    }

    #[test]
    fn image_matches_repo_rejects_missing_repo() {
        assert!(!image_matches_repo("ghcr.io/danbruder/hello:latest", None));
        assert!(!image_matches_repo(
            "ghcr.io/danbruder/hello:latest",
            Some("")
        ));
    }
}

#[cfg(test)]
mod integration_tests {
    use super::*;
    use crate::db::test::get_test_pool;

    /// Full round trip against real Docker: create an app row, deploy a
    /// public multi-arch image that EXPOSEs a port, verify the container is
    /// running and the app record reflects the deploy, then deploy again to
    /// exercise the container-replacement path.
    #[tokio::test]
    async fn test_deploy_app_happy_path_and_redeploy() {
        let pool = get_test_pool().await;
        let docker_conn = docker::connect().await.expect("connect to docker");

        let app_name = "deploy-it-test-nginx";
        let container_name = format!("{}-container", app_name);

        // Clean up any leftovers from a previous failed run.
        let _ = std::process::Command::new("docker")
            .args(["rm", "-f", &container_name])
            .output();
        let _ = std::process::Command::new("docker")
            .args(["volume", "rm", "-f", &format!("litehouse-db-{}", app_name)])
            .output();

        let app = crate::models::App::new(app_name).unwrap();
        db::app::save(&pool, &app).await.unwrap();
        // Deploying needs the app's data volume to already exist (created by
        // `lh create` in production); replicate that here.
        crate::volume::create_app_volume(&docker_conn, &app.id)
            .await
            .expect("create app volume");

        let deploy = deploy_app(
            &pool,
            &docker_conn,
            app_name,
            "nginx:alpine",
            Some("abc123"),
        )
        .await
        .expect("deploy_app should not hard-error");

        assert_eq!(
            deploy.status, "succeeded",
            "deploy error: {:?}",
            deploy.error
        );

        let updated = db::app::get_by_name(&pool, app_name)
            .await
            .unwrap()
            .unwrap();
        assert_eq!(updated.image.as_deref(), Some("nginx:alpine"));
        assert_eq!(updated.exposed_port.as_deref(), Some("80"));
        assert!(updated.is_running());

        let state = std::process::Command::new("docker")
            .args([
                "ps",
                "--filter",
                &format!("name={container_name}"),
                "--format",
                "{{.State}}",
            ])
            .output()
            .unwrap();
        let state = String::from_utf8_lossy(&state.stdout);
        assert!(
            state.trim() == "running",
            "container should be running, got: {state}"
        );

        // Redeploy with the same image to exercise the replace-existing-container path.
        let second = deploy_app(
            &pool,
            &docker_conn,
            app_name,
            "nginx:alpine",
            Some("def456"),
        )
        .await
        .expect("redeploy should not hard-error");
        assert_eq!(
            second.status, "succeeded",
            "redeploy error: {:?}",
            second.error
        );

        let deploys = db::deploy::list_for_app(&pool, &app.id, 10).await.unwrap();
        assert_eq!(deploys.len(), 2);
        assert_eq!(deploys[0].git_sha.as_deref(), Some("def456"));

        // Cleanup.
        let _ = std::process::Command::new("docker")
            .args(["rm", "-f", &container_name])
            .output();
        let _ = std::process::Command::new("docker")
            .args(["volume", "rm", "-f", &format!("litehouse-db-{}", app.id)])
            .output();
    }

    /// A new version that exits right away fails the health gate, and the
    /// deploy engine puts the previous image back.
    #[tokio::test]
    async fn test_unhealthy_deploy_rolls_back() {
        let pool = get_test_pool().await;
        let docker_conn = docker::connect().await.expect("connect to docker");
        let app_name = "deploy-it-test-rollback";
        let container_name = format!("{app_name}-container");
        let _ = std::process::Command::new("docker")
            .args(["rm", "-f", &container_name])
            .output();

        let app = crate::models::App::new(app_name).unwrap();
        db::app::save(&pool, &app).await.unwrap();
        crate::volume::create_app_volume(&docker_conn, &app.id)
            .await
            .expect("create app volume");
        db::env_var::save(
            &pool,
            &crate::models::EnvVar::new(&app.id, crate::health_gate::HEALTH_TIMEOUT_ENV_VAR, "20"),
        )
        .await
        .unwrap();

        let good = deploy_app(&pool, &docker_conn, app_name, "nginx:alpine", Some("good"))
            .await
            .unwrap();
        assert_eq!(good.status, "succeeded", "{:?}\n{}", good.error, good.log);

        // alpine's default command is a shell that exits at once.
        let bad = deploy_app(&pool, &docker_conn, app_name, "alpine:3.24", Some("bad"))
            .await
            .unwrap();
        assert_eq!(bad.status, "failed", "{}", bad.log);
        let error = bad.error.unwrap_or_default();
        assert!(
            error.contains("Rolled back to nginx:alpine"),
            "{error}\n{}",
            bad.log
        );

        let updated = db::app::get_by_name(&pool, app_name)
            .await
            .unwrap()
            .unwrap();
        assert_eq!(updated.image.as_deref(), Some("nginx:alpine"));
        assert_eq!(updated.exposed_port.as_deref(), Some("80"));
        let image = std::process::Command::new("docker")
            .args([
                "inspect",
                "-f",
                "{{.Config.Image}} {{.State.Status}}",
                &container_name,
            ])
            .output()
            .unwrap();
        assert_eq!(
            String::from_utf8_lossy(&image.stdout).trim(),
            "nginx:alpine running"
        );

        let _ = std::process::Command::new("docker")
            .args(["rm", "-f", &container_name])
            .output();
        let _ = std::process::Command::new("docker")
            .args(["volume", "rm", "-f", &format!("litehouse-db-{}", app.id)])
            .output();
    }
}
