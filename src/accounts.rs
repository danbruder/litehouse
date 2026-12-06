//! Accounts: people sign in to the admin UI with a username and password
//! instead of everyone sharing the admin token.
//!
//! - Users live in the `user` table (argon2id password hashes). Every user
//!   is a full admin; there are no roles.
//! - Signing in creates a row in `user_session` and an HttpOnly
//!   `litehouse_session` cookie holding a random token (only its sha256 is
//!   stored). Sessions last 30 days from last use.
//! - The admin token keeps working everywhere it did: as a bearer for the
//!   CLI, `lh connect` and the local MCP server, and (break-glass) on the
//!   login page. It is also what creates the first account: while no users
//!   exist, `/login` shows a setup form that asks for it.
//! - `GET /api/me` and `/api/users` (below) are mounted behind
//!   [`crate::auth::admin_auth_middleware`], which resolves the caller to a
//!   [`Principal`].

use argon2::Argon2;
use argon2::password_hash::{PasswordHash, PasswordHasher, PasswordVerifier, SaltString};
use axum::{
    Extension, Json,
    extract::{Path, State},
    http::{HeaderMap, HeaderValue, StatusCode},
    response::{IntoResponse, Response},
};
use serde::Deserialize;
use serde_json::json;
use sqlx::{Pool, Row, Sqlite};
use std::collections::HashMap;
use std::sync::{Arc, Mutex, OnceLock};
use tokio::sync::RwLock;

use crate::auth::hash_token;
use crate::commands::server::AppState;

pub const SESSION_COOKIE: &str = "litehouse_session";
pub const SESSION_TTL_SECS: i64 = 30 * 24 * 3600;
pub const MIN_PASSWORD_LEN: usize = 10;
const MAX_PASSWORD_LEN: usize = 256;

/// Who is making a request, once authenticated.
#[derive(Debug, Clone, PartialEq, Eq)]
pub enum Principal {
    /// The admin token (or the server's own loopback token).
    Admin,
    /// A signed-in person.
    User {
        id: String,
        username: String,
        session_id: String,
    },
}

impl Principal {
    pub fn user_id(&self) -> Option<&str> {
        match self {
            Principal::User { id, .. } => Some(id),
            Principal::Admin => None,
        }
    }
}

fn now() -> i64 {
    chrono::Utc::now().timestamp()
}

fn ts(v: Option<i64>) -> Option<String> {
    v.and_then(|s| chrono::DateTime::from_timestamp(s, 0))
        .map(|d| d.to_rfc3339())
}

// ---------------------------------------------------------------------
// Passwords
// ---------------------------------------------------------------------

fn hasher() -> Argon2<'static> {
    if cfg!(test) {
        // Tests hash a lot; the real parameters live in the PHC string, so
        // verifying still works whatever a hash was made with.
        let params = argon2::Params::new(8, 1, 1, None).expect("valid argon2 params");
        Argon2::new(argon2::Algorithm::Argon2id, argon2::Version::V0x13, params)
    } else {
        // argon2id, 19 MiB, 2 passes: the OWASP baseline.
        Argon2::default()
    }
}

fn hash_password_blocking(password: &str) -> anyhow::Result<String> {
    let mut salt = [0u8; 16];
    rand::fill(&mut salt);
    let salt = SaltString::encode_b64(&salt).map_err(|e| anyhow::anyhow!("salt: {e}"))?;
    let hash = hasher()
        .hash_password(password.as_bytes(), &salt)
        .map_err(|e| anyhow::anyhow!("hashing password: {e}"))?;
    Ok(hash.to_string())
}

fn verify_password_blocking(password: &str, hash: &str) -> bool {
    match PasswordHash::new(hash) {
        Ok(parsed) => Argon2::default()
            .verify_password(password.as_bytes(), &parsed)
            .is_ok(),
        Err(_) => false,
    }
}

pub async fn hash_password(password: String) -> anyhow::Result<String> {
    tokio::task::spawn_blocking(move || hash_password_blocking(&password)).await?
}

pub async fn verify_password(password: String, hash: String) -> bool {
    tokio::task::spawn_blocking(move || verify_password_blocking(&password, &hash))
        .await
        .unwrap_or(false)
}

/// A hash to verify against when the username doesn't exist, so a wrong
/// username takes as long as a wrong password.
fn dummy_hash() -> &'static str {
    static DUMMY: OnceLock<String> = OnceLock::new();
    DUMMY.get_or_init(|| hash_password_blocking("not a real password").unwrap_or_default())
}

