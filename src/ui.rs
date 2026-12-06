//! Server-rendered admin UI, mounted at the root of the server's router.
//! Only login is still classic Askama+HTML — the admin dashboard itself
//! (`/`) and the rest of the admin pages (`/apps/:name`, deploy detail,
//! `/backups`, `/health`, `/settings`) are an Elm app (see `frontend/`),
//! built once — never on the server — and its output embedded here with
//! `include_str!`, the same way `htmx.min.js` and `styles.css` already are.
//! Every one of those routes serves the exact same HTML shell
//! (`spa_shell`); the Elm app routes on the path once it loads. See
//! `frontend/README.md` for how it's built and shipped.
//!
//! Auth: a single admin token, presented as a `litehouse_token` cookie
//! (set by `POST /login`). Protected routes are wrapped in
//! [`ui_auth_middleware`], which mirrors `crate::auth::admin_auth_middleware`
//! but redirects to `/login` on failure instead of returning a bare 401 —
//! browsers navigating to a protected page should land on the login form,
//! not a blank error page.

use askama::Template;
use axum::{
    extract::{Form, State},
    http::{header, HeaderMap, StatusCode},
    middleware::Next,
    response::{Html, IntoResponse, Redirect, Response},
    routing::{get, post},
    Router,
};
use serde::Deserialize;
use std::sync::Arc;
use tokio::sync::RwLock;

use crate::commands::server::AppState;

const COOKIE_NAME: &str = "litehouse_token";

pub(crate) fn is_local_dev() -> bool {
    std::env::var("LITEHOUSE_LOCAL_DEV").is_ok() || cfg!(debug_assertions)
}

/// Thin wrapper turning any `askama::Template` into an axum response.
/// (`askama_axum` was not used here: its 0.4 line requires axum 0.7, but
/// this project is still on axum 0.6 — see Cargo.toml.)
pub(crate) struct HtmlTemplate<T>(pub T);

impl<T: Template> IntoResponse for HtmlTemplate<T> {
    fn into_response(self) -> Response {
        match self.0.render() {
            Ok(html) => Html(html).into_response(),
            Err(e) => (
                StatusCode::INTERNAL_SERVER_ERROR,
                format!("template render error: {e}"),
            )
                .into_response(),
        }
    }
}

pub(crate) fn cookie_token(headers: &HeaderMap) -> Option<String> {
    headers
        .get(header::COOKIE)
        .and_then(|h| h.to_str().ok())
        .and_then(|c| {
            c.split(';')
                .map(str::trim)
                .find_map(|kv| kv.strip_prefix(&format!("{COOKIE_NAME}=")))
        })
        .map(str::to_string)
}

/// Cookie-only variant of `crate::auth::admin_auth_middleware`: on failure,
/// redirects to `/login` instead of returning a bare 401, since this guards
/// browser-facing HTML pages rather than API clients.
async fn ui_auth_middleware<B: Send + 'static>(
    State(state): State<Arc<RwLock<AppState>>>,
    req: axum::http::Request<B>,
    next: Next<B>,
) -> Response {
    let expected = state.read().await.admin_token_hash.clone();
    let provided = cookie_token(req.headers());
    let authorized = match provided {
        Some(token) if !expected.is_empty() => {
            crate::auth::constant_time_eq(&crate::auth::hash_token(&token), &expected)
        }
        _ => false,
    };

    if !authorized {
        return Redirect::to("/login").into_response();
    }

    // CSRF guard for state-changing requests. SameSite=Lax does not protect
    // against *same-site* origins — tenant apps live on sibling subdomains of
    // the admin UI, so a malicious deployed app could POST here with the
    // cookie attached. Require the Origin (or Referer) host to match ours.
    // (Shared with the JSON API's `admin_auth_middleware`.)
    if req.method() != axum::http::Method::GET && !crate::auth::same_origin(req.headers()) {
        return (
            axum::http::StatusCode::FORBIDDEN,
            "cross-origin request rejected",
        )
            .into_response();
    }

    next.run(req).await
}

// ---------------------------------------------------------------------
// Templates
// ---------------------------------------------------------------------

#[derive(Template)]
#[template(path = "login.html")]
struct LoginTemplate {
    error: Option<String>,
}

// ---------------------------------------------------------------------
// Router
// ---------------------------------------------------------------------

