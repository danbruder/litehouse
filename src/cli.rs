use anyhow::{Context, Result, anyhow};
use clap::{Parser, Subcommand};

use crate::api_client::ApiClient;
use crate::commands::server;
use crate::config::{ClientConfig, ServerConfig};

#[derive(Parser)]
#[command(author, version, about, long_about = None)]
pub struct Cli {
    #[command(subcommand)]
    command: Commands,
}

#[derive(Subcommand)]
enum Commands {
    /// Install litehouse on this server (run as root)
    Install {
        /// Base domain for wildcard routing (e.g., lh.example.com)
        #[arg(long)]
        domain: String,

        /// Skip the final verification step
        #[arg(long)]
        skip_verify: bool,

        /// S3 Access Key ID for backups
        #[arg(long)]
        s3_access_key: Option<String>,

        /// S3 Secret Access Key for backups
        #[arg(long)]
        s3_secret_key: Option<String>,

        /// S3 Bucket name for backups
        #[arg(long)]
        s3_bucket: Option<String>,

        /// S3 Region (default: us-east-1)
        #[arg(long)]
        s3_region: Option<String>,

        /// S3 Endpoint URL (optional, for S3-compatible services)
        #[arg(long)]
        s3_endpoint: Option<String>,

        /// S3 Path Prefix (default: litehouse)
        #[arg(long)]
        s3_path_prefix: Option<String>,

        /// GitHub PAT (read:packages scope) used to pull private ghcr.io
        /// images. Configured on the freshly installed server automatically
        /// if provided.
        #[arg(long)]
        ghcr_token: Option<String>,

        /// Subdomain label for the admin API/UI (default: "admin"). Use a
        /// custom label (e.g. "admin2") to dodge a Let's Encrypt
        /// per-identifier rate limit on the default label.
        #[arg(long)]
        admin_subdomain: Option<String>,
    },

    /// Upgrade litehouse binary and container image (run as root)
    Upgrade {
        /// Specific version to upgrade to (default: latest)
        #[arg(long)]
        version: Option<String>,

        /// Path to a local binary to use instead of downloading
        #[arg(long)]
        from_path: Option<String>,

        /// Exact litehouse-server image tag to run (e.g. `sha-abc1234`),
        /// instead of the tag matching the binary's version. Fails rather
        /// than falling back to `latest`. Used by the "deploy this commit"
        /// path in .github/workflows/release.yml.
        #[arg(long)]
        image_tag: Option<String>,
    },

    /// Check or enable automatic OS security updates (unattended-upgrades)
    /// on this server. Run on the litehouse host; `enable` needs root
    OsUpdates {
        #[command(subcommand)]
        command: OsUpdatesCmd,
    },

    /// Server health & security checklist (firewall, open ports, SSH,
    /// updates, reboot, disk, TLS, backups, apps). Exits 1 if any check
    /// fails. `collect` runs on the host (as root) and is what the
    /// litehouse-host-health timer calls
    ServerHealth {
        #[command(subcommand)]
        command: Option<ServerHealthCmd>,
        /// Print the report as JSON
        #[arg(long)]
        json: bool,
    },

    /// Create a new app: registers it on the server, commits a deploy
    /// workflow to the GitHub repo, and sets the deploy-token secret — a
    /// `git push` to the repo is all that's needed to deploy from then on.
    Create {
        /// Name of the app
        app_name: String,

        /// GitHub repo this app deploys from, "owner/name" form. Inferred
        /// from the `origin` git remote in the current directory if omitted.
        #[arg(long)]
        repo: Option<String>,

        /// Re-link an app that already exists: mints a fresh deploy token
        /// and re-commits the workflow instead of failing with a conflict.
        #[arg(long)]
        rotate_token: bool,

        /// Register the app without GitHub: no repo, workflow or secret.
        /// Deploy it with `lh ship` from its litehouse git repo
        /// (`lh repo clone <app>` or `lh repo remote <app>`).
        #[arg(long, conflicts_with_all = ["repo", "rotate_token"])]
        no_github: bool,

        /// Print a single machine-readable JSON object instead of human
        /// text, and never fall back to interactive GitHub device-flow
        /// login.
        #[arg(long)]
        json: bool,
    },

    /// Delete an app
    Delete {
        /// Name of the app
        app_name: String,
    },

    /// Deploy a container image to an app (pulls, replaces the running
    /// container, and syncs Caddy)
    Deploy {
        /// Name of the app
        app_name: String,

        /// Image reference to deploy, e.g. ghcr.io/org/app:sha-abc123
        #[arg(long)]
        image: String,

        /// Git commit sha this image was built from
        #[arg(long)]
        sha: Option<String>,
    },