pub fn validate_username(raw: &str) -> Result<String, String> {
    let name = raw.trim().to_ascii_lowercase();
    if name.is_empty() || name.len() > 32 {
        return Err("Username must be 1 to 32 characters.".into());
    }
    if !name
        .chars()
        .all(|c| c.is_ascii_lowercase() || c.is_ascii_digit() || matches!(c, '.' | '_' | '-'))
    {
        return Err("Username can only use letters, digits, '.', '_' and '-'.".into());
    }
    Ok(name)
}

pub fn validate_password(password: &str) -> Result<(), String> {
    let len = password.chars().count();
    if len < MIN_PASSWORD_LEN {
        return Err(format!(
            "Password must be at least {MIN_PASSWORD_LEN} characters."
        ));
    }
    if len > MAX_PASSWORD_LEN {
        return Err(format!(
            "Password must be at most {MAX_PASSWORD_LEN} characters."
        ));
    }
    Ok(())
}

// ---------------------------------------------------------------------
// Database
// ---------------------------------------------------------------------

#[derive(Debug, Clone, serde::Serialize)]
pub struct User {
    pub id: String,
    pub username: String,
    pub created_at: Option<String>,
    pub last_login_at: Option<String>,
}

fn user_from_row(r: &sqlx::sqlite::SqliteRow) -> User {
    User {
        id: r.get("id"),
        username: r.get("username"),
        created_at: ts(Some(r.get::<i64, _>("created_at"))),
        last_login_at: ts(r.get::<Option<i64>, _>("last_login_at")),
    }
}

pub async fn count_users(pool: &Pool<Sqlite>) -> anyhow::Result<i64> {
    Ok(sqlx::query_scalar("SELECT COUNT(*) FROM user")
        .fetch_one(pool)
        .await?)
}

pub async fn list_users(pool: &Pool<Sqlite>) -> anyhow::Result<Vec<User>> {
    let rows =
        sqlx::query("SELECT id, username, created_at, last_login_at FROM user ORDER BY username")
            .fetch_all(pool)
            .await?;
    Ok(rows.iter().map(user_from_row).collect())
}

/// Look a user up by id, or failing that by username.
pub async fn find_user(pool: &Pool<Sqlite>, id_or_name: &str) -> anyhow::Result<Option<User>> {
    let row = sqlx::query(
        "SELECT id, username, created_at, last_login_at FROM user \
         WHERE id = ?1 OR username = lower(?1) ORDER BY id = ?1 DESC LIMIT 1",
    )
    .bind(id_or_name)
    .fetch_optional(pool)
    .await?;
    Ok(row.as_ref().map(user_from_row))
}

pub enum CreateError {
    Invalid(String),
    Taken,
    /// `only_if_none` was set and a user already exists.
    NotFirst,
    Other(anyhow::Error),
}

/// Create a user. With `only_if_none`, only succeeds while the table is
/// empty (first-run setup), checked in the same statement as the insert.
pub async fn create_user(
    pool: &Pool<Sqlite>,
    username: &str,
    password: &str,
    only_if_none: bool,
) -> Result<User, CreateError> {
    let username = validate_username(username).map_err(CreateError::Invalid)?;
    validate_password(password).map_err(CreateError::Invalid)?;
    let hash = hash_password(password.to_string())
        .await
        .map_err(CreateError::Other)?;
    let id = uuid::Uuid::new_v4().to_string();
    let t = now();
    let sql = if only_if_none {
        "INSERT INTO user (id, username, password_hash, created_at) \
         SELECT ?, ?, ?, ? WHERE NOT EXISTS (SELECT 1 FROM user)"
    } else {
        "INSERT INTO user (id, username, password_hash, created_at) VALUES (?, ?, ?, ?)"
    };
    let result = sqlx::query(sql)
        .bind(&id)
        .bind(&username)
        .bind(&hash)
        .bind(t)
        .execute(pool)
        .await;
    match result {
        Ok(r) if r.rows_affected() == 0 => Err(CreateError::NotFirst),
        Ok(_) => Ok(User {
            id,
            username,
            created_at: ts(Some(t)),
            last_login_at: None,
        }),
        Err(sqlx::Error::Database(e)) if e.is_unique_violation() => Err(CreateError::Taken),
        Err(e) => Err(CreateError::Other(e.into())),
    }
}

/// Delete a user, their sessions and the MCP grants they approved.
pub async fn delete_user(pool: &Pool<Sqlite>, id: &str) -> anyhow::Result<bool> {
    let mut tx = pool.begin().await?;
    sqlx::query("DELETE FROM user_session WHERE user_id = ?")
        .bind(id)
        .execute(&mut *tx)
        .await?;
    sqlx::query("DELETE FROM oauth_token WHERE user_id = ?")
        .bind(id)
        .execute(&mut *tx)
        .await?;
    sqlx::query("DELETE FROM oauth_code WHERE user_id = ?")
        .bind(id)
        .execute(&mut *tx)
        .await?;
    let deleted = sqlx::query("DELETE FROM user WHERE id = ?")
        .bind(id)
        .execute(&mut *tx)
        .await?
        .rows_affected();
    tx.commit().await?;
    Ok(deleted > 0)
}

