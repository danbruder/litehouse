//! Artifacts: prebuilt app binaries uploaded from wherever the app was built
//! (a Claude cloud session, a laptop, CI), deployed without `docker build`
//! or a registry.
//!
//! An artifact is a `.tar.gz` whose entries all live under `app/`. It is
//! uploaded for one commit (`PUT /api/apps/<app>/artifacts/<sha>`), and that
//! commit must already be in the app's litehouse repo (see
//! `crate::git_host`): its `litehouse.toml` says how to run it. So what runs
//! can always be traced to source on this server.
//!
//! To deploy one, litehouse turns it into a local image: it creates a
//! container from a stock base image, copies the tarball in at `/`, and
//! commits it as `litehouse-artifact/<app>:<sha>`. From there the normal
//! deploy engine takes over, exactly as for a pulled image.
//!
//! Tarballs and their metadata live in `{data_dir}/artifacts/<app>/` (the
//! newest [`KEEP_LOCAL`] plus the deployed one) and in S3 under
//! `artifacts/<app>/` (the newest [`KEEP_S3`] plus the deployed one), so a
//! rollback or a restore on a fresh machine never needs a rebuild.

use std::collections::HashMap;
use std::path::{Path, PathBuf};

use anyhow::{Context, Result, anyhow, bail};
use bollard::Docker;
use futures_util::StreamExt;
use serde::{Deserialize, Serialize};
use sha2::{Digest, Sha256};
use sqlx::{Pool, Sqlite};
use tokio::io::AsyncWriteExt;
use tracing::{info, warn};

use crate::{db, docker};

/// Local image repo for materialized artifacts: `litehouse-artifact/<app>`.
pub const IMAGE_REPO_PREFIX: &str = "litehouse-artifact/";

/// Base image when `litehouse.toml` names none: glibc, libgcc, CA
/// certificates and tzdata, no shell. Runs static (musl) binaries and
/// binaries linked against glibc 2.36 or older.
pub const DEFAULT_BASE_IMAGE: &str = "gcr.io/distroless/cc-debian12";

/// Largest artifact accepted, compressed.
pub const MAX_ARTIFACT_BYTES: u64 = 500 * 1024 * 1024;

/// Tarballs kept on this server per app (plus the deployed one).
pub const KEEP_LOCAL: usize = 3;

/// Tarballs kept in S3 per app (plus the deployed one).
pub const KEEP_S3: usize = 10;

/// How to run an artifact: the `[run]` table of `litehouse.toml`.
#[derive(Debug, Clone, PartialEq, Eq, Serialize, Deserialize)]
pub struct RunConfig {
    /// Exec form, e.g. `["/app/gex", "serve"]`. The program must be under
    /// `/app/`.
    pub command: Vec<String>,
    /// The TCP port the app listens on (on 0.0.0.0).
    pub port: u16,
    /// Base image to run on; [`DEFAULT_BASE_IMAGE`] when absent.
    #[serde(default, skip_serializing_if = "Option::is_none")]
    pub base: Option<String>,
    /// User to run as (`10001`, `10001:10001` or a name the base image
    /// knows); the base image's default (root for distroless) when absent.
    /// Set it to the user an app's old Dockerfile used, so files it wrote
    /// under `/data` stay writable and rolling back to that image works.
    #[serde(default, skip_serializing_if = "Option::is_none")]
    pub user: Option<String>,
    /// UDP ports published 1:1 on the host, for protocols that can't go
    /// through Caddy (WebRTC media): what a Dockerfile's `EXPOSE <port>/udp`
    /// does. Raw TCP ports stay an operator's choice, in the app's
    /// [`docker::PUBLISH_TCP_ENV_VAR`] env var.
    #[serde(default, skip_serializing_if = "Vec::is_empty")]
    pub udp_ports: Vec<u16>,
}

impl RunConfig {
    /// The ports the image exposes, as Docker writes them (`8080/tcp`).
    /// [`docker::run`] publishes the UDP ones on the host.
    fn exposed_ports(&self) -> HashMap<String, HashMap<(), ()>> {
        std::iter::once(format!("{}/tcp", self.port))
            .chain(self.udp_ports.iter().map(|p| format!("{p}/udp")))
            .map(|key| (key, HashMap::new()))
            .collect()
    }

    pub fn base_image(&self) -> &str {
        self.base.as_deref().unwrap_or(DEFAULT_BASE_IMAGE)
    }
}

#[derive(Deserialize)]
struct LitehouseToml {
    run: RunConfig,
}