    /// List (and optionally wait on) an app's deploy history
    Deploys {
        /// Name of the app
        app_name: String,

        /// Number of deploys to show
        #[arg(long, default_value = "20")]
        limit: u32,

        /// Print raw JSON instead of a table
        #[arg(long)]
        json: bool,

        /// Poll until the deploy settles (newest deploy, or the one for
        /// --sha). Exit 0 succeeded, 1 failed, 2 timed out
        #[arg(long)]
        wait: bool,

        /// With --wait: wait for the deploy of this commit (a sha, or a git
        /// ref such as HEAD) instead of the newest deploy. Use this after a
        /// `git push` — without it, the newest deploy is still the previous
        /// one. Also fails fast if the commit's GitHub Actions build fails.
        #[arg(long, requires = "wait")]
        sha: Option<String>,

        /// Max seconds to wait with --wait before giving up (exit code 2)
        #[arg(long, default_value = "600")]
        timeout: u64,
    },

    /// Deploy a binary to an app
    Env {
        /// Name of the app
        app_name: String,

        /// Environment variable key
        key: String,

        /// Environment variable value
        value: String,

        #[arg(long)]
        delete: bool,
    },

    /// Start an app
    Start {
        /// Name of the app
        app_name: String,
    },

    /// Stop an app
    Stop {
        /// Name of the app
        app_name: String,
    },

    /// Restart an app
    Restart {
        /// Name of the app
        app_name: String,
    },

    /// Show app status
    Status {
        /// Name of the app (optional, shows all apps if not specified)
        app_name: Option<String>,
    },

    /// View app logs
    Logs {
        /// Name of the app
        app_name: String,

        /// Number of lines to show
        #[arg(short, long, default_value = "50")]
        lines: usize,

        /// Follow logs in real time
        #[arg(short, long)]
        follow: bool,
    },

    /// Start the BinaryDrop server
    Serve,

    /// Configuration management
    Config {
        #[command(subcommand)]
        command: Option<ConfigCmd>,
    },

    /// Seed the database for testing
    Seed,

    /// Point this CLI at a server: lh connect https://admin.s.danbruder.com --token <TOKEN>
    Connect {
        /// Base URL of the litehouse server (e.g. https://admin.example.com)
        base_url: String,

        /// Admin token issued by the server. Defaults to $LITEHOUSE_TOKEN
        #[arg(long)]
        token: Option<String>,

        /// Save without checking that the server is reachable and accepts
        /// the token
        #[arg(long)]
        no_verify: bool,
    },

    /// Check DNS configuration for the configured domain
    CheckDns,

    /// Print the guide for AI agents deploying with litehouse (the same text
    /// as docs/agents.md, matching this version of lh)
    AgentGuide,

    /// Preflight for deploying the repo in the current directory: server
    /// connection, GitHub token scopes, GitHub origin, Dockerfile + port.
    /// Exits 1 if anything blocks a deploy
    Doctor {
        /// Also check this app (exists on the server, linked to this repo)
        #[arg(long)]
        app: Option<String>,

        /// Print the report as JSON
        #[arg(long)]
        json: bool,
    },

    /// GitHub authentication used by `lh create` to commit deploy workflows
    /// and set deploy-token secrets.
    Github {
        #[command(subcommand)]
        command: GithubCmd,
    },

    /// Work with the git repo litehouse hosts for each app (clone, add it
    /// as a remote, import history from GitHub)
    Repo {
        #[command(subcommand)]
        command: RepoCmd,
    },

    /// Build the app here, push its source to litehouse, upload the build
    /// and deploy it (reads litehouse.toml at the repo root). No GitHub,
    /// no registry
    Ship {
        app_name: String,
        /// Don't push HEAD to the app's litehouse repo first (it must
        /// already be there)
        #[arg(long)]
        no_push: bool,
        /// Upload only; don't deploy
        #[arg(long)]
        no_deploy: bool,
        /// Use what's already in the [build] out folder
        #[arg(long)]
        skip_build: bool,
        /// Ship even with uncommitted changes (the build won't match the
        /// commit it's recorded under)
        #[arg(long)]
        allow_dirty: bool,
    },

    /// Mint a short-lived token that can only push and ship one app (for a
    /// cloud session or CI: set it as LITEHOUSE_TOKEN there)
    ShipToken {
        app_name: String,
        /// Hours until it expires (1-24, default 8)
        #[arg(long)]
        hours: Option<u64>,
        /// Print JSON
        #[arg(long)]
        json: bool,
    },

    /// Manage backups (run on-demand, check status)
    Backup {
        #[command(subcommand)]
        command: BackupCmd,
    },

    /// Restore all apps from the newest S3 backup (disaster recovery)
    Restore {
        /// Skip the confirmation prompt (for scripts/agents)
        #[arg(long, short = 'y')]
        yes: bool,
    },

    /// Manage custom top-level domains routed to an app (in addition to its
    /// derived `{name}.{server_domain}` host)
    Domain {
        #[command(subcommand)]
        command: DomainCmd,
    },

    /// Manage an app's HTTP health check path, used by Caddy for active
    /// health checks and passive retry during a deploy's stop/start gap
    HealthCheck {
        #[command(subcommand)]
        command: HealthCheckCmd,
    },

