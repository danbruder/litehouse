//! `lh ship <app>`: build the app here, push its source to litehouse, upload
//! the build, deploy it. No GitHub, no registry, nothing compiled on the
//! server.
//!
//! Reads `litehouse.toml` at the repo root:
//!
//! ```toml
//! [check]
//! command = "cargo test"                  # optional; must pass before anything ships
//!
//! [build]
//! command = "scripts/litehouse-build.sh"  # run with sh -c, at the repo root
//! out = "dist"                            # packed as app/ (default "dist")
//!
//! [run]
//! command = ["/app/gex", "serve"]         # program under /app/
//! port = 4000
//! # base = "gcr.io/distroless/cc-debian12" (the default)
//! # udp_ports = [7882]                    # published on the host as is
//! ```
//!
//! Order: refuse a dirty tree, refuse a commit that doesn't contain the
//! server's main (it would drop work), run `[check]`, push the commit to
//! `refs/litehouse/ships/<sha>` (and the current branch, unless it's
//! main), build, upload and deploy. The server fast-forwards main once the
//! deploy is healthy; a plain `git push` to main is refused.

use std::path::{Path, PathBuf};
use std::process::Command;

use anyhow::{Context, Result, anyhow, bail};
use serde::Deserialize;
use sha2::{Digest, Sha256};

use crate::artifacts::RunConfig;
use crate::config::ClientConfig;

#[derive(Debug, Deserialize, Default)]
pub struct BuildConfig {
    pub command: Option<String>,
    pub out: Option<String>,
}

#[derive(Debug, Deserialize)]
struct ShipToml {
    #[serde(default)]
    build: BuildConfig,
}

pub struct ShipOptions {
    pub app: String,
    pub no_push: bool,
    pub no_deploy: bool,
    pub skip_build: bool,
    pub allow_dirty: bool,
}

/// `[build]` and `[run]` from a litehouse.toml.
pub fn parse_config(text: &str) -> Result<(BuildConfig, RunConfig)> {
    let run = crate::artifacts::parse_litehouse_toml(text)?;
    let ship: ShipToml = toml::from_str(text).context("litehouse.toml is not valid")?;
    Ok((ship.build, run))
}

/// `[check] command`, if set and not blank.
pub fn check_command(text: &str) -> Option<String> {
    crate::artifacts::check_command(text)
}

/// The refspecs `lh ship` pushes: always the ship ref, plus the current
/// branch when it isn't the default one (main moves only on the server).
pub fn push_refspecs(sha: &str, branch: Option<&str>) -> Vec<String> {
    let mut specs = vec![format!("+HEAD:{}{sha}", crate::git_host::SHIP_REF_PREFIX)];
    if let Some(b) = branch.filter(|b| !matches!(*b, "main" | "master")) {
        specs.push(format!("HEAD:refs/heads/{b}"));
    }
    specs
}

fn git_out(dir: &Path, args: &[&str]) -> Result<String> {
    let out = Command::new("git")
        .args(args)
        .current_dir(dir)
        .output()
        .context("failed to run git")?;
    if !out.status.success() {
        bail!(
            "git {} failed: {}",
            args.join(" "),
            String::from_utf8_lossy(&out.stderr).trim()
        );
    }
    Ok(String::from_utf8_lossy(&out.stdout).trim().to_string())
}

/// What an ELF file says about itself: dynamically linked (has an
/// interpreter) and still carrying symbols or debug info.
#[derive(Debug, Default, PartialEq, Eq)]
pub struct ElfFacts {
    pub dynamic: bool,
    pub unstripped: bool,
}