/// Parse and check `litehouse.toml`. Only `[run]` matters to the server;
/// other tables (`[build]`) are for the client.
pub fn parse_litehouse_toml(text: &str) -> Result<RunConfig> {
    let parsed: LitehouseToml = toml::from_str(text).context("litehouse.toml is not valid")?;
    let run = parsed.run;
    let program = run
        .command
        .first()
        .ok_or_else(|| anyhow!("litehouse.toml: run.command is empty"))?;
    if !program.starts_with("/app/") || program.contains("/../") || program.ends_with('/') {
        bail!(
            "litehouse.toml: run.command must start with a program under /app/ (got '{program}')"
        );
    }
    if run.port == 0 {
        bail!("litehouse.toml: run.port must be 1-65535");
    }
    if run.udp_ports.contains(&0) {
        bail!("litehouse.toml: run.udp_ports must be 1-65535");
    }
    if let Some(base) = &run.base
        && (base.is_empty() || base.starts_with('-') || base.chars().any(char::is_whitespace))
    {
        bail!("litehouse.toml: run.base is not an image reference");
    }
    if let Some(user) = &run.user
        && (user.is_empty()
            || user.starts_with('-')
            || !user
                .chars()
                .all(|c| c.is_ascii_alphanumeric() || matches!(c, '_' | '-' | ':' | '.')))
    {
        bail!("litehouse.toml: run.user must be a uid, uid:gid or user name");
    }
    Ok(run)
}

/// What litehouse records about a stored artifact (`<sha>.json`).
#[derive(Debug, Clone, PartialEq, Eq, Serialize, Deserialize)]
pub struct ArtifactMeta {
    pub app: String,
    pub sha: String,
    /// Hex sha256 of the `.tar.gz`.
    pub sha256: String,
    pub size: u64,
    pub run: RunConfig,
    pub uploaded_at: String,
}

/// A full git commit id (sha1 or sha256), lowercase hex.
pub fn valid_sha(sha: &str) -> bool {
    (sha.len() == 40 || sha.len() == 64)
        && sha
            .chars()
            .all(|c| c.is_ascii_digit() || ('a'..='f').contains(&c))
}

pub fn image_tag(app: &str, sha: &str) -> String {
    format!("{IMAGE_REPO_PREFIX}{app}:{sha}")
}

/// `(app, sha)` when `image` is a materialized artifact's tag.
pub fn parse_image_tag(image: &str) -> Option<(&str, &str)> {
    let rest = image.strip_prefix(IMAGE_REPO_PREFIX)?;
    let (app, sha) = rest.split_once(':')?;
    (crate::git_host::app_name_from_segment(app) == Some(app) && valid_sha(sha))
        .then_some((app, sha))
}

pub fn app_dir(app: &str) -> Result<PathBuf> {
    let name = crate::git_host::app_name_from_segment(app)
        .ok_or_else(|| anyhow!("invalid app name '{app}'"))?;
    Ok(crate::config::get_data_dir()
        .map_err(|e| anyhow!("failed to resolve data dir: {e}"))?
        .join("artifacts")
        .join(name))
}

fn tarball_path(dir: &Path, sha: &str) -> PathBuf {
    dir.join(format!("{sha}.tar.gz"))
}

fn meta_path(dir: &Path, sha: &str) -> PathBuf {
    dir.join(format!("{sha}.json"))
}

/// `[run]` from `litehouse.toml` at commit `sha` in the app's repo. Fails
/// when the commit isn't there, so only pushed code can be deployed.
pub async fn run_config_at(app: &str, sha: &str) -> Result<RunConfig> {
    parse_litehouse_toml(&litehouse_toml_at(app, sha).await?)
}

/// `[check] command` from `litehouse.toml` at commit `sha`, if it has one.
/// When it does, a deploy through `lh ship` must say the checks passed.
pub async fn check_command_at(app: &str, sha: &str) -> Result<Option<String>> {
    Ok(check_command(&litehouse_toml_at(app, sha).await?))
}

/// `[check] command` of a litehouse.toml (blank counts as none).
pub fn check_command(text: &str) -> Option<String> {
    #[derive(Deserialize, Default)]
    struct Check {
        command: Option<String>,
    }
    #[derive(Deserialize)]
    struct WithCheck {
        #[serde(default)]
        check: Check,
    }
    toml::from_str::<WithCheck>(text)
        .ok()?
        .check
        .command
        .filter(|c| !c.trim().is_empty())
}

/// The text of `litehouse.toml` at commit `sha` in the app's repo. Fails
/// when the commit isn't there, so only pushed code can be deployed.
async fn litehouse_toml_at(app: &str, sha: &str) -> Result<String> {
    if !valid_sha(sha) {
        bail!("'{sha}' is not a full commit sha");
    }
    let repo = crate::git_host::repo_path(app)?;
    let exists = tokio::process::Command::new("git")
        .args(["cat-file", "-e", &format!("{sha}^{{commit}}")])
        .stderr(std::process::Stdio::null())
        .current_dir(&repo)
        .status()
        .await
        .map(|s| s.success())
        .unwrap_or(false);
    if !repo.join("HEAD").exists() || !exists {
        bail!(
            "commit {sha} is not in {app}'s repo on litehouse; push it first (lh repo remote {app})"
        );
    }
    let out = tokio::process::Command::new("git")
        .args(["show", &format!("{sha}:litehouse.toml")])
        .current_dir(&repo)
        .output()
        .await
        .context("failed to run git show")?;
    if !out.status.success() {
        bail!("commit {sha} has no litehouse.toml at the repo root");
    }
    Ok(String::from_utf8_lossy(&out.stdout).into_owned())
}