/// Set a password and sign the user out everywhere except `keep_session`.
pub async fn set_password(
    pool: &Pool<Sqlite>,
    id: &str,
    password: &str,
    keep_session: Option<&str>,
) -> Result<(), String> {
    validate_password(password)?;
    let hash = hash_password(password.to_string())
        .await
        .map_err(|e| e.to_string())?;
    sqlx::query("UPDATE user SET password_hash = ? WHERE id = ?")
        .bind(hash)
        .bind(id)
        .execute(pool)
        .await
        .map_err(|e| e.to_string())?;
    sqlx::query("DELETE FROM user_session WHERE user_id = ? AND id != ?")
        .bind(id)
        .bind(keep_session.unwrap_or(""))
        .execute(pool)
        .await
        .map_err(|e| e.to_string())?;
    Ok(())
}

/// Check a username and password. Returns the user on success.
pub async fn check_credentials(
    pool: &Pool<Sqlite>,
    username: &str,
    password: &str,
) -> Option<User> {
    let username = username.trim().to_ascii_lowercase();
    let row = sqlx::query(
        "SELECT id, username, password_hash, created_at, last_login_at FROM user WHERE username = ?",
    )
    .bind(&username)
    .fetch_optional(pool)
    .await
    .ok()?;
    let (user, hash) = match &row {
        Some(r) => (Some(user_from_row(r)), r.get::<String, _>("password_hash")),
        None => (None, dummy_hash().to_string()),
    };
    let ok = verify_password(password.to_string(), hash).await;
    if ok { user } else { None }
}

/// Start a session for a user; returns the cookie token.
pub async fn create_session(
    pool: &Pool<Sqlite>,
    user_id: &str,
    user_agent: Option<&str>,
) -> anyhow::Result<String> {
    let token = crate::auth::generate_token();
    let t = now();
    sqlx::query(
        "INSERT INTO user_session (id, token_hash, user_id, created_at, last_seen_at, expires_at, user_agent) \
         VALUES (?, ?, ?, ?, ?, ?, ?)",
    )
    .bind(uuid::Uuid::new_v4().to_string())
    .bind(hash_token(&token))
    .bind(user_id)
    .bind(t)
    .bind(t)
    .bind(t + SESSION_TTL_SECS)
    .bind(user_agent.map(|u| u.chars().take(200).collect::<String>()))
    .execute(pool)
    .await?;
    sqlx::query("UPDATE user SET last_login_at = ? WHERE id = ?")
        .bind(t)
        .bind(user_id)
        .execute(pool)
        .await?;
    // Housekeeping: drop expired sessions.
    let _ = sqlx::query("DELETE FROM user_session WHERE expires_at <= ?")
        .bind(t)
        .execute(pool)
        .await;
    Ok(token)
}

/// Resolve a session cookie's token to its user, sliding its expiry.
pub async fn session_principal(pool: &Pool<Sqlite>, token: &str) -> Option<Principal> {
    if token.is_empty() {
        return None;
    }
    let row = sqlx::query(
        "SELECT s.id AS session_id, s.last_seen_at, s.expires_at, u.id AS user_id, u.username \
         FROM user_session s JOIN user u ON u.id = s.user_id WHERE s.token_hash = ?",
    )
    .bind(hash_token(token))
    .fetch_optional(pool)
    .await
    .ok()??;
    let t = now();
    if row.get::<i64, _>("expires_at") <= t {
        return None;
    }
    let session_id: String = row.get("session_id");
    // Touch at most once a minute.
    if t - row.get::<i64, _>("last_seen_at") >= 60 {
        let _ =
            sqlx::query("UPDATE user_session SET last_seen_at = ?, expires_at = ? WHERE id = ?")
                .bind(t)
                .bind(t + SESSION_TTL_SECS)
                .bind(&session_id)
                .execute(pool)
                .await;
    }
    Some(Principal::User {
        id: row.get("user_id"),
        username: row.get("username"),
        session_id,
    })
}

pub async fn delete_session(pool: &Pool<Sqlite>, token: &str) {
    let _ = sqlx::query("DELETE FROM user_session WHERE token_hash = ?")
        .bind(hash_token(token))
        .execute(pool)
        .await;
}

// ---------------------------------------------------------------------
// Cookies
// ---------------------------------------------------------------------

pub fn session_cookie_token(headers: &HeaderMap) -> Option<String> {
    crate::ui::cookie_value(headers, SESSION_COOKIE)
}

