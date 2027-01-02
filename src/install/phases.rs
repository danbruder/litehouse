use anyhow::{Context, Result};
use indicatif::ProgressBar;
use tracing::{info, instrument, warn};

use super::executor::{
    run_command, run_command_with_log, run_command_with_timeout, sudo_write_file,
};
use super::templates;

/// Phase 1: Validation
#[instrument]
pub fn phase1_validation(domain: &str) -> Result<()> {
    info!("Phase 1: Validation");

    // Validate domain format (basic check)
    if domain.is_empty() || !domain.contains('.') {
        anyhow::bail!("Invalid domain format: {}", domain);
    }

    // Check if running as root
    if !super::executor::is_root() {
        anyhow::bail!("This command must be run as root");
    }

    // Detect OS
    let os_info = run_command("cat /etc/os-release | grep ^ID= | cut -d= -f2")?;
    let os_id = os_info.trim().trim_matches('"');

    if os_id != "ubuntu" && os_id != "debian" {
        anyhow::bail!(
            "Unsupported OS: {}. Only Ubuntu and Debian are supported.",
            os_id
        );
    }

    info!("Detected OS: {}", os_id);
    info!("Phase 1 completed successfully");
    Ok(())
}

/// Phase 2: System Preparation
#[instrument(skip(log_window))]
pub fn phase2_system_preparation(log_window: Option<&ProgressBar>) -> Result<()> {
    info!("Phase 2: System Preparation");

    let script = templates::system_preparation_script();

    // Write and execute the script
    std::fs::write("/tmp/system_prep.sh", script)?;
    run_command("chmod +x /tmp/system_prep.sh")?;
    run_command_with_log("/tmp/system_prep.sh", log_window)?;
    run_command("rm /tmp/system_prep.sh")?;

    info!("Phase 2 completed successfully");
    Ok(())
}

/// Phase 3: Security Hardening
#[instrument(skip(log_window))]
pub fn phase3_security_hardening(log_window: Option<&ProgressBar>) -> Result<()> {
    info!("Phase 3: Security Hardening");

    let script = templates::security_hardening_script();

    // Write and execute the script
    std::fs::write("/tmp/security_setup.sh", script)?;
    run_command("chmod +x /tmp/security_setup.sh")?;
    run_command_with_log("/tmp/security_setup.sh", log_window)?;
    run_command("rm /tmp/security_setup.sh")?;

    info!("Phase 3 completed successfully");
    Ok(())
}

/// Phase 4: User & Directory Setup
#[instrument(skip(log_window))]
pub fn phase4_user_setup(log_window: Option<&ProgressBar>) -> Result<()> {
    info!("Phase 4: User & Directory Setup");

    let script = templates::user_setup_script();

    // Write and execute the script
    std::fs::write("/tmp/user_setup.sh", script)?;
    run_command("chmod +x /tmp/user_setup.sh")?;
    run_command_with_log("/tmp/user_setup.sh", log_window)?;
    run_command("rm /tmp/user_setup.sh")?;

    info!("Phase 4 completed successfully");
    Ok(())
}

/// Phase 5: Docker Configuration
#[instrument(skip(log_window))]
pub fn phase5_docker_configuration(log_window: Option<&ProgressBar>) -> Result<String> {
    info!("Phase 5: Docker Configuration");

    let script = templates::docker_setup_script();

    // Write and execute the script
    std::fs::write("/tmp/docker_setup.sh", script)?;
    run_command("chmod +x /tmp/docker_setup.sh")?;
    let output = run_command_with_log("/tmp/docker_setup.sh", log_window)?;
    run_command("rm /tmp/docker_setup.sh")?;

    // Extract UID from output
    let uid_line = output
        .lines()
        .find(|line| line.starts_with("UID:"))
        .context("Failed to get litehouse user UID from docker setup output")?;

    let uid = uid_line
        .strip_prefix("UID:")
        .context("Failed to parse UID")?
        .trim()
        .to_string();

    info!("Litehouse user UID: {}", uid);
    info!("Phase 5 completed successfully");

    Ok(uid)
}

/// Get litehouse user UID
pub fn get_litehouse_uid() -> Result<String> {
    let output = run_command("id -u litehouse")?;
    Ok(output.trim().to_string())
}

/// Phase 6a: Pull the litehouse-server image from GHCR
///
/// Returns the tag that was actually pulled (the requested `version`, or
/// `"latest"` if that exact version isn't published yet) so the caller can
/// use the same image reference when starting the container.
#[instrument(skip(log_window))]
pub fn phase6a_pull_litehouse_image(
    version: &str,
    log_window: Option<&ProgressBar>,
) -> Result<String> {
    pull_litehouse_image(version, true, log_window)
}