/// Check a tarball: gzip, every entry under `app/` with no `..`, only
/// regular files, directories and symlinks, and `program` among them.
pub fn check_tarball(path: &Path, program: &str) -> Result<()> {
    let file = std::fs::File::open(path).context("failed to open artifact")?;
    let mut archive = tar::Archive::new(flate2::read::GzDecoder::new(file));
    let want = program.trim_start_matches('/');
    let mut found = false;
    let mut count = 0usize;
    for entry in archive.entries().context("artifact is not a .tar.gz")? {
        let entry = entry.context("artifact is not a valid .tar.gz")?;
        let p = entry.path().context("bad path in artifact")?.into_owned();
        let s = p.to_string_lossy();
        let s = s.trim_start_matches("./");
        if p.is_absolute()
            || p.components()
                .any(|c| matches!(c, std::path::Component::ParentDir))
        {
            bail!("artifact entry '{s}' escapes app/");
        }
        if s != "app" && s != "app/" && !s.starts_with("app/") {
            bail!("artifact entry '{s}' is outside app/ (pack your output folder as app/)");
        }
        use tar::EntryType;
        match entry.header().entry_type() {
            EntryType::Regular | EntryType::Directory | EntryType::Symlink => {}
            other => bail!("artifact entry '{s}' has unsupported type {other:?}"),
        }
        if s.trim_end_matches('/') == want && entry.header().entry_type() == tar::EntryType::Regular
        {
            found = true;
        }
        count += 1;
    }
    if count == 0 {
        bail!("artifact is empty");
    }
    if !found {
        bail!("artifact has no {program} (litehouse.toml run.command)");
    }
    Ok(())
}

/// Store an uploaded artifact for `sha`, after checking the commit is in
/// the repo, the checksum (when given) matches and the tarball is sound.
/// Replaces an earlier upload for the same sha.
pub async fn store(
    app: &str,
    sha: &str,
    mut body: axum::body::Body,
    expected_sha256: Option<&str>,
) -> Result<ArtifactMeta> {
    let run = run_config_at(app, sha).await?;
    let dir = app_dir(app)?;
    tokio::fs::create_dir_all(&dir)
        .await
        .with_context(|| format!("failed to create {}", dir.display()))?;
    let tmp = dir.join(format!(".{sha}.upload-{}", uuid::Uuid::new_v4()));
    let result = async {
        let mut file = tokio::fs::File::create(&tmp)
            .await
            .context("failed to create upload file")?;
        let mut hasher = Sha256::new();
        let mut size: u64 = 0;
        while let Some(chunk) = body.next().await {
            let chunk = chunk.context("upload was interrupted")?;
            size += chunk.len() as u64;
            if size > MAX_ARTIFACT_BYTES {
                bail!("artifact is over {} MB", MAX_ARTIFACT_BYTES / 1024 / 1024);
            }
            hasher.update(&chunk);
            file.write_all(&chunk)
                .await
                .context("failed to write upload")?;
        }
        file.flush().await?;
        drop(file);
        let sha256 = hex::encode(hasher.finalize());
        if let Some(expected) = expected_sha256
            && !expected.eq_ignore_ascii_case(&sha256)
        {
            bail!("checksum mismatch: got sha256 {sha256}, expected {expected}");
        }
        let program = run.command[0].clone();
        let check_path = tmp.clone();
        tokio::task::spawn_blocking(move || check_tarball(&check_path, &program))
            .await
            .context("tarball check panicked")??;
        Ok((sha256, size))
    }
    .await;
    let (sha256, size) = match result {
        Ok(v) => v,
        Err(e) => {
            let _ = tokio::fs::remove_file(&tmp).await;
            return Err(e);
        }
    };
    tokio::fs::rename(&tmp, tarball_path(&dir, sha)).await?;
    let meta = ArtifactMeta {
        app: app.to_string(),
        sha: sha.to_string(),
        sha256,
        size,
        run,
        uploaded_at: chrono::Utc::now().to_rfc3339(),
    };
    tokio::fs::write(meta_path(&dir, sha), serde_json::to_vec_pretty(&meta)?).await?;
    info!("stored artifact {app}@{sha} ({size} bytes)");
    Ok(meta)
}

