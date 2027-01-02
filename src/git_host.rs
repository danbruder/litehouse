//! Git hosting: one bare repo per app, served over git's smart-HTTP
//! protocol at `/git/<app>.git` on the admin host.
//!
//! This is what lets an app's source live on litehouse instead of GitHub.
//! Claude cloud sessions have no ssh, so HTTPS is the only transport. The
//! server runs `git upload-pack` / `git receive-pack --stateless-rpc` itself
//! (both ship with core git, which the server image already installs) rather
//! than going through `git http-backend` as CGI.
//!
//! Auth is HTTP Basic (what git's credential helpers speak), with the token
//! as the password and any username: the admin token, the server's loopback
//! token, or the app's own deploy token. Anonymous reads are refused.
//!
//! A push triggers no build or deploy. It schedules a backup of the repo to
//! S3 (`git/<app>/latest.bundle`, see `crate::backup::schedule_repo_backup`),
//! so work from a short-lived session is safe minutes after it's pushed.
//!
//! **main is guarded.** A `pre-receive` hook ([`MAIN_GUARD_HOOK`], written
//! into every repo) refuses pushes that move or delete the default branch
//! once it exists. It only moves when `lh ship` deploys a commit that
//! contains it: `lh ship` pushes to `refs/litehouse/ships/<sha>`, and after
//! the deploy succeeds the server fast-forwards main with
//! [`advance_main`]. So main is always code that passed its checks and ran.
//! Creating main in an empty repo (`lh repo import`) is still allowed.

use std::path::{Path, PathBuf};
use std::sync::Arc;

use anyhow::{Context, Result, anyhow};
use axum::{
    Router,
    body::Body,
    extract::{Path as UrlPath, Query, RawBody, State},
    http::{HeaderMap, HeaderValue, StatusCode, header},
    response::{IntoResponse, Response},
    routing::{get, post},
};
use base64::Engine;
use futures_util::StreamExt;
use serde::Deserialize;
use std::process::Stdio;
use tokio::io::{AsyncReadExt, AsyncWriteExt};
use tokio::process::Command;
use tokio::sync::RwLock;
use tracing::{info, warn};

use crate::commands::server::AppState;
use crate::models::App;

/// Largest request body accepted by a git POST (after decompression). A
/// first push of a big repo is the largest thing that comes through here.
const MAX_REQUEST_BYTES: u64 = 2 * 1024 * 1024 * 1024;

/// The two services git's smart-HTTP protocol exposes.
#[derive(Clone, Copy, Debug, PartialEq, Eq)]
pub enum Service {
    UploadPack,
    ReceivePack,
}

impl Service {
    pub fn from_query(name: &str) -> Option<Self> {
        match name {
            "git-upload-pack" => Some(Self::UploadPack),
            "git-receive-pack" => Some(Self::ReceivePack),
            _ => None,
        }
    }

    /// The `git` subcommand.
    fn command(self) -> &'static str {
        match self {
            Self::UploadPack => "upload-pack",
            Self::ReceivePack => "receive-pack",
        }
    }

    fn full_name(self) -> &'static str {
        match self {
            Self::UploadPack => "git-upload-pack",
            Self::ReceivePack => "git-receive-pack",
        }
    }
}

/// The app name from a URL segment: `up.git` or `up`. Anything that isn't a
/// valid app name (so can't be a path trick) is `None`.
pub fn app_name_from_segment(segment: &str) -> Option<&str> {
    let name = segment.strip_suffix(".git").unwrap_or(segment);
    let ok = !name.is_empty()
        && name.len() <= 63
        && name
            .chars()
            .all(|c| c.is_ascii_lowercase() || c.is_ascii_digit() || c == '-' || c == '_');
    ok.then_some(name)
}

/// Where the bare repos live: `{data_dir}/git`, which is the
/// `litehouse_data` volume in production.
pub fn repos_dir() -> Result<PathBuf> {
    let dir = crate::config::get_data_dir()
        .map_err(|e| anyhow!("failed to resolve data dir: {e}"))?
        .join("git");
    Ok(dir)
}

pub fn repo_path(app_name: &str) -> Result<PathBuf> {
    let name =
        app_name_from_segment(app_name).ok_or_else(|| anyhow!("invalid app name '{app_name}'"))?;
    Ok(repos_dir()?.join(format!("{name}.git")))
}

/// Create the app's bare repo if it doesn't exist yet.
pub async fn ensure_bare_repo(path: &Path) -> Result<()> {
    if path.join("HEAD").exists() {
        return ensure_main_guard(path).await;
    }
    if let Some(parent) = path.parent() {
        tokio::fs::create_dir_all(parent)
            .await
            .with_context(|| format!("failed to create {}", parent.display()))?;
    }
    run_git(
        &["init", "--bare", "--quiet", "--initial-branch=main"],
        Some(path.parent().unwrap_or(path)),
        Some(path),
    )
    .await
    .context("git init --bare failed")?;
    // Check objects on the way in, and never let a push rewrite history
    // silently into an unreadable state.
    run_git(&["config", "receive.fsckObjects", "true"], Some(path), None).await?;
    // Keep the repo compact; this box has little RAM, so cap pack memory.
    run_git(&["config", "pack.windowMemory", "64m"], Some(path), None).await?;
    info!("created bare repo {}", path.display());
    ensure_main_guard(path).await
}

/// Where `lh ship` pushes the commit it ships. Not a branch, so clones
/// don't fetch it; the server deletes it once main contains the commit.
pub const SHIP_REF_PREFIX: &str = "refs/litehouse/ships/";