/// Phase 6a variant for `lh upgrade --image-tag`: pulls exactly `tag` and
/// fails if it isn't published, instead of falling back to `:latest`.
#[instrument(skip(log_window))]
pub fn phase6a_pull_exact_litehouse_image(
    tag: &str,
    log_window: Option<&ProgressBar>,
) -> Result<String> {
    pull_litehouse_image(tag, false, log_window)
}

fn pull_litehouse_image(
    version: &str,
    fallback_to_latest: bool,
    log_window: Option<&ProgressBar>,
) -> Result<String> {
    info!("Phase 6a: Pull litehouse image from GHCR");

    let script = templates::pull_litehouse_image_script_with_fallback(version, fallback_to_latest);
    std::fs::write("/tmp/pull_litehouse.sh", &script)?;
    run_command("chmod +x /tmp/pull_litehouse.sh")?;
    let output = run_command_with_log("/tmp/pull_litehouse.sh", log_window)?;
    run_command("rm /tmp/pull_litehouse.sh")?;

    let tag_line = output
        .lines()
        .find(|line| line.starts_with("PULLED_TAG:"))
        .context("Failed to determine which litehouse image tag was pulled")?;
    let tag = tag_line
        .strip_prefix("PULLED_TAG:")
        .context("Failed to parse pulled image tag")?
        .trim()
        .to_string();

    if tag != version {
        warn!(
            "Requested litehouse image version {} was not available; fell back to {}",
            version, tag
        );
    }

    info!("Phase 6a completed successfully (pulled tag: {})", tag);
    Ok(tag)
}

/// Phase 6b: Pull Caddy and backup/restore helper images (sqlite3, alpine)
#[instrument(skip(log_window))]
pub fn phase6b_pull_images(litehouse_uid: &str, log_window: Option<&ProgressBar>) -> Result<()> {
    info!("Phase 6b: Pull Caddy and helper images");

    let script = templates::pull_images_script(litehouse_uid);
    std::fs::write("/tmp/pull_images.sh", &script)?;
    run_command("chmod +x /tmp/pull_images.sh")?;
    run_command_with_log("/tmp/pull_images.sh", log_window)?;
    run_command("rm /tmp/pull_images.sh")?;

    info!("Phase 6b completed successfully");
    Ok(())
}

/// Phase 7: Server Configuration
///
/// Generates a fresh admin token, persists only its hash in
/// server-config.toml (never the plaintext), and returns the plaintext
/// token so the caller can print it exactly once at the end of install.
#[instrument]
pub fn phase7_server_configuration(domain: &str, admin_subdomain: Option<&str>) -> Result<String> {
    info!("Phase 7: Server Configuration");

    // Generate the single admin token for this install. Only its hash is
    // ever written to disk; the plaintext is handed back to the caller.
    let admin_token = crate::auth::generate_token();
    let admin_token_hash = crate::auth::hash_token(&admin_token);

    // Write server config
    let config_content =
        templates::server_config_template(domain, &admin_token_hash, admin_subdomain);
    sudo_write_file("/opt/litehouse/config/server-config.toml", &config_content)?;
    run_command("chown litehouse:litehouse /opt/litehouse/config/server-config.toml")?;

    // Note: S3 credentials (if provided via --s3-* flags) are configured
    // separately, after the server container is up, via a POST to
    // /api/config/s3 (see `configure_s3` in commands/install.rs) — the
    // backup engine reads S3 config from the database, not from a file.

    info!("Phase 7 completed successfully");
    Ok(admin_token)
}

/// Phase 8: Log Rotation
#[instrument]
pub fn phase8_log_rotation() -> Result<()> {
    info!("Phase 8: Log Rotation");

    let logrotate_content = templates::logrotate_template();

    // Create log directory
    run_command("mkdir -p /var/log/litehouse")?;
    run_command("chown litehouse:litehouse /var/log/litehouse")?;

    // Write logrotate config
    sudo_write_file("/etc/logrotate.d/litehouse", logrotate_content)?;
    run_command("chmod 644 /etc/logrotate.d/litehouse")?;

    info!("Phase 8 completed successfully");
    Ok(())
}

/// curl prefix for Caddy's admin API from the host: its unix socket, found
/// through the `caddy_admin` volume's mountpoint. Over a socket Caddy only
/// accepts a loopback-IP Host, hence `http://127.0.0.1`.
const CADDY_ADMIN_CURL: &str = "--unix-socket \"$(docker volume inspect -f '{{ .Mountpoint }}' caddy_admin)/admin.sock\" http://127.0.0.1";