/// Stored artifacts for an app, newest upload first.
pub async fn list_local(app: &str) -> Result<Vec<ArtifactMeta>> {
    let dir = app_dir(app)?;
    let mut metas = Vec::new();
    let Ok(mut entries) = tokio::fs::read_dir(&dir).await else {
        return Ok(metas);
    };
    while let Some(entry) = entries.next_entry().await? {
        let name = entry.file_name().to_string_lossy().into_owned();
        let Some(sha) = name.strip_suffix(".json") else {
            continue;
        };
        if !valid_sha(sha) || !tarball_path(&dir, sha).exists() {
            continue;
        }
        match tokio::fs::read(entry.path())
            .await
            .map(|b| serde_json::from_slice::<ArtifactMeta>(&b))
        {
            Ok(Ok(meta)) => metas.push(meta),
            _ => warn!("unreadable artifact metadata {}", entry.path().display()),
        }
    }
    metas.sort_by(|a, b| b.uploaded_at.cmp(&a.uploaded_at));
    Ok(metas)
}

/// Which of `metas` (newest first) to delete: all but the newest `keep`,
/// never the `protect`ed (deployed) sha.
pub fn to_prune<'a>(
    metas: &'a [ArtifactMeta],
    keep: usize,
    protect: Option<&str>,
) -> Vec<&'a ArtifactMeta> {
    metas
        .iter()
        .skip(keep)
        .filter(|m| Some(m.sha.as_str()) != protect)
        .collect()
}

/// The sha of the artifact an app runs now, if it runs one.
async fn deployed_sha(pool: &Pool<Sqlite>, app: &str) -> Option<String> {
    let image = db::app::get_by_name(pool, app).await.ok()??.image?;
    parse_image_tag(&image).map(|(_, sha)| sha.to_string())
}

/// Delete old local tarballs and their images, keeping [`KEEP_LOCAL`] and
/// the deployed one.
pub async fn prune_local(pool: &Pool<Sqlite>, docker: &Docker, app: &str) -> Result<()> {
    let metas = list_local(app).await?;
    let protect = deployed_sha(pool, app).await;
    let dir = app_dir(app)?;
    for meta in to_prune(&metas, KEEP_LOCAL, protect.as_deref()) {
        let _ = tokio::fs::remove_file(tarball_path(&dir, &meta.sha)).await;
        let _ = tokio::fs::remove_file(meta_path(&dir, &meta.sha)).await;
        let _ = docker
            .remove_image(&image_tag(app, &meta.sha), None, None)
            .await;
        info!("pruned local artifact {app}@{}", meta.sha);
    }
    Ok(())
}

// ---------------------------------------------------------------------
// S3
// ---------------------------------------------------------------------

pub fn s3_prefix(prefix: Option<&str>, app: &str) -> String {
    match prefix.filter(|p| !p.is_empty()) {
        Some(p) => format!("{p}/artifacts/{app}/"),
        None => format!("artifacts/{app}/"),
    }
}

pub fn s3_key(prefix: Option<&str>, app: &str, sha: &str, ext: &str) -> String {
    format!("{}{sha}.{ext}", s3_prefix(prefix, app))
}

/// Upload an artifact to S3 (once: an object already there is left alone),
/// then prune the app's artifacts there to [`KEEP_S3`] plus the deployed
/// one. A no-op without S3 configured.
pub async fn upload_to_s3(pool: &Pool<Sqlite>, app: &str, sha: &str) -> Result<()> {
    let Some(cfg) = db::system_config::get_s3_config(pool).await? else {
        return Ok(());
    };
    let client = crate::backup::s3_client(&cfg);
    let prefix = cfg.path_prefix.as_deref();
    let dir = app_dir(app)?;
    let existing = crate::backup::list_keys(&client, &cfg.bucket, &s3_prefix(prefix, app)).await?;
    for ext in ["tar.gz", "json"] {
        let key = s3_key(prefix, app, sha, ext);
        if existing.contains(&key) {
            continue;
        }
        let local = dir.join(format!("{sha}.{ext}"));
        crate::backup::upload_file(&client, &cfg.bucket, &key, &local).await?;
    }

    // Prune: metas in S3, newest first.
    let mut metas = Vec::new();
    let tmp = tempfile::tempdir()?;
    for key in existing.iter().filter(|k| k.ends_with(".json")) {
        let dest = tmp.path().join("meta.json");
        if crate::backup::download_file(&client, &cfg.bucket, key, &dest)
            .await
            .is_ok()
            && let Ok(meta) = serde_json::from_slice::<ArtifactMeta>(&std::fs::read(&dest)?)
        {
            metas.push(meta);
        }
    }
    if !metas.iter().any(|m| m.sha == sha)
        && let Ok(bytes) = std::fs::read(meta_path(&dir, sha))
        && let Ok(meta) = serde_json::from_slice::<ArtifactMeta>(&bytes)
    {
        metas.push(meta);
    }
    metas.sort_by(|a, b| b.uploaded_at.cmp(&a.uploaded_at));
    let protect = deployed_sha(pool, app).await;
    let doomed: Vec<String> = to_prune(&metas, KEEP_S3, protect.as_deref())
        .into_iter()
        .flat_map(|m| {
            [
                s3_key(prefix, app, &m.sha, "tar.gz"),
                s3_key(prefix, app, &m.sha, "json"),
            ]
        })
        .collect();
    if !doomed.is_empty() {
        crate::backup::delete_keys(&client, &cfg.bucket, &doomed).await?;
    }
    Ok(())
}

