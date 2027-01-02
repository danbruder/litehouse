# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

## Project Overview

**litehouse** is a self-hosted, single-server platform for SQLite apps, similar to Vercel but self-hosted: `lh create` once, `git push` to deploy forever. The server never builds anything — GitHub Actions builds images and pushes them to GHCR, a per-app deploy hook on the server pulls and runs them, and a built-in daily job backs up app data to S3.

The system consists of:
- **CLI client** (`lh`) - Local tool for managing apps (create, deploy, start, stop, logs, backup, restore, etc.)
- **litehouse-server container** - HTTP server with admin API + deploy hook + server-rendered admin UI, runs as a Docker container (NOT a systemd service)
- **Caddy container** - Reverse proxy with automatic HTTPS and subdomain routing
- **App containers** - User applications, each in their own container, images pulled from GHCR
- **Docker integration** - Container orchestration via Bollard (Docker API client)
- **SQLite database** - App state, deploy history, and environment variables
- **GitHub Actions** - Builds each app's image and pushes it to `ghcr.io/{owner}/{app}`, then calls the server's deploy hook
- **S3** - Daily backup destination (app data + the server's own state DB)

**IMPORTANT DEPLOYMENT DETAILS:**
- The litehouse server itself runs as a Docker container named `litehouse-server`
- Check server status: `docker ps | grep litehouse-server` (NOT `systemctl status litehouse`)
- Restart server: Handled by container restart policy or `docker restart litehouse-server`
- Server binary at `/usr/local/bin/lh` is only used for CLI operations and install/upgrade tasks
- After installation, the `lh serve` command runs inside the `litehouse-server` container

## Build & Development Commands

```bash
# Build the project
cargo build

# Run the server (starts HTTP API and reverse proxy)
cargo run -- serve

# Run tests (includes comprehensive Docker integration tests)
cargo test

# CI (.github/workflows/ci.yml) runs on PRs: clippy with -D warnings,
# cargo test, elm-test, and a check that src/ui/app.js matches a fresh
# scripts/build-frontend.sh.
# Keep clippy clean.

# Security maintenance (see .github/): Dependabot opens ONE grouped PR per
# ecosystem per month (cargo, Docker, Actions), plus one
# grouped security PR per ecosystem when an advisory lands; security.yml runs
# cargo-audit on lockfile PRs and weekly (Wed), plus a Trivy
# scan of the deployed images; scheduled-rebuild.yml redeploys main on Tuesday
# unless a merge already did in the last 6 days. CI checks PRs only and a
# "changes" job skips the Rust or frontend job when a PR doesn't touch it;
# on main, ci.yml's warm-cache job only saves the dependency cache PRs restore
# (PRs can't read each other's caches, so without it every PR builds cold).
# release.yml builds only linux/x86_64 (the droplet's platform), tags included,
# binary + image in one job. Keep CI minutes in mind
# when adding workflows. Accepted advisories live in .cargo/audit.toml,
# each with a reason. `lh upgrade` re-pulls caddy:latest + helper images and
# the server recreates Caddy when its image changed. When bumping alpine,
# move Dockerfile, volume::UTILITY_IMAGE, install templates, and ci.yml together.

# Run specific test
cargo test test_run_function_happy_path

# Build for production (Linux musl target; use aarch64-* for an ARM server)
TARGET_CC=x86_64-linux-musl-gcc cargo build --release --target x86_64-unknown-linux-musl

# Merging to main deploys that commit to the server automatically.
# Deploy another branch without tagging a release
# (builds in Actions, pushes ghcr.io/danbruder/litehouse:sha-<short>, runs
# `lh upgrade --from-path ... --image-tag sha-<short>` on the server via the
# CI key's forced command, scripts/litehouse-ci-deploy.sh)
gh workflow run release.yml --ref <branch>

# Deploy a locally built binary (note: the container still runs the GHCR
# image for Cargo.toml's version unless you pass --image-tag)
./dev-deploy.sh
```

### Fast edit-compile loop (agents especially)

A clean dev build is ~1.5 min on 4 cores; after that, rebuilds are a few seconds. Keep it that way:

- **Type-check with `cargo check`** (or `cargo clippy --all-targets -- -D warnings`, what CI runs) while iterating. It skips codegen and linking. Use `cargo build`/`cargo test` once the code compiles.
- **Run only the tests you touched**: `cargo test <name_substring>`, or `cargo test --lib <module>::` for one module. The whole suite runs in seconds once built, so compile time is what matters, not test runtime. [cargo-nextest](https://nexte.st) (`cargo nextest run <filter>`) works with this suite and gives the same results with clearer failure output, but it's optional and CI uses `cargo test`.
- `cargo check`, `cargo build` and `cargo test` keep separate artifacts, so the *first* switch between them costs a partial rebuild of the workspace crate (deps are shared between build and test). Pick one per loop.
- `[profile.dev]` in `Cargo.toml` uses line-table debug info (file:line backtraces, no full debuginfo) and none for dependencies. Optimizing dependencies in dev was measured and rejected: it doubled clean builds for no gain, since the tests are I/O-bound (Docker).
- **Don't add dev-dependencies that turn on extra features of shared crates** (e.g. `tokio-test` enables `tokio/test-util`): `cargo test` then rebuilds tokio and everything above it, separately from `cargo build`.
- When adding a dependency, start from `default-features = false` for big crates and enable only what's used. The S3 SDK deliberately has no default HTTPS client: `backup::s3_client` plugs in rustls-on-ring, so nothing compiles `aws-lc-sys` (C + cmake). Keep `cargo tree -i aws-lc-sys` empty.
- The linker is already `rust-lld` on x86_64 Linux (rustc's default since 1.90). mold may shave a little more off each link if you have it installed (`RUSTFLAGS="-C link-arg=-fuse-ld=mold"`); it isn't configured in the repo so nothing depends on it.
- One crate (lib + `lh` bin) is deliberate: an incremental rebuild after editing a single module is ~4s, so splitting CLI and server into separate crates would add structure without a meaningful speedup.

## Architecture Overview

### Current State (v2 shipped)

The v2 refactor (external builds via GHCR, push-to-deploy, daily S3 backups, single admin token, server-rendered admin UI, disaster recovery) is **complete**. See VISION.md for the roadmap and `docs/superpowers/specs/2026-07-03-litehouse-v2-design.md` for the original design doc.

**v2 highlights:**
- `lh create <app> --repo owner/name` registers the app, mints a deploy token, commits a GitHub Actions workflow, and sets the deploy-token secret — `git push` deploys from then on
- GitHub Actions builds the image, pushes to `ghcr.io/{owner}/{app}`, then POSTs the server's deploy hook (`POST /api/hooks/deploy`, per-app bearer token)
- Server pulls the image, recreates the container, syncs Caddy — previous container stays up until the new one is healthy
- `lh deploys <app> --wait` blocks until the in-flight deploy succeeds or fails (exit 0/1/2) — the CI/agent verification primitive
- Admin token (sha256 hash stored server-side) for machines: `lh connect <url> --token <TOKEN>`, the CLI, local MCP, and break-glass sign-in. People use accounts (below)
- Accounts (`src/accounts.rs`, migration `20261206_accounts.sql`): username + argon2id password, every account a full admin (no roles/orgs). Signing in at `/login` sets an HttpOnly `litehouse_session` cookie (random token, sha256 stored in `user_session`, 30 days sliding). While no account exists, `/login` shows a setup form that needs the admin token (`POST /setup`, only succeeds while the `user` table is empty) — that's the upgrade path, nobody is locked out. The old `litehouse_token` admin-token cookie still works. `auth::resolve_principal` is the one place that decides who a request is (`accounts::Principal::{Admin, User}`, added as a request extension). API: `GET /api/me`, `GET/POST /api/users`, `DELETE /api/users/:id`, `POST /api/users/:id/password` (`:id` also takes a username; own password needs `current_password`; changing a password signs out that user's other sessions; you can't delete yourself). CLI: `lh users list|add|rm|passwd` (generates a password unless `--password-stdin`). Failed sign-ins are throttled in memory (10 per 15 min per username and per IP). MCP OAuth consent accepts the browser session, a username+password, or the admin token; grants record `user_id` and deleting that user revokes them. CI deploy hooks (per-app tokens) and storage tokens are unaffected
- Daily backups (VACUUM INTO snapshots, tar.gz to S3, 14-day retention); `lh backup run` / `lh backup status --json`
- Incremental blob backup: apps get `LITEHOUSE_BLOB_PATH=/data/blobs` and anything written there is backed up to its own S3 prefix (`blobs/{app_name}/...`, NOT nested under `apps/{app_name}/`) on an upload-once basis — unchanged files are never re-uploaded. Restored automatically as part of `lh restore --yes`. See `docs/superpowers/specs/2026-07-14-blob-backup-design.md`.
- App object storage: apps get `LITEHOUSE_STORAGE_URL` (`http://litehouse-server:3030/api/storage`) and a per-app `LITEHOUSE_STORAGE_TOKEN` (`lhs_{app_id}_{hmac}`, HMAC of the app id under a lazily-created `system_config.app_storage_secret`), and can PUT/GET/DELETE/list objects or get presigned URLs in litehouse's S3 bucket under `storage/{app_name}/` — never under the backup roots (`apps/`, `blobs/`, `litehouse/`), so apps can't touch backups and retention pruning never sees app objects. The server signs every request; apps never see S3 credentials. Not backed up or restored (S3 is the copy). See `src/storage.rs` and `docs/superpowers/specs/2026-10-11-app-object-storage-design.md`.
- Git hosting (`src/git_host.rs`, phase one of moving builds off GitHub): every app has a bare repo at `{data_dir}/git/<app>.git` (the `litehouse_data` volume), served over git smart HTTP at `/git/<app>.git` on the admin host (the server runs `git upload-pack`/`receive-pack --stateless-rpc` itself; protocol v0 and v2; gzip request bodies). Auth is HTTP Basic with the token as password: the admin token, the loopback token, or the app's own deploy token; no anonymous reads. A push deploys nothing; ~30s later it uploads `git/<app>/latest.bundle` to S3 (`backup::schedule_repo_backup`), and the nightly run also writes `git/<app>/daily/<date>.bundle` (14 kept). Both skip when the repo's refs haven't changed since the last upload (fingerprint files `litehouse-backup-*` inside the bare repo). `lh restore --yes` rebuilds missing repos from `latest.bundle`. Deleting an app removes its local repo; its S3 bundles stay. CLI: `lh repo url|clone|remote|import` (`src/commands/repo.rs`); `lh` is git's credential helper for the server's URL (`lh repo credential`, hidden), so tokens never land in URLs or `.git/config`
- Artifacts (`src/artifacts.rs`): `PUT /api/apps/<app>/artifacts/<sha>[?deploy=true]` (bearer: admin token or the app's deploy token; optional `X-Artifact-Sha256`) takes a `.tar.gz` whose entries are all under `app/`, for a commit already in the app's litehouse repo. That commit's `litehouse.toml` `[run]` table (`command = ["/app/x", ...]`, `port`, optional `base`, default `gcr.io/distroless/cc-debian12`, optional `user`, set to a migrated app's old Dockerfile `USER` so `/data` stays writable and image rollback works, optional `udp_ports`, the same as a Dockerfile's `EXPOSE <port>/udp`) says how to run it; `[build]` is for the client. Deploying image `litehouse-artifact/<app>:<sha>` makes the image locally (container from the base image, tarball copied in at `/`, `commit`), then the normal deploy engine takes over: no `docker build`, no registry. `artifacts::ensure_image` is the one place that pulls-or-materializes (deploy and restore use it). Tarballs + `<sha>.json` metadata live in `{data_dir}/artifacts/<app>/` (3 kept) and S3 `artifacts/<app>/` (10 kept), plus the deployed one; a missing local artifact is fetched from S3, so rollback (`lh deploy <app> --image litehouse-artifact/<app>:<sha>`) and restore never rebuild. `GET /api/apps/<app>/artifacts` lists local ones
- Shipping without GitHub (`lh ship`, `src/commands/ship.rs`): from the app's repo root, pushes HEAD to its litehouse repo, runs `litehouse.toml` `[build] command` (`sh -c`, env `LITEHOUSE_SHA`, `LITEHOUSE_OUT`), packs `[build] out` (default `dist`) as `app/`, uploads with `?deploy=true`, and reports the deploy. Refuses a dirty tree unless `--allow-dirty`; warns when the program is dynamically linked on the default base or unstripped. Ship tokens (`src/ship_token.rs`, `lhship_<app>_<expiry>_<hmac>` under the storage secret, 8h default, 24h max, not revocable early) can only clone/push that app's repo and upload/deploy its artifacts; minted by admin via `POST /api/apps/<app>/ship-token`, `lh ship-token <app>`, or the MCP `ship_access` tool (which also returns setup commands; `create: true` registers a new app first). `lh create <app> --no-github` registers an app with no repo. `docs/agents.md` "Ship without GitHub" has the agent flow and the migration steps. The server serves its own `lh` at `/cli/lh` and `/install-cli.sh` (public), so a session needs nothing from GitHub. `tests/ship_e2e.rs` drives the real `lh ship` binary against the in-process API + git routes and Docker
- Ship guards (docs/agents.md "Checks, main and rollback"): `litehouse.toml` `[check] command` runs in `lh ship` before push/build (no skip flag); the upload sends `x-litehouse-checks: passed|none` and the server refuses a deploying upload without `passed` when the commit has a `[check]`. A `pre-receive` hook (`git_host::MAIN_GUARD_HOOK`, rewritten into every repo on each request) refuses pushes that move or delete the default branch once it exists; `lh ship` pushes to `refs/litehouse/ships/<sha>` and `api::put_artifact` (under the app lock) refuses a commit that doesn't contain main (409) and fast-forwards main with `git_host::advance_main` after the deploy succeeds. `health_gate` (every deploy, GitHub ones too): the new container must stay up and accept TCP on its port (or answer 2xx/3xx on `health_check_path`) within 60s (`LITEHOUSE_HEALTH_TIMEOUT_SECS`; `LITEHOUSE_HEALTH_CHECK=off` skips), else `deploy::do_deploy` restarts the previous image and the deploy fails
- Nightly app restart: every running app is restarted once a night at 3am US Eastern time (best-effort maintenance, not a redeploy — same image, just a fresh container). An app can opt out via `lh env <app> LITEHOUSE_SKIP_NIGHTLY_RESTART true`. Apps mid-deploy or otherwise locked are skipped for that night rather than delayed. See `docs/superpowers/specs/2026-07-15-nightly-app-restart-design.md`.
- Automatic OS security updates: `lh install` and every `lh upgrade` enable unattended-upgrades on the host (distro security origins only, daily at 02:00 US Eastern, no auto-reboot — the existing weekly Sunday 3am Eastern reboot timer activates kernel patches). `lh os-updates status [--json]` checks it on the host (exit 1 if off); `lh os-updates enable` (root) turns it on. See `docs/superpowers/specs/2026-11-21-os-security-updates-design.md`.
- Raw ports: EXPOSEd UDP ports (for artifacts, `[run] udp_ports`) are published 1:1 on the host automatically; TCP ports only when listed in the app's `LITEHOUSE_PUBLISH_TCP_PORTS` env var (`docker::PUBLISH_TCP_ENV_VAR`, comma-separated). `app_env::set_env` refuses reserved ports and ones another app claims. Used by `piper-media` (LiveKit) for WebRTC media on networks that block UDP.
- Server health & security page: the admin UI's Health tab (`/health`), `GET /api/server/health`, `lh server-health [--json]` (exit 1 if any check fails) and the MCP `server_health` tool show one checklist (firewall, exposed ports, published container ports, Caddy admin API exposure, SSH password/root login, fail2ban, unattended-upgrades, pending security updates, reboot pending, disk, memory, clock sync, TLS cert expiry, backups, apps). The server container can't see the host, so host facts come from `lh server-health collect --write /opt/litehouse/health/host.json`, run as root every 15 minutes by `litehouse-host-health.timer` (installed by `lh install` and every `lh upgrade`, after the host binary); that dir is bind-mounted read-only into litehouse-server. Probes are read-only. Host facts are raw observations and `server_health::evaluate` (pure, unit-tested) owns the thresholds, so tuning a check only needs a server upgrade. Until the first report lands, host checks show "not checked". See `src/server_health.rs`.
- Reboot from the web: the Health page's Reboot section (two taps) calls `POST /api/server/reboot` (`src/reboot.rs`). The server can't reach the host directly, so it starts a privileged `alpine` helper (`litehouse-reboot`, host PID namespace, auto-removed) that sleeps 3s and runs the host's `systemctl reboot` via `nsenter -t 1` (chroot `/proc/1/root` fallback). Needs nothing on the host. Refused with 409 while any app holds its deploy/restart lock, and with 400 on a local dev server.
- Disaster recovery: `lh install --domain ...` on a fresh node → `lh connect` → `lh restore --yes` rebuilds state, apps, and volumes from GHCR + S3
- Admin UI served from the same binary, cookie-authenticated (account session or admin token). It is an Elm app (`frontend/`): the dashboard (`/`), app page (`/apps/:name`, tabbed), deploy detail, `/backups`, `/health` and `/settings` (incl. accounts). `scripts/build-frontend.sh` compiles it to `src/ui/app.js` (committed, embedded with `include_str!`, gzipped on the fly); the stylesheet is hand-written `src/ui/app.css`. Only `/login` and OAuth consent are server-rendered Askama HTML (`templates/`). Read `frontend/README.md` before touching the UI or the SPA-only API endpoints (`/api/apps/summary`, `/api/apps/:name/summary`, `/api/apps/:name/metrics`, `/api/apps/:name/restart`, `/api/apps/:name/backups`, `/api/apps/:name/rollback`, `/api/backups/catalog`, `/api/metrics/server`, `/api/server/info`, `/api/server/health`, `/api/me`, `/api/users`). **Changing anything under `frontend/src` requires `scripts/build-frontend.sh` and committing `src/ui/app.js`**: cargo never runs Elm. Changing a JSON response the UI reads means updating its decoder in `frontend/src/Api.elm`.
- Release artifacts are **linux/x86_64 only** (the DigitalOcean droplet's platform; arm64 and macOS builds were dropped on 2026-11-21 to save CI time — `install-cli.sh` points other platforms at `cargo install --git`, and `lh upgrade` on another arch needs `--from-path`). The code still handles aarch64 servers if a release build is added back. Historically the release workflow built a static musl binary per arch on native runners (`ubuntu-latest` / `ubuntu-24.04-arm` — ring's C/assembly makes cross-compiling to musl painful) and pushes a multi-arch `litehouse-server` image (the Dockerfile picks `${TARGETARCH}/lh`). `GET /api/server/info` reports the Docker host `platform`; `lh create` renders the app's deploy workflow for it (arm64 builds under QEMU on GitHub's amd64 runners). The deploy engine rejects a pulled image whose architecture doesn't match the host *before* replacing the running container. Moving an app to a server of a different arch: re-run `lh create <app> --rotate-token` to regenerate its workflow, then push.
- `e2e/acceptance.sh` and `e2e/dr-drill.sh` automate the full push-to-deploy and disaster-recovery flows against a real droplet; `examples/hello` is the reference app used by both

### Key Components

#### 1. Client-Server Model

The CLI (`src/cli.rs`) sends HTTP requests to the server API (`src/api.rs`) via `ApiClient` (`src/api_client.rs`). The server runs on a configurable host/port (default: localhost:3030).

**Client config:** `~/.config/litehouse/client-config.toml`
```toml
base_url = "http://admin.localhost"
```

#### 2. Database Schema

SQLite database with tables:
- `app` - Core app records (id, name, state, port, repo, image, exposed_port, deploy_token_hash)
- `deploy` - Deploy history (app_id, image, git_sha, status, error, timestamps)
- `env_var` - Environment variables per app
- `system_config` - Server-wide settings (S3 credentials, GHCR read token, admin token hash)

See `migrations/20250403_initial.sql` for the original schema and `migrations/20260703_v2_simplify.sql` for the v2 rebuild (drops `build`, `remote`, `state_change`, and all multi-user auth tables; adds `deploy` and the new `app` columns).

#### 3. Container Management (Docker)

**Module:** `src/docker.rs`

Uses Bollard to communicate with Docker via Unix socket. Key functions:
- `build(directory, tag)` - Builds Docker image from Dockerfile using `docker build` CLI
- `run(name, image_tag)` - Creates and starts a container (idempotent, skips if already running)
- `stop(app)` - Stops a running container
- `logs_stream(app_name, lines, follow)` - Streams container logs
- `connect()` - Establishes Docker API connection via `resolve_docker_socket_path()`

**Socket resolution:** Checks `DOCKER_HOST` (stripping a leading `unix://` if present), then falls back to `/var/run/docker.sock` regardless of whether that path actually exists (see `resolve_docker_socket_path()` in `src/docker.rs`).

**Naming convention:** Container name = `{app-name}-container`

#### 4. Reverse Proxy (Caddy)

**Module:** `src/caddy.rs`

Manages a Caddy container for reverse proxying to app containers:
- `start(docker, config)` - Ensures Caddy container is running with correct ports
- `sync_configuration(docker, db_pool)` - Rebuilds Caddy config from database apps and sends to Caddy API

**Configuration generation:**
- Local dev: Routes `{app-name}.localhost` on ports 9090/9443
- Production: Routes `{app-name}.s.danbruder.com` on ports 80/443
- Updates sent to Caddy's admin API over a unix socket (`/run/caddy-admin/admin.sock` in the `caddy_admin` volume, mounted only into caddy-container and litehouse-server, so apps on `litehouse-network` can't reach it). Without that mount (dev on the host) it falls back to TCP 2019 / `CADDY_API_URL`

**Environment detection:** Checks `LITEHOUSE_LOCAL_DEV`, `RUST_LOG`, or `debug_assertions` to determine local vs production mode.

#### 5. Deploy Engine (no server-side builds)

**Module:** `src/deploy.rs` — the single code path behind both the public GitHub deploy hook (`POST /api/hooks/deploy`) and an admin-triggered redeploy.

The server never runs `docker build`. Images are built by GitHub Actions (workflow committed by `lh create`) and pushed to `ghcr.io/{owner}/{app}`. Flow:
1. Workflow calls the deploy hook with `{image, sha}` and a per-app bearer token
2. `deploy::verify_deploy_token` checks the token against `app.deploy_token_hash` (sha256, constant-time compare)
3. `deploy::deploy_app` pulls the image, recreates the container, syncs Caddy, and records the outcome in the `deploy` table
4. The previous container keeps running until the new image pulls successfully — a failed pull leaves the old deploy untouched

**GitHub integration:** `src/github/` — device-flow OAuth (client-side only). The server talks to the GitHub API only for `POST /api/apps/launch` (remote MCP `create_app`), with the admin-configured `lh config github` token used by `lh create` to commit `.github/workflows/litehouse-deploy.yml` and set the `LITEHOUSE_DEPLOY_TOKEN` repo secret. `src/workflow.rs` renders the workflow template.

#### 6. Command Structure

Commands in `src/commands/` follow a pattern:
```rust
pub async fn execute(pool: &Pool<Sqlite>, ...) -> Result<()>
```

Each command module corresponds to a CLI subcommand:
- `create.rs` - Register app, commit deploy workflow, set repo secret (idempotent via `--rotate-token`). The server half (`api::register_app`) is shared by `POST /api/apps` (`lh create`, client-side GitHub token) and `POST /api/apps/launch` (remote MCP, server-side GitHub token); both wire the repo via `provision::wire_repo`
- `delete.rs` - Delete app (removes from DB and stops container)
- `start.rs` / `stop.rs` - Start/stop the app container
- `status.rs` - Show one app's or all apps' status
- `logs.rs` - Fetch container logs
- `app_env.rs` - Set/delete environment variables
- `install.rs` / `upgrade.rs` - Server install/upgrade bash stages
- `os_updates.rs` - `lh os-updates status|enable`: check/enable unattended-upgrades on the host
- `lh server-health [collect]` lives in top-level `src/server_health.rs` (client checklist + host-side collector)
- `check_dns.rs` - Verify wildcard DNS for the configured domain
- `github_login.rs` - Device-flow OAuth for `lh github login`
- `server.rs` - `lh serve` (the admin API + deploy hook + UI + backup scheduler)
- `mcp.rs` (top-level `src/mcp.rs`) - `lh mcp serve`: MCP server over stdio exposing app management as tools for AI agents (deploy, status, logs, env, domains, backups, create). Reuses `ApiClient` + the client-config admin token; no server-side changes.

Deploy, backup, and restore logic lives in top-level modules (`src/deploy.rs`, `src/backup.rs`) rather than under `commands/`, since they're invoked from both the CLI and the HTTP API.

#### 7. App Lifecycle & State

**App states:** `created`, `building`, `starting`, `running`, `stopping`, `stopped`, `failed`, `crashed` (`src/models/app_state.rs`). `building` is a holdover name — nothing on the server builds; it is unused in the v2 deploy path.

**State tracking:** Currently stored in database but source of truth is the actual Docker container state. The system queries Docker directly for current status rather than relying on cached state.

**Stopped stays stopped:** the DB `state` doubles as the operator's desired state — only `lh stop` (dashboard / MCP `stop_app`) sets `stopped`; start and deploy set `running`. App containers use restart policy `unless-stopped` (never `always`, which Docker revives on every daemon start: reboots, docker.io updates). On boot, `server::enforce_app_desired_state` migrates older `always` containers in place and re-stops any running container whose app is `stopped`. The nightly restart skips non-running apps, and `lh restore` restores a stopped app's data without starting it.

**Port assignment:** Apps are assigned a port (stored in `app.port`). The Caddy proxy routes subdomain traffic to `0.0.0.0:{port}`.

### Data Flow Examples

**Onboarding and deploying an app (the "drunk-proof" path):**
1. `lh create myapp --repo owner/myapp` → registers the app, mints a deploy token, commits `.github/workflows/litehouse-deploy.yml`, sets the `LITEHOUSE_DEPLOY_TOKEN` repo secret
2. `git push` → GitHub Actions builds the image, pushes to `ghcr.io/owner/myapp`, POSTs the deploy hook
3. Server pulls the image, recreates the container, syncs Caddy config, records the deploy
4. `lh deploys myapp --wait` blocks until that deploy succeeds or fails (exit 0/1/2)
5. App accessible at `myapp.{domain}` over HTTPS

**AI-agent support:** agents are a first-class user. The pieces:
- `docs/agents.md` is the canonical agent guide (app contract + exact deploy steps). It's compiled into the binary (`src/agent_guide.rs`) and served by `lh agent-guide`, the MCP `agent_guide` tool, and summarized in the MCP `initialize` instructions. **Keep it accurate when you change CLI flags, the app contract (`/data`, port, env vars), or deploy behavior.** The landing page's "For agents" section (`site/index.html`) and `site/llms.txt` point at it.
- `lh deploys <app> --wait --sha <ref>` (`src/deploy_wait.rs`, shared with MCP `list_deploys`) waits for the deploy of a specific commit. Without `--sha` it waits on the newest deploy, which right after a push is still the previous one. With `--sha`, it also polls that commit's `litehouse-deploy.yml` GitHub Actions run and fails fast (exit 1) if the build failed.
- `lh doctor [--app] [--json]` (`src/commands/doctor.rs`) preflights server connection, GitHub token `repo`+`workflow` scopes, GitHub origin, Dockerfile, and EXPOSEd port.
- `LITEHOUSE_URL` / `LITEHOUSE_TOKEN` override the client config (`ClientConfig::load_effective`; never `save()` its result). `lh connect` verifies URL + token via `/api/server/info` before saving.
- `install-cli.sh` installs just the CLI (no root) on linux/x86_64; on other platforms it prints a `cargo install --git` command (releases no longer include macOS binaries).
- Client commands log at `warn` by default (only `serve`/`install`/`upgrade` default to `info`) so stdout/stderr carry just results.
- New app names must be DNS labels (lowercase letters, digits, hyphens, ≤63, not `admin`/the admin label) — validated in `api::create_app`.

**AI-agent access (MCP):** `lh mcp serve` runs a Model Context Protocol server on stdio. Point an MCP-capable agent at the command `lh mcp serve` (on a host where `lh connect` has already stored the admin token). Tools mirror the CLI: `deploy`, `list_apps`, `app_status`, `list_deploys` (with `wait`), `logs`, `env_set`, `env_list` (keys only unless `reveal: true`, which read-only connections can't use), `start_app`/`stop_app`/`delete_app`, `add_domain`/`remove_domain`/`list_domains`, `backup_status`/`run_backup`, `server_health`, `create_app`, and `agent_guide`. `list_deploys` takes `sha` (with `wait`) and returns an error result unless that deploy succeeded. `create_app` needs a GitHub token already available ($GITHUB_TOKEN, `gh`, or a prior `lh github login`) since device-flow login can't run through MCP.

**Remote MCP (HTTP + OAuth):** `litehouse-server` also serves MCP over Streamable HTTP at `POST /mcp` on the admin host (`src/mcp_http.rs`), so claude.ai / Claude mobile (custom connector) and Claude Code cloud sessions can use it. It reuses `crate::mcp`'s request handling with a `Mode { remote, read_only }`: `create_app` calls `POST /api/apps/launch`, which uses a server-side GitHub token (`system_config.github_token`, set with `lh config github set --token`; needs `repo` + `workflow`) to check the repo, set the deploy secret and commit the workflow — the deploy token never goes back over MCP; `sha` must be a literal hex sha, waits cap at 120s. Tool calls go through `ApiClient::new_loopback` to the server's own `/api`, authenticated by a per-process `auth::internal_token()` (the server only has the admin token's hash). Auth on `/mcp`: the admin token as a bearer, or an OAuth access token from the built-in authorization server (`src/oauth.rs`: RFC 9728/8414 metadata, open DCR restricted to Claude's hosted callback or loopback redirects, PKCE S256, consent page `templates/oauth_authorize.html` gated by the admin token/cookie, `mcp` and `mcp:read` scopes, 1h access / 30d rotating refresh, hashes only in `oauth_*` tables). Grants record the admin hash they were approved under, so rotating the admin token revokes them. Settings page "connect claude" card lists/revokes grants via `/api/mcp/connections`. See `docs/superpowers/specs/2026-11-21-remote-mcp-server-design.md`.

**Server startup:**
1. Server starts → Connects to SQLite and Docker
2. Ensures Caddy container is running
3. Syncs Caddy config with all apps that have ports
4. Starts HTTP server with admin API and reverse proxy routes

## Important Patterns & Decisions

### Docker vs Docker
- Uses Bollard (Docker API client) to communicate with Docker
- Some operations use direct `docker` CLI (e.g., `build`) due to API limitations
- Socket path resolution is critical on macOS with Docker Machine

### Container Identity
- Container names follow pattern: `{app-name}-container`
- Images tagged as: `{app-name}:latest`
- Always check if container exists before creating to avoid conflicts

### Error Handling
- Most functions return `Result<T>` with `anyhow::Error`
- Custom error types: `DockerError`, `GitError`
- Extensive use of `#[instrument]` for tracing

### Database Access
- Database modules in `src/db/` (app.rs, deploy.rs, env_var.rs, system_config.rs)
- Uses SQLx with compile-time query verification
- Models in `src/models/` define domain types

### Testing
- Extensive integration tests in `src/docker.rs` (`#[cfg(test)] mod tests`)
- Tests create real containers using Docker
- Test helpers for container cleanup and state verification
- Tests assume Docker is installed and running

## Configuration

**Client config:** `~/.config/litehouse/client-config.toml` (or `$XDG_CONFIG_HOME/litehouse/`; `$LITEHOUSE_DIR/config/` when set; an existing legacy `/opt/litehouse/config/client-config.toml` — root's `lh` on a server — still wins). `LITEHOUSE_URL` / `LITEHOUSE_TOKEN` override it.
- `base_url` - Server API endpoint

**Server config:** Loaded via `ServerConfig::load()` (see `src/config.rs`)
- Host and ports for proxy, Caddy HTTP/HTTPS

**Environment variables:**
- `DOCKER_SSH_SOCK`, `DOCKER_SOCK`, `CONTAINER_HOST` - Override socket path
- `LITEHOUSE_LOCAL_DEV` or `RUST_LOG` - Enable local dev mode
- `DATABASE_URL` - SQLite database path (default: `~/.local/share/litehouse/litehouse.db`)
- `DOCKER_API_VERSION=1.42` - Needed to run the ignored Docker-integration tests locally (e.g. `test_backup_roundtrip_minio`, `test_restore_roundtrip_minio`)

**Server-side settings** (stored in DB via `lh config`, not env vars): S3 credentials/bucket/region/endpoint/path-prefix (`lh config s3 set`), GHCR read token for pulling private images (`lh config ghcr set --token`). Both are also collectible up front at `lh install --s3-* --ghcr-token`.

## Operational Notes

**Checking Server Status:**
```bash
# Check if litehouse-server container is running
docker ps | grep litehouse-server

# View litehouse-server logs
docker logs litehouse-server -f

# Check Caddy container
docker ps | grep caddy-container

# Restart litehouse-server
docker restart litehouse-server
```

**DO NOT use systemctl** - litehouse does not run as a systemd service.

**Common Troubleshooting:**
- If apps aren't accessible: Check `docker logs caddy-container` for routing issues
- If a deploy fails: Check `docker logs litehouse-server` for deploy-hook errors, then `lh deploys <app>` (or `--json`) for the recorded error message
- If GitHub Actions can't reach the deploy hook: verify the `LITEHOUSE_DEPLOY_TOKEN` repo secret is set (`lh create <app> --rotate-token` re-mints it and re-commits the workflow)
- If containers won't start: Check Docker socket is accessible at `/var/run/docker.sock`
- If backups are missing: `lh backup status --json` shows the last successful date and the last report; a backup day is only stamped when every app backs up with zero failures
- If disaster recovery fails: confirm `lh config s3 get` / `lh config ghcr get` are populated on the fresh install before running `lh restore --yes`
- If all apps blipped around 2am Eastern: unattended-upgrades probably installed a `docker.io`/`containerd` security update, which restarts dockerd. Check `/var/log/unattended-upgrades/unattended-upgrades.log`; `lh os-updates status` shows the last run and whether a reboot is pending.
- If an app restarted unexpectedly overnight: check `docker logs litehouse-server` for `"nightly app restart complete"` around 3am Eastern — it logs which apps were restarted, skipped (and why), or failed. Opt an app out with `lh env <app> LITEHOUSE_SKIP_NIGHTLY_RESTART true`.

## Known Issues & TODOs

See VISION.md for complete roadmap. Current status:
- v2 (external builds via GHCR, push-to-deploy, daily S3 backups, single-token auth, admin UI, DR) - ✅ SHIPPED
- Phase 3 (Cloudflare DNS automation, custom domains) - Next priority

## Development Context

**Target use case:** Self-hosted SQLite apps with automatic backups, similar to Vercel's deployment model but optimized for single-host, SQLite-first workloads.

**Architecture decision:** Litehouse runs as a Docker container to ensure consistent deployment, easy upgrades, and isolation from the host system. The `lh` CLI binary is installed on the host for administration, but the server itself runs containerized.

## The server 

Working with a server right now that you can access at root@104.248.15.20 (hostname `litehouse-1`); feel free to ssh into the server if required. Also no production workloads are running on it so feel free to make changes. If you are fixing an issue with the server, ALWAYS loop the learnings back into the code (install/upgrade script etc) so that future installs don't have the defect. 

It is a digital ocean server that I'm happy to wipe clean and reinstall if needed. 

Cloudflare manages the domain (danbruder.com) and it points `*.lh.danbruder.com` to the IP address above.

When re-installing, use the lh.danbruder.com domain.