/// Phase 9a: Start Caddy Container
#[instrument]
pub fn phase9a_start_caddy_container(
    litehouse_uid: &str,
    domain: &str,
    admin_label: &str,
) -> Result<()> {
    info!("Phase 9a: Start Caddy Container");

    let script = templates::start_caddy_container_script(litehouse_uid);
    std::fs::write("/tmp/start_caddy.sh", &script)?;
    run_command("chmod +x /tmp/start_caddy.sh")?;
    run_command("/tmp/start_caddy.sh")?;
    run_command("rm /tmp/start_caddy.sh")?;

    // Wait a moment for container to start
    std::thread::sleep(std::time::Duration::from_secs(2));

    // Verify container is running
    let ps_output = run_command("docker ps --filter name=caddy-container --format '{{.Status}}'")?;

    if !ps_output.contains("Up") {
        // Container is not running - get the logs to understand why
        let logs = run_command("docker logs caddy-container 2>&1 | tail -50")
            .unwrap_or_else(|_| "Could not retrieve container logs".to_string());

        anyhow::bail!("caddy-container is not running. Container logs:\n{}", logs);
    }

    // Wait for Caddy admin API to be ready (with retries)
    info!("Waiting for Caddy admin API to be ready...");
    let max_retries = 10;
    let mut retries = 0;
    let mut api_ready = false;

    while retries < max_retries {
        // Check if admin API is responding
        let check_cmd = format!(
            "curl -s -o /dev/null -w '%{{http_code}}' {CADDY_ADMIN_CURL}/config/ || echo '000'"
        );
        match run_command(&check_cmd) {
            Ok(output) => {
                let status = output.trim();
                if status == "200" || status == "404" {
                    // 200 = API is responding, 404 = API is up but endpoint doesn't exist (which is fine)
                    api_ready = true;
                    break;
                }
            }
            Err(_) => {
                // curl failed, API not ready yet
            }
        }

        retries += 1;
        if retries < max_retries {
            std::thread::sleep(std::time::Duration::from_secs(1));
        }
    }

    if !api_ready {
        warn!("Caddy admin API may not be ready, but continuing anyway");
    } else {
        info!("Caddy admin API is ready");
    }

    // Load initial Caddy configuration with admin route
    info!("Loading initial Caddy configuration...");
    let initial_config = templates::initial_caddy_config(domain, admin_label);
    let config_file = "/tmp/caddy_initial_config.json".to_string();
    std::fs::write(&config_file, &initial_config)?;

    // Send config to Caddy API
    let load_cmd = format!(
        "curl -s -X POST -H 'Content-Type: application/json' -d @{} {CADDY_ADMIN_CURL}/load",
        config_file
    );

    match run_command(&load_cmd) {
        Ok(output) => {
            info!("Initial Caddy configuration loaded successfully");
            if !output.trim().is_empty() {
                info!("Caddy response: {}", output.trim());
            }
        }
        Err(e) => {
            warn!(
                "Failed to load initial Caddy configuration: {}. This may be okay if Caddy is not fully ready yet.",
                e
            );
        }
    }

    // Clean up temp file
    std::fs::remove_file(&config_file).ok();

    info!("caddy-container started successfully");
    info!("Phase 9a completed successfully");
    Ok(())
}

/// Phase 9b: Start litehouse-server Container
#[instrument]
pub fn phase9b_start_litehouse_container(litehouse_uid: &str, image_tag: &str) -> Result<()> {
    info!("Phase 9b: Start litehouse-server Container");

    let script = templates::start_litehouse_container_script(litehouse_uid, image_tag);
    std::fs::write("/tmp/start_litehouse.sh", &script)?;
    run_command("chmod +x /tmp/start_litehouse.sh")?;
    run_command("/tmp/start_litehouse.sh")?;
    run_command("rm /tmp/start_litehouse.sh")?;

    // Wait a moment for container to start
    std::thread::sleep(std::time::Duration::from_secs(2));

    // Verify container is running
    let ps_output = run_command("docker ps --filter name=litehouse-server --format '{{.Status}}'")?;

    if !ps_output.contains("Up") {
        // Container is not running - get the logs to understand why
        let logs = run_command("docker logs litehouse-server 2>&1 | tail -50")
            .unwrap_or_else(|_| "Could not retrieve container logs".to_string());

        anyhow::bail!(
            "litehouse-server container is not running. Container logs:\n{}",
            logs
        );
    }

    info!("litehouse-server container started successfully");
    info!("Phase 9b completed successfully");
    Ok(())
}