pub fn set_session_cookie(token: &str) -> HeaderValue {
    let secure = if crate::ui::is_local_dev() {
        ""
    } else {
        "; Secure"
    };
    HeaderValue::from_str(&format!(
        "{SESSION_COOKIE}={token}; HttpOnly; SameSite=Lax; Path=/; Max-Age={SESSION_TTL_SECS}{secure}"
    ))
    .expect("cookie is ASCII")
}

pub fn clear_session_cookie() -> HeaderValue {
    HeaderValue::from_static("litehouse_session=; HttpOnly; SameSite=Lax; Path=/; Max-Age=0")
}

// ---------------------------------------------------------------------
// Sign-in throttling
// ---------------------------------------------------------------------

const MAX_FAILURES: usize = 10;
const FAILURE_WINDOW_SECS: i64 = 15 * 60;

fn failures() -> &'static Mutex<HashMap<String, Vec<i64>>> {
    static F: OnceLock<Mutex<HashMap<String, Vec<i64>>>> = OnceLock::new();
    F.get_or_init(|| Mutex::new(HashMap::new()))
}

/// The client's address as Caddy reports it, for throttling.
pub fn client_ip(headers: &HeaderMap) -> String {
    headers
        .get("x-forwarded-for")
        .and_then(|h| h.to_str().ok())
        .and_then(|v| v.split(',').next())
        .map(|v| v.trim().to_string())
        .unwrap_or_default()
}

/// False when any of `keys` has had too many recent failures.
pub fn may_attempt(keys: &[String]) -> bool {
    let t = now();
    let mut map = failures().lock().unwrap();
    keys.iter().all(|k| {
        let list = map.entry(k.clone()).or_default();
        list.retain(|&f| t - f < FAILURE_WINDOW_SECS);
        list.len() < MAX_FAILURES
    })
}

pub fn record_failure(keys: &[String]) {
    let t = now();
    let mut map = failures().lock().unwrap();
    // Bound memory if someone sprays usernames.
    if map.len() > 10_000 {
        map.retain(|_, v| v.iter().any(|&f| t - f < FAILURE_WINDOW_SECS));
    }
    for k in keys {
        map.entry(k.clone()).or_default().push(t);
    }
}

pub fn clear_failures(keys: &[String]) {
    let mut map = failures().lock().unwrap();
    for k in keys {
        map.remove(k);
    }
}

pub fn throttle_keys(headers: &HeaderMap, username: &str) -> Vec<String> {
    vec![
        format!("user:{}", username.trim().to_ascii_lowercase()),
        format!("ip:{}", client_ip(headers)),
    ]
}

pub const THROTTLED: &str = "Too many failed sign-ins. Try again in 15 minutes.";

// ---------------------------------------------------------------------
// API: /api/me, /api/users
// ---------------------------------------------------------------------

fn error(status: StatusCode, msg: impl Into<String>) -> Response {
    (status, Json(json!({ "error": msg.into() }))).into_response()
}

/// `GET /api/me`
pub async fn me(Extension(principal): Extension<Principal>) -> Response {
    match principal {
        Principal::Admin => Json(json!({ "user": null, "via": "token" })).into_response(),
        Principal::User { id, username, .. } => Json(json!({
            "user": { "id": id, "username": username },
            "via": "session",
        }))
        .into_response(),
    }
}

/// `GET /api/users`
pub async fn list(State(state): State<Arc<RwLock<AppState>>>) -> Response {
    let pool = state.read().await.db_pool.clone();
    match list_users(&pool).await {
        Ok(users) => Json(users).into_response(),
        Err(e) => error(StatusCode::INTERNAL_SERVER_ERROR, e.to_string()),
    }
}

#[derive(Debug, Deserialize)]
pub struct NewUser {
    username: String,
    password: String,
}

/// `POST /api/users`
pub async fn create(
    State(state): State<Arc<RwLock<AppState>>>,
    Extension(principal): Extension<Principal>,
    Json(body): Json<NewUser>,
) -> Response {
    let pool = state.read().await.db_pool.clone();
    match create_user(&pool, &body.username, &body.password, false).await {
        Ok(user) => {
            tracing::info!(username = %user.username, by = ?principal.user_id(), "account created");
            (StatusCode::CREATED, Json(user)).into_response()
        }
        Err(CreateError::Invalid(msg)) => error(StatusCode::BAD_REQUEST, msg),
        Err(CreateError::Taken) => error(StatusCode::BAD_REQUEST, "That username is taken."),
        Err(CreateError::NotFirst) => error(StatusCode::BAD_REQUEST, "Could not create the user."),
        Err(CreateError::Other(e)) => error(StatusCode::INTERNAL_SERVER_ERROR, e.to_string()),
    }
}

