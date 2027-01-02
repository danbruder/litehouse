use anyhow::{Context, Result, anyhow};
use base64::Engine;
use base64::engine::general_purpose::STANDARD as B64;
use serde_json::json;

const API: &str = "https://api.github.com";

fn client(token: &str) -> Result<reqwest::Client> {
    use reqwest::header::{ACCEPT, AUTHORIZATION, HeaderMap, HeaderValue, USER_AGENT};

    let mut headers = HeaderMap::new();
    headers.insert(
        AUTHORIZATION,
        HeaderValue::from_str(&format!("Bearer {}", token))
            .context("building Authorization header")?,
    );
    headers.insert(USER_AGENT, HeaderValue::from_static("litehouse"));
    headers.insert(
        ACCEPT,
        HeaderValue::from_static("application/vnd.github+json"),
    );
    headers.insert(
        "X-GitHub-Api-Version",
        HeaderValue::from_static("2022-11-28"),
    );

    reqwest::Client::builder()
        .default_headers(headers)
        .build()
        .context("building GitHub HTTP client")
}

/// GitHub sealed-box encryption for Actions secrets.
///
/// GitHub Actions secrets must be encrypted client-side using libsodium's
/// "sealed box" construction against the repository's public key before
/// being sent to the API.
pub fn seal_secret_for_github(repo_public_key_b64: &str, secret: &str) -> Result<String> {
    let pk_bytes = B64
        .decode(repo_public_key_b64)
        .context("decoding repository public key (expected base64)")?;
    let pk_bytes: [u8; 32] = pk_bytes.try_into().map_err(|v: Vec<u8>| {
        anyhow!("repository public key had unexpected length: {}", v.len())
    })?;
    let mut ephemeral = [0u8; 32];
    rand::fill(&mut ephemeral);
    Ok(B64.encode(seal(&pk_bytes, ephemeral, secret.as_bytes())?))
}

/// libsodium `crypto_box_seal`: an ephemeral X25519 key, the nonce
/// blake2b-24(ephemeral_pk || recipient_pk), and XSalsa20-Poly1305 under
/// HSalsa20(shared secret). Output: ephemeral_pk || tag || ciphertext.
fn seal(recipient: &[u8; 32], ephemeral_secret: [u8; 32], msg: &[u8]) -> Result<Vec<u8>> {
    use crypto_secretbox::aead::{Aead, KeyInit};
    use x25519_dalek::{PublicKey, StaticSecret};

    let esk = StaticSecret::from(ephemeral_secret);
    let epk = PublicKey::from(&esk);
    let rpk = PublicKey::from(*recipient);
    let key = box_key(&esk, &rpk);
    let nonce = sealed_box_nonce(epk.as_bytes(), recipient);
    let ct = crypto_secretbox::XSalsa20Poly1305::new(&key)
        .encrypt(&nonce, msg)
        .map_err(|e| anyhow!("failed to seal secret: {}", e))?;
    let mut out = Vec::with_capacity(32 + ct.len());
    out.extend_from_slice(epk.as_bytes());
    out.extend_from_slice(&ct);
    Ok(out)
}

/// `crypto_box_beforenm`: HSalsa20 over the X25519 shared secret.
fn box_key(
    secret: &x25519_dalek::StaticSecret,
    public: &x25519_dalek::PublicKey,
) -> crypto_secretbox::Key {
    use salsa20::cipher::{consts::U10, generic_array::GenericArray};
    let shared = secret.diffie_hellman(public);
    salsa20::hsalsa::<U10>(
        GenericArray::from_slice(shared.as_bytes()),
        &GenericArray::default(),
    )
}

fn sealed_box_nonce(epk: &[u8; 32], recipient: &[u8; 32]) -> crypto_secretbox::Nonce {
    use blake2::digest::{Digest, consts::U24};
    let mut h = blake2::Blake2b::<U24>::new();
    h.update(epk);
    h.update(recipient);
    h.finalize()
}

#[derive(serde::Deserialize)]
struct PublicKeyResponse {
    key: String,
    key_id: String,
}

