//! Renders the GitHub Actions workflow that litehouse commits into a user's
//! repo on `lh create`. The workflow builds and pushes a container image to
//! GHCR, then calls the litehouse deploy hook with the freshly built image.
//!
//! The image is built for the litehouse server's platform (`linux/amd64` or
//! `linux/arm64`, as reported by `GET /api/server/info`). GitHub's standard
//! runners are amd64, so an arm64 image is built under QEMU emulation — slower,
//! but it works on every repo (public or private) with no runner setup.
//!
//! Placeholders (`__OWNER__`, `__REPO__`, `__APP__`, `__HOOK_URL__`,
//! `__PLATFORM__`, `__EMULATION_STEPS__`) are substituted via
//! plain string replacement rather than `format!`, since the template is
//! full of literal `${{ ... }}` GitHub Actions expression syntax that would
//! otherwise have to be escaped as `{{{{ ... }}}}`.

const TEMPLATE: &str = r#"name: litehouse deploy
on:
  push:
    branches: [main, master]
jobs:
  deploy:
    runs-on: ubuntu-latest
    permissions:
      contents: read
      packages: write
    steps:
      - uses: actions/checkout@v4
      - uses: docker/login-action@v3
        with:
          registry: ghcr.io
          username: ${{ github.actor }}
          password: ${{ secrets.GITHUB_TOKEN }}
__EMULATION_STEPS__      - uses: docker/build-push-action@v6
        with:
          context: .
          platforms: __PLATFORM__
          push: true
          tags: |
            ghcr.io/__OWNER__/__REPO__:latest
            ghcr.io/__OWNER__/__REPO__:${{ github.sha }}
      - name: notify litehouse
        run: |
          curl -fsS -X POST "__HOOK_URL__" \
            -H "Authorization: Bearer ${{ secrets.LITEHOUSE_DEPLOY_TOKEN }}" \
            -H "Content-Type: application/json" \
            -d "{\"app\":\"__APP__\",\"image\":\"ghcr.io/__OWNER__/__REPO__:${{ github.sha }}\",\"sha\":\"${{ github.sha }}\"}"
"#;

/// Extra steps for building a non-amd64 image on GitHub's amd64 runners.
const EMULATION_STEPS: &str = r#"      - uses: docker/setup-qemu-action@v3
      - uses: docker/setup-buildx-action@v3
"#;

/// Platform used when the server doesn't report one (servers that predate
/// `platform` in `/api/server/info` were only ever released for amd64).
pub const DEFAULT_PLATFORM: &str = "linux/amd64";

/// Render the litehouse deploy workflow for `owner/app`, pointed at
/// `hook_url`. GHCR image paths must be lowercase (GitHub requires it), so
/// `owner` and `app` are lowercased wherever they appear in an image
/// reference or the hook payload's `app` field.
/// `owner`/`repo` name the GHCR image (GHCR paths follow the repo and must be
/// lowercase); `app` is the litehouse app name used in the deploy-hook payload
/// — they are NOT the same thing (repo "litehouse-hello" may back app "hello").
/// `platform` is the server's Docker platform, e.g. "linux/arm64".
pub fn render_deploy_workflow(
    owner: &str,
    repo: &str,
    app: &str,
    hook_url: &str,
    platform: &str,
) -> String {
    let owner = owner.to_lowercase();
    let repo = repo.to_lowercase();
    let emulation = if platform == DEFAULT_PLATFORM {
        ""
    } else {
        EMULATION_STEPS
    };

    TEMPLATE
        .replace("__EMULATION_STEPS__", emulation)
        .replace("__PLATFORM__", platform)
        .replace("__OWNER__", &owner)
        .replace("__REPO__", &repo)
        .replace("__APP__", app)
        .replace("__HOOK_URL__", hook_url)
}

/// Make the workflow also run on pushes to `branch` (the repo's default
/// branch) when that isn't `main` or `master`. The template only listens on
/// those two, so a repo whose default is e.g. `trunk` would never deploy.
pub fn with_default_branch(workflow: &str, branch: &str) -> String {
    if branch == "main" || branch == "master" || branch.is_empty() {
        return workflow.to_string();
    }
    workflow.replacen(
        "branches: [main, master]",
        &format!("branches: [main, master, \"{}\"]", branch.replace('"', "")),
        1,
    )
}