    /// Manage the accounts that sign in to the admin dashboard. Every
    /// account is a full admin; the admin token keeps working for the CLI
    Users {
        #[command(subcommand)]
        command: UsersCmd,
    },

    /// Run an MCP (Model Context Protocol) server over stdio so AI agents can
    /// manage litehouse apps. Reuses the client config + admin token.
    Mcp {
        #[command(subcommand)]
        command: McpCmd,
    },
}

#[derive(Subcommand)]
enum ServerHealthCmd {
    /// Collect the host's facts (firewall, listening ports, sshd, apt,
    /// disk, certificates). Read-only. Prints JSON, or writes it atomically
    /// to --write (what the 15-minute systemd timer does)
    Collect {
        #[arg(long)]
        write: Option<String>,
    },
}

#[derive(Subcommand)]
enum OsUpdatesCmd {
    /// Show whether automatic security updates are on, when they next run,
    /// and whether a reboot is pending. Exits 1 if they aren't enabled
    Status {
        /// Print the report as JSON
        #[arg(long)]
        json: bool,
    },
    /// Install and enable unattended-upgrades (idempotent; also applied by
    /// `lh install` and every `lh upgrade`)
    Enable,
}

#[derive(Subcommand)]
enum UsersCmd {
    /// List accounts
    List,
    /// Add an account. Prints a generated password unless --password-stdin
    Add {
        username: String,
        /// Read the password from the first line of stdin instead
        #[arg(long)]
        password_stdin: bool,
    },
    /// Remove an account and sign it out everywhere
    Rm { username: String },
    /// Reset an account's password (signs it out everywhere). Prints a
    /// generated password unless --password-stdin
    Passwd {
        username: String,
        /// Read the password from the first line of stdin instead
        #[arg(long)]
        password_stdin: bool,
    },
}

/// A password for `lh users add/passwd`: from stdin, or generated.
fn new_password(from_stdin: bool) -> Result<(String, bool)> {
    if from_stdin {
        let mut line = String::new();
        std::io::stdin().read_line(&mut line)?;
        let pw = line.trim_end_matches(['\r', '\n']).to_string();
        return Ok((pw, false));
    }
    // 20 characters from an unambiguous alphabet: ~100 bits.
    const ALPHABET: &[u8] = b"abcdefghjkmnpqrstuvwxyz23456789";
    let mut bytes = [0u8; 20];
    rand::fill(&mut bytes);
    let pw = bytes
        .iter()
        .map(|b| ALPHABET[*b as usize % ALPHABET.len()] as char)
        .collect();
    Ok((pw, true))
}

#[derive(Subcommand)]
enum McpCmd {
    /// Start the MCP server on stdio (JSON-RPC 2.0).
    Serve,
}

#[derive(Subcommand)]
enum DomainCmd {
    /// Route a custom domain to an app's existing container
    Add {
        /// Name of the app
        app_name: String,
        /// Domain to route, e.g. familyquotes.app
        domain: String,
    },
    /// Stop routing a custom domain to an app
    Rm {
        /// Name of the app
        app_name: String,
        /// Domain to remove
        domain: String,
    },
    /// List the custom domains configured for an app
    List {
        /// Name of the app
        app_name: String,
    },
}

#[derive(Subcommand)]
enum HealthCheckCmd {
    /// Set (or replace) an app's health check path
    Set {
        /// Name of the app
        app_name: String,
        /// Path Caddy should poll, e.g. /healthz
        path: String,
    },
    /// Clear an app's health check path (reverts to today's plain proxy)
    Unset {
        /// Name of the app
        app_name: String,
    },
    /// Show an app's configured health check path
    Show {
        /// Name of the app
        app_name: String,
    },
}

#[derive(Subcommand)]
enum RepoCmd {
    /// Print the app's clone URL
    Url { app_name: String },
    /// Clone the app's repo (as remote `origin`)
    Clone {
        app_name: String,
        /// Directory to clone into (default: the app name)
        dir: Option<String>,
    },
    /// Point a remote of the git repo in the current directory (default
    /// `origin`, e.g. a GitHub checkout) at the app's repo, with `lh` as
    /// its credential helper
    Remote {
        app_name: String,
        /// Remote name
        #[arg(long, default_value = "origin")]
        name: String,
    },
    /// Copy every branch and tag of an existing repo (e.g. the app's GitHub
    /// repo) into the app's repo on litehouse
    Import {
        app_name: String,
        /// URL or path of the repo to copy from
        #[arg(long)]
        from: String,
    },
    /// Git credential helper (git calls this; not for direct use)
    #[command(hide = true)]
    Credential { op: String },
}

#[derive(Subcommand)]
enum BackupCmd {
    /// Run a full backup now and print the report
    Run,
    /// Show the last backup date and report
    Status {
        /// Print raw JSON instead of a human-readable summary
        #[arg(long)]
        json: bool,
    },
}