/// Phase 10: Docker restart configuration (containers use --restart=unless-stopped)
#[instrument]
pub fn phase10_enable_docker_restart(_litehouse_uid: &str) -> Result<()> {
    info!("Phase 10: Docker restart configuration");

    // Docker containers with --restart=unless-stopped will automatically restart on boot
    // No additional systemd service needed like with Podman

    info!("Docker restart policy configured - containers will restart on boot");
    info!("Phase 10 completed successfully");
    Ok(())
}

/// Phase 12: Hourly dial-stdio cleanup timer
#[instrument]
pub fn phase12_dial_stdio_cleanup_timer() -> Result<()> {
    info!("Phase 12: Dial-stdio cleanup timer");

    sudo_write_file(
        "/etc/systemd/system/litehouse-dial-stdio-cleanup.service",
        templates::dial_stdio_cleanup_service(),
    )?;
    sudo_write_file(
        "/etc/systemd/system/litehouse-dial-stdio-cleanup.timer",
        templates::dial_stdio_cleanup_timer(),
    )?;

    run_command("sudo systemctl daemon-reload")?;
    run_command("sudo systemctl enable --now litehouse-dial-stdio-cleanup.timer")?;

    info!("Phase 12 completed successfully");
    Ok(())
}

/// Phase 13: Weekly host reboot timer
#[instrument]
pub fn phase13_weekly_reboot_timer() -> Result<()> {
    info!("Phase 13: Weekly reboot timer");

    sudo_write_file(
        "/etc/systemd/system/litehouse-weekly-reboot.service",
        templates::weekly_reboot_service(),
    )?;
    sudo_write_file(
        "/etc/systemd/system/litehouse-weekly-reboot.timer",
        templates::weekly_reboot_timer(),
    )?;

    run_command("sudo systemctl daemon-reload")?;
    run_command("sudo systemctl enable --now litehouse-weekly-reboot.timer")?;

    info!("Phase 13 completed successfully");
    Ok(())
}

/// Phase 16: Host health report timer (feeds the admin UI's Health page).
/// Idempotent; re-applied on every `lh upgrade`, after the host binary is
/// installed so the first report is collected by the new binary right away.
#[instrument]
pub fn phase16_host_health_timer() -> Result<()> {
    info!("Phase 16: Host health report timer");

    sudo_write_file(
        "/etc/systemd/system/litehouse-host-health.service",
        templates::host_health_service(),
    )?;
    sudo_write_file(
        "/etc/systemd/system/litehouse-host-health.timer",
        templates::host_health_timer(),
    )?;

    run_command("sudo systemctl daemon-reload")?;
    run_command("sudo systemctl enable --now litehouse-host-health.timer")?;
    // Don't wait 15 minutes for the first report.
    run_command("sudo systemctl start --no-block litehouse-host-health.service")?;

    info!("Phase 16 completed successfully");
    Ok(())
}

/// Phase 15: Install the CI deploy wrapper used as the forced command of
/// the CI SSH key. Idempotent; re-applied on every `lh upgrade`.
/// `sudo_write_file` renames into place, so a running copy of the script
/// (the upgrade may have been started by it) keeps its old inode.
#[instrument]
pub fn phase15_ci_deploy_wrapper() -> Result<()> {
    info!("Phase 15: CI deploy wrapper");
    sudo_write_file(CI_DEPLOY_WRAPPER_PATH, templates::ci_deploy_wrapper())?;
    run_command(&format!("sudo chmod 755 {}", CI_DEPLOY_WRAPPER_PATH))?;
    info!("Phase 15 completed successfully");
    Ok(())
}

pub const CI_DEPLOY_WRAPPER_PATH: &str = "/usr/local/bin/litehouse-ci-deploy";

/// Phase 14: Automatic OS security updates (unattended-upgrades).
/// Idempotent; re-applied on every `lh upgrade`. See
/// docs/superpowers/specs/2026-11-21-os-security-updates-design.md.
#[instrument(skip(log_window))]
pub fn phase14_os_security_updates(log_window: Option<&ProgressBar>) -> Result<()> {
    info!("Phase 14: Automatic OS security updates");

    let script = templates::os_security_updates_script();
    let dir = tempfile::tempdir()?;
    let path = dir.path().join("os_security_updates.sh");
    std::fs::write(&path, script)?;
    // apt may be holding its lock for a few minutes (apt-daily on a fresh
    // boot); the script waits up to 300s per apt call, so allow for that.
    run_command_with_timeout(&format!("bash {}", path.display()), log_window, 900)?;

    info!("Phase 14 completed successfully");
    Ok(())
}