pub fn create_ui_router(state: Arc<RwLock<AppState>>) -> Router {
    let protected = Router::new()
        .route("/", get(spa_shell))
        .route("/apps/:name", get(spa_shell))
        .route("/apps/:name/deploys/:deploy_id", get(spa_shell))
        .route("/backups", get(spa_shell))
        .route("/health", get(spa_shell))
        .route("/settings", get(spa_shell))
        .route("/logout", post(logout))
        .layer(axum::middleware::from_fn_with_state(
            state.clone(),
            ui_auth_middleware,
        ))
        .with_state(state.clone());

    let public = Router::new()
        .route("/login", get(login_page).post(login_submit))
        .route("/assets/htmx.min.js", get(serve_htmx))
        .route("/assets/styles.css", get(serve_styles))
        .route("/assets/app.js", get(serve_app_js))
        .route("/assets/app.css", get(serve_app_css))
        .with_state(state.clone());

    Router::new().merge(protected).merge(public)
}

async fn serve_htmx() -> impl IntoResponse {
    (
        [(header::CONTENT_TYPE, "application/javascript")],
        include_str!("ui/htmx.min.js"),
    )
}

async fn serve_styles() -> impl IntoResponse {
    (
        [(header::CONTENT_TYPE, "text/css")],
        include_str!("ui/styles.css"),
    )
}

/// The Elm app (`frontend/`, built once with `scripts/build-frontend.sh` and
/// committed, never built on the server). It's ~500 KB of plain JS, so it's
/// gzipped once on first request and sent compressed to every browser that
/// accepts it: about a fifth of the bytes over a phone connection.
async fn serve_app_js(headers: HeaderMap) -> Response {
    static GZIPPED: std::sync::OnceLock<Vec<u8>> = std::sync::OnceLock::new();
    const JS: &str = include_str!("ui/app.js");
    let accepts_gzip = headers
        .get(header::ACCEPT_ENCODING)
        .and_then(|v| v.to_str().ok())
        .is_some_and(|v| v.contains("gzip"));
    if accepts_gzip {
        let body = GZIPPED.get_or_init(|| {
            use std::io::Write;
            let mut enc = flate2::write::GzEncoder::new(Vec::new(), flate2::Compression::best());
            enc.write_all(JS.as_bytes()).expect("gzip into memory");
            enc.finish().expect("gzip into memory")
        });
        (
            [
                (header::CONTENT_TYPE, "application/javascript"),
                (header::CONTENT_ENCODING, "gzip"),
                (header::VARY, "Accept-Encoding"),
            ],
            body.clone(),
        )
            .into_response()
    } else {
        (
            [
                (header::CONTENT_TYPE, "application/javascript"),
                (header::VARY, "Accept-Encoding"),
            ],
            JS,
        )
            .into_response()
    }
}

async fn serve_app_css() -> impl IntoResponse {
    (
        [(header::CONTENT_TYPE, "text/css")],
        include_str!("ui/app.css"),
    )
}

/// `GET /`, `/apps/:name`, `/apps/:name/deploys/:deploy_id`, `/backups`,
/// `/health`, `/settings`: the Elm admin app's shell. Every one of these
/// returns the same HTML; the app routes on `location.pathname` and talks
/// to the JSON API the CLI uses (`src/api.rs`) with the cookie this handler
/// is already gated behind. The inline script hands the app its flags (the
/// saved theme, the clock) and carries out its two ports: copying to the
/// clipboard and switching the theme.
async fn spa_shell() -> impl IntoResponse {
    Html(SPA_SHELL)
}

const SPA_SHELL: &str = r##"<!doctype html>
<html lang="en">
<head>
  <meta charset="utf-8">
  <meta name="viewport" content="width=device-width, initial-scale=1, viewport-fit=cover">
  <meta name="theme-color" content="#f4f2ed">
  <meta name="apple-mobile-web-app-capable" content="yes">
  <meta name="mobile-web-app-capable" content="yes">
  <meta name="apple-mobile-web-app-status-bar-style" content="default">
  <meta name="apple-mobile-web-app-title" content="litehouse">
  <title>litehouse</title>
  <link rel="icon" href="data:image/svg+xml,<svg xmlns=%22http://www.w3.org/2000/svg%22 viewBox=%220 0 100 100%22><polygon points=%2256,27 96,12 96,40%22 fill=%22%23f2b331%22/><polygon points=%2230,94 70,94 62,86 38,86%22 fill=%22%235b6470%22/><polygon points=%2240,86 60,86 56,38 44,38%22 fill=%22%23f5f2ea%22/><polygon points=%2242.6,68 57.4,68 56.4,56 43.6,56%22 fill=%22%23d9534a%22/><rect x=%2241%22 y=%2234%22 width=%2218%22 height=%224%22 fill=%22%2339414c%22/><rect x=%2244%22 y=%2224%22 width=%2212%22 height=%2210%22 fill=%22%23f2b331%22/><polygon points=%2242,24 58,24 50,15%22 fill=%22%23d9534a%22/></svg>">
  <link rel="preconnect" href="https://fonts.googleapis.com">
  <link rel="preconnect" href="https://fonts.gstatic.com" crossorigin>
  <link href="https://fonts.googleapis.com/css2?family=Bricolage+Grotesque:opsz,wght@12..96,600..800&family=Figtree:wght@400..800&display=swap" rel="stylesheet">
  <link rel="stylesheet" href="/assets/app.css">
  <script>
    (function () {
      var t = localStorage.theme ||
        (window.matchMedia("(prefers-color-scheme: dark)").matches ? "dark" : "light");
      document.documentElement.dataset.theme = t;
      var bar = document.querySelector('meta[name="theme-color"]');
      if (bar) bar.content = t === "dark" ? "#0a0d12" : "#f4f2ed";
    })();
  </script>