#[derive(Subcommand)]
enum GithubCmd {
    /// Run the GitHub device authorization flow and store the resulting
    /// token in the client config for future `lh create` runs.
    Login,
}

#[derive(Subcommand)]
enum ConfigCmd {
    /// Configure S3 backup settings
    S3 {
        #[command(subcommand)]
        command: S3Cmd,
    },

    /// Configure the GitHub token used to pull private ghcr.io images
    Ghcr {
        #[command(subcommand)]
        command: GhcrCmd,
    },

    /// Configure the GitHub token the server uses to set up new apps' repos
    /// from the admin UI and remote MCP (`lh create` uses your own token)
    Github {
        #[command(subcommand)]
        command: GithubTokenCmd,
    },
}

#[derive(Subcommand)]
enum GithubTokenCmd {
    /// Set the token (classic PAT with `repo` + `workflow`, or a fine-grained
    /// token with Contents, Secrets and Workflows read/write)
    Set {
        #[arg(long)]
        token: String,
    },
    /// Show the configured token (redacted), its account and scopes
    Get,
    /// Delete the configured token
    Delete,
}

#[derive(Subcommand)]
enum S3Cmd {
    /// Set S3 backup configuration
    Set {
        /// S3 Access Key ID
        #[arg(long)]
        access_key_id: String,

        /// S3 Secret Access Key
        #[arg(long)]
        secret_access_key: String,

        /// S3 Bucket name
        #[arg(long)]
        bucket: String,

        /// S3 Region (e.g., us-east-1)
        #[arg(long)]
        region: String,

        /// S3 Endpoint URL (optional, for S3-compatible services)
        #[arg(long)]
        endpoint: Option<String>,

        /// S3 Path prefix (optional, defaults to 'litehouse')
        #[arg(long)]
        path_prefix: Option<String>,
    },
    /// Get current S3 backup configuration
    Get,
    /// Delete S3 backup configuration
    Delete,
}

#[derive(Subcommand)]
enum GhcrCmd {
    /// Set the GHCR token (a GitHub PAT with read:packages scope)
    Set {
        /// GitHub personal access token with read:packages scope
        #[arg(long)]
        token: String,
    },
    /// Get current GHCR token configuration (redacted)
    Get,
    /// Delete the configured GHCR token
    Delete,
}