/// Phase 11: Verification
#[instrument]
pub fn phase11_verification(domain: &str, admin_label: &str) -> Result<()> {
    info!("Phase 11: Verification");

    // Step 1: Verify DNS configuration
    info!("Step 1: Verifying DNS configuration...");

    // Get this server's public IP
    let server_ip = match run_command("curl -4 -s ifconfig.me --max-time 10") {
        Ok(ip) => ip.trim().to_string(),
        Err(_) => {
            // Try alternative service
            match run_command("curl -4 -s icanhazip.com --max-time 10") {
                Ok(ip) => ip.trim().to_string(),
                Err(e) => {
                    anyhow::bail!("Failed to determine server's public IP address: {}", e);
                }
            }
        }
    };

    info!("Server public IP: {}", server_ip);

    // Check if dig is available, otherwise use host
    let dns_command = if run_command("which dig").is_ok() {
        format!("dig +short {}.{} A | head -1", admin_label, domain)
    } else {
        format!(
            "host -t A {}.{} | grep 'has address' | awk '{{print $NF}}' | head -1",
            admin_label, domain
        )
    };

    // Resolve DNS for admin subdomain
    match run_command(&dns_command) {
        Ok(resolved_ip) => {
            let resolved_ip = resolved_ip.trim();
            if resolved_ip.is_empty() {
                anyhow::bail!(
                    "DNS verification failed: {admin_label}.{domain} does not resolve to any IP address.\n\
                    Please configure your DNS provider to point:\n\
                    - {admin_label}.{domain} (A record) -> {server_ip}\n\
                    - *.{domain} (A record) -> {server_ip}",
                    admin_label = admin_label,
                    domain = domain,
                    server_ip = server_ip
                );
            } else if resolved_ip != server_ip {
                anyhow::bail!(
                    "DNS verification failed: {admin_label}.{domain} resolves to {resolved_ip} but this server's IP is {server_ip}.\n\
                    Please update your DNS provider to point:\n\
                    - {admin_label}.{domain} (A record) -> {server_ip}\n\
                    - *.{domain} (A record) -> {server_ip}",
                    admin_label = admin_label,
                    domain = domain,
                    resolved_ip = resolved_ip,
                    server_ip = server_ip
                );
            } else {
                info!(
                    "✓ DNS configured correctly: {}.{} -> {}",
                    admin_label, domain, resolved_ip
                );
            }
        }
        Err(e) => {
            anyhow::bail!(
                "DNS verification failed: Unable to resolve {admin_label}.{domain}: {err}\n\
                Please configure your DNS provider to point:\n\
                - {admin_label}.{domain} (A record) -> {server_ip}\n\
                - *.{domain} (A record) -> {server_ip}",
                admin_label = admin_label,
                domain = domain,
                err = e,
                server_ip = server_ip
            );
        }
    }

    // Step 2: Verify API endpoint is responding
    info!("Step 2: Verifying API endpoint is responding...");
    // Verify via loopback: the server publishes 3030 on 127.0.0.1. /login is
    // public (the UI login page) and returns 200 when the server is healthy.
    // DNS/Caddy/TLS are exercised separately (e2e acceptance final curl) —
    // install verification must not depend on ACME issuance timing.
    let _ = domain;
    let api_url = "http://127.0.0.1:3030/login".to_string();
    info!("Testing API endpoint: {}", api_url);

    // Retry with backoff
    let max_retries = 30;
    let mut retries = 0;
    let mut last_error = String::new();

    while retries < max_retries {
        let curl_command = format!("curl -s -o /dev/null -w '%{{http_code}}' {}", api_url);
        match run_command(&curl_command) {
            Ok(output) => {
                let status_code = output.trim();
                if status_code == "200" {
                    info!("✓ API endpoint responding successfully!");
                    info!("Phase 11 completed successfully");
                    return Ok(());
                } else {
                    last_error = format!("HTTP {}", status_code);
                }
            }
            Err(e) => {
                last_error = e.to_string();
            }
        }

        retries += 1;
        if retries < max_retries {
            info!(
                "API not ready yet, retrying... ({}/{})",
                retries, max_retries
            );
            std::thread::sleep(std::time::Duration::from_secs(1));
        }
    }

    anyhow::bail!(
        "Failed to verify API endpoint after {} attempts. Last error: {}",
        max_retries,
        last_error
    );
}