/// Read just enough of a 64-bit little-endian ELF to answer [`ElfFacts`].
/// `None` for anything else (scripts, other architectures).
pub fn elf_facts(bytes: &[u8]) -> Option<ElfFacts> {
    if bytes.len() < 64 || &bytes[..4] != b"\x7fELF" || bytes[4] != 2 || bytes[5] != 1 {
        return None;
    }
    let u16_at = |o: usize| {
        bytes
            .get(o..o + 2)
            .map(|b| u16::from_le_bytes([b[0], b[1]]) as usize)
    };
    let u32_at = |o: usize| {
        bytes
            .get(o..o + 4)
            .map(|b| u32::from_le_bytes(b.try_into().unwrap()))
    };
    let u64_at = |o: usize| {
        bytes
            .get(o..o + 8)
            .map(|b| u64::from_le_bytes(b.try_into().unwrap()) as usize)
    };
    let mut facts = ElfFacts::default();

    let (phoff, phentsize, phnum) = (u64_at(0x20)?, u16_at(0x36)?, u16_at(0x38)?);
    for i in 0..phnum {
        if u32_at(phoff + i * phentsize)? == 3 {
            facts.dynamic = true; // PT_INTERP
        }
    }
    let (shoff, shentsize, shnum, shstrndx) =
        (u64_at(0x28)?, u16_at(0x3A)?, u16_at(0x3C)?, u16_at(0x3E)?);
    if shoff != 0 && shstrndx < shnum {
        let strtab = shoff + shstrndx * shentsize;
        let (str_off, str_size) = (u64_at(strtab + 0x18)?, u64_at(strtab + 0x20)?);
        let names = bytes.get(str_off..str_off + str_size)?;
        for i in 0..shnum {
            let name_off = u32_at(shoff + i * shentsize)? as usize;
            let name = names.get(name_off..)?.split(|b| *b == 0).next()?;
            if name == b".symtab" || name.starts_with(b".debug_") {
                facts.unstripped = true;
            }
        }
    }
    Some(facts)
}

/// Pack `out` as `app/...` into a gzipped tarball at `dest`.
pub fn pack(out: &Path, dest: &Path) -> Result<()> {
    let file = std::fs::File::create(dest).context("failed to create the artifact file")?;
    let gz = flate2::write::GzEncoder::new(file, flate2::Compression::new(6));
    let mut builder = tar::Builder::new(gz);
    builder.follow_symlinks(false);
    builder.mode(tar::HeaderMode::Deterministic);
    builder
        .append_dir_all("app", out)
        .with_context(|| format!("failed to pack {}", out.display()))?;
    builder.into_inner()?.finish()?;
    Ok(())
}

#[derive(Deserialize)]
struct UploadDeploy {
    status: String,
    deploy_id: String,
    error: Option<String>,
}

#[derive(Deserialize)]
struct UploadResponse {
    deploy: Option<UploadDeploy>,
}