#[tracing::instrument]
pub async fn run() -> Result<()> {
    let cli = Cli::parse();

    match cli.command {
        Commands::Install {
            domain,
            skip_verify,
            s3_access_key,
            s3_secret_key,
            s3_bucket,
            s3_region,
            s3_endpoint,
            s3_path_prefix,
            ghcr_token,
            admin_subdomain,
        } => {
            crate::commands::install::execute(
                &domain,
                skip_verify,
                s3_access_key.as_deref(),
                s3_secret_key.as_deref(),
                s3_bucket.as_deref(),
                s3_region.as_deref(),
                s3_endpoint.as_deref(),
                s3_path_prefix.as_deref(),
                ghcr_token.as_deref(),
                admin_subdomain.as_deref(),
            )
            .await
        }
        Commands::Upgrade {
            version,
            from_path,
            image_tag,
        } => {
            crate::commands::upgrade::execute(
                version.as_deref(),
                from_path.as_deref(),
                image_tag.as_deref(),
            )
            .await
        }
        Commands::Serve => {
            let config = ServerConfig::load()?;
            server::execute(config).await
        }
        Commands::ServerHealth {
            command: Some(ServerHealthCmd::Collect { write }),
            ..
        } => crate::server_health::collect_command(write),
        Commands::OsUpdates { command } => match command {
            OsUpdatesCmd::Status { json } => crate::commands::os_updates::status(json),
            OsUpdatesCmd::Enable => crate::commands::os_updates::enable(),
        },
        Commands::AgentGuide => {
            print!("{}", crate::agent_guide::GUIDE);
            Ok(())
        }
        Commands::Mcp { command } => match command {
            McpCmd::Serve => crate::mcp::serve().await,
        },
        Commands::Connect {
            base_url,
            token,
            no_verify,
        } => {
            let token = token
                .or_else(|| std::env::var(crate::config::TOKEN_ENV_VAR).ok())
                .filter(|t| !t.trim().is_empty())
                .ok_or_else(|| {
                    anyhow::anyhow!(
                        "No admin token: pass --token <TOKEN> or set {}",
                        crate::config::TOKEN_ENV_VAR
                    )
                })?;
            // Preserve any previously stored GitHub token — connecting to a
            // (possibly different) server has no bearing on GitHub auth.
            let mut config = ClientConfig::load().unwrap_or_default();
            config.base_url = crate::config::api_base_url(&base_url);
            config.api_token = Some(token.trim().to_string());

            // Check before saving, so a typo can't silently replace a
            // working config.
            let info = if no_verify {
                None
            } else {
                let info = ApiClient::new(config.clone())
                    .get_server_info()
                    .await
                    .map_err(|e| {
                        anyhow::anyhow!(
                            "Could not verify {}: {:#}\nNothing was saved. Check the URL and \
                             token, or pass --no-verify to save anyway.",
                            config.base_url,
                            e
                        )
                    })?;
                Some(info)
            };
            config.save()?;
            match info {
                Some(info) => println!(
                    "Connected to {} (litehouse {}{})",
                    config.base_url,
                    info.version,
                    info.domain
                        .map(|d| format!(", apps at *.{d}"))
                        .unwrap_or_default()
                ),
                None => println!("Saved {} (not verified)", config.base_url),
            }
            Ok(())
        }
        _ => {
            // For all other commands, load client config (with any
            // LITEHOUSE_URL / LITEHOUSE_TOKEN overrides) and use API client
            let config = ClientConfig::load_effective()?;
            let api_client = ApiClient::new(config.clone());

            match cli.command {
                Commands::Create {
                    app_name,
                    no_github: true,
                    json,
                    ..
                } => run_create_without_github(&api_client, &app_name, json).await,
                Commands::Create {
                    app_name,
                    repo,
                    rotate_token,
                    json,
                    ..
                } => run_create(&api_client, &config, &app_name, repo, rotate_token, json).await,
                Commands::Start { app_name } => {
                    api_client.start_app(&app_name).await?;
                    println!("App '{}' started successfully", app_name);
                    Ok(())
                }
                Commands::Stop { app_name } => {
                    api_client.stop_app(&app_name).await?;
                    println!("App '{}' stopped successfully", app_name);
                    Ok(())
                }
                Commands::Restart { app_name } => {
                    api_client.stop_app(&app_name).await.map_err(|e| {
                        anyhow!("Failed to stop app '{}' during restart: {}", app_name, e)
                    })?;
                    api_client.start_app(&app_name).await.map_err(|e| {
                        anyhow!(
                            "App '{}' was stopped but failed to start during restart: {}",
                            app_name,
                            e
                        )
                    })?;
                    println!("App '{}' restarted", app_name);
                    Ok(())
                }
                Commands::Delete { app_name } => {
                    api_client.delete_app(&app_name).await?;
                    println!("App '{}' deleted successfully", app_name);
                    Ok(())
                }
                Commands::Deploy {
                    app_name,
                    image,
                    sha,
                } => {
                    let result = api_client
                        .deploy_app(&app_name, &image, sha.as_deref())
                        .await?;
                    if result.status == "succeeded" {
                        println!(
                            "App '{}' deployed successfully (deploy {})",
                            app_name, result.deploy_id
                        );
                        Ok(())
                    } else {
                        eprintln!(
                            "Deploy {} failed: {}",
                            result.deploy_id,
                            result.error.as_deref().unwrap_or("unknown error")
                        );
                        std::process::exit(1);
                    }
                }
                Commands::Deploys {
                    app_name,
                    limit,
                    json,
                    wait,
                    sha,
                    timeout,
                } => run_deploys(&api_client, &app_name, limit, json, wait, sha, timeout).await,
                Commands::Env {
                    app_name,
                    key,
                    value,
                    delete,
                } => {
                    api_client.set_env(&app_name, &key, &value, delete).await?;
                    if delete {
                        println!(
                            "Environment variable '{}' deleted for app '{}'",
                            key, app_name
                        );
                    } else {
                        println!("Environment variable '{}' set for app '{}'", key, app_name);
                    }
                    Ok(())
                }
                Commands::Status { app_name } => {
                    let status = api_client.get_status_json(app_name.as_deref()).await?;
                    println!("Status: {}", status);
                    Ok(())
                }
                Commands::Logs {
                    app_name,
                    lines,
                    follow,
                } => {
                    match api_client.get_logs(&app_name, lines, follow).await? {
                        crate::api_client::LogStream::Full(logs) => println!("{}", logs),
                        crate::api_client::LogStream::Lines(mut stream) => {
                            use futures_util::StreamExt;
                            while let Some(line) = stream.next().await {
                                match line {
                                    Ok(l) => print!("{}", l),
                                    Err(e) => eprintln!("Error: {}", e),
                                }
                            }
                        }
                    }
                    Ok(())
                }
                Commands::Config { command } => {
                    match command {
                        Some(ConfigCmd::S3 { command }) => match command {
                            S3Cmd::Set {
                                access_key_id,
                                secret_access_key,
                                bucket,
                                region,
                                endpoint,
                                path_prefix,
                            } => {
                                api_client
                                    .set_s3_config(
                                        &access_key_id,
                                        &secret_access_key,
                                        &bucket,
                                        &region,
                                        endpoint.as_deref(),
                                        path_prefix.as_deref(),
                                    )
                                    .await
                            }
                            S3Cmd::Get => api_client.get_s3_config().await,
                            S3Cmd::Delete => api_client.delete_s3_config().await,
                        },
                        Some(ConfigCmd::Ghcr { command }) => match command {
                            GhcrCmd::Set { token } => api_client.set_ghcr_token(&token).await,
                            GhcrCmd::Get => api_client.get_ghcr_token().await,
                            GhcrCmd::Delete => api_client.delete_ghcr_token().await,
                        },
                        Some(ConfigCmd::Github { command }) => match command {
                            GithubTokenCmd::Set { token } => {
                                api_client.set_github_token(&token).await
                            }
                            GithubTokenCmd::Get => api_client.get_github_token().await,
                            GithubTokenCmd::Delete => api_client.delete_github_token().await,
                        },
                        None => {
                            // Default behavior: show client config
                            let client_config = ClientConfig::load()?;
                            let client_config_path = ClientConfig::get_config_path()?;

                            println!("Client config: {}", client_config_path.display());
                            println!("{}", toml::to_string(&client_config)?);

                            Ok(())
                        }
                    }
                }
                Commands::Seed => {
                    println!("Seeding the database...");
                    crate::db::seed().await;

                    Ok(())
                }
                Commands::CheckDns => crate::commands::check_dns::execute().await,
                Commands::Doctor { app, json } => {
                    crate::commands::doctor::execute(&api_client, &config, app.as_deref(), json)
                        .await
                }
                Commands::Github { command } => match command {
                    GithubCmd::Login => crate::commands::github_login::execute().await,
                },
                Commands::ServerHealth { json, .. } => {
                    let report = api_client.server_health().await?;
                    if json {
                        println!("{}", serde_json::to_string_pretty(&report)?);
                    } else {
                        crate::server_health::print_report(&report);
                    }
                    if report.summary.fail > 0 {
                        std::process::exit(1);
                    }
                    Ok(())
                }
                Commands::Ship {
                    app_name,
                    no_push,
                    no_deploy,
                    skip_build,
                    allow_dirty,
                } => {
                    crate::commands::ship::ship(
                        &config,
                        crate::commands::ship::ShipOptions {
                            app: app_name,
                            no_push,
                            no_deploy,
                            skip_build,
                            allow_dirty,
                        },
                    )
                    .await
                }
                Commands::ShipToken {
                    app_name,
                    hours,
                    json,
                } => {
                    let t = api_client.mint_ship_token(&app_name, hours).await?;
                    if json {
                        println!("{}", serde_json::to_string_pretty(&t)?);
                    } else {
                        let url = t
                            .server_url
                            .clone()
                            .unwrap_or_else(|| crate::commands::repo::server_root(&config));
                        println!("Ship token for '{}' (expires {}):\n", t.app, t.expires_at);
                        println!("export LITEHOUSE_URL={url}");
                        println!("export LITEHOUSE_TOKEN={}", t.token);
                    }
                    Ok(())
                }
                Commands::Repo { command } => {
                    use crate::commands::repo;
                    match command {
                        RepoCmd::Url { app_name } => {
                            println!("{}", repo::repo_url(&config, &app_name));
                            Ok(())
                        }
                        RepoCmd::Clone { app_name, dir } => {
                            repo::clone(&config, &app_name, dir.as_deref())
                        }
                        RepoCmd::Remote { app_name, name } => {
                            repo::add_remote(&config, &app_name, &name)
                        }
                        RepoCmd::Import { app_name, from } => {
                            repo::import(&config, &app_name, &from)
                        }
                        RepoCmd::Credential { op } => repo::credential(&config, &op),
                    }
                }
                Commands::Backup { command } => match command {
                    BackupCmd::Run => {
                        let report = api_client.run_backup().await?;
                        print_backup_report(&report);
                        if !report.failed.is_empty() {
                            std::process::exit(1);
                        }
                        Ok(())
                    }
                    BackupCmd::Status { json } => {
                        let status = api_client.backup_status().await?;
                        if json {
                            println!(
                                "{}",
                                serde_json::to_string_pretty(&serde_json::json!({
                                    "last_backup_date": status.last_backup_date,
                                    "last_backup_report": status.last_backup_report,
                                }))?
                            );
                        } else {
                            match &status.last_backup_date {
                                Some(d) => println!("Last backup date: {}", d),
                                None => println!("No backup has run yet"),
                            }
                            match &status.last_backup_report {
                                Some(report) => print_backup_report(report),
                                None => println!("No backup report available"),
                            }
                        }
                        Ok(())
                    }
                },
                Commands::Restore { yes } => {
                    if !yes {
                        eprint!(
                            "Restoring stops and recreates app containers from the newest S3 backup — continue? [y/N] "
                        );
                        use std::io::Write;
                        std::io::stderr().flush().ok();
                        let mut answer = String::new();
                        std::io::stdin()
                            .read_line(&mut answer)
                            .context("reading confirmation")?;
                        if !matches!(answer.trim().to_lowercase().as_str(), "y" | "yes") {
                            eprintln!("Aborted. Re-run with --yes to skip this prompt.");
                            std::process::exit(1);
                        }
                    }
                    let report = api_client.restore().await?;
                    println!("Restored {} app(s):", report.restored.len());
                    for name in &report.restored {
                        println!("  - {}", name);
                    }
                    if !report.skipped.is_empty() {
                        println!("Skipped {} app(s):", report.skipped.len());
                        for (name, reason) in &report.skipped {
                            println!("  - {}: {}", name, reason);
                        }
                    }
                    Ok(())
                }
                Commands::Users { command } => match command {
                    UsersCmd::List => {
                        let users = api_client.list_users().await?;
                        if users.is_empty() {
                            println!(
                                "No accounts yet. Open the dashboard's /login to create the first one."
                            );
                        }
                        for u in users {
                            println!(
                                "{:<24} last sign-in: {}",
                                u["username"].as_str().unwrap_or("?"),
                                u["last_login_at"].as_str().unwrap_or("never")
                            );
                        }
                        Ok(())
                    }
                    UsersCmd::Add {
                        username,
                        password_stdin,
                    } => {
                        let (password, generated) = new_password(password_stdin)?;
                        let user = api_client.create_user(&username, &password).await?;
                        let name = user["username"].as_str().unwrap_or(&username).to_string();
                        println!("Added '{name}'.");
                        if generated {
                            println!("Password: {password}");
                        }
                        Ok(())
                    }
                    UsersCmd::Rm { username } => {
                        api_client.delete_user(&username).await?;
                        println!("Removed '{username}'.");
                        Ok(())
                    }
                    UsersCmd::Passwd {
                        username,
                        password_stdin,
                    } => {
                        let (password, generated) = new_password(password_stdin)?;
                        api_client.set_user_password(&username, &password).await?;
                        println!(
                            "Password for '{username}' changed; their sessions were signed out."
                        );
                        if generated {
                            println!("Password: {password}");
                        }
                        Ok(())
                    }
                },
                Commands::Domain { command } => match command {
                    DomainCmd::Add { app_name, domain } => {
                        if !crate::models::is_valid_domain(&domain) {
                            return Err(anyhow!(
                                "Invalid domain '{}': domains must be lowercase, contain a '.', \
                                 and have no scheme, path, or spaces.",
                                domain
                            ));
                        }
                        api_client.add_domain(&app_name, &domain).await?;
                        println!("Domain '{}' routed to app '{}'.", domain, app_name);
                        println!(
                            "Create an A record: {} -> <server IP>; if on Cloudflare, set it \
                             DNS-only (grey cloud) so Let's Encrypt HTTP-01 validation succeeds.",
                            domain
                        );
                        Ok(())
                    }
                    DomainCmd::Rm { app_name, domain } => {
                        api_client.remove_domain(&app_name, &domain).await?;
                        println!("Domain '{}' removed from app '{}'.", domain, app_name);
                        Ok(())
                    }
                    DomainCmd::List { app_name } => {
                        let domains = api_client.list_domains(&app_name).await?;
                        if domains.is_empty() {
                            println!("No custom domains configured for app '{}'.", app_name);
                        } else {
                            for d in domains {
                                println!("{}", d);
                            }
                        }
                        Ok(())
                    }
                },
                Commands::HealthCheck { command } => match command {
                    HealthCheckCmd::Set { app_name, path } => {
                        if !crate::models::is_valid_health_check_path(&path) {
                            return Err(anyhow!(
                                "Invalid health check path '{}': paths must start with '/' and \
                                 have no scheme, host, or spaces.",
                                path
                            ));
                        }
                        api_client.set_health_check(&app_name, &path).await?;
                        println!("Health check path '{}' set on app '{}'.", path, app_name);
                        Ok(())
                    }
                    HealthCheckCmd::Unset { app_name } => {
                        api_client.unset_health_check(&app_name).await?;
                        println!("Health check path cleared on app '{}'.", app_name);
                        Ok(())
                    }
                    HealthCheckCmd::Show { app_name } => {
                        match api_client.get_health_check(&app_name).await? {
                            Some(path) => println!("{}", path),
                            None => println!("No health check configured for app '{}'.", app_name),
                        }
                        Ok(())
                    }
                },
                Commands::Install { .. }
                | Commands::Upgrade { .. }
                | Commands::Serve
                | Commands::Connect { .. }
                | Commands::AgentGuide
                | Commands::OsUpdates { .. }
                | Commands::Mcp { .. } => {
                    unreachable!("Already handled above")
                }
            }
        }
    }
}