/// PUT /repos/{owner}/{repo}/actions/secrets/{name}
///
/// Sets (creates or updates) an encrypted Actions secret on a repository.
pub async fn put_actions_secret(
    token: &str,
    owner: &str,
    repo: &str,
    name: &str,
    value: &str,
) -> Result<()> {
    let http = client(token)?;

    let pk_url = format!(
        "{}/repos/{}/{}/actions/secrets/public-key",
        API, owner, repo
    );
    let resp = http
        .get(&pk_url)
        .send()
        .await
        .with_context(|| format!("fetching Actions public key for {}/{}", owner, repo))?;

    if !resp.status().is_success() {
        let status = resp.status();
        let body = resp.text().await.unwrap_or_default();
        return Err(anyhow!(
            "fetching Actions public key for {}/{} failed ({}): {}",
            owner,
            repo,
            status,
            body
        ));
    }

    let public_key: PublicKeyResponse = resp
        .json()
        .await
        .with_context(|| format!("parsing Actions public key response for {}/{}", owner, repo))?;

    let encrypted_value = seal_secret_for_github(&public_key.key, value)
        .with_context(|| format!("sealing secret {} for {}/{}", name, owner, repo))?;

    let put_url = format!("{}/repos/{}/{}/actions/secrets/{}", API, owner, repo, name);
    let body = json!({
        "encrypted_value": encrypted_value,
        "key_id": public_key.key_id,
    });

    let resp = http
        .put(&put_url)
        .json(&body)
        .send()
        .await
        .with_context(|| format!("setting Actions secret {} on {}/{}", name, owner, repo))?;

    if !resp.status().is_success() {
        let status = resp.status();
        let body = resp.text().await.unwrap_or_default();
        return Err(anyhow!(
            "setting Actions secret {} on {}/{} failed ({}): {}",
            name,
            owner,
            repo,
            status,
            body
        ));
    }

    Ok(())
}

#[derive(serde::Deserialize)]
struct ContentsResponse {
    sha: String,
}

/// Create or update a file via PUT /repos/{owner}/{repo}/contents/{path}.
///
/// Fetches the existing file's sha first (200 -> include "sha" in body to
/// update; 404 -> create a new file).
pub async fn put_file(
    token: &str,
    owner: &str,
    repo: &str,
    path: &str,
    content: &str,
    message: &str,
) -> Result<Option<String>> {
    let http = client(token)?;

    let contents_url = format!("{}/repos/{}/{}/contents/{}", API, owner, repo, path);

    let existing_sha = {
        let resp = http.get(&contents_url).send().await.with_context(|| {
            format!("checking for existing file {} in {}/{}", path, owner, repo)
        })?;

        if resp.status() == reqwest::StatusCode::NOT_FOUND {
            None
        } else if resp.status().is_success() {
            let existing: ContentsResponse = resp.json().await.with_context(|| {
                format!(
                    "parsing existing file response for {} in {}/{}",
                    path, owner, repo
                )
            })?;
            Some(existing.sha)
        } else {
            let status = resp.status();
            let body = resp.text().await.unwrap_or_default();
            return Err(anyhow!(
                "checking for existing file {} in {}/{} failed ({}): {}",
                path,
                owner,
                repo,
                status,
                body
            ));
        }
    };

    let mut body = json!({
        "message": message,
        "content": B64.encode(content.as_bytes()),
    });
    if let Some(sha) = existing_sha {
        body["sha"] = json!(sha);
    }

    let resp = http
        .put(&contents_url)
        .json(&body)
        .send()
        .await
        .with_context(|| format!("writing file {} to {}/{}", path, owner, repo))?;

    if !resp.status().is_success() {
        let status = resp.status();
        let body = resp.text().await.unwrap_or_default();
        return Err(anyhow!(
            "writing file {} to {}/{} failed ({}): {}",
            path,
            owner,
            repo,
            status,
            body
        ));
    }

    // The new commit's sha: the deploy it triggers is keyed by it.
    let written: serde_json::Value = resp.json().await.unwrap_or_default();
    Ok(written["commit"]["sha"].as_str().map(str::to_string))
}

/// What the server needs to know about a repo before wiring it up.
#[derive(Debug, Clone)]
pub struct RepoCheck {
    /// Canonical "owner/name" as GitHub spells it.
    pub full_name: String,
    pub default_branch: String,
    pub private: bool,
    /// The token can manage Actions secrets (needs admin on the repo).
    /// `None` when GitHub didn't report permissions.
    pub admin: Option<bool>,
    /// A `Dockerfile` exists at the repo root on the default branch.
    pub has_dockerfile: bool,
}

#[derive(serde::Deserialize)]
struct RepoResponse {
    full_name: String,
    default_branch: String,
    #[serde(default)]
    private: bool,
    #[serde(default)]
    permissions: Option<RepoPermissions>,
}

#[derive(serde::Deserialize)]
struct RepoPermissions {
    #[serde(default)]
    admin: bool,
}