/// `DELETE /api/users/:id` (id or username)
pub async fn remove(
    State(state): State<Arc<RwLock<AppState>>>,
    Extension(principal): Extension<Principal>,
    Path(id): Path<String>,
) -> Response {
    let pool = state.read().await.db_pool.clone();
    let user = match find_user(&pool, &id).await {
        Ok(Some(u)) => u,
        Ok(None) => return error(StatusCode::NOT_FOUND, "No such user."),
        Err(e) => return error(StatusCode::INTERNAL_SERVER_ERROR, e.to_string()),
    };
    if principal.user_id() == Some(user.id.as_str()) {
        return error(StatusCode::FORBIDDEN, "You can't delete your own account.");
    }
    match delete_user(&pool, &user.id).await {
        Ok(_) => {
            tracing::info!(username = %user.username, "account deleted");
            Json(json!({ "deleted": user.username })).into_response()
        }
        Err(e) => error(StatusCode::INTERNAL_SERVER_ERROR, e.to_string()),
    }
}

#[derive(Debug, Deserialize)]
pub struct NewPassword {
    password: String,
    #[serde(default)]
    current_password: Option<String>,
}

/// `POST /api/users/:id/password` (id or username). Changing your own
/// password needs the current one; signs the user out of their other
/// sessions.
pub async fn change_password(
    State(state): State<Arc<RwLock<AppState>>>,
    Extension(principal): Extension<Principal>,
    Path(id): Path<String>,
    Json(body): Json<NewPassword>,
) -> Response {
    let pool = state.read().await.db_pool.clone();
    let user = match find_user(&pool, &id).await {
        Ok(Some(u)) => u,
        Ok(None) => return error(StatusCode::NOT_FOUND, "No such user."),
        Err(e) => return error(StatusCode::INTERNAL_SERVER_ERROR, e.to_string()),
    };
    let keep = match &principal {
        Principal::User { id, session_id, .. } if *id == user.id => {
            let current = body.current_password.clone().unwrap_or_default();
            if check_credentials(&pool, &user.username, &current)
                .await
                .is_none()
            {
                return error(StatusCode::FORBIDDEN, "Current password is wrong.");
            }
            Some(session_id.clone())
        }
        _ => None,
    };
    match set_password(&pool, &user.id, &body.password, keep.as_deref()).await {
        Ok(()) => Json(json!({ "ok": true })).into_response(),
        Err(msg) => error(StatusCode::BAD_REQUEST, msg),
    }
}

#[cfg(test)]
mod tests {
    use super::*;
    use crate::db::test::get_test_pool;

    #[test]
    fn usernames_are_normalized_and_checked() {
        assert_eq!(validate_username("  Dan ").unwrap(), "dan");
        assert_eq!(validate_username("a.b_c-1").unwrap(), "a.b_c-1");
        assert!(validate_username("").is_err());
        assert!(validate_username("has space").is_err());
        assert!(validate_username(&"x".repeat(33)).is_err());
    }

    #[test]
    fn password_length_rules() {
        assert!(validate_password("short").is_err());
        assert!(validate_password("long enough").is_ok());
        assert!(validate_password(&"x".repeat(300)).is_err());
    }

    #[test]
    fn hashes_verify_and_differ() {
        let a = hash_password_blocking("correct horse").unwrap();
        let b = hash_password_blocking("correct horse").unwrap();
        assert_ne!(a, b, "salted");
        assert!(a.starts_with("$argon2id$"));
        assert!(verify_password_blocking("correct horse", &a));
        assert!(!verify_password_blocking("wrong horse", &a));
        assert!(!verify_password_blocking("x", "not a hash"));
    }

    #[tokio::test]
    async fn first_user_only_once_then_login_and_sessions() {
        let pool = get_test_pool().await;
        assert_eq!(count_users(&pool).await.unwrap(), 0);
        let dan = create_user(&pool, "Dan", "password123", true)
            .await
            .ok()
            .unwrap();
        assert_eq!(dan.username, "dan");
        assert!(matches!(
            create_user(&pool, "eve", "password123", true).await,
            Err(CreateError::NotFirst)
        ));
        assert!(matches!(
            create_user(&pool, "DAN", "password123", false).await,
            Err(CreateError::Taken)
        ));

        assert!(check_credentials(&pool, "dan", "nope").await.is_none());
        assert!(
            check_credentials(&pool, "nobody", "password123")
                .await
                .is_none()
        );
        let user = check_credentials(&pool, " DAN ", "password123")
            .await
            .unwrap();
        assert_eq!(user.id, dan.id);

        let token = create_session(&pool, &dan.id, Some("test")).await.unwrap();
        let p = session_principal(&pool, &token).await.unwrap();
        assert_eq!(p.user_id(), Some(dan.id.as_str()));
        assert!(session_principal(&pool, "bogus").await.is_none());
        assert!(session_principal(&pool, "").await.is_none());

        // Changing the password signs out other sessions but keeps this one.
        let other = create_session(&pool, &dan.id, None).await.unwrap();
        let Principal::User { session_id, .. } = p else {
            panic!()
        };
        set_password(&pool, &dan.id, "new password!", Some(&session_id))
            .await
            .unwrap();
        assert!(session_principal(&pool, &token).await.is_some());
        assert!(session_principal(&pool, &other).await.is_none());
        assert!(
            check_credentials(&pool, "dan", "new password!")
                .await
                .is_some()
        );

        delete_session(&pool, &token).await;
        assert!(session_principal(&pool, &token).await.is_none());
    }