</head>
<body>
  <script src="/assets/app.js"></script>
  <script>
    (function () {
      var root = document.documentElement;
      var app = Elm.Main.init({ flags: { theme: root.dataset.theme || "light", now: Date.now() } });
      function copy(text) {
        if (navigator.clipboard && window.isSecureContext) {
          navigator.clipboard.writeText(text).catch(function () { fallback(text); });
        } else {
          fallback(text);
        }
      }
      function fallback(text) {
        var area = document.createElement("textarea");
        area.value = text;
        area.setAttribute("readonly", "");
        area.style.position = "fixed";
        area.style.opacity = "0";
        document.body.appendChild(area);
        area.select();
        try { document.execCommand("copy"); } catch (e) {}
        document.body.removeChild(area);
      }
      app.ports.out.subscribe(function (m) {
        if (m.kind === "copy") copy(m.text);
        if (m.kind === "theme") {
          root.dataset.theme = m.value;
          localStorage.theme = m.value;
          var bar = document.querySelector('meta[name="theme-color"]');
          if (bar) bar.content = m.value === "dark" ? "#0a0d12" : "#f4f2ed";
        }
      });
    })();
  </script>
</body>
</html>"##;

// ---------------------------------------------------------------------
// Login
// ---------------------------------------------------------------------

async fn login_page() -> impl IntoResponse {
    HtmlTemplate(LoginTemplate { error: None })
}

#[derive(Debug, Deserialize)]
struct LoginForm {
    token: String,
}

async fn login_submit(
    State(state): State<Arc<RwLock<AppState>>>,
    Form(form): Form<LoginForm>,
) -> Response {
    let expected = state.read().await.admin_token_hash.clone();
    let ok = !expected.is_empty()
        && crate::auth::constant_time_eq(&crate::auth::hash_token(&form.token), &expected);

    if !ok {
        return HtmlTemplate(LoginTemplate {
            error: Some("Invalid token".to_string()),
        })
        .into_response();
    }

    let secure_attr = if is_local_dev() { "" } else { "; Secure" };
    let cookie_value = format!(
        "{COOKIE_NAME}={}; HttpOnly; SameSite=Lax; Path=/{}",
        form.token, secure_attr
    );

    let mut response = Redirect::to("/").into_response();
    if let Ok(header_value) = axum::http::HeaderValue::from_str(&cookie_value) {
        response
            .headers_mut()
            .insert(header::SET_COOKIE, header_value);
    }
    response
}

async fn logout() -> Response {
    let mut response = Redirect::to("/login").into_response();
    let cookie = format!("{COOKIE_NAME}=; HttpOnly; SameSite=Lax; Path=/; Max-Age=0");
    if let Ok(header_value) = axum::http::HeaderValue::from_str(&cookie) {
        response
            .headers_mut()
            .insert(header::SET_COOKIE, header_value);
    }
    response
}

// ---------------------------------------------------------------------
// Tests
// ---------------------------------------------------------------------

#[cfg(test)]
mod tests {
    use super::*;
    use crate::config::ServerConfig;
    use crate::db::test::get_test_pool;
    use crate::docker;
    use tower::ServiceExt;

    const TEST_TOKEN: &str = "test-admin-token";

    async fn test_state() -> Arc<RwLock<AppState>> {
        let pool = get_test_pool().await;
        let docker_conn = docker::connect().await.expect("connect to docker");
        Arc::new(RwLock::new(AppState {
            db_pool: pool,
            docker: docker_conn,
            admin_token_hash: crate::auth::hash_token(TEST_TOKEN),
            server_config: ServerConfig::default(),
            app_locks: Arc::new(std::sync::Mutex::new(std::collections::HashMap::new())),
        }))
    }