pub async fn ship(config: &ClientConfig, opts: ShipOptions) -> Result<()> {
    let token = config
        .api_token
        .clone()
        .filter(|t| !t.is_empty())
        .ok_or_else(|| {
            anyhow!("no token: set LITEHOUSE_TOKEN (an admin or ship token) or run `lh connect`")
        })?;
    let cwd = std::env::current_dir()?;
    let root = PathBuf::from(
        git_out(&cwd, &["rev-parse", "--show-toplevel"]).context("not in a git repo")?,
    );

    if !opts.allow_dirty && !git_out(&root, &["status", "--porcelain"])?.is_empty() {
        bail!(
            "uncommitted changes: commit them first, so what ships matches a commit (or pass --allow-dirty)"
        );
    }
    let sha = git_out(&root, &["rev-parse", "HEAD"])?;
    let toml_text = std::fs::read_to_string(root.join("litehouse.toml"))
        .context("no litehouse.toml at the repo root (see `lh agent-guide`)")?;
    let (build, run) = parse_config(&toml_text)?;

    let short = &sha[..12.min(sha.len())];
    let url = super::repo::repo_url(config, &opts.app);
    let helper = super::repo::helper_config(config)?;

    // 1. main only moves forward: refuse now, before the checks and the
    // build, if this commit doesn't contain the server's main. (The server
    // checks again; this just saves the wait.)
    if !opts.no_push && !opts.no_deploy {
        let out = Command::new("git")
            .args(["-c", &helper, "ls-remote", "--symref", &url, "HEAD"])
            .current_dir(&root)
            .env("LITEHOUSE_TOKEN", &token)
            .output()
            .context("failed to run git ls-remote")?;
        if out.status.success()
            && let Some(main) = remote_head(&String::from_utf8_lossy(&out.stdout))
        {
            let contains = main == sha
                || Command::new("git")
                    .args(["merge-base", "--is-ancestor", &main, "HEAD"])
                    .current_dir(&root)
                    .stderr(std::process::Stdio::null())
                    .status()
                    .is_ok_and(|s| s.success());
            if !contains {
                bail!(
                    "litehouse's main is at {} and HEAD doesn't contain it, so shipping would drop work. \
                         Run `git fetch origin && git merge origin/main` (or rebase), then ship again",
                    &main[..12.min(main.len())]
                );
            }
        }
    }

    // 2. Checks. Nothing is pushed or built if they fail.
    let checked = match check_command(&toml_text) {
        Some(command) => {
            println!("Checking: {command}");
            let started = std::time::Instant::now();
            let status = Command::new("sh")
                .args(["-c", &command])
                .current_dir(&root)
                .env("LITEHOUSE_SHA", &sha)
                .status()
                .context("failed to run the check command")?;
            if !status.success() {
                bail!("checks failed ({status}): nothing was shipped. Fix them and ship again");
            }
            println!("Checks passed in {:.0}s", started.elapsed().as_secs_f64());
            true
        }
        None => {
            eprintln!(
                "warning: litehouse.toml has no [check] command, so no tests run before shipping. \
                 Add one, e.g. [check] command = \"cargo test\" (see `lh agent-guide`)."
            );
            false
        }
    };

    // 3. Source: the server only accepts builds of commits it has.
    if !opts.no_push {
        let branch = git_out(&root, &["symbolic-ref", "--short", "-q", "HEAD"]).ok();
        println!("Pushing {short} to {url} ...");
        let status = Command::new("git")
            .args(["-c", &helper, "push", "--quiet", &url])
            .args(push_refspecs(&sha, branch.as_deref()))
            .current_dir(&root)
            .env("LITEHOUSE_TOKEN", &token)
            .status()
            .context("failed to run git push")?;
        if !status.success() {
            bail!("git push to litehouse failed");
        }
    }

    // 4. Build.
    let out = root.join(build.out.as_deref().unwrap_or("dist"));
    if !opts.skip_build {
        let command = build.command.as_deref().ok_or_else(|| {
            anyhow!("litehouse.toml has no [build] command (or pass --skip-build)")
        })?;
        println!("Building: {command}");
        let started = std::time::Instant::now();
        let status = Command::new("sh")
            .args(["-c", command])
            .current_dir(&root)
            .env("LITEHOUSE_SHA", &sha)
            .env("LITEHOUSE_OUT", &out)
            .status()
            .context("failed to run the build command")?;
        if !status.success() {
            bail!("build failed ({status})");
        }
        println!("Built in {:.0}s", started.elapsed().as_secs_f64());
    }
    let program_rel = run.command[0].trim_start_matches("/app/");
    let program = out.join(program_rel);
    let head = std::fs::read(&program).with_context(|| {
        format!(
            "{} not found: the build must put {} there",
            program.display(),
            run.command[0]
        )
    })?;
    if let Some(facts) = elf_facts(&head) {
        if facts.dynamic && run.base.is_none() {
            eprintln!(
                "warning: {} is dynamically linked; the default base image has glibc 2.36. \
                 Build a static binary (x86_64-unknown-linux-musl) to be safe.",
                run.command[0]
            );
        }
        if facts.unstripped {
            eprintln!(
                "warning: {} still has symbols or debug info; set `strip = true` in [profile.release] to shrink it.",
                run.command[0]
            );
        }
    }
    drop(head);

    // 5. Pack and upload (and deploy).
    let tmp = tempfile::tempdir()?;
    let tarball = tmp.path().join("artifact.tar.gz");
    pack(&out, &tarball)?;
    let bytes = std::fs::read(&tarball)?;
    let sum = hex::encode(Sha256::digest(&bytes));
    let action = if opts.no_deploy {
        "Uploading"
    } else {
        "Uploading and deploying"
    };
    println!("{action} {:.1} MB ...", bytes.len() as f64 / 1_048_576.0);
    let url = format!(
        "{}/apps/{}/artifacts/{sha}{}",
        config.base_url.trim_end_matches('/'),
        opts.app,
        if opts.no_deploy { "" } else { "?deploy=true" }
    );
    let client = reqwest::Client::builder()
        .timeout(std::time::Duration::from_secs(900))
        .build()?;
    let resp = client
        .put(&url)
        .bearer_auth(&token)
        .header("x-artifact-sha256", &sum)
        .header(
            crate::api::CHECKS_HEADER,
            if checked { "passed" } else { "none" },
        )
        .header(reqwest::header::CONTENT_TYPE, "application/gzip")
        .body(bytes)
        .send()
        .await
        .with_context(|| format!("upload to {url} failed"))?;
    let status = resp.status();
    let text = resp.text().await.unwrap_or_default();
    if status == reqwest::StatusCode::UNAUTHORIZED {
        bail!(
            "the server refused the token (401): it needs an admin token or a ship token for '{}'",
            opts.app
        );
    }
    let parsed: Option<UploadResponse> = serde_json::from_str(&text).ok();
    if parsed
        .as_ref()
        .is_some_and(|p| p.deploy.as_ref().is_some_and(|d| d.status == "succeeded"))
    {
        println!("main on litehouse is now {short}. Run `git fetch origin` to see it.");
    }
    match parsed.and_then(|p| p.deploy) {
        Some(d) if d.status == "succeeded" => {
            println!(
                "Deployed {} at {} (deploy {})",
                opts.app,
                &sha[..12.min(sha.len())],
                d.deploy_id
            );
            Ok(())
        }
        Some(d) => bail!(
            "deploy {} failed: {} (see `lh deploys {}`)",
            d.deploy_id,
            d.error.unwrap_or_default(),
            opts.app
        ),
        None if status.is_success() => {
            println!(
                "Uploaded {}@{}. Deploy it with: lh deploy {} --image {}",
                opts.app,
                sha,
                opts.app,
                crate::artifacts::image_tag(&opts.app, &sha)
            );
            Ok(())
        }
        None => {
            let msg = serde_json::from_str::<serde_json::Value>(&text)
                .ok()
                .and_then(|v| v["error"].as_str().map(str::to_string))
                .unwrap_or(text);
            bail!("upload failed ({status}): {msg}")
        }
    }
}