/// Make sure the artifact is on disk, fetching it from S3 when it isn't
/// (a fresh machine after `lh restore`, or an old rollback).
pub async fn ensure_local(pool: &Pool<Sqlite>, app: &str, sha: &str) -> Result<ArtifactMeta> {
    let dir = app_dir(app)?;
    if !(tarball_path(&dir, sha).exists() && meta_path(&dir, sha).exists()) {
        let cfg = db::system_config::get_s3_config(pool)
            .await?
            .ok_or_else(|| {
                anyhow!("artifact {app}@{sha} isn't on this server and S3 isn't configured")
            })?;
        let client = crate::backup::s3_client(&cfg);
        let prefix = cfg.path_prefix.as_deref();
        tokio::fs::create_dir_all(&dir).await?;
        for ext in ["json", "tar.gz"] {
            crate::backup::download_file(
                &client,
                &cfg.bucket,
                &s3_key(prefix, app, sha, ext),
                &dir.join(format!("{sha}.{ext}")),
            )
            .await
            .with_context(|| format!("artifact {app}@{sha} is not on this server or in S3"))?;
        }
    }
    let meta: ArtifactMeta = serde_json::from_slice(&tokio::fs::read(meta_path(&dir, sha)).await?)
        .context("bad artifact metadata")?;
    Ok(meta)
}

// ---------------------------------------------------------------------
// Images
// ---------------------------------------------------------------------

/// Get `image` onto this Docker host: pull it, or for an artifact tag,
/// build it from the stored artifact.
pub async fn ensure_image(
    pool: &Pool<Sqlite>,
    docker_conn: &Docker,
    image: &str,
    ghcr_token: Option<&str>,
) -> Result<()> {
    match parse_image_tag(image) {
        Some((app, sha)) => materialize(pool, docker_conn, app, sha).await,
        None => {
            docker::pull(docker_conn, image, ghcr_token)
                .await
                .context("failed to pull image")?;
            Ok(())
        }
    }
}

