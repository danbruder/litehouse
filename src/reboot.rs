//! Rebooting the host from the admin UI (`POST /api/server/reboot`).
//!
//! The server runs in a container and can't reboot the machine itself, but it
//! already holds the Docker socket (root on the host in all but name). So it
//! starts a short-lived privileged helper in the host's PID namespace that
//! waits a few seconds, long enough for the HTTP answer to reach the browser,
//! and then runs the host's own `systemctl reboot` (a clean shutdown: Docker
//! stops containers, and on boot `unless-stopped` apps, Caddy and
//! litehouse-server come back on their own). Nothing has to be installed on
//! the host, so this works on servers that predate it.

use anyhow::{Context, Result};
use bollard::container::{Config, CreateContainerOptions, RemoveContainerOptions};
use bollard::models::HostConfig;
use bollard::Docker;
use tracing::warn;

/// Name of the helper container. Fixed, so two quick taps can't start two.
pub const HELPER_NAME: &str = "litehouse-reboot";

/// Seconds the helper waits before rebooting.
pub const DELAY_SECS: u32 = 3;

/// The helper's command: enter PID 1's namespaces and reboot through systemd,
/// or, if this busybox lacks `nsenter`, chroot into the host's root and do the
/// same.
pub fn helper_cmd() -> Vec<String> {
    vec![
        "sh".to_string(),
        "-c".to_string(),
        format!(
            "sleep {DELAY_SECS}; \
             nsenter -t 1 -m -u -i -n -p -- systemctl reboot \
             || chroot /proc/1/root systemctl reboot"
        ),
    ]
}

/// The helper's container config: privileged, in the host's PID namespace,
/// removed once it exits.
pub fn helper_config() -> Config<String> {
    Config {
        image: Some(crate::volume::UTILITY_IMAGE.to_string()),
        cmd: Some(helper_cmd()),
        host_config: Some(HostConfig {
            privileged: Some(true),
            pid_mode: Some("host".to_string()),
            auto_remove: Some(true),
            ..Default::default()
        }),
        ..Default::default()
    }
}

/// Start the reboot helper. Returns once it is running; the host goes down
/// [`DELAY_SECS`] later.
pub async fn schedule(docker: &Docker, who: &str) -> Result<()> {
    crate::volume::ensure_utility_image(docker)
        .await
        .context("pulling the helper image")?;

    // A leftover helper (one that failed to reboot, say) would block the name.
    let _ = docker
        .remove_container(
            HELPER_NAME,
            Some(RemoveContainerOptions {
                force: true,
                ..Default::default()
            }),
        )
        .await;

    docker
        .create_container(
            Some(CreateContainerOptions {
                name: HELPER_NAME.to_string(),
                ..Default::default()
            }),
            helper_config(),
        )
        .await
        .context("creating the reboot helper")?;
    docker
        .start_container::<String>(HELPER_NAME, None)
        .await
        .context("starting the reboot helper")?;

    warn!(
        requested_by = who,
        "host reboot requested from the admin UI; rebooting in {DELAY_SECS}s"
    );
    Ok(())
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn helper_runs_in_host_pid_namespace_and_cleans_up() {
        let c = helper_config();
        let h = c.host_config.unwrap();
        assert_eq!(h.privileged, Some(true));
        assert_eq!(h.pid_mode.as_deref(), Some("host"));
        assert_eq!(h.auto_remove, Some(true));
        assert_eq!(c.image.as_deref(), Some(crate::volume::UTILITY_IMAGE));
    }

    #[test]
    fn helper_waits_then_reboots_through_systemd() {
        let cmd = helper_cmd().join(" ");
        assert!(cmd.starts_with("sh -c sleep 3;"));
        assert!(cmd.contains("nsenter -t 1 -m -u -i -n -p -- systemctl reboot"));
        assert!(cmd.contains("|| chroot /proc/1/root systemctl reboot"));
    }
}
