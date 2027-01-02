use anyhow::Result as AnyhowResult;
use sqlx::{Pool, Sqlite};
use tracing::{info, instrument};

use crate::db;
use crate::docker::{PUBLISH_TCP_ENV_VAR, parse_publish_tcp_ports};
use crate::models::EnvVar;

#[derive(Debug, thiserror::Error)]
pub enum AppEnvError {
    #[error("App not found: {0}")]
    AppNotFound(String),
    #[error("Database error: {0}")]
    DatabaseError(#[from] crate::db::DatabaseError),
    #[error("Invalid {key}: {reason}")]
    InvalidValue { key: String, reason: String },
}

type Result<T> = AnyhowResult<T, AppEnvError>;

#[instrument(skip(pool))]
pub async fn set_env(
    pool: &Pool<Sqlite>,
    app_name: &str,
    key: &str,
    val: &str,
    delete: bool,
) -> Result<()> {
    // Get app
    let app = db::app::get_by_name(pool, app_name)
        .await?
        .ok_or_else(|| AppEnvError::AppNotFound(app_name.to_string()))?;

    if delete {
        // Delete environment variable
        db::env_var::delete_by_key(pool, &app.id, key).await?;
        info!("Deleted ENV var '{}' for app '{}'", key, app_name);
    } else {
        if key == PUBLISH_TCP_ENV_VAR {
            check_publish_tcp_ports(pool, &app.id, val).await?;
        }
        // Create and save environment variable
        let env_var = EnvVar::new(&app.id, key, val);
        db::env_var::save(pool, &env_var).await?;
        info!("Set ENV var '{}' for app '{}'", key, app_name);
    }

    Ok(())
}

/// Refuse ports that can't be published, or that another app already claims:
/// Docker would only report the clash after the running container was removed.
async fn check_publish_tcp_ports(pool: &Pool<Sqlite>, app_id: &str, val: &str) -> Result<()> {
    let invalid = |reason: String| AppEnvError::InvalidValue {
        key: PUBLISH_TCP_ENV_VAR.to_string(),
        reason,
    };
    let ports = parse_publish_tcp_ports(val).map_err(invalid)?;
    for other in db::app::get_all(pool)
        .await?
        .iter()
        .filter(|a| a.id != app_id)
    {
        let taken = db::env_var::get_by_app(pool, &other.id)
            .await?
            .iter()
            .find(|e| e.key == PUBLISH_TCP_ENV_VAR)
            .and_then(|e| parse_publish_tcp_ports(&e.value).ok())
            .unwrap_or_default();
        if let Some(port) = ports.iter().find(|p| taken.contains(p)) {
            return Err(invalid(format!(
                "TCP port {port} is already used by app '{}'",
                other.name
            )));
        }
    }
    Ok(())
}

#[cfg(test)]
mod tests {
    use super::*;
    use crate::db::test::get_test_pool;
    use crate::models::App;

    #[tokio::test]
    async fn publish_tcp_ports_refuses_bad_and_taken_ports() {
        let pool = get_test_pool().await;
        for name in ["media", "other"] {
            db::app::save(&pool, &App::new(name).unwrap())
                .await
                .unwrap();
        }
        let set = |app: &'static str, val: &'static str| {
            let pool = pool.clone();
            async move { set_env(&pool, app, PUBLISH_TCP_ENV_VAR, val, false).await }
        };
        assert!(matches!(
            set("media", "443").await,
            Err(AppEnvError::InvalidValue { .. })
        ));
        set("media", "7881").await.unwrap();
        // Setting an app's own ports again is fine; taking another's isn't.
        set("media", "7881,7883").await.unwrap();
        let err = set("other", "7883").await.unwrap_err().to_string();
        assert!(err.contains("already used by app 'media'"), "{err}");
        set("other", "7884").await.unwrap();
    }
}