/// Print a `backup::BackupReport` in a human-readable form for `lh backup
/// run` / `lh backup status`.
fn print_backup_report(report: &crate::backup::BackupReport) {
    println!("Backup ran at: {}", report.ran_at);
    println!(
        "Succeeded ({}): {}",
        report.succeeded.len(),
        report.succeeded.join(", ")
    );
    if report.failed.is_empty() {
        println!("Failed: none");
    } else {
        println!("Failed ({}):", report.failed.len());
        for (name, err) in &report.failed {
            println!("  - {}: {}", name, err);
        }
    }
}

/// `lh deploys <app> [--wait [--sha <ref>]]`: print deploy history, or
/// block until the deploy settles (see `crate::deploy_wait`). Exits 0 on
/// success, 1 (with the failure reason on stderr) on a failed deploy or a
/// failed GitHub Actions build, 2 on timeout. With `--json`, stdout carries
/// only the JSON deploy list; the final status goes to stderr.
async fn run_deploys(
    api_client: &ApiClient,
    app_name: &str,
    limit: u32,
    json: bool,
    wait: bool,
    sha: Option<String>,
    timeout_secs: u64,
) -> Result<()> {
    if !wait {
        let deploys = api_client.list_deploys(app_name, limit).await?;
        print_deploys(&deploys, json)?;
        return Ok(());
    }

    let sha = sha
        .as_deref()
        .map(crate::deploy_wait::resolve_sha)
        .transpose()?;
    let build = match &sha {
        Some(_) => crate::deploy_wait::BuildWatch::discover(api_client, app_name).await,
        None => None,
    };
    let (outcome, deploys) = crate::deploy_wait::wait(
        api_client,
        app_name,
        sha.as_deref(),
        limit,
        timeout_secs,
        build.as_ref(),
    )
    .await?;

    print_deploys(&deploys, json)?;
    let message = outcome.message(app_name, sha.as_deref(), timeout_secs);
    match outcome.exit_code() {
        0 if json => eprintln!("{message}"),
        0 => println!("{message}"),
        code => {
            eprintln!("{message}");
            std::process::exit(code);
        }
    }
    Ok(())
}