/// Build `litehouse-artifact/<app>:<sha>` from the stored tarball, unless it
/// exists already: create a container from the base image, copy the
/// tarball in at `/`, commit. No `docker build`, nothing compiled.
pub async fn materialize(
    pool: &Pool<Sqlite>,
    docker_conn: &Docker,
    app: &str,
    sha: &str,
) -> Result<()> {
    use bollard::container::{
        Config, CreateContainerOptions, RemoveContainerOptions, UploadToContainerOptions,
    };
    use bollard::image::CommitContainerOptions;

    let tag = image_tag(app, sha);
    if docker_conn.inspect_image(&tag).await.is_ok() {
        return Ok(());
    }
    let meta = ensure_local(pool, app, sha).await?;
    let base = meta.run.base_image().to_string();
    docker::pull(docker_conn, &base, None)
        .await
        .with_context(|| format!("failed to pull base image {base}"))?;

    let name = format!("litehouse-artifact-{app}");
    let remove = || async {
        let _ = docker_conn
            .remove_container(
                &name,
                Some(RemoveContainerOptions {
                    force: true,
                    ..Default::default()
                }),
            )
            .await;
    };
    remove().await;

    let labels = HashMap::from([
        ("litehouse.app".to_string(), app.to_string()),
        ("litehouse.sha".to_string(), sha.to_string()),
    ]);
    let config = Config {
        image: Some(base.clone()),
        entrypoint: Some(meta.run.command.clone()),
        working_dir: Some("/app".to_string()),
        user: meta.run.user.clone(),
        exposed_ports: Some(meta.run.exposed_ports()),
        labels: Some(labels),
        ..Default::default()
    };
    docker_conn
        .create_container(
            Some(CreateContainerOptions {
                name: name.clone(),
                platform: None,
            }),
            config,
        )
        .await
        .context("failed to create the artifact container")?;

    let result = async {
        let bytes = tokio::fs::read(tarball_path(&app_dir(app)?, sha)).await?;
        docker_conn
            .upload_to_container(
                &name,
                Some(UploadToContainerOptions {
                    path: "/".to_string(),
                    ..Default::default()
                }),
                hyper::Body::from(bytes),
            )
            .await
            .context("failed to copy the artifact into the container")?;
        docker_conn
            .commit_container(
                CommitContainerOptions {
                    container: name.clone(),
                    repo: format!("{IMAGE_REPO_PREFIX}{app}"),
                    tag: sha.to_string(),
                    comment: format!("litehouse artifact for {app}@{sha}"),
                    pause: false,
                    ..Default::default()
                },
                Config::<String>::default(),
            )
            .await
            .context("failed to commit the artifact image")?;
        Ok::<_, anyhow::Error>(())
    }
    .await;
    remove().await;
    result?;
    info!("built image {tag} from its artifact on {base}");
    Ok(())
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn litehouse_toml() {
        let run = parse_litehouse_toml(
            "[build]\ncommand = \"./build.sh\"\n\n[run]\ncommand = [\"/app/gex\", \"serve\"]\nport = 4000\n",
        )
        .unwrap();
        assert_eq!(run.command, vec!["/app/gex", "serve"]);
        assert_eq!(run.port, 4000);
        assert_eq!(run.base_image(), DEFAULT_BASE_IMAGE);

        let with_base = parse_litehouse_toml(
            "[run]\ncommand = [\"/app/up\"]\nport = 8080\nbase = \"alpine:3.24\"\n",
        )
        .unwrap();
        assert_eq!(with_base.base_image(), "alpine:3.24");
        let with_user = parse_litehouse_toml(
            "[run]\ncommand = [\"/app/up\"]\nport = 8080\nuser = \"10001:10001\"\n",
        )
        .unwrap();
        assert_eq!(with_user.user.as_deref(), Some("10001:10001"));

        assert_eq!(run.exposed_ports().len(), 1);
        let with_udp = parse_litehouse_toml(
            "[run]\ncommand = [\"/app/sfu\"]\nport = 7880\nudp_ports = [7882, 7883]\n",
        )
        .unwrap();
        let mut ports: Vec<_> = with_udp.exposed_ports().into_keys().collect();
        ports.sort();
        assert_eq!(ports, ["7880/tcp", "7882/udp", "7883/udp"]);

        for bad in [
            "[run]\ncommand = [\"/app/x\"]\nport = 80\nudp_ports = [0]\n",
            "[run]\ncommand = [\"/app/x\"]\nport = 80\nudp_ports = [70000]\n",
            "[run]\ncommand = []\nport = 80\n",
            "[run]\ncommand = [\"/bin/sh\"]\nport = 80\n",
            "[run]\ncommand = [\"/app/../bin/sh\"]\nport = 80\n",
            "[run]\ncommand = [\"/app/x\"]\nport = 0\n",
            "[run]\ncommand = [\"/app/x\"]\nport = 70000\n",
            "[run]\ncommand = [\"/app/x\"]\nport = 80\nbase = \"--privileged\"\n",
            "[run]\ncommand = [\"/app/x\"]\nport = 80\nuser = \"root; rm\"\n",
            "[run]\ncommand = [\"/app/x\"]\nport = 80\nuser = \"\"\n",
            "no run table",
        ] {
            assert!(parse_litehouse_toml(bad).is_err(), "{bad}");
        }
    }

    #[test]
    fn image_tags() {
        let sha = "a".repeat(40);
        let tag = image_tag("up", &sha);
        assert_eq!(tag, format!("litehouse-artifact/up:{sha}"));
        assert_eq!(parse_image_tag(&tag), Some(("up", sha.as_str())));
        assert_eq!(parse_image_tag("ghcr.io/danbruder/up:latest"), None);
        assert_eq!(parse_image_tag("litehouse-artifact/up:latest"), None);
        assert_eq!(
            parse_image_tag(&format!("litehouse-artifact/Up:{sha}")),
            None
        );
        assert!(valid_sha(&"0123456789abcdef".repeat(4)));
        assert!(!valid_sha("abc123"));
        assert!(!valid_sha(&"A".repeat(40)));
    }

    fn tarball(entries: &[(&str, &[u8])]) -> tempfile::NamedTempFile {
        let file = tempfile::NamedTempFile::new().unwrap();
        let gz = flate2::write::GzEncoder::new(file.reopen().unwrap(), flate2::Compression::fast());
        let mut builder = tar::Builder::new(gz);
        for (path, data) in entries {
            let mut header = tar::Header::new_gnu();
            header.set_size(data.len() as u64);
            header.set_mode(0o755);
            header.set_cksum();
            builder.append_data(&mut header, path, *data).unwrap();
        }
        builder.into_inner().unwrap().finish().unwrap();
        file
    }

    #[test]
    fn tarball_checks() {
        let good = tarball(&[("app/up", b"bin"), ("app/static/app.css", b"css")]);
        check_tarball(good.path(), "/app/up").unwrap();
        assert!(check_tarball(good.path(), "/app/missing").is_err());

        let outside = tarball(&[("app/up", b"bin"), ("etc/passwd", b"x")]);
        assert!(check_tarball(outside.path(), "/app/up").is_err());

        let not_gzip = tempfile::NamedTempFile::new().unwrap();
        std::fs::write(not_gzip.path(), b"plain").unwrap();
        assert!(check_tarball(not_gzip.path(), "/app/up").is_err());
    }

    fn meta(sha: char, at: &str) -> ArtifactMeta {
        ArtifactMeta {
            app: "up".into(),
            sha: sha.to_string().repeat(40),
            sha256: String::new(),
            size: 0,
            run: RunConfig {
                command: vec!["/app/up".into()],
                port: 80,
                base: None,
                user: None,
                udp_ports: vec![],
            },
            uploaded_at: at.into(),
        }
    }

    #[test]
    fn pruning_keeps_newest_and_deployed() {
        // Newest first.
        let metas = vec![
            meta('d', "4"),
            meta('c', "3"),
            meta('b', "2"),
            meta('a', "1"),
        ];
        let doomed: Vec<_> = to_prune(&metas, 2, None)
            .into_iter()
            .map(|m| m.sha.clone())
            .collect();
        assert_eq!(doomed, vec!["b".repeat(40), "a".repeat(40)]);
        let protect = "a".repeat(40);
        let doomed: Vec<_> = to_prune(&metas, 2, Some(&protect))
            .into_iter()
            .map(|m| m.sha.clone())
            .collect();
        assert_eq!(doomed, vec!["b".repeat(40)]);
        assert!(to_prune(&metas, 10, None).is_empty());
    }

    #[test]
    fn s3_layout() {
        let sha = "a".repeat(40);
        assert_eq!(
            s3_key(Some("prod"), "up", &sha, "tar.gz"),
            format!("prod/artifacts/up/{sha}.tar.gz")
        );
        assert_eq!(
            s3_key(None, "up", &sha, "json"),
            format!("artifacts/up/{sha}.json")
        );
    }

    /// A test data dir with the app's bare repo holding one commit whose
    /// litehouse.toml is `toml`. Returns (data dir guard, sha).
    async fn repo_with_commit(
        app: &str,
        toml: Option<&str>,
    ) -> (tempfile::TempDir, tempfile::TempDir, String) {
        let data = tempfile::tempdir().unwrap();
        let cfg = tempfile::tempdir().unwrap();
        crate::config::set_test_dirs(data.path().to_path_buf(), cfg.path().to_path_buf()).unwrap();
        let bare = crate::git_host::repo_path(app).unwrap();
        crate::git_host::ensure_bare_repo(&bare).await.unwrap();
        let work = data.path().join("work");
        std::fs::create_dir_all(&work).unwrap();
        let git = |args: &[&str]| {
            let out = std::process::Command::new("git")
                .args(args)
                .current_dir(&work)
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
            String::from_utf8(out.stdout).unwrap()
        };
        git(&["init", "-q", "-b", "main"]);
        std::fs::write(work.join("README"), "hi").unwrap();
        if let Some(t) = toml {
            std::fs::write(work.join("litehouse.toml"), t).unwrap();
        }
        git(&["add", "."]);
        git(&["commit", "-q", "-m", "one"]);
        git(&["push", "-q", bare.to_str().unwrap(), "main"]);
        let sha = git(&["rev-parse", "HEAD"]).trim().to_string();
        (data, cfg, sha)
    }

    fn body_of(file: &tempfile::NamedTempFile) -> axum::body::Body {
        axum::body::Body::from(std::fs::read(file.path()).unwrap())
    }

    #[tokio::test]
    async fn store_checks_commit_config_checksum_and_tarball() {
        let toml = "[run]\ncommand = [\"/app/up\", \"serve\"]\nport = 8080\n";
        let (_data, _cfg, sha) = repo_with_commit("up", Some(toml)).await;
        let good = tarball(&[("app/up", b"#!/bin/sh\n"), ("app/static/a.css", b"x")]);

        // A commit that isn't in the repo.
        let other = "b".repeat(40);
        let err = store("up", &other, body_of(&good), None).await.unwrap_err();
        assert!(format!("{err:#}").contains("not in up's repo"), "{err:#}");

        // Checksum mismatch.
        let err = store("up", &sha, body_of(&good), Some(&"0".repeat(64)))
            .await
            .unwrap_err();
        assert!(format!("{err:#}").contains("checksum mismatch"), "{err:#}");

        // The program named in litehouse.toml must be in the tarball.
        let missing = tarball(&[("app/other", b"x")]);
        assert!(store("up", &sha, body_of(&missing), None).await.is_err());

        // Good upload, with its checksum.
        let sum = hex::encode(Sha256::digest(std::fs::read(good.path()).unwrap()));
        let meta = store("up", &sha, body_of(&good), Some(&sum)).await.unwrap();
        assert_eq!(meta.sha, sha);
        assert_eq!(meta.sha256, sum);
        assert_eq!(meta.run.port, 8080);
        let listed = list_local("up").await.unwrap();
        assert_eq!(listed, vec![meta]);
        // No temp files left behind by the failed uploads.
        let leftovers = std::fs::read_dir(app_dir("up").unwrap())
            .unwrap()
            .filter(|e| {
                e.as_ref()
                    .unwrap()
                    .file_name()
                    .to_string_lossy()
                    .starts_with('.')
            })
            .count();
        assert_eq!(leftovers, 0);
    }

    #[tokio::test]
    async fn store_needs_litehouse_toml() {
        let (_data, _cfg, sha) = repo_with_commit("up", None).await;
        let good = tarball(&[("app/up", b"x")]);
        let err = store("up", &sha, body_of(&good), None).await.unwrap_err();
        assert!(format!("{err:#}").contains("no litehouse.toml"), "{err:#}");
    }

    /// Against real Docker (CI): upload an artifact, deploy it through the
    /// normal deploy engine, and check the container runs it.
    #[tokio::test]
    async fn artifact_deploys_through_the_deploy_engine() {
        let app_name = "artifact-it-test";
        let toml = format!(
            "[run]\ncommand = [\"/app/server\"]\nport = 8080\nbase = \"{}\"\n",
            crate::volume::UTILITY_IMAGE
        );
        let (_data, _cfg, sha) = repo_with_commit(app_name, Some(&toml)).await;
        let pool = crate::db::test::get_test_pool().await;
        let docker_conn = docker::connect().await.expect("connect to docker");
        let container_name = format!("{app_name}-container");
        let _ = std::process::Command::new("docker")
            .args(["rm", "-f", &container_name])
            .output();
        let _ = std::process::Command::new("docker")
            .args(["rmi", "-f", &image_tag(app_name, &sha)])
            .output();

        let app = crate::models::App::new(app_name).unwrap();
        db::app::save(&pool, &app).await.unwrap();
        crate::volume::create_app_volume(&docker_conn, &app.id)
            .await
            .expect("create app volume");

        let script: &[u8] = b"#!/bin/sh\n# Relative path: checks the working directory is /app.\nwhile true; do printf 'HTTP/1.0 200 OK\\r\\n\\r\\n%s' \"$(cat index.html)\" | nc -l -p 8080; done\n";
        let art = tarball(&[("app/server", script), ("app/index.html", b"hello")]);
        store(app_name, &sha, body_of(&art), None).await.unwrap();

        let image = image_tag(app_name, &sha);
        let deploy = crate::deploy::deploy_app(&pool, &docker_conn, app_name, &image, Some(&sha))
            .await
            .expect("deploy_app should not hard-error");
        assert_eq!(
            deploy.status, "succeeded",
            "deploy error: {:?}\n{}",
            deploy.error, deploy.log
        );

        let updated = db::app::get_by_name(&pool, app_name)
            .await
            .unwrap()
            .unwrap();
        assert_eq!(updated.image.as_deref(), Some(image.as_str()));
        assert_eq!(updated.exposed_port.as_deref(), Some("8080"));
        let inspect = docker_conn.inspect_image(&image).await.unwrap();
        assert_eq!(
            inspect.config.and_then(|c| c.entrypoint),
            Some(vec!["/app/server".to_string()])
        );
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
        assert_eq!(String::from_utf8_lossy(&state.stdout).trim(), "running");

        // The app serves the artifact's files.
        let mut body = String::new();
        for _ in 0..20 {
            let out = std::process::Command::new("docker")
                .args([
                    "exec",
                    &container_name,
                    "wget",
                    "-qO-",
                    "http://127.0.0.1:8080/index.html",
                ])
                .output()
                .unwrap();
            body = String::from_utf8_lossy(&out.stdout).into_owned();
            if body == "hello" {
                break;
            }
            tokio::time::sleep(std::time::Duration::from_millis(250)).await;
        }
        if body != "hello" {
            let logs = std::process::Command::new("docker")
                .args(["logs", &container_name])
                .output()
                .unwrap();
            let ps = std::process::Command::new("docker")
                .args(["ps", "-a", "--filter", &format!("name={container_name}")])
                .output()
                .unwrap();
            panic!(
                "app served {body:?}; logs: {} {}; ps: {}",
                String::from_utf8_lossy(&logs.stdout),
                String::from_utf8_lossy(&logs.stderr),
                String::from_utf8_lossy(&ps.stdout)
            );
        }

        // A second materialize is a no-op (the image exists).
        materialize(&pool, &docker_conn, app_name, &sha)
            .await
            .unwrap();

        let _ = std::process::Command::new("docker")
            .args(["rm", "-f", &container_name])
            .output();
        let _ = std::process::Command::new("docker")
            .args(["rmi", "-f", &image])
            .output();
        let _ = std::process::Command::new("docker")
            .args(["volume", "rm", "-f", &format!("litehouse-db-{}", app.id)])
            .output();
    }
}