/// The commit HEAD points at in `git ls-remote --symref <url> HEAD`
/// output, if the remote has one.
pub fn remote_head(ls_remote: &str) -> Option<String> {
    ls_remote.lines().find_map(|line| {
        let (oid, name) = line.split_once('\t')?;
        (name == "HEAD" && crate::artifacts::valid_sha(oid)).then(|| oid.to_string())
    })
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn check_and_push_plan() {
        assert_eq!(
            check_command(
                "[check]\ncommand = \"cargo test\"\n[run]\ncommand = [\"/app/x\"]\nport = 1\n"
            ),
            Some("cargo test".into())
        );
        assert_eq!(check_command("[check]\ncommand = \"  \"\n"), None);
        assert_eq!(check_command("[run]\nport = 1\n"), None);
        let sha = "a".repeat(40);
        assert_eq!(
            push_refspecs(&sha, Some("main")),
            vec![format!("+HEAD:refs/litehouse/ships/{sha}")]
        );
        assert_eq!(push_refspecs(&sha, None).len(), 1);
        assert_eq!(
            push_refspecs(&sha, Some("fix-login"))[1],
            "HEAD:refs/heads/fix-login"
        );
        let out = format!("ref: refs/heads/main\tHEAD\n{sha}\tHEAD\n");
        assert_eq!(remote_head(&out), Some(sha));
        assert_eq!(remote_head("ref: refs/heads/main\tHEAD\n"), None);
        assert_eq!(remote_head(""), None);
    }

    #[test]
    fn config_sections() {
        let (build, run) = parse_config(
            "[build]\ncommand = \"./b.sh\"\nout = \"target/out\"\n[run]\ncommand = [\"/app/x\"]\nport = 3000\n",
        )
        .unwrap();
        assert_eq!(build.command.as_deref(), Some("./b.sh"));
        assert_eq!(build.out.as_deref(), Some("target/out"));
        assert_eq!(run.port, 3000);
        let (build, _) = parse_config("[run]\ncommand = [\"/app/x\"]\nport = 3000\n").unwrap();
        assert!(build.command.is_none());
    }

    #[test]
    fn elf_facts_of_real_binaries() {
        // This test binary: dynamically linked on the usual targets, and
        // not stripped in the test profile.
        let me = std::fs::read(std::env::current_exe().unwrap()).unwrap();
        let facts = elf_facts(&me).expect("the test binary is ELF");
        assert!(facts.unstripped);
        assert_eq!(elf_facts(b"#!/bin/sh\necho hi\n"), None);
        assert_eq!(elf_facts(b""), None);
    }

    #[test]
    fn pack_puts_everything_under_app() {
        let dir = tempfile::tempdir().unwrap();
        let out = dir.path().join("dist");
        std::fs::create_dir_all(out.join("static")).unwrap();
        std::fs::write(out.join("server"), b"bin").unwrap();
        std::fs::write(out.join("static/app.css"), b"css").unwrap();
        let dest = dir.path().join("a.tar.gz");
        pack(&out, &dest).unwrap();
        crate::artifacts::check_tarball(&dest, "/app/server").unwrap();
    }
}