fn print_deploys(deploys: &[crate::api_client::DeployListItem], json: bool) -> Result<()> {
    if json {
        println!(
            "{}",
            serde_json::to_string_pretty(
                &deploys
                    .iter()
                    .map(|d| {
                        serde_json::json!({
                            "id": d.id,
                            "status": d.status,
                            "image": d.image,
                            "git_sha": d.git_sha,
                            "error": d.error,
                            "created_at": d.created_at,
                            "updated_at": d.updated_at,
                        })
                    })
                    .collect::<Vec<_>>()
            )?
        );
    } else {
        println!(
            "{:<10} {:<12} {:<12} {:<40} CREATED",
            "ID", "STATUS", "SHA", "IMAGE"
        );
        for d in deploys {
            let short_id = d.id.chars().take(8).collect::<String>();
            let short_sha = d
                .git_sha
                .as_deref()
                .map(|s| s.chars().take(10).collect::<String>())
                .unwrap_or_else(|| "-".to_string());
            println!(
                "{:<10} {:<12} {:<12} {:<40} {}",
                short_id, d.status, short_sha, d.image, d.created_at
            );
        }
    }
    Ok(())
}

/// `lh create <app> [--repo owner/name] [--rotate-token] [--json]`: the
/// signature litehouse v2 UX — register the app on the server, commit a
/// deploy workflow to the GitHub repo, and set the deploy-token secret, so
/// that `git push` is the entire deploy story from then on.
/// `lh create <app> --no-github`: just the server half. The deploy token
/// the server returns isn't shown; `lh ship` uses the admin token or a ship
/// token instead.
async fn run_create_without_github(
    api_client: &ApiClient,
    app_name: &str,
    json: bool,
) -> Result<()> {
    let created = api_client.create_app(app_name, None, false).await?;
    if json {
        println!(
            "{}",
            serde_json::to_string(&serde_json::json!({
                "name": created.name,
                "url": created.url,
                "repo": null,
            }))?
        );
    } else {
        println!("App '{}' created", created.name);
        println!("  URL: {}", created.url);
        println!("Next: `lh repo remote {app_name}` in your repo (or `lh repo clone {app_name}`),");
        println!("add litehouse.toml, then `lh ship {app_name}`.");
    }
    Ok(())
}

async fn run_create(
    api_client: &ApiClient,
    config: &ClientConfig,
    app_name: &str,
    repo: Option<String>,
    rotate_token: bool,
    json: bool,
) -> Result<()> {
    // --json implies non-interactive: never block on a device-flow prompt
    // when the caller is a script/agent expecting a single JSON line.
    let allow_interactive = !json;

    match crate::provision::provision_app(
        api_client,
        config,
        app_name,
        repo,
        rotate_token,
        allow_interactive,
    )
    .await
    {
        Ok(outcome) => {
            if json {
                println!(
                    "{}",
                    serde_json::to_string(&serde_json::json!({
                        "name": outcome.name,
                        "url": outcome.url,
                        "repo": outcome.repo,
                        "workflow_committed": outcome.workflow_committed,
                    }))?
                );
            } else {
                println!("App '{}' created", outcome.name);
                println!("  URL:  {}", outcome.url);
                println!("  Repo: {}", outcome.repo);
                println!("git push to deploy.");
            }
            Ok(())
        }
        Err(e) => {
            eprintln!("{:#}", e);
            std::process::exit(1);
        }
    }
}