/// GET /repos/{owner}/{repo} plus a Dockerfile probe. Fails with a readable
/// message when the token can't see the repo, so nothing gets created for a
/// typo'd or inaccessible repo.
pub async fn check_repo(token: &str, owner: &str, repo: &str) -> Result<RepoCheck> {
    let http = client(token)?;
    let resp = http
        .get(format!("{}/repos/{}/{}", API, owner, repo))
        .send()
        .await
        .with_context(|| format!("looking up {}/{} on GitHub", owner, repo))?;
    let status = resp.status();
    if status == reqwest::StatusCode::NOT_FOUND {
        return Err(anyhow!(
            "GitHub repo {}/{} wasn't found, or the server's GitHub token can't see it",
            owner,
            repo
        ));
    }
    if status == reqwest::StatusCode::UNAUTHORIZED {
        return Err(anyhow!(
            "the server's GitHub token was rejected (401): replace it in Settings"
        ));
    }
    if !status.is_success() {
        let body = resp.text().await.unwrap_or_default();
        return Err(anyhow!(
            "looking up {}/{} failed ({}): {}",
            owner,
            repo,
            status,
            body
        ));
    }
    let info: RepoResponse = resp
        .json()
        .await
        .with_context(|| format!("parsing repo response for {}/{}", owner, repo))?;

    let dockerfile = http
        .get(format!(
            "{}/repos/{}/{}/contents/Dockerfile?ref={}",
            API, owner, repo, info.default_branch
        ))
        .send()
        .await
        .with_context(|| format!("checking for a Dockerfile in {}/{}", owner, repo))?;

    Ok(RepoCheck {
        full_name: info.full_name,
        default_branch: info.default_branch,
        private: info.private,
        admin: info.permissions.map(|p| p.admin),
        has_dockerfile: dockerfile.status().is_success(),
    })
}

/// Who a token belongs to, and its classic-token scopes (`None` for
/// fine-grained tokens, which don't report scopes).
#[derive(Debug, Clone, serde::Serialize)]
pub struct TokenIdentity {
    pub login: String,
    pub scopes: Option<Vec<String>>,
}

/// GET /user: proves the token works and reads `X-OAuth-Scopes`.
pub async fn token_identity(token: &str) -> Result<TokenIdentity> {
    #[derive(serde::Deserialize)]
    struct User {
        login: String,
    }
    let resp = client(token)?
        .get(format!("{}/user", API))
        .send()
        .await
        .context("calling GitHub /user")?;
    let status = resp.status();
    if !status.is_success() {
        let body = resp.text().await.unwrap_or_default();
        return Err(anyhow!("GitHub rejected the token ({}): {}", status, body));
    }
    let scopes = resp
        .headers()
        .get("x-oauth-scopes")
        .and_then(|v| v.to_str().ok())
        .map(|v| {
            v.split(',')
                .map(|s| s.trim().to_string())
                .filter(|s| !s.is_empty())
                .collect()
        });
    let user: User = resp.json().await.context("parsing GitHub /user")?;
    Ok(TokenIdentity {
        login: user.login,
        scopes,
    })
}

#[cfg(test)]
mod tests {
    use super::*;

    /// `crypto_box_seal_open`, to check the output.
    fn unseal(recipient_secret: [u8; 32], sealed: &[u8]) -> Option<Vec<u8>> {
        use crypto_secretbox::aead::{Aead, KeyInit};
        use x25519_dalek::{PublicKey, StaticSecret};
        let sk = StaticSecret::from(recipient_secret);
        let pk = PublicKey::from(&sk);
        let epk: [u8; 32] = sealed.get(..32)?.try_into().ok()?;
        let key = box_key(&sk, &PublicKey::from(epk));
        let nonce = sealed_box_nonce(&epk, pk.as_bytes());
        crypto_secretbox::XSalsa20Poly1305::new(&key)
            .decrypt(&nonce, &sealed[32..])
            .ok()
    }

    #[test]
    fn opens_a_sealed_box_made_by_crypto_box() {
        // Made with the crypto_box 0.9 crate this replaced, for the secret
        // key [7; 32]: proves the format matches libsodium's.
        let sealed = B64
            .decode("XgKqVDViQ0Iqmo2WBf6t0N49ti5LmYSFlc0e4p4ejjRAJ3s+3c6XCQW7sg2CdpR/GrnFLZj5CQ==")
            .unwrap();
        assert_eq!(unseal([7u8; 32], &sealed).unwrap(), b"hunter2");
        let pk = x25519_dalek::PublicKey::from(&x25519_dalek::StaticSecret::from([7u8; 32]));
        assert_eq!(
            B64.encode(pk.as_bytes()),
            "E75P6uryBMf9M1j8nAByGIHRdCeBKCJ+xnTzf3/pe20="
        );
    }

