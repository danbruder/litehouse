//! End to end, no GitHub: run the server's API and git routes on a real
//! socket, then drive the built `lh` binary the way a Claude cloud session
//! would. A ship token, `lh ship` (push, build, pack, upload, deploy), and
//! the deployed container serving the build. Also checks a ship token for
//! one app can't touch another.
//!
//! Needs Docker (CI has it) and the `litehouse-network` network.

use std::path::Path;
use std::sync::Arc;

use litehouse::commands::server::AppState;
use tokio::sync::RwLock;

async fn run(cmd: &mut tokio::process::Command) -> std::process::Output {
    cmd.output().await.expect("spawn")
}

fn git(dir: &Path, args: &[&str]) {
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
}

#[tokio::test]
async fn ship_from_a_session_without_github() {
    let app_name = "ship-e2e-test";
    let container = format!("{app_name}-container");
    let _ = std::process::Command::new("docker")
        .args(["network", "create", "litehouse-network"])
        .output();
    let _ = std::process::Command::new("docker")
        .args(["rm", "-f", &container])
        .output();

    let data = tempfile::tempdir().unwrap();
    let cfg = tempfile::tempdir().unwrap();
    litehouse::config::set_test_dirs(data.path().to_path_buf(), cfg.path().to_path_buf()).unwrap();

    let pool = sqlx::sqlite::SqlitePoolOptions::new()
        .max_connections(3)
        .connect(":memory:")
        .await
        .unwrap();
    sqlx::migrate!("./migrations").run(&pool).await.unwrap();
    let docker = litehouse::docker::connect().await.unwrap();
    let app = litehouse::models::App::new(app_name).unwrap();
    litehouse::db::app::save(&pool, &app).await.unwrap();
    let other = litehouse::models::App::new("ship-e2e-other").unwrap();
    litehouse::db::app::save(&pool, &other).await.unwrap();
    litehouse::volume::create_app_volume(&docker, &app.id)
        .await
        .unwrap();

    let state = Arc::new(RwLock::new(AppState {
        db_pool: pool.clone(),
        docker: docker.clone(),
        admin_token_hash: litehouse::auth::hash_token("admin"),
        server_config: litehouse::config::ServerConfig::default(),
        app_locks: Arc::new(std::sync::Mutex::new(std::collections::HashMap::new())),
    }));
    let router = axum::Router::new()
        .nest("/api", litehouse::api::create_api_router(state.clone()))
        .merge(litehouse::git_host::router(state.clone()));
    let listener = std::net::TcpListener::bind("127.0.0.1:0").unwrap();
    let base = format!("http://127.0.0.1:{}", listener.local_addr().unwrap().port());
    tokio::spawn(
        axum::Server::from_tcp(listener)
            .unwrap()
            .serve(router.into_make_service()),
    );

    // What `lh ship-token` / the ship_access MCP tool hand a session.
    let secret = litehouse::storage::get_or_create_secret(&pool)
        .await
        .unwrap();
    let expires = litehouse::ship_token::now_unix() + 3600;
    let token = litehouse::ship_token::mint(&secret, app_name, expires);
    let other_token = litehouse::ship_token::mint(&secret, "ship-e2e-other", expires);

    // The app's source, as a session would have it.
    let work = tempfile::tempdir().unwrap();
    let repo = work.path().join("app");
    std::fs::create_dir_all(repo.join("scripts")).unwrap();
    std::fs::write(
        repo.join("litehouse.toml"),
        format!(
            "[check]\ncommand = \"test -z \\\"$FAIL_CHECKS\\\"\"\n\n[build]\ncommand = \"sh scripts/build.sh\"\n\n[run]\ncommand = [\"/app/server\"]\nport = 8080\nudp_ports = [17882]\nbase = \"{}\"\n",
            litehouse::volume::UTILITY_IMAGE
        ),
    )
    .unwrap();
    std::fs::write(
        repo.join("scripts/build.sh"),
        "set -e\nmkdir -p dist\nprintf 'built %s' \"$LITEHOUSE_SHA\" > dist/index.html\n\
         printf '#!/bin/sh\\nwhile true; do printf \"HTTP/1.0 200 OK\\\\r\\\\n\\\\r\\\\n%%s\" \"$(cat index.html)\" | nc -l -p 8080; done\\n' > dist/server\n\
         chmod +x dist/server\n",
    )
    .unwrap();
    std::fs::write(repo.join(".gitignore"), "dist/\n").unwrap();
    git(&repo, &["init", "-q", "-b", "main"]);
    git(&repo, &["add", "."]);
    git(&repo, &["commit", "-q", "-m", "first"]);
    let sha = String::from_utf8(
        std::process::Command::new("git")
            .args(["rev-parse", "HEAD"])
            .current_dir(&repo)
            .output()
            .unwrap()
            .stdout,
    )
    .unwrap()
    .trim()
    .to_string();

    let lh = |args: &[&str], tok: &str| {
        let mut cmd = tokio::process::Command::new(env!("CARGO_BIN_EXE_lh"));
        cmd.args(args)
            .current_dir(&repo)
            .env("LITEHOUSE_URL", &base)
            .env("LITEHOUSE_TOKEN", tok)
            .env("LITEHOUSE_DIR", cfg.path())
            .env("GIT_TERMINAL_PROMPT", "0");
        cmd
    };

    // Another app's ship token can't push or ship this app.
    let out = run(&mut lh(&["ship", app_name], &other_token)).await;
    assert!(!out.status.success(), "other app's token must be refused");

    // Failing checks stop the ship before anything is pushed or deployed.
    let out = run(lh(&["ship", app_name], &token).env("FAIL_CHECKS", "1")).await;
    assert!(!out.status.success(), "failing checks must stop the ship");
    assert!(
        String::from_utf8_lossy(&out.stderr).contains("checks failed"),
        "{}",
        String::from_utf8_lossy(&out.stderr)
    );
    let untouched = litehouse::db::app::get_by_name(&pool, app_name)
        .await
        .unwrap()
        .unwrap();
    assert_eq!(untouched.image, None, "nothing may deploy when checks fail");

    // The real thing.
    let out = run(&mut lh(&["ship", app_name], &token)).await;
    assert!(
        out.status.success(),
        "lh ship failed:\n{}\n{}",
        String::from_utf8_lossy(&out.stdout),
        String::from_utf8_lossy(&out.stderr)
    );

    let updated = litehouse::db::app::get_by_name(&pool, app_name)
        .await
        .unwrap()
        .unwrap();
    assert_eq!(
        updated.image,
        Some(litehouse::artifacts::image_tag(app_name, &sha))
    );
    let mut served = String::new();
    for _ in 0..20 {
        let out = std::process::Command::new("docker")
            .args(["exec", &container, "wget", "-qO-", "http://127.0.0.1:8080/"])
            .output()
            .unwrap();
        served = String::from_utf8_lossy(&out.stdout).into_owned();
        if !served.is_empty() {
            break;
        }
        tokio::time::sleep(std::time::Duration::from_millis(250)).await;
    }
    assert_eq!(served, format!("built {sha}"));

    // The UDP port is open on the host, and the app's TCP port isn't.
    let host_ports = || {
        let out = std::process::Command::new("docker")
            .args(["port", &container])
            .output()
            .unwrap();
        String::from_utf8_lossy(&out.stdout).trim().to_string()
    };
    assert_eq!(host_ports(), "17882/udp -> 0.0.0.0:17882");

    // The pushed source can be cloned back with the same token.
    let clone_dir = work.path().join("clone");
    let out = run(lh(
        &["repo", "clone", app_name, clone_dir.to_str().unwrap()],
        &token,
    )
    .current_dir(work.path()))
    .await;
    assert!(
        out.status.success(),
        "{}",
        String::from_utf8_lossy(&out.stderr)
    );
    assert!(clone_dir.join("litehouse.toml").exists());

    // main moved to the shipped commit, and a plain push can't move it.
    let bare = litehouse::git_host::repo_path(app_name).unwrap();
    assert_eq!(
        litehouse::git_host::main_commit(&bare).await.as_deref(),
        Some(sha.as_str())
    );
    let push_url = format!(
        "{}/git/{app_name}.git",
        base.replace("http://", &format!("http://lh:{token}@"))
    );
    std::fs::write(repo.join("two.txt"), "two").unwrap();
    git(&repo, &["add", "."]);
    git(&repo, &["commit", "-q", "-m", "two"]);
    // tokio's Command, not std's: the server runs on this test's one
    // runtime thread, so a blocking push would wait on it forever.
    let push = |refspec: &str| {
        let mut cmd = tokio::process::Command::new("git");
        cmd.args(["push", "-q", &push_url, refspec])
            .current_dir(&repo)
            .env("GIT_TERMINAL_PROMPT", "0");
        async move { cmd.output().await.unwrap() }
    };
    let out = push("HEAD:refs/heads/main").await;
    assert!(
        !out.status.success(),
        "a direct push to main must be refused"
    );
    assert!(
        String::from_utf8_lossy(&out.stderr).contains("only moves through"),
        "{}",
        String::from_utf8_lossy(&out.stderr)
    );
    assert!(
        push("HEAD:refs/heads/work").await.status.success(),
        "branches are fine"
    );

    // A version that doesn't start is rolled back. Both versions want the
    // same UDP port, so this also checks it's handed over and back.
    litehouse::db::env_var::save(
        &pool,
        &litehouse::models::EnvVar::new(
            &app.id,
            litehouse::health_gate::HEALTH_TIMEOUT_ENV_VAR,
            "10",
        ),
    )
    .await
    .unwrap();
    std::fs::write(
        repo.join("scripts/build.sh"),
        "set -e\nmkdir -p dist\nprintf '#!/bin/sh\\nexit 1\\n' > dist/server\nchmod +x dist/server\n",
    )
    .unwrap();
    git(&repo, &["commit", "-q", "-am", "broken"]);
    let out = run(&mut lh(&["ship", app_name], &token)).await;
    assert!(!out.status.success(), "a broken version must fail to ship");
    assert!(
        String::from_utf8_lossy(&out.stderr).contains("Rolled back to"),
        "{}",
        String::from_utf8_lossy(&out.stderr)
    );
    assert_eq!(host_ports(), "17882/udp -> 0.0.0.0:17882");
    let bare_main = litehouse::git_host::main_commit(&bare).await;
    assert_eq!(bare_main.as_deref(), Some(sha.as_str()));

    // A commit that doesn't contain main is refused before it builds.
    git(&repo, &["checkout", "-q", "--orphan", "stray"]);
    git(&repo, &["commit", "-q", "-m", "stray"]);
    let out = run(&mut lh(&["ship", app_name], &token)).await;
    assert!(
        !out.status.success(),
        "a ship that drops main must be refused"
    );
    assert!(
        String::from_utf8_lossy(&out.stderr).contains("doesn't contain it"),
        "{}",
        String::from_utf8_lossy(&out.stderr)
    );

    let _ = std::process::Command::new("docker")
        .args(["rm", "-f", &container])
        .output();
    let _ = std::process::Command::new("docker")
        .args([
            "rmi",
            "-f",
            &litehouse::artifacts::image_tag(app_name, &sha),
        ])
        .output();
    let _ = std::process::Command::new("docker")
        .args(["volume", "rm", "-f", &format!("litehouse-db-{}", app.id)])
        .output();
}