    fn router(state: Arc<RwLock<AppState>>) -> Router {
        create_ui_router(state)
    }

    fn body_string(bytes: axum::body::Bytes) -> String {
        String::from_utf8(bytes.to_vec()).unwrap()
    }

    async fn get(app: Router, uri: &str, cookie: Option<&str>) -> Response {
        let mut builder = axum::http::Request::builder().uri(uri);
        if let Some(cookie) = cookie {
            builder = builder.header(header::COOKIE, cookie);
        }
        app.oneshot(builder.body(axum::body::Body::empty()).unwrap())
            .await
            .unwrap()
    }

    #[tokio::test]
    async fn get_root_without_cookie_redirects_to_login() {
        let state = test_state().await;
        let response = get(router(state), "/", None).await;

        assert_eq!(response.status(), StatusCode::SEE_OTHER);
        assert_eq!(response.headers().get(header::LOCATION).unwrap(), "/login");
    }

    // The three other admin pages (`/apps/:name`, its deploy detail, and
    // `/backups`) are now client routes served by the exact same shell as
    // `/` — see `spa_shell`. They still sit behind the same cookie auth, and
    // an unknown app/deploy id is a client-side "not found" rather than a
    // routing 404, since the router only knows path shapes, not app names.
    #[tokio::test]
    async fn spa_routes_without_cookie_redirect_to_login() {
        let state = test_state().await;
        let app = router(state);

        for uri in [
            "/",
            "/apps/whatever",
            "/apps/whatever/deploys/abc",
            "/backups",
            "/health",
            "/settings",
        ] {
            let response = get(app.clone(), uri, None).await;
            assert_eq!(response.status(), StatusCode::SEE_OTHER, "uri: {uri}");
            assert_eq!(
                response.headers().get(header::LOCATION).unwrap(),
                "/login",
                "uri: {uri}"
            );
        }
    }

    #[tokio::test]
    async fn spa_routes_with_valid_cookie_render_the_same_shell() {
        let state = test_state().await;
        let app = router(state);
        let cookie = format!("litehouse_token={TEST_TOKEN}");

        for uri in [
            "/",
            "/apps/whatever",
            "/apps/whatever/deploys/abc",
            "/backups",
            "/health",
            "/settings",
        ] {
            let response = get(app.clone(), uri, Some(&cookie)).await;
            assert_eq!(response.status(), StatusCode::OK, "uri: {uri}");
            let body = body_string(hyper::body::to_bytes(response.into_body()).await.unwrap());
            assert!(body.contains("Elm.Main.init"), "uri: {uri}");
            assert!(body.contains("/assets/app.js"), "uri: {uri}");
        }
    }

    #[tokio::test]
    async fn app_js_is_gzipped_for_browsers_that_accept_it() {
        let state = test_state().await;
        let app = router(state);

        let response = app
            .clone()
            .oneshot(
                axum::http::Request::builder()
                    .uri("/assets/app.js")
                    .header(header::ACCEPT_ENCODING, "gzip, deflate, br")
                    .body(axum::body::Body::empty())
                    .unwrap(),
            )
            .await
            .unwrap();
        assert_eq!(response.status(), StatusCode::OK);
        assert_eq!(
            response.headers().get(header::CONTENT_ENCODING).unwrap(),
            "gzip"
        );
        let gz = hyper::body::to_bytes(response.into_body()).await.unwrap();
        let mut js = String::new();
        std::io::Read::read_to_string(&mut flate2::read::GzDecoder::new(&gz[..]), &mut js).unwrap();
        assert!(js.contains("Elm"));
        assert!(gz.len() < js.len() / 2);

        let plain = get(app, "/assets/app.js", None).await;
        assert!(plain.headers().get(header::CONTENT_ENCODING).is_none());
    }

    #[tokio::test]
    async fn post_login_correct_token_redirects_and_sets_cookie() {
        let state = test_state().await;
        let app = router(state);

        let response = app
            .oneshot(
                axum::http::Request::builder()
                    .method("POST")
                    .uri("/login")
                    .header(header::CONTENT_TYPE, "application/x-www-form-urlencoded")
                    .body(axum::body::Body::from(format!("token={TEST_TOKEN}")))
                    .unwrap(),
            )
            .await
            .unwrap();

        assert_eq!(response.status(), StatusCode::SEE_OTHER);
        assert_eq!(response.headers().get(header::LOCATION).unwrap(), "/");
        let set_cookie = response
            .headers()
            .get(header::SET_COOKIE)
            .unwrap()
            .to_str()
            .unwrap();
        assert!(set_cookie.contains("litehouse_token"));
    }