/// The `pre-receive` hook that keeps main moving only through `lh ship`.
/// git runs it in the bare repo with one `old new ref` line per update.
pub const MAIN_GUARD_HOOK: &str = r#"#!/bin/sh
# Installed by litehouse (src/git_host.rs). Do not edit: it is rewritten.
# The default branch only moves when `lh ship` passes its checks and the
# deploy succeeds; the server then fast-forwards it. Creating it in an
# empty repo is fine.
main=$(git symbolic-ref -q HEAD || echo refs/heads/main)
status=0
while read -r old new ref; do
  [ "$ref" = "$main" ] || continue
  case "$old" in
    *[!0]*) ;;
    *) continue ;;
  esac
  branch=${main#refs/heads/}
  echo "litehouse: $branch only moves through \`lh ship\` (checks, build, healthy deploy)." >&2
  echo "litehouse: push your work to a branch instead:  git push origin HEAD:refs/heads/my-change" >&2
  echo "litehouse: then ship it:  lh ship <app>   (an old lh? update it: curl -fsSL <server>/install-cli.sh | sh)" >&2
  status=1
done
exit $status
"#;

/// Write [`MAIN_GUARD_HOOK`] into the repo (repos made before it existed
/// get it on their next request).
pub async fn ensure_main_guard(repo: &Path) -> Result<()> {
    let hooks = repo.join("hooks");
    let hook = hooks.join("pre-receive");
    if tokio::fs::read_to_string(&hook).await.ok().as_deref() == Some(MAIN_GUARD_HOOK) {
        return Ok(());
    }
    tokio::fs::create_dir_all(&hooks)
        .await
        .with_context(|| format!("failed to create {}", hooks.display()))?;
    let tmp = hooks.join("pre-receive.litehouse-tmp");
    tokio::fs::write(&tmp, MAIN_GUARD_HOOK).await?;
    #[cfg(unix)]
    {
        use std::os::unix::fs::PermissionsExt;
        tokio::fs::set_permissions(&tmp, std::fs::Permissions::from_mode(0o755)).await?;
    }
    tokio::fs::rename(&tmp, &hook)
        .await
        .with_context(|| format!("failed to install {}", hook.display()))?;
    Ok(())
}

async fn git_stdout(repo: &Path, args: &[&str]) -> Option<String> {
    let out = Command::new("git")
        .args(args)
        .current_dir(repo)
        .stderr(Stdio::null())
        .output()
        .await
        .ok()?;
    out.status
        .success()
        .then(|| String::from_utf8_lossy(&out.stdout).trim().to_string())
}

/// The repo's default branch as a full ref (`refs/heads/main` unless HEAD
/// says otherwise, e.g. a migrated `master`).
pub async fn default_branch(repo: &Path) -> String {
    git_stdout(repo, &["symbolic-ref", "-q", "HEAD"])
        .await
        .filter(|r| r.starts_with("refs/heads/"))
        .unwrap_or_else(|| "refs/heads/main".into())
}

/// The commit the default branch points at, if it exists yet.
pub async fn main_commit(repo: &Path) -> Option<String> {
    let branch = default_branch(repo).await;
    git_stdout(
        repo,
        &[
            "rev-parse",
            "--verify",
            "-q",
            &format!("{branch}^{{commit}}"),
        ],
    )
    .await
    .filter(|s| !s.is_empty())
}

/// Why `sha` can't become main: main has commits it doesn't contain.
/// `None` when main doesn't exist yet or `sha` already contains it.
pub async fn fast_forward_problem(repo: &Path, sha: &str) -> Option<String> {
    let main = main_commit(repo).await?;
    if main == sha {
        return None;
    }
    let contains = Command::new("git")
        .args(["merge-base", "--is-ancestor", &main, sha])
        .current_dir(repo)
        .stderr(Stdio::null())
        .status()
        .await
        .map(|s| s.success())
        .unwrap_or(false);
    if contains {
        return None;
    }
    let branch = default_branch(repo).await;
    let branch = branch.trim_start_matches("refs/heads/");
    Some(format!(
        "{branch} is at {} and commit {} doesn't contain it, so shipping it would drop work. \
         Fetch and merge (or rebase onto) {branch} first: git fetch origin && git merge origin/{branch}, \
         then lh ship again",
        &main[..12.min(main.len())],
        &sha[..12.min(sha.len())]
    ))
}

/// After a successful ship deploy: fast-forward the default branch to
/// `sha` (or create it) and drop the ship ref. Refuses anything but a
/// fast-forward, and races with another update fail rather than clobber.
pub async fn advance_main(repo: &Path, sha: &str) -> Result<()> {
    if let Some(problem) = fast_forward_problem(repo, sha).await {
        return Err(anyhow!(problem));
    }
    let branch = default_branch(repo).await;
    let old = main_commit(repo)
        .await
        .unwrap_or_else(|| "0".repeat(sha.len()));
    if old != sha {
        run_git(
            &["update-ref", "-m", "lh ship", &branch, sha, &old],
            Some(repo),
            None,
        )
        .await
        .context("failed to move the default branch")?;
    }
    let ship_ref = format!("{SHIP_REF_PREFIX}{sha}");
    if git_stdout(repo, &["rev-parse", "--verify", "-q", &ship_ref])
        .await
        .is_some()
    {
        run_git(&["update-ref", "-d", &ship_ref], Some(repo), None).await?;
    }
    Ok(())
}

/// True when the repo has at least one ref (a bundle of an empty repo fails).
pub async fn has_refs(path: &Path) -> bool {
    match Command::new("git")
        .args(["for-each-ref", "--count=1", "--format=%(refname)"])
        .current_dir(path)
        .output()
        .await
    {
        Ok(out) => out.status.success() && !out.stdout.is_empty(),
        Err(_) => false,
    }
}

/// Write every ref of the repo into one bundle file. Returns false (and
/// writes nothing) for a repo with no refs yet.
pub async fn create_bundle(repo: &Path, dest: &Path) -> Result<bool> {
    if !has_refs(repo).await {
        return Ok(false);
    }
    let _ = tokio::fs::remove_file(dest).await;
    let dest_str = dest.to_str().context("bundle path is not valid UTF-8")?;
    run_git(
        &["bundle", "create", "--quiet", dest_str, "--all"],
        Some(repo),
        None,
    )
    .await
    .context("git bundle create failed")?;
    Ok(true)
}

/// Rebuild a bare repo from a bundle: every ref in the bundle lands under
/// the same name. Refuses to touch a repo that already has refs.
pub async fn restore_from_bundle(bundle: &Path, repo: &Path) -> Result<()> {
    if has_refs(repo).await {
        return Err(anyhow!(
            "{} already has refs; not overwriting it",
            repo.display()
        ));
    }
    ensure_bare_repo(repo).await?;
    let bundle_str = bundle.to_str().context("bundle path is not valid UTF-8")?;
    run_git(
        &["bundle", "verify", "--quiet", bundle_str],
        Some(repo),
        None,
    )
    .await
    .context("bundle failed to verify")?;
    run_git(
        &["fetch", "--quiet", bundle_str, "refs/*:refs/*"],
        Some(repo),
        None,
    )
    .await
    .context("git fetch from bundle failed")?;
    // HEAD should point at a branch that exists.
    let head = Command::new("git")
        .args(["symbolic-ref", "HEAD"])
        .current_dir(repo)
        .output()
        .await?;
    let head_ref = String::from_utf8_lossy(&head.stdout).trim().to_string();
    let head_ok = Command::new("git")
        .args(["rev-parse", "--verify", "--quiet", &head_ref])
        .current_dir(repo)
        .status()
        .await
        .map(|s| s.success())
        .unwrap_or(false);
    if !head_ok {
        for candidate in ["refs/heads/main", "refs/heads/master"] {
            let exists = Command::new("git")
                .args(["rev-parse", "--verify", "--quiet", candidate])
                .current_dir(repo)
                .status()
                .await
                .map(|s| s.success())
                .unwrap_or(false);
            if exists {
                run_git(&["symbolic-ref", "HEAD", candidate], Some(repo), None).await?;
                break;
            }
        }
    }
    Ok(())
}

/// Remove an app's local repo (on app deletion). Its S3 bundles are kept.
pub async fn remove_repo(app_name: &str) -> Result<()> {
    let path = repo_path(app_name)?;
    if path.exists() {
        tokio::fs::remove_dir_all(&path)
            .await
            .with_context(|| format!("failed to remove {}", path.display()))?;
    }
    Ok(())
}

/// Run `git` with `args`, failing with its stderr on a non-zero exit.
/// `init_target` is appended as the last argument (used by `git init`).
async fn run_git(args: &[&str], cwd: Option<&Path>, init_target: Option<&Path>) -> Result<()> {
    let mut cmd = Command::new("git");
    cmd.args(args);
    if let Some(target) = init_target {
        cmd.arg(target);
    }
    if let Some(dir) = cwd {
        cmd.current_dir(dir);
    }
    let out = cmd.output().await.context("failed to run git")?;
    if !out.status.success() {
        return Err(anyhow!(
            "git {} exited with {}: {}",
            args.join(" "),
            out.status,
            String::from_utf8_lossy(&out.stderr).trim()
        ));
    }
    Ok(())
}

// ---------------------------------------------------------------------
// Auth
// ---------------------------------------------------------------------

/// The token a git client presented: the password of `Authorization: Basic`,
/// or a bearer token.
pub fn presented_token(headers: &HeaderMap) -> Option<String> {
    if let Some(t) = crate::auth::bearer_token(headers) {
        return Some(t);
    }
    let value = headers.get(header::AUTHORIZATION)?.to_str().ok()?;
    let encoded = value.strip_prefix("Basic ")?.trim();
    let decoded = base64::engine::general_purpose::STANDARD
        .decode(encoded)
        .ok()?;
    let decoded = String::from_utf8(decoded).ok()?;
    let (_user, password) = decoded.split_once(':')?;
    let password = password.trim();
    (!password.is_empty()).then(|| password.to_string())
}

/// Who may read and push an app's repo.
#[derive(Debug, PartialEq, Eq)]
enum Access {
    Admin,
    App,
    Denied,
}

fn access_for(token: Option<&str>, admin_hash: &str, app: Option<&App>) -> Access {
    let Some(token) = token else {
        return Access::Denied;
    };
    if crate::auth::constant_time_eq(token, crate::auth::internal_token())
        || crate::auth::token_authorized(Some(token), admin_hash)
    {
        return Access::Admin;
    }
    if let Some(app) = app
        && crate::deploy::verify_deploy_token(token, app.deploy_token_hash.as_deref())
    {
        return Access::App;
    }
    Access::Denied
}

/// [`access_for`], plus ship tokens (which need the server secret).
async fn access(
    pool: &sqlx::Pool<sqlx::Sqlite>,
    token: Option<&str>,
    admin_hash: &str,
    app: Option<&App>,
) -> Access {
    match access_for(token, admin_hash, app) {
        Access::Denied => match (token, app) {
            (Some(t), Some(app)) if crate::ship_token::app_token_ok(pool, t, app).await => {
                Access::App
            }
            _ => Access::Denied,
        },
        granted => granted,
    }
}

fn challenge() -> Response {
    let mut resp = (StatusCode::UNAUTHORIZED, "authentication required\n").into_response();
    resp.headers_mut().insert(
        header::WWW_AUTHENTICATE,
        HeaderValue::from_static("Basic realm=\"litehouse git\""),
    );
    resp
}

/// Look up the app and check the caller may use its repo. On success
/// returns the app and its repo path; otherwise the response to send.
#[allow(clippy::result_large_err)]
async fn authorize(
    state: &Arc<RwLock<AppState>>,
    headers: &HeaderMap,
    segment: &str,
) -> Result<(App, PathBuf), Response> {
    let Some(name) = app_name_from_segment(segment) else {
        return Err((StatusCode::NOT_FOUND, "no such repository\n").into_response());
    };
    let (pool, admin_hash) = {
        let s = state.read().await;
        (s.db_pool.clone(), s.admin_token_hash.clone())
    };
    let app = match crate::db::app::get_by_name(&pool, name).await {
        Ok(app) => app,
        Err(e) => {
            warn!("git: failed to look up app '{name}': {e:#}");
            return Err(StatusCode::INTERNAL_SERVER_ERROR.into_response());
        }
    };
    let token = presented_token(headers);
    match (
        access(&pool, token.as_deref(), &admin_hash, app.as_ref()).await,
        app,
    ) {
        (Access::Denied, _) => Err(challenge()),
        // Only an admin learns that an app doesn't exist.
        (_, None) => Err((StatusCode::NOT_FOUND, "no such app\n").into_response()),
        (_, Some(app)) => match repo_path(&app.name) {
            Ok(path) => Ok((app, path)),
            Err(e) => {
                warn!("git: {e:#}");
                Err(StatusCode::INTERNAL_SERVER_ERROR.into_response())
            }
        },
    }
}

// ---------------------------------------------------------------------
// Smart HTTP
// ---------------------------------------------------------------------

pub fn router(state: Arc<RwLock<AppState>>) -> Router {
    Router::new()
        .route("/git/:repo/info/refs", get(info_refs))
        .route("/git/:repo/git-upload-pack", post(upload_pack))
        .route("/git/:repo/git-receive-pack", post(receive_pack))
        .with_state(state)
}

#[derive(Deserialize)]
struct InfoRefsQuery {
    service: Option<String>,
}

/// One pkt-line: 4 hex digits of total length, then the payload.
pub fn pkt_line(payload: &str) -> Vec<u8> {
    let mut out = format!("{:04x}", payload.len() + 4).into_bytes();
    out.extend_from_slice(payload.as_bytes());
    out
}

fn wants_protocol_v2(headers: &HeaderMap) -> bool {
    git_protocol(headers).is_some_and(|p| p.split(':').any(|kv| kv == "version=2"))
}

/// The client's `Git-Protocol` header, passed to git as `GIT_PROTOCOL`.
/// Only the characters git itself puts there are let through.
fn git_protocol(headers: &HeaderMap) -> Option<String> {
    let value = headers.get("git-protocol")?.to_str().ok()?;
    let ok = value.len() <= 256
        && value
            .chars()
            .all(|c| c.is_ascii_alphanumeric() || matches!(c, '=' | ':' | '.' | '-' | '_'));
    ok.then(|| value.to_string())
}

fn no_cache(resp: &mut Response) {
    let h = resp.headers_mut();
    h.insert(
        header::CACHE_CONTROL,
        HeaderValue::from_static("no-cache, max-age=0, must-revalidate"),
    );
    h.insert(header::PRAGMA, HeaderValue::from_static("no-cache"));
}

async fn info_refs(
    State(state): State<Arc<RwLock<AppState>>>,
    UrlPath(segment): UrlPath<String>,
    Query(query): Query<InfoRefsQuery>,
    headers: HeaderMap,
) -> Response {
    // Dumb HTTP isn't offered.
    let Some(service) = query.service.as_deref().and_then(Service::from_query) else {
        return (StatusCode::FORBIDDEN, "only smart HTTP is supported\n").into_response();
    };
    let (_app, path) = match authorize(&state, &headers, &segment).await {
        Ok(v) => v,
        Err(resp) => return resp,
    };
    if let Err(e) = ensure_bare_repo(&path).await {
        warn!("git: {e:#}");
        return StatusCode::INTERNAL_SERVER_ERROR.into_response();
    }

    let mut cmd = Command::new("git");
    cmd.args([
        service.command(),
        "--stateless-rpc",
        "--advertise-refs",
        ".",
    ])
    .current_dir(&path)
    .stdin(Stdio::null())
    .stderr(Stdio::piped());
    if let Some(p) = git_protocol(&headers) {
        cmd.env("GIT_PROTOCOL", p);
    }
    let out = match cmd.output().await {
        Ok(out) if out.status.success() => out,
        Ok(out) => {
            warn!(
                "git {} --advertise-refs failed: {}",
                service.command(),
                String::from_utf8_lossy(&out.stderr).trim()
            );
            return StatusCode::INTERNAL_SERVER_ERROR.into_response();
        }
        Err(e) => {
            warn!("git: failed to run git: {e}");
            return StatusCode::INTERNAL_SERVER_ERROR.into_response();
        }
    };

    let mut body = Vec::new();
    // Protocol v2 starts with the capability advertisement itself; v0/v1
    // start with the service line and a flush.
    if !wants_protocol_v2(&headers) {
        body.extend(pkt_line(&format!("# service={}\n", service.full_name())));
        body.extend_from_slice(b"0000");
    }
    body.extend_from_slice(&out.stdout);

    let mut resp = (
        StatusCode::OK,
        [(
            header::CONTENT_TYPE,
            format!("application/x-{}-advertisement", service.full_name()),
        )],
        body,
    )
        .into_response();
    no_cache(&mut resp);
    resp
}

async fn upload_pack(
    State(state): State<Arc<RwLock<AppState>>>,
    UrlPath(segment): UrlPath<String>,
    headers: HeaderMap,
    RawBody(body): RawBody,
) -> Response {
    rpc(state, segment, headers, body, Service::UploadPack).await
}

async fn receive_pack(
    State(state): State<Arc<RwLock<AppState>>>,
    UrlPath(segment): UrlPath<String>,
    headers: HeaderMap,
    RawBody(body): RawBody,
) -> Response {
    rpc(state, segment, headers, body, Service::ReceivePack).await
}

/// Stream the request body into `git <service> --stateless-rpc` and its
/// output back to the client.
async fn rpc(
    state: Arc<RwLock<AppState>>,
    segment: String,
    headers: HeaderMap,
    body: Body,
    service: Service,
) -> Response {
    let (app, path) = match authorize(&state, &headers, &segment).await {
        Ok(v) => v,
        Err(resp) => return resp,
    };
    let expected_type = format!("application/x-{}-request", service.full_name());
    let content_type = headers
        .get(header::CONTENT_TYPE)
        .and_then(|v| v.to_str().ok())
        .unwrap_or("");
    if content_type != expected_type {
        return (
            StatusCode::UNSUPPORTED_MEDIA_TYPE,
            "unexpected content type\n",
        )
            .into_response();
    }
    if let Err(e) = ensure_bare_repo(&path).await {
        warn!("git: {e:#}");
        return StatusCode::INTERNAL_SERVER_ERROR.into_response();
    }
    let gzipped = headers
        .get(header::CONTENT_ENCODING)
        .and_then(|v| v.to_str().ok())
        .is_some_and(|v| v.eq_ignore_ascii_case("gzip") || v.eq_ignore_ascii_case("x-gzip"));

    let mut cmd = Command::new("git");
    cmd.args([service.command(), "--stateless-rpc", "."])
        .current_dir(&path)
        .stdin(Stdio::piped())
        .stdout(Stdio::piped())
        .stderr(Stdio::inherit())
        .kill_on_drop(true);
    if let Some(p) = git_protocol(&headers) {
        cmd.env("GIT_PROTOCOL", p);
    }
    let mut child = match cmd.spawn() {
        Ok(c) => c,
        Err(e) => {
            warn!("git: failed to spawn git {}: {e}", service.command());
            return StatusCode::INTERNAL_SERVER_ERROR.into_response();
        }
    };
    let mut stdin = child.stdin.take().expect("stdin is piped");
    let stdout = child.stdout.take().expect("stdout is piped");

    // Feed the request into git. Closing stdin (dropping it) tells git the
    // request is complete.
    tokio::spawn(async move {
        if let Err(e) = feed_request(body, &mut stdin, gzipped).await {
            warn!("git: request body: {e:#}");
        }
    });

    let pool = state.read().await.db_pool.clone();
    let app_name = app.name.clone();
    let stream = futures_util::stream::unfold(Some((stdout, child)), move |st| {
        let pool = pool.clone();
        let app_name = app_name.clone();
        async move {
            let (mut stdout, mut child) = st?;
            let mut buf = vec![0u8; 64 * 1024];
            match stdout.read(&mut buf).await {
                Ok(0) => {
                    match child.wait().await {
                        Ok(status) if status.success() => {
                            if service == Service::ReceivePack {
                                info!("git: push to '{app_name}' accepted");
                                crate::backup::schedule_repo_backup(pool, app_name);
                            }
                        }
                        Ok(status) => warn!(
                            "git {} for '{app_name}' exited with {status}",
                            service.command()
                        ),
                        Err(e) => warn!("git: wait failed: {e}"),
                    }
                    None
                }
                Ok(n) => {
                    buf.truncate(n);
                    Some((
                        Ok::<_, std::io::Error>(bytes::Bytes::from(buf)),
                        Some((stdout, child)),
                    ))
                }
                Err(e) => Some((Err(e), None)),
            }
        }
    });

    let mut resp = Response::new(axum::body::boxed(Body::wrap_stream(stream)));
    resp.headers_mut().insert(
        header::CONTENT_TYPE,
        HeaderValue::from_str(&format!("application/x-{}-result", service.full_name()))
            .expect("static content type"),
    );
    no_cache(&mut resp);
    resp
}

/// Copy the request body into git's stdin, gunzipping it when the client
/// compressed it, and stop at [`MAX_REQUEST_BYTES`].
async fn feed_request(
    mut body: Body,
    stdin: &mut tokio::process::ChildStdin,
    gzipped: bool,
) -> Result<()> {
    use std::io::Write;
    let mut decoder = gzipped.then(|| flate2::write::GzDecoder::new(Vec::new()));
    let mut total: u64 = 0;
    while let Some(chunk) = body.next().await {
        let chunk = chunk.context("failed to read request body")?;
        let out: Vec<u8> = match decoder.as_mut() {
            Some(d) => {
                d.write_all(&chunk).context("bad gzip request body")?;
                std::mem::take(d.get_mut())
            }
            None => chunk.to_vec(),
        };
        total += out.len() as u64;
        if total > MAX_REQUEST_BYTES {
            return Err(anyhow!("request body over {MAX_REQUEST_BYTES} bytes"));
        }
        stdin
            .write_all(&out)
            .await
            .context("git closed its input")?;
    }
    if let Some(d) = decoder {
        let rest = d.finish().context("truncated gzip request body")?;
        stdin
            .write_all(&rest)
            .await
            .context("git closed its input")?;
    }
    stdin.flush().await.ok();
    Ok(())
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn segments_map_to_app_names() {
        assert_eq!(app_name_from_segment("up.git"), Some("up"));
        assert_eq!(app_name_from_segment("piper-media"), Some("piper-media"));
        assert_eq!(app_name_from_segment("..git"), None);
        assert_eq!(app_name_from_segment(".git"), None);
        assert_eq!(app_name_from_segment("Up.git"), None);
        assert_eq!(app_name_from_segment("a/b.git"), None);
        assert_eq!(app_name_from_segment("a.b.git"), None);
    }

    #[test]
    fn services_from_query() {
        assert_eq!(
            Service::from_query("git-upload-pack"),
            Some(Service::UploadPack)
        );
        assert_eq!(
            Service::from_query("git-receive-pack"),
            Some(Service::ReceivePack)
        );
        assert_eq!(Service::from_query("git-upload-archive"), None);
    }

    #[test]
    fn pkt_line_prefixes_length() {
        assert_eq!(
            pkt_line("# service=git-upload-pack\n"),
            b"001e# service=git-upload-pack\n".to_vec()
        );
    }

    fn headers(pairs: &[(&str, &str)]) -> HeaderMap {
        let mut map = HeaderMap::new();
        for (k, v) in pairs {
            map.insert(
                axum::http::HeaderName::from_bytes(k.as_bytes()).unwrap(),
                v.parse().unwrap(),
            );
        }
        map
    }

    #[test]
    fn token_from_basic_or_bearer() {
        let basic = base64::engine::general_purpose::STANDARD.encode("lh:tok123");
        assert_eq!(
            presented_token(&headers(&[("authorization", &format!("Basic {basic}"))])),
            Some("tok123".into())
        );
        assert_eq!(
            presented_token(&headers(&[("authorization", "Bearer abc")])),
            Some("abc".into())
        );
        let empty = base64::engine::general_purpose::STANDARD.encode("lh:");
        assert_eq!(
            presented_token(&headers(&[("authorization", &format!("Basic {empty}"))])),
            None
        );
        assert_eq!(presented_token(&headers(&[])), None);
    }

    fn app_with_token(token: &str) -> App {
        let mut app = App::new("up").unwrap();
        app.deploy_token_hash = Some(crate::auth::hash_token(token));
        app
    }

    #[test]
    fn access_rules() {
        let admin = crate::auth::hash_token("admin-secret");
        let app = app_with_token("app-secret");
        assert_eq!(
            access_for(Some("admin-secret"), &admin, Some(&app)),
            Access::Admin
        );
        assert_eq!(
            access_for(Some("admin-secret"), &admin, None),
            Access::Admin
        );
        assert_eq!(
            access_for(Some("app-secret"), &admin, Some(&app)),
            Access::App
        );
        assert_eq!(access_for(Some("app-secret"), &admin, None), Access::Denied);
        assert_eq!(access_for(Some("nope"), &admin, Some(&app)), Access::Denied);
        assert_eq!(access_for(None, &admin, Some(&app)), Access::Denied);
        // An app with no deploy token never authorizes by app token.
        let mut bare = App::new("x").unwrap();
        bare.deploy_token_hash = None;
        assert_eq!(access_for(Some(""), "", Some(&bare)), Access::Denied);
    }

    #[test]
    fn protocol_header_is_filtered() {
        assert!(wants_protocol_v2(&headers(&[(
            "git-protocol",
            "version=2"
        )])));
        assert!(!wants_protocol_v2(&headers(&[(
            "git-protocol",
            "version=1"
        )])));
        assert_eq!(
            git_protocol(&headers(&[("git-protocol", "version=2; rm -rf /")])),
            None
        );
    }

    #[tokio::test]
    async fn bundle_round_trip() {
        let tmp = tempfile::tempdir().unwrap();
        let work = tmp.path().join("work");
        let bare = tmp.path().join("app.git");
        let restored = tmp.path().join("restored.git");
        let bundle = tmp.path().join("app.bundle");

        ensure_bare_repo(&bare).await.unwrap();
        assert!(!has_refs(&bare).await);
        assert!(
            !create_bundle(&bare, &bundle).await.unwrap(),
            "empty repo makes no bundle"
        );

        let git = |dir: &Path, args: &[&str]| {
            let st = std::process::Command::new("git")
                .args(args)
                .current_dir(dir)
                .env("GIT_AUTHOR_NAME", "t")
                .env("GIT_AUTHOR_EMAIL", "t@example.com")
                .env("GIT_COMMITTER_NAME", "t")
                .env("GIT_COMMITTER_EMAIL", "t@example.com")
                .status()
                .unwrap();
            assert!(st.success(), "git {args:?}");
        };
        std::fs::create_dir_all(&work).unwrap();
        git(&work, &["init", "-q", "-b", "main"]);
        std::fs::write(work.join("a.txt"), "hello").unwrap();
        git(&work, &["add", "."]);
        git(&work, &["commit", "-q", "-m", "one"]);
        git(&work, &["tag", "v1"]);
        git(&work, &["push", "-q", bare.to_str().unwrap(), "main", "v1"]);

        assert!(create_bundle(&bare, &bundle).await.unwrap());
        restore_from_bundle(&bundle, &restored).await.unwrap();
        let refs = std::process::Command::new("git")
            .args(["for-each-ref", "--format=%(refname)"])
            .current_dir(&restored)
            .output()
            .unwrap();
        let refs = String::from_utf8(refs.stdout).unwrap();
        assert!(refs.contains("refs/heads/main"), "{refs}");
        assert!(refs.contains("refs/tags/v1"), "{refs}");
        // Restoring over a repo that has refs is refused.
        assert!(restore_from_bundle(&bundle, &restored).await.is_err());
    }

    fn git_sync(dir: &Path, args: &[&str]) -> String {
        let out = std::process::Command::new("git")
            .args(args)
            .current_dir(dir)
            .env("GIT_AUTHOR_NAME", "t")
            .env("GIT_AUTHOR_EMAIL", "t@example.com")
            .env("GIT_COMMITTER_NAME", "t")
            .env("GIT_COMMITTER_EMAIL", "t@example.com")
            .output()
            .unwrap();
        assert!(
            out.status.success(),
            "git {args:?}: {}",
            String::from_utf8_lossy(&out.stderr)
        );
        String::from_utf8_lossy(&out.stdout).trim().to_string()
    }

    /// main moves only forward through `advance_main`, which also drops
    /// the ship ref; the hook is installed and refuses a direct push.
    #[tokio::test]
    async fn main_only_fast_forwards() {
        let tmp = tempfile::tempdir().unwrap();
        let bare = tmp.path().join("app.git");
        ensure_bare_repo(&bare).await.unwrap();
        let hook = std::fs::read_to_string(bare.join("hooks/pre-receive")).unwrap();
        assert_eq!(hook, MAIN_GUARD_HOOK);

        let work = tmp.path().join("work");
        std::fs::create_dir_all(&work).unwrap();
        git_sync(&work, &["init", "-q", "-b", "main"]);
        git_sync(&work, &["commit", "-q", "--allow-empty", "-m", "one"]);
        let one = git_sync(&work, &["rev-parse", "HEAD"]);
        let bare_s = bare.to_str().unwrap();
        // Creating main in an empty repo is allowed (lh repo import).
        git_sync(&work, &["push", "-q", bare_s, "main"]);
        assert_eq!(main_commit(&bare).await.as_deref(), Some(one.as_str()));

        git_sync(&work, &["commit", "-q", "--allow-empty", "-m", "two"]);
        let two = git_sync(&work, &["rev-parse", "HEAD"]);
        let refused = std::process::Command::new("git")
            .args(["push", "-q", bare_s, "main"])
            .current_dir(&work)
            .output()
            .unwrap();
        assert!(!refused.status.success(), "the hook refuses moving main");
        git_sync(
            &work,
            &[
                "push",
                "-q",
                bare_s,
                &format!("HEAD:{SHIP_REF_PREFIX}{two}"),
            ],
        );
        assert_eq!(fast_forward_problem(&bare, &two).await, None);
        advance_main(&bare, &two).await.unwrap();
        assert_eq!(main_commit(&bare).await.as_deref(), Some(two.as_str()));
        assert!(
            git_stdout(
                &bare,
                &[
                    "rev-parse",
                    "--verify",
                    "-q",
                    &format!("{SHIP_REF_PREFIX}{two}")
                ]
            )
            .await
            .is_none(),
            "the ship ref is dropped once main has it"
        );

        // A commit that doesn't contain main can't become main.
        git_sync(&work, &["checkout", "-q", "--orphan", "stray"]);
        git_sync(&work, &["commit", "-q", "--allow-empty", "-m", "stray"]);
        let stray = git_sync(&work, &["rev-parse", "HEAD"]);
        git_sync(
            &work,
            &[
                "push",
                "-q",
                bare_s,
                &format!("HEAD:{SHIP_REF_PREFIX}{stray}"),
            ],
        );
        let problem = fast_forward_problem(&bare, &stray).await.unwrap();
        assert!(problem.contains("doesn't contain it"), "{problem}");
        assert!(advance_main(&bare, &stray).await.is_err());
        assert_eq!(main_commit(&bare).await.as_deref(), Some(two.as_str()));
        // Shipping an older commit would move main back: refused.
        assert!(fast_forward_problem(&bare, &one).await.is_some());
    }

    /// Run the router on a real socket and drive it with the git CLI:
    /// push, clone over protocol v0 and v2, fetch, and the auth rules.
    #[tokio::test]
    async fn git_cli_push_and_clone_over_http() {
        use crate::commands::server::AppState;
        let data = tempfile::tempdir().unwrap();
        let cfgdir = tempfile::tempdir().unwrap();
        crate::config::set_test_dirs(data.path().to_path_buf(), cfgdir.path().to_path_buf())
            .unwrap();

        let pool = crate::db::test::get_test_pool().await;
        let mut app = App::new("up").unwrap();
        app.deploy_token_hash = Some(crate::auth::hash_token("app-secret"));
        crate::db::app::save(&pool, &app).await.unwrap();
        let state = Arc::new(RwLock::new(AppState {
            db_pool: pool,
            docker: crate::docker::connect().await.expect("docker client"),
            admin_token_hash: crate::auth::hash_token("admin"),
            server_config: crate::config::ServerConfig::default(),
            app_locks: Arc::new(std::sync::Mutex::new(std::collections::HashMap::new())),
        }));
        let listener = std::net::TcpListener::bind("127.0.0.1:0").unwrap();
        let port = listener.local_addr().unwrap().port();
        let server = axum::Server::from_tcp(listener)
            .unwrap()
            .serve(router(state).into_make_service());
        tokio::spawn(server);

        let tmp = tempfile::tempdir().unwrap();
        let git = |dir: PathBuf, args: Vec<String>| async move {
            tokio::process::Command::new("git")
                .args(&args)
                .current_dir(dir)
                .env("GIT_TERMINAL_PROMPT", "0")
                .env("GIT_AUTHOR_NAME", "t")
                .env("GIT_AUTHOR_EMAIL", "t@example.com")
                .env("GIT_COMMITTER_NAME", "t")
                .env("GIT_COMMITTER_EMAIL", "t@example.com")
                .output()
                .await
                .unwrap()
        };
        let s = |v: &[&str]| v.iter().map(|x| x.to_string()).collect::<Vec<_>>();
        let url = |cred: &str, app: &str| format!("http://{cred}127.0.0.1:{port}/git/{app}.git");

        let work = tmp.path().join("work");
        std::fs::create_dir_all(&work).unwrap();
        assert!(
            git(work.clone(), s(&["init", "-q", "-b", "main"]))
                .await
                .status
                .success()
        );
        // Enough content that git gzips its requests.
        for i in 0..200 {
            std::fs::write(
                work.join(format!("f{i}.txt")),
                format!("file {i}\n").repeat(50),
            )
            .unwrap();
        }
        git(work.clone(), s(&["add", "."])).await;
        assert!(
            git(work.clone(), s(&["commit", "-q", "-m", "one"]))
                .await
                .status
                .success()
        );

        // No credentials: refused with a challenge.
        let out = git(work.clone(), s(&["ls-remote", &url("", "up")])).await;
        assert!(!out.status.success());
        // Wrong token.
        let out = git(
            work.clone(),
            s(&["push", "-q", &url("lh:nope@", "up"), "main"]),
        )
        .await;
        assert!(!out.status.success());
        // The app's deploy token pushes to its own repo only.
        let out = git(
            work.clone(),
            s(&["push", "-q", &url("lh:app-secret@", "up"), "main"]),
        )
        .await;
        assert!(
            out.status.success(),
            "{}",
            String::from_utf8_lossy(&out.stderr)
        );
        let out = git(
            work.clone(),
            s(&["push", "-q", &url("lh:app-secret@", "other"), "main"]),
        )
        .await;
        assert!(!out.status.success());
        // An admin is told the app doesn't exist.
        let out = git(work.clone(), s(&["ls-remote", &url("lh:admin@", "other")])).await;
        assert!(!out.status.success());

        let head =
            String::from_utf8(git(work.clone(), s(&["rev-parse", "HEAD"])).await.stdout).unwrap();
        // A second commit: main is guarded, so even the admin token can't
        // move it with a push (only `lh ship` does), but a branch is fine.
        std::fs::write(work.join("b.txt"), "two").unwrap();
        git(work.clone(), s(&["add", "."])).await;
        git(work.clone(), s(&["commit", "-q", "-m", "two"])).await;
        let out = git(
            work.clone(),
            s(&["push", "-q", &url("lh:admin@", "up"), "main"]),
        )
        .await;
        assert!(!out.status.success(), "main must not move by push");
        assert!(
            String::from_utf8_lossy(&out.stderr).contains("only moves through"),
            "{}",
            String::from_utf8_lossy(&out.stderr)
        );
        let out = git(
            work.clone(),
            s(&[
                "push",
                "-q",
                &url("lh:admin@", "up"),
                "HEAD:refs/heads/work",
            ]),
        )
        .await;
        assert!(
            out.status.success(),
            "{}",
            String::from_utf8_lossy(&out.stderr)
        );

        for version in ["0", "2"] {
            let dest = tmp.path().join(format!("clone-v{version}"));
            let out = git(
                tmp.path().to_path_buf(),
                s(&[
                    "-c",
                    &format!("protocol.version={version}"),
                    "clone",
                    "-q",
                    &url("lh:admin@", "up"),
                    dest.to_str().unwrap(),
                ]),
            )
            .await;
            assert!(
                out.status.success(),
                "v{version}: {}",
                String::from_utf8_lossy(&out.stderr)
            );
            let got = String::from_utf8(git(dest.clone(), s(&["rev-parse", "HEAD"])).await.stdout)
                .unwrap();
            assert_eq!(got, head, "protocol v{version}");
            assert!(dest.join("f199.txt").exists());
        }
        // Deleting main is refused too.
        let out = git(
            work.clone(),
            s(&["push", "-q", &url("lh:admin@", "up"), ":main"]),
        )
        .await;
        assert!(!out.status.success(), "main must not be deleted by push");
        // Force-free history rewrite is refused: a non-fast-forward push fails.
        git(work.clone(), s(&["reset", "-q", "--hard", "HEAD~1"])).await;
        std::fs::write(work.join("c.txt"), "diverge").unwrap();
        git(work.clone(), s(&["add", "."])).await;
        git(work.clone(), s(&["commit", "-q", "-m", "diverge"])).await;
        let out = git(
            work.clone(),
            s(&["push", "-q", &url("lh:admin@", "up"), "main"]),
        )
        .await;
        assert!(!out.status.success());
    }
}