    #[tokio::test]
    async fn expired_sessions_are_rejected_and_delete_cleans_up() {
        let pool = get_test_pool().await;
        let u = create_user(&pool, "amy", "password123", false)
            .await
            .ok()
            .unwrap();
        let token = create_session(&pool, &u.id, None).await.unwrap();
        sqlx::query("UPDATE user_session SET expires_at = 0")
            .execute(&pool)
            .await
            .unwrap();
        assert!(session_principal(&pool, &token).await.is_none());

        let token = create_session(&pool, &u.id, None).await.unwrap();
        assert!(delete_user(&pool, &u.id).await.unwrap());
        assert!(session_principal(&pool, &token).await.is_none());
        assert!(!delete_user(&pool, &u.id).await.unwrap());
        assert!(find_user(&pool, "amy").await.unwrap().is_none());
    }

    #[test]
    fn throttling_counts_failures_per_key() {
        let keys = vec![format!("user:throttle-test-{}", uuid::Uuid::new_v4())];
        for _ in 0..MAX_FAILURES {
            assert!(may_attempt(&keys));
            record_failure(&keys);
        }
        assert!(!may_attempt(&keys));
        clear_failures(&keys);
        assert!(may_attempt(&keys));
    }

    // --- HTTP: the UI's setup/sign-in forms and the /api endpoints ---

    use crate::config::ServerConfig;
    use axum::body::Body;
    use axum::http::{Method, Request, header};
    use tower::ServiceExt;

    const ADMIN: &str = "admin-token";
    const HOST: &str = "admin.lh.example.com";

    async fn state() -> Arc<RwLock<AppState>> {
        Arc::new(RwLock::new(AppState {
            db_pool: get_test_pool().await,
            docker: crate::docker::connect().await.expect("docker client"),
            admin_token_hash: hash_token(ADMIN),
            server_config: ServerConfig::default(),
            app_locks: Arc::new(Mutex::new(HashMap::new())),
        }))
    }

    fn router(state: &Arc<RwLock<AppState>>) -> axum::Router {
        axum::Router::new()
            .nest("/api", crate::api::create_api_router(state.clone()))
            .fallback_service(crate::ui::create_ui_router(state.clone()))
    }

    struct Resp {
        status: StatusCode,
        cookie: Option<String>,
        location: Option<String>,
        body: String,
    }

    async fn call(
        state: &Arc<RwLock<AppState>>,
        method: Method,
        uri: &str,
        cookie: Option<&str>,
        form: Option<&str>,
        json_body: Option<serde_json::Value>,
        origin: &str,
    ) -> Resp {
        let mut req = Request::builder()
            .method(method)
            .uri(uri)
            .header(header::HOST, HOST)
            .header(header::ORIGIN, origin);
        if let Some(c) = cookie {
            req = req.header(header::COOKIE, c);
        }
        let body = if let Some(f) = form {
            req = req.header(header::CONTENT_TYPE, "application/x-www-form-urlencoded");
            Body::from(f.to_string())
        } else if let Some(j) = json_body {
            req = req.header(header::CONTENT_TYPE, "application/json");
            Body::from(j.to_string())
        } else {
            Body::empty()
        };
        let resp = router(state)
            .oneshot(req.body(body).unwrap())
            .await
            .unwrap();
        let status = resp.status();
        let cookie = resp
            .headers()
            .get_all(header::SET_COOKIE)
            .iter()
            .filter_map(|v| v.to_str().ok())
            .find(|v| v.starts_with("litehouse_session=") && !v.contains("Max-Age=0"))
            .map(|v| v.split(';').next().unwrap().to_string());
        let location = resp
            .headers()
            .get(header::LOCATION)
            .and_then(|v| v.to_str().ok())
            .map(str::to_string);
        let bytes = hyper::body::to_bytes(resp.into_body()).await.unwrap();
        Resp {
            status,
            cookie,
            location,
            body: String::from_utf8_lossy(&bytes).to_string(),
        }
    }

    const SAME: &str = "https://admin.lh.example.com";