    #[test]
    fn seal_secret_roundtrip() {
        let pk = x25519_dalek::PublicKey::from(&x25519_dalek::StaticSecret::from([9u8; 32]));
        let sealed = seal_secret_for_github(&B64.encode(pk.as_bytes()), "hunter2").unwrap();
        let sealed = B64.decode(sealed).unwrap();
        assert_eq!(sealed.len(), 32 + 16 + 7);
        assert_eq!(unseal([9u8; 32], &sealed).unwrap(), b"hunter2");
        assert!(
            unseal([8u8; 32], &sealed).is_none(),
            "wrong key must not open it"
        );
        assert!(seal_secret_for_github("not base64!", "x").is_err());
        assert!(seal_secret_for_github(&B64.encode([1u8; 31]), "x").is_err());
    }
}

/// Filename of the deploy workflow `lh create` commits into an app's repo.
pub const DEPLOY_WORKFLOW_FILE: &str = "litehouse-deploy.yml";

/// A GitHub Actions run of the litehouse deploy workflow.
#[derive(Debug, Clone, serde::Deserialize)]
pub struct WorkflowRun {
    pub id: u64,
    pub head_sha: String,
    /// "queued", "in_progress", "completed", ...
    pub status: String,
    /// Set once `status == "completed"`: "success", "failure", "cancelled", ...
    pub conclusion: Option<String>,
    pub html_url: String,
}

impl WorkflowRun {
    /// True once the run finished without succeeding — the image was never
    /// built/pushed, or the deploy hook call failed, so no litehouse deploy
    /// for this commit is coming.
    pub fn failed(&self) -> bool {
        self.status == "completed" && self.conclusion.as_deref() != Some("success")
    }
}

/// The newest run of the litehouse deploy workflow for a commit whose sha
/// starts with `sha_prefix` (short or full sha). `Ok(None)` when there is no
/// such run yet, or the repo has no litehouse workflow.
pub async fn deploy_run_for_sha(
    token: &str,
    owner: &str,
    repo: &str,
    sha_prefix: &str,
) -> Result<Option<WorkflowRun>> {
    #[derive(serde::Deserialize)]
    struct Runs {
        workflow_runs: Vec<WorkflowRun>,
    }

    let url = format!(
        "{}/repos/{}/{}/actions/workflows/{}/runs?per_page=30",
        API, owner, repo, DEPLOY_WORKFLOW_FILE
    );
    let resp = client(token)?
        .get(&url)
        .send()
        .await
        .with_context(|| format!("listing deploy workflow runs for {}/{}", owner, repo))?;
    if resp.status() == reqwest::StatusCode::NOT_FOUND {
        return Ok(None);
    }
    if !resp.status().is_success() {
        let status = resp.status();
        let body = resp.text().await.unwrap_or_default();
        return Err(anyhow!(
            "listing deploy workflow runs for {}/{} failed ({}): {}",
            owner,
            repo,
            status,
            body
        ));
    }
    let runs: Runs = resp.json().await.context("parsing workflow runs")?;
    Ok(newest_run_for_sha(runs.workflow_runs, sha_prefix))
}

/// Runs come back newest first; pick the first whose head sha matches.
fn newest_run_for_sha(runs: Vec<WorkflowRun>, sha_prefix: &str) -> Option<WorkflowRun> {
    let prefix = sha_prefix.to_lowercase();
    runs.into_iter()
        .find(|r| r.head_sha.to_lowercase().starts_with(&prefix))
}

#[cfg(test)]
mod run_tests {
    use super::*;

    fn run(id: u64, sha: &str, status: &str, conclusion: Option<&str>) -> WorkflowRun {
        WorkflowRun {
            id,
            head_sha: sha.to_string(),
            status: status.to_string(),
            conclusion: conclusion.map(str::to_string),
            html_url: format!("https://github.com/o/r/actions/runs/{id}"),
        }
    }

    #[test]
    fn picks_newest_run_matching_short_sha() {
        let runs = vec![
            run(3, "ffff000", "completed", Some("success")),
            run(2, "abc1234def", "completed", Some("failure")),
            run(1, "abc1234def", "completed", Some("success")),
        ];
        let found = newest_run_for_sha(runs, "ABC1234").unwrap();
        assert_eq!(found.id, 2);
        assert!(found.failed());
    }

    #[test]
    fn in_progress_and_successful_runs_are_not_failed() {
        assert!(!run(1, "a", "in_progress", None).failed());
        assert!(!run(1, "a", "completed", Some("success")).failed());
        assert!(run(1, "a", "completed", Some("cancelled")).failed());
    }
}
