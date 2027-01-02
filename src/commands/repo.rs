//! `lh repo ...`: work with the git repos litehouse hosts for each app (see
//! `crate::git_host`). Git talks to the server over HTTPS, and `lh` is its
//! credential helper, so the admin token never lands in a URL or in
//! `.git/config`.

use anyhow::{Context, Result, anyhow, bail};
use std::io::BufRead;
use std::process::Command;

use crate::config::ClientConfig;

/// The server's root URL (the client config stores the `/api` URL).
pub fn server_root(config: &ClientConfig) -> String {
    let base = config.base_url.trim_end_matches('/');
    base.strip_suffix("/api").unwrap_or(base).to_string()
}

/// Clone/push URL of an app's repo.
pub fn repo_url(config: &ClientConfig, app_name: &str) -> String {
    format!("{}/git/{app_name}.git", server_root(config))
}

/// `host[:port]` of a URL, lowercased.
fn url_host(url: &str) -> Option<String> {
    let rest = url.split_once("://").map(|(_, r)| r).unwrap_or(url);
    let host = rest.split(['/', '?', '#']).next()?;
    let host = host.rsplit_once('@').map(|(_, h)| h).unwrap_or(host);
    (!host.is_empty()).then(|| host.to_ascii_lowercase())
}

/// The value for git's `credential.<url>.helper`: this `lh` binary.
fn helper_command() -> Result<String> {
    let exe = std::env::current_exe().context("failed to find the lh binary")?;
    let exe = exe.to_str().context("lh binary path is not valid UTF-8")?;
    if exe.contains('\'') {
        bail!("lh binary path contains a quote: {exe}");
    }
    Ok(format!("!'{exe}' repo credential"))
}

/// `credential.<server>.helper=<lh>` for `git -c`.
pub fn helper_config(config: &ClientConfig) -> Result<String> {
    Ok(format!(
        "credential.{}.helper={}",
        server_root(config),
        helper_command()?
    ))
}

/// The credentials to answer git with, if the request is for our server.
pub fn credential_answer(config: &ClientConfig, request: &str) -> Option<String> {
    let token = config.api_token.as_deref().filter(|t| !t.is_empty())?;
    let mut host = None;
    let mut protocol = None;
    for line in request.lines() {
        if let Some(v) = line.strip_prefix("host=") {
            host = Some(v.to_ascii_lowercase());
        } else if let Some(v) = line.strip_prefix("protocol=") {
            protocol = Some(v.to_string());
        }
    }
    let root = server_root(config);
    let expected_protocol = root.split_once("://").map(|(p, _)| p)?;
    if protocol.as_deref() != Some(expected_protocol) || host != url_host(&root) {
        return None;
    }
    Some(format!("username=lh\npassword={token}\n"))
}

/// `lh repo credential <op>`: git's credential-helper protocol. Only `get`
/// answers; `store` and `erase` are no-ops.
pub fn credential(config: &ClientConfig, op: &str) -> Result<()> {
    if op != "get" {
        return Ok(());
    }
    let mut request = String::new();
    for line in std::io::stdin().lock().lines() {
        let line = line?;
        if line.is_empty() {
            break;
        }
        request.push_str(&line);
        request.push('\n');
    }
    if let Some(answer) = credential_answer(config, &request) {
        print!("{answer}");
    }
    Ok(())
}

fn git(args: &[&str]) -> Result<()> {
    let status = Command::new("git")
        .args(args)
        .status()
        .context("failed to run git (is it installed?)")?;
    if !status.success() {
        bail!("git {} failed ({status})", args.first().unwrap_or(&""));
    }
    Ok(())
}

fn require_token(config: &ClientConfig) -> Result<()> {
    if config.api_token.as_deref().unwrap_or("").is_empty() {
        bail!(
            "no admin token: run `lh connect <url> --token <TOKEN>` or set {}",
            crate::config::TOKEN_ENV_VAR
        );
    }
    Ok(())
}