    #[tokio::test]
    async fn first_account_setup_needs_the_admin_token_and_runs_once() {
        let st = state().await;
        let page = call(&st, Method::GET, "/login", None, None, None, SAME).await;
        assert!(page.body.contains("Create the first account"));

        let bad = call(
            &st,
            Method::POST,
            "/setup",
            None,
            Some("token=wrong&username=dan&password=password123"),
            None,
            SAME,
        )
        .await;
        assert!(bad.body.contains("Invalid admin token"));
        assert!(bad.cookie.is_none());

        let cross = call(
            &st,
            Method::POST,
            "/setup",
            None,
            Some("token=admin-token&username=dan&password=password123"),
            None,
            "https://evil.lh.example.com",
        )
        .await;
        assert_eq!(cross.status, StatusCode::FORBIDDEN);

        let short = call(
            &st,
            Method::POST,
            "/setup",
            None,
            Some("token=admin-token&username=dan&password=short"),
            None,
            SAME,
        )
        .await;
        assert!(short.body.contains("at least 10"));

        let ok = call(
            &st,
            Method::POST,
            "/setup",
            None,
            Some("token=admin-token&username=Dan&password=password123"),
            None,
            SAME,
        )
        .await;
        assert_eq!(ok.status, StatusCode::SEE_OTHER);
        assert_eq!(ok.location.as_deref(), Some("/"));
        let cookie = ok.cookie.expect("session cookie");

        let me = call(&st, Method::GET, "/api/me", Some(&cookie), None, None, SAME).await;
        assert_eq!(me.status, StatusCode::OK);
        assert!(me.body.contains("\"username\":\"dan\""), "{}", me.body);
        assert!(me.body.contains("\"via\":\"session\""));

        // Setup is closed now; the page shows the sign-in form.
        let again = call(
            &st,
            Method::POST,
            "/setup",
            None,
            Some("token=admin-token&username=eve&password=password123"),
            None,
            SAME,
        )
        .await;
        assert!(again.body.contains("already exists"));
        assert!(again.cookie.is_none());
        let page = call(&st, Method::GET, "/login", None, None, None, SAME).await;
        assert!(page.body.contains("Welcome back"));
        assert!(!page.body.contains("Create the first account"));
        assert_eq!(count_users(&st.read().await.db_pool).await.unwrap(), 1);
    }

    #[tokio::test]
    async fn password_sign_in_sessions_and_user_management() {
        let st = state().await;
        let pool = st.read().await.db_pool.clone();
        create_user(&pool, "dan", "password123", true)
            .await
            .ok()
            .unwrap();

        let wrong = call(
            &st,
            Method::POST,
            "/login",
            None,
            Some("username=dan&password=nope"),
            None,
            SAME,
        )
        .await;
        assert!(wrong.body.contains("Wrong username or password"));
        assert!(wrong.cookie.is_none());

        let ok = call(
            &st,
            Method::POST,
            "/login",
            None,
            Some("username=dan&password=password123"),
            None,
            SAME,
        )
        .await;
        let cookie = ok.cookie.expect("session cookie");

        // The SPA shell and the API both accept the session.
        let home = call(&st, Method::GET, "/", Some(&cookie), None, None, SAME).await;
        assert_eq!(home.status, StatusCode::OK);
        let none = call(&st, Method::GET, "/api/users", None, None, None, SAME).await;
        assert_eq!(none.status, StatusCode::UNAUTHORIZED);

        // Cookie-authenticated writes must be same-origin.
        let cross = call(
            &st,
            Method::POST,
            "/api/users",
            Some(&cookie),
            None,
            Some(json!({"username": "amy", "password": "password123"})),
            "https://evil.lh.example.com",
        )
        .await;
        assert_eq!(cross.status, StatusCode::FORBIDDEN);

        let made = call(
            &st,
            Method::POST,
            "/api/users",
            Some(&cookie),
            None,
            Some(json!({"username": "amy", "password": "password123"})),
            SAME,
        )
        .await;
        assert_eq!(made.status, StatusCode::CREATED, "{}", made.body);
        let dup = call(
            &st,
            Method::POST,
            "/api/users",
            Some(&cookie),
            None,
            Some(json!({"username": "AMY", "password": "password123"})),
            SAME,
        )
        .await;
        assert_eq!(dup.status, StatusCode::BAD_REQUEST);
        assert!(dup.body.contains("taken"));

        let list = call(
            &st,
            Method::GET,
            "/api/users",
            Some(&cookie),
            None,
            None,
            SAME,
        )
        .await;
        assert!(list.body.contains("amy") && list.body.contains("dan"));

        let me = find_user(&pool, "dan").await.unwrap().unwrap();
        let selfdel = call(
            &st,
            Method::DELETE,
            &format!("/api/users/{}", me.id),
            Some(&cookie),
            None,
            None,
            SAME,
        )
        .await;
        assert_eq!(selfdel.status, StatusCode::FORBIDDEN);

        // Own password: needs the current one.
        let no_current = call(
            &st,
            Method::POST,
            "/api/users/dan/password",
            Some(&cookie),
            None,
            Some(json!({"password": "another password"})),
            SAME,
        )
        .await;
        assert_eq!(no_current.status, StatusCode::FORBIDDEN);
        let changed = call(
            &st,
            Method::POST,
            "/api/users/dan/password",
            Some(&cookie),
            None,
            Some(json!({"password": "another password", "current_password": "password123"})),
            SAME,
        )
        .await;
        assert_eq!(changed.status, StatusCode::OK, "{}", changed.body);
        // This session survives the change.
        let still = call(&st, Method::GET, "/api/me", Some(&cookie), None, None, SAME).await;
        assert_eq!(still.status, StatusCode::OK);

        // amy signs in, then dan deletes her: her session dies.
        let amy = call(
            &st,
            Method::POST,
            "/login",
            None,
            Some("username=amy&password=password123"),
            None,
            SAME,
        )
        .await;
        let amy_cookie = amy.cookie.unwrap();
        let del = call(
            &st,
            Method::DELETE,
            "/api/users/amy",
            Some(&cookie),
            None,
            None,
            SAME,
        )
        .await;
        assert_eq!(del.status, StatusCode::OK);
        let gone = call(
            &st,
            Method::GET,
            "/api/me",
            Some(&amy_cookie),
            None,
            None,
            SAME,
        )
        .await;
        assert_eq!(gone.status, StatusCode::UNAUTHORIZED);
        let missing = call(
            &st,
            Method::DELETE,
            "/api/users/amy",
            Some(&cookie),
            None,
            None,
            SAME,
        )
        .await;
        assert_eq!(missing.status, StatusCode::NOT_FOUND);

        // Sign out ends the session server-side.
        let out = call(
            &st,
            Method::POST,
            "/logout",
            Some(&cookie),
            None,
            None,
            SAME,
        )
        .await;
        assert_eq!(out.location.as_deref(), Some("/login"));
        let after = call(&st, Method::GET, "/api/me", Some(&cookie), None, None, SAME).await;
        assert_eq!(after.status, StatusCode::UNAUTHORIZED);
    }

