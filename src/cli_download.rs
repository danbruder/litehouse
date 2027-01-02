//! The server hands out its own `lh` binary, so a machine that builds and
//! ships apps (a Claude cloud session, say) can get the CLI from litehouse
//! instead of GitHub releases: `curl -fsSL https://<admin host>/install-cli.sh | sh`.
//!
//! The server runs the same static linux/x86_64 `lh` the CLI uses, so this
//! is just its own executable. Public: the binary is open source and
//! holds no secrets.

use axum::{
    Router,
    body::StreamBody,
    http::{HeaderMap, StatusCode, header},
    response::{IntoResponse, Response},
    routing::get,
};

pub fn router() -> Router {
    Router::new()
        .route("/cli/lh", get(binary))
        .route("/install-cli.sh", get(script))
}

async fn binary() -> Response {
    let Ok(path) = std::env::current_exe() else {
        return StatusCode::NOT_FOUND.into_response();
    };
    let file = match tokio::fs::File::open(&path).await {
        Ok(f) => f,
        Err(_) => return StatusCode::NOT_FOUND.into_response(),
    };
    let len = file.metadata().await.map(|m| m.len()).ok();
    let stream = futures_util::stream::unfold(file, |mut file| async move {
        use tokio::io::AsyncReadExt;
        let mut buf = vec![0u8; 256 * 1024];
        match file.read(&mut buf).await {
            Ok(0) => None,
            Ok(n) => {
                buf.truncate(n);
                Some((Ok::<_, std::io::Error>(bytes::Bytes::from(buf)), file))
            }
            Err(e) => Some((Err(e), file)),
        }
    });
    let mut resp = StreamBody::new(stream).into_response();
    let h = resp.headers_mut();
    h.insert(
        header::CONTENT_TYPE,
        "application/octet-stream".parse().unwrap(),
    );
    h.insert(
        header::CONTENT_DISPOSITION,
        "attachment; filename=\"lh\"".parse().unwrap(),
    );
    if let Some(len) = len {
        h.insert(header::CONTENT_LENGTH, len.into());
    }
    resp
}

/// The install script, pointed at the host it was fetched from.
pub fn install_script(base: &str) -> String {
    format!(
        r#"#!/bin/sh
# Installs lh (litehouse CLI, linux/x86_64) from {base}
set -eu
case "$(uname -s)/$(uname -m)" in
  Linux/x86_64) ;;
  *) echo "lh from this server is linux/x86_64 only; use: cargo install --git https://github.com/danbruder/litehouse" >&2; exit 1 ;;
esac
dir="${{LH_INSTALL_DIR:-$HOME/.local/bin}}"
mkdir -p "$dir"
curl -fsSL "{base}/cli/lh" -o "$dir/lh.tmp"
chmod +x "$dir/lh.tmp"
mv "$dir/lh.tmp" "$dir/lh"
echo "Installed $dir/lh ($("$dir/lh" --version))"
case ":$PATH:" in *":$dir:"*) ;; *) echo "Add $dir to your PATH." ;; esac
"#
    )
}

async fn script(headers: HeaderMap) -> Response {
    let host = headers
        .get(header::HOST)
        .and_then(|h| h.to_str().ok())
        .filter(|h| {
            h.chars()
                .all(|c| c.is_ascii_alphanumeric() || matches!(c, '.' | '-' | ':'))
        })
        .unwrap_or("localhost");
    let scheme = if host.starts_with("localhost") || host.starts_with("127.") {
        "http"
    } else {
        "https"
    };
    let base = format!("{scheme}://{host}");
    (
        [(header::CONTENT_TYPE, "text/x-shellscript; charset=utf-8")],
        install_script(&base),
    )
        .into_response()
}

#[cfg(test)]
mod tests {
    #[test]
    fn script_points_at_host() {
        let s = super::install_script("https://admin.lh.example.com");
        assert!(s.contains("curl -fsSL \"https://admin.lh.example.com/cli/lh\""));
        assert!(s.starts_with("#!/bin/sh"));
    }
}
