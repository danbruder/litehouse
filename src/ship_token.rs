//! Ship tokens: short-lived, one-app credentials for building and deploying
//! from somewhere that shouldn't hold the admin token (a Claude cloud
//! session, a laptop, CI).
//!
//! A ship token lets its holder clone and push the app's litehouse repo
//! (`crate::git_host`) and upload and deploy artifacts for it
//! (`crate::artifacts`). Nothing else. It's stateless,
//! `lhship_<app>_<expires unix>_<hmac>`, signed with the server secret the
//! storage tokens use, so it can't be revoked before it expires. That's why
//! it's short-lived: [`DEFAULT_TTL_HOURS`], at most [`MAX_TTL_HOURS`].
//!
//! Minted with the admin token: `POST /api/apps/<app>/ship-token`, the
//! `ship_access` MCP tool, or `lh ship-token <app>`.

use hmac::{Hmac, KeyInit, Mac};
use sha2::Sha256;
use sqlx::{Pool, Sqlite};

use crate::models::App;

const PREFIX: &str = "lhship_";
pub const DEFAULT_TTL_HOURS: u64 = 8;
pub const MAX_TTL_HOURS: u64 = 24;

fn mac(secret: &str, app: &str, expires: u64) -> String {
    let mut mac =
        Hmac::<Sha256>::new_from_slice(secret.as_bytes()).expect("HMAC accepts keys of any length");
    mac.update(format!("ship:{app}:{expires}").as_bytes());
    hex::encode(mac.finalize().into_bytes())
}

pub fn mint(secret: &str, app: &str, expires: u64) -> String {
    format!("{PREFIX}{app}_{expires}_{}", mac(secret, app, expires))
}

/// True when `token` is a ship token for `app` that hasn't expired at `now`.
pub fn verify(secret: &str, token: &str, app: &str, now: u64) -> bool {
    let Some(rest) = token.strip_prefix(PREFIX) else {
        return false;
    };
    let Some((head, sig)) = rest.rsplit_once('_') else {
        return false;
    };
    let Some((token_app, expires)) = head.rsplit_once('_') else {
        return false;
    };
    let Ok(expires) = expires.parse::<u64>() else {
        return false;
    };
    token_app == app
        && now < expires
        && crate::auth::constant_time_eq(sig, &mac(secret, app, expires))
}

pub fn now_unix() -> u64 {
    std::time::SystemTime::now()
        .duration_since(std::time::UNIX_EPOCH)
        .map(|d| d.as_secs())
        .unwrap_or(0)
}

/// The app-scoped credentials: the app's deploy token, or a live ship token
/// for it.
pub async fn app_token_ok(pool: &Pool<Sqlite>, token: &str, app: &App) -> bool {
    if crate::deploy::verify_deploy_token(token, app.deploy_token_hash.as_deref()) {
        return true;
    }
    if !token.starts_with(PREFIX) {
        return false;
    }
    match crate::storage::get_or_create_secret(pool).await {
        Ok(secret) => verify(&secret, token, &app.name, now_unix()),
        Err(e) => {
            tracing::warn!("ship token check: {e:#}");
            false
        }
    }
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn round_trip_and_scope() {
        let t = mint("s3cret", "up", 1_000);
        assert!(t.starts_with("lhship_up_1000_"));
        assert!(verify("s3cret", &t, "up", 999));
        assert!(!verify("s3cret", &t, "up", 1_000), "expired");
        assert!(!verify("s3cret", &t, "gex", 999), "other app");
        assert!(!verify("other", &t, "up", 999), "other secret");
        let forged = t.replace("_1000_", "_9999_");
        assert!(!verify("s3cret", &forged, "up", 999), "expiry is signed");
        assert!(!verify("s3cret", "lhship_up", "up", 0));
        assert!(!verify("s3cret", "nope", "up", 0));
    }

    #[test]
    fn app_names_with_dashes() {
        let t = mint("k", "piper-media", 50);
        assert!(verify("k", &t, "piper-media", 1));
        assert!(!verify("k", &t, "media", 1));
    }
}