#[cfg(test)]
mod tests {
    #[test]
    fn default_branch_is_added_to_trigger() {
        let yml = render_deploy_workflow("o", "r", "a", "https://h/hooks/deploy", DEFAULT_PLATFORM);
        assert_eq!(with_default_branch(&yml, "main"), yml);
        let trunk = with_default_branch(&yml, "trunk");
        assert!(
            trunk.contains(r#"branches: [main, master, "trunk"]"#),
            "{trunk}"
        );
    }

    use super::*;

    #[test]
    fn workflow_renders_owner_app_and_hook() {
        let yml = render_deploy_workflow(
            "danbruder",
            "litehouse-hello",
            "hello",
            "https://admin.s.danbruder.com/api/hooks/deploy",
            DEFAULT_PLATFORM,
        );
        assert!(yml.contains("ghcr.io/danbruder/litehouse-hello:${{ github.sha }}"));
        // The hook payload names the litehouse APP, not the repo.
        assert!(yml.contains(r#"\"app\":\"hello\""#));
        assert!(!yml.contains(r#"\"app\":\"litehouse-hello\""#));
        assert!(yml.contains("https://admin.s.danbruder.com/api/hooks/deploy"));
        assert!(yml.contains("secrets.LITEHOUSE_DEPLOY_TOKEN"));
        assert!(!yml.contains('\t'));
    }

    #[test]
    fn workflow_lowercases_uppercase_owner_and_app_in_image_refs() {
        let yml = render_deploy_workflow(
            "DanBruder",
            "Hello",
            "myapp",
            "https://example.com/hooks/deploy",
            DEFAULT_PLATFORM,
        );
        assert!(yml.contains("ghcr.io/danbruder/hello:latest"));
        assert!(yml.contains("ghcr.io/danbruder/hello:${{ github.sha }}"));
        assert!(!yml.contains("ghcr.io/DanBruder"));
        assert!(!yml.contains("ghcr.io/danbruder/Hello"));
    }

    #[test]
    fn workflow_contains_no_tabs_and_is_valid_yaml() {
        let yml = render_deploy_workflow(
            "owner",
            "repo",
            "app",
            "https://example.com/hooks/deploy",
            DEFAULT_PLATFORM,
        );
        assert!(!yml.contains('\t'));
        let parsed: serde_yaml::Value = serde_yaml::from_str(&yml).expect("valid yaml");
        assert!(parsed.get("jobs").is_some());
    }

    #[test]
    fn amd64_workflow_builds_natively_without_emulation() {
        let yml = render_deploy_workflow(
            "o",
            "r",
            "a",
            "https://example.com/hooks/deploy",
            "linux/amd64",
        );
        assert!(yml.contains("platforms: linux/amd64"));
        assert!(!yml.contains("setup-qemu-action"));
    }

    #[test]
    fn arm64_workflow_sets_up_emulation_and_is_valid_yaml() {
        let yml = render_deploy_workflow(
            "o",
            "r",
            "a",
            "https://example.com/hooks/deploy",
            "linux/arm64",
        );
        assert!(yml.contains("platforms: linux/arm64"));
        assert!(yml.contains("docker/setup-qemu-action@v3"));
        assert!(yml.contains("docker/setup-buildx-action@v3"));
        assert!(!yml.contains("__"));
        let parsed: serde_yaml::Value = serde_yaml::from_str(&yml).expect("valid yaml");
        let steps = parsed["jobs"]["deploy"]["steps"]
            .as_sequence()
            .expect("steps");
        let qemu = steps
            .iter()
            .position(|s| s["uses"].as_str() == Some("docker/setup-qemu-action@v3"));
        let build = steps
            .iter()
            .position(|s| s["uses"].as_str() == Some("docker/build-push-action@v6"));
        assert!(qemu.unwrap() < build.unwrap());
    }
}