/// `lh repo remote <app>`: point a git remote of the current repo (default
/// `origin`) at the app's litehouse repo and make `lh` its credential helper
/// in this repo's config. Repointing an existing remote also drops its extra
/// push URLs (a GitHub + litehouse "push to both" setup) and fetches, so
/// `origin/main` and upstream tracking follow litehouse from then on.
pub fn add_remote(config: &ClientConfig, app_name: &str, remote: &str) -> Result<()> {
    require_token(config)?;
    let url = repo_url(config, app_name);
    let previous = Command::new("git")
        .args(["remote", "get-url", remote])
        .output()
        .ok()
        .filter(|o| o.status.success())
        .map(|o| String::from_utf8_lossy(&o.stdout).trim().to_string());
    if previous.is_some() {
        git(&["remote", "set-url", remote, &url])?;
        // `set-url` leaves `pushurl` entries alone, and git pushes only to
        // those when any exist. Exit code 5 means there were none.
        let _ = Command::new("git")
            .args(["config", "--local", "--unset-all"])
            .arg(format!("remote.{remote}.pushurl"))
            .status();
    } else {
        git(&["remote", "add", remote, &url])?;
    }
    let key = format!("credential.{}.helper", server_root(config));
    git(&["config", "--local", &key, &helper_command()?])?;
    match previous.as_deref() {
        Some(old) if old != url => println!("Remote '{remote}' -> {url} (was {old})"),
        _ => println!("Remote '{remote}' -> {url}"),
    }
    // An empty repo has nothing to fetch yet; that's not an error.
    if Command::new("git")
        .args(["fetch", "--quiet", remote])
        .status()
        .map(|s| !s.success())
        .unwrap_or(true)
    {
        eprintln!("warning: git fetch {remote} failed; the remote is set anyway");
    }
    println!("Push with: git push {remote} HEAD:main");
    Ok(())
}

/// `lh repo clone <app> [dir]`.
pub fn clone(config: &ClientConfig, app_name: &str, dir: Option<&str>) -> Result<()> {
    require_token(config)?;
    let url = repo_url(config, app_name);
    let helper = format!(
        "credential.{}.helper={}",
        server_root(config),
        helper_command()?
    );
    let dir = dir.unwrap_or(app_name);
    // `-c` applies to the clone itself; `--config` writes it into the new
    // repo so later fetches and pushes authenticate too.
    git(&[
        "-c",
        &helper,
        "clone",
        "--origin",
        "origin",
        "--config",
        &helper,
        &url,
        dir,
    ])
}

/// `lh repo import <app> --from <url>`: copy every branch and tag of an
/// existing repo (e.g. its GitHub repo) into the app's litehouse repo.
/// Uses your own git credentials for `--from`.
pub fn import(config: &ClientConfig, app_name: &str, from: &str) -> Result<()> {
    require_token(config)?;
    if from.starts_with('-') {
        return Err(anyhow!("--from must be a URL or path, not an option"));
    }
    let tmp = tempfile::tempdir().context("failed to create a temp dir")?;
    let src = tmp.path().join("src.git");
    let src = src.to_str().context("temp path is not valid UTF-8")?;
    println!("Fetching {from} ...");
    git(&["clone", "--bare", "--quiet", from, src])?;
    let url = repo_url(config, app_name);
    let helper = format!(
        "credential.{}.helper={}",
        server_root(config),
        helper_command()?
    );
    println!("Pushing to {url} ...");
    git(&[
        "-C",
        src,
        "-c",
        &helper,
        "push",
        "--quiet",
        &url,
        "refs/heads/*:refs/heads/*",
        "refs/tags/*:refs/tags/*",
    ])?;
    println!("Imported {from} into {app_name}'s repo on litehouse.");
    Ok(())
}

#[cfg(test)]
mod tests {
    use super::*;

    fn config(url: &str, token: Option<&str>) -> ClientConfig {
        ClientConfig {
            base_url: url.to_string(),
            api_token: token.map(str::to_string),
            github_token: None,
        }
    }

    #[test]
    fn urls() {
        let c = config("https://admin.lh.example.com/api", Some("t"));
        assert_eq!(server_root(&c), "https://admin.lh.example.com");
        assert_eq!(
            repo_url(&c, "up"),
            "https://admin.lh.example.com/git/up.git"
        );
        assert_eq!(
            url_host("https://u@Admin.X.com:8443/git"),
            Some("admin.x.com:8443".into())
        );
    }

    #[test]
    fn credentials_only_for_our_host() {
        let c = config("https://admin.lh.example.com/api", Some("secret"));
        let ours = "protocol=https\nhost=admin.lh.example.com\npath=git/up.git\n";
        assert_eq!(
            credential_answer(&c, ours),
            Some("username=lh\npassword=secret\n".into())
        );
        assert_eq!(
            credential_answer(&c, "protocol=https\nhost=github.com\n"),
            None
        );
        assert_eq!(
            credential_answer(&c, "protocol=http\nhost=admin.lh.example.com\n"),
            None
        );
        assert_eq!(
            credential_answer(&config("https://admin.lh.example.com/api", None), ours),
            None
        );
    }
}