    #[tokio::test]
    async fn post_login_wrong_token_shows_error_without_cookie() {
        let state = test_state().await;
        let app = router(state);

        let response = app
            .oneshot(
                axum::http::Request::builder()
                    .method("POST")
                    .uri("/login")
                    .header(header::CONTENT_TYPE, "application/x-www-form-urlencoded")
                    .body(axum::body::Body::from("token=wrong"))
                    .unwrap(),
            )
            .await
            .unwrap();

        assert_eq!(response.status(), StatusCode::OK);
        assert!(response.headers().get(header::SET_COOKIE).is_none());
        let body = body_string(hyper::body::to_bytes(response.into_body()).await.unwrap());
        assert!(body.contains("Invalid token"));
    }

    #[tokio::test]
    async fn logout_expires_cookie_and_redirects_to_login() {
        let state = test_state().await;
        let app = router(state);

        let response = app
            .oneshot(
                axum::http::Request::builder()
                    .method("POST")
                    .uri("/logout")
                    .header(header::HOST, "admin.lh.example.com")
                    .header(header::ORIGIN, "https://admin.lh.example.com")
                    .header(header::COOKIE, format!("litehouse_token={TEST_TOKEN}"))
                    .body(axum::body::Body::empty())
                    .unwrap(),
            )
            .await
            .unwrap();

        assert_eq!(response.status(), StatusCode::SEE_OTHER);
        assert_eq!(response.headers().get(header::LOCATION).unwrap(), "/login");
        let set_cookie = response
            .headers()
            .get(header::SET_COOKIE)
            .unwrap()
            .to_str()
            .unwrap();
        assert!(set_cookie.contains("litehouse_token=;"));
        assert!(set_cookie.contains("Max-Age=0"));
    }

    // `/logout` is the one remaining state-changing (POST) route in this
    // router, so it's what exercises `ui_auth_middleware`'s CSRF guard here
    // — the same guard `state_changing_post_*` used to test against the
    // since-removed `/apps/:name/stop` HTMX form action.
    #[tokio::test]
    async fn state_changing_post_without_matching_origin_is_rejected() {
        let state = test_state().await;
        let app = router(state);

        // Authenticated cookie, but Origin is a tenant app on a sibling
        // subdomain (same-site!) — the CSRF guard must reject it.
        let response = app
            .oneshot(
                axum::http::Request::builder()
                    .method("POST")
                    .uri("/logout")
                    .header(header::HOST, "admin.lh.example.com")
                    .header(header::ORIGIN, "https://evil.lh.example.com")
                    .header(header::COOKIE, format!("litehouse_token={TEST_TOKEN}"))
                    .body(axum::body::Body::empty())
                    .unwrap(),
            )
            .await
            .unwrap();

        assert_eq!(response.status(), StatusCode::FORBIDDEN);
    }

    #[tokio::test]
    async fn state_changing_post_with_matching_origin_passes_guard() {
        let state = test_state().await;
        let app = router(state);

        let response = app
            .oneshot(
                axum::http::Request::builder()
                    .method("POST")
                    .uri("/logout")
                    .header(header::HOST, "admin.lh.example.com")
                    .header(header::ORIGIN, "https://admin.lh.example.com")
                    .header(header::COOKIE, format!("litehouse_token={TEST_TOKEN}"))
                    .body(axum::body::Body::empty())
                    .unwrap(),
            )
            .await
            .unwrap();

        // The guard lets it through to the handler, which always
        // redirects to /login regardless of prior auth state.
        assert_eq!(response.status(), StatusCode::SEE_OTHER);
        assert_eq!(response.headers().get(header::LOCATION).unwrap(), "/login");
    }

    #[tokio::test]
    async fn state_changing_post_with_no_origin_or_referer_is_rejected() {
        let state = test_state().await;
        let app = router(state);

        let response = app
            .oneshot(
                axum::http::Request::builder()
                    .method("POST")
                    .uri("/logout")
                    .header(header::HOST, "admin.lh.example.com")
                    .header(header::COOKIE, format!("litehouse_token={TEST_TOKEN}"))
                    .body(axum::body::Body::empty())
                    .unwrap(),
            )
            .await
            .unwrap();

        assert_eq!(response.status(), StatusCode::FORBIDDEN);
    }
}