    #[tokio::test]
    async fn admin_token_still_works_everywhere() {
        let st = state().await;
        let pool = st.read().await.db_pool.clone();
        create_user(&pool, "dan", "password123", true)
            .await
            .ok()
            .unwrap();

        // Bearer (CLI / MCP): /api/me reports the token, user admin works.
        let req = Request::builder()
            .uri("/api/me")
            .header(header::AUTHORIZATION, format!("Bearer {ADMIN}"))
            .body(Body::empty())
            .unwrap();
        let resp = router(&st).oneshot(req).await.unwrap();
        assert_eq!(resp.status(), StatusCode::OK);
        let body = hyper::body::to_bytes(resp.into_body()).await.unwrap();
        assert!(String::from_utf8_lossy(&body).contains("\"via\":\"token\""));

        // The token can reset a password without the current one.
        let req = Request::builder()
            .method(Method::POST)
            .uri("/api/users/dan/password")
            .header(header::AUTHORIZATION, format!("Bearer {ADMIN}"))
            .header(header::CONTENT_TYPE, "application/json")
            .body(Body::from(
                json!({"password": "reset password"}).to_string(),
            ))
            .unwrap();
        assert_eq!(
            router(&st).oneshot(req).await.unwrap().status(),
            StatusCode::OK
        );
        assert!(
            check_credentials(&pool, "dan", "reset password")
                .await
                .is_some()
        );

        // A wrong bearer isn't rescued by a valid session cookie.
        let user = find_user(&pool, "dan").await.unwrap().unwrap();
        let session = create_session(&pool, &user.id, None).await.unwrap();
        let req = Request::builder()
            .uri("/api/me")
            .header(header::AUTHORIZATION, "Bearer wrong")
            .header(header::COOKIE, format!("{SESSION_COOKIE}={session}"))
            .body(Body::empty())
            .unwrap();
        assert_eq!(
            router(&st).oneshot(req).await.unwrap().status(),
            StatusCode::UNAUTHORIZED
        );

        // Break-glass sign-in with the token on the login page.
        let r = call(
            &st,
            Method::POST,
            "/login",
            None,
            Some("token=admin-token"),
            None,
            SAME,
        )
        .await;
        assert_eq!(r.status, StatusCode::SEE_OTHER);
        let old_cookie = format!("litehouse_token={ADMIN}");
        let me = call(
            &st,
            Method::GET,
            "/api/me",
            Some(&old_cookie),
            None,
            None,
            SAME,
        )
        .await;
        assert_eq!(me.status, StatusCode::OK);
    }
}
