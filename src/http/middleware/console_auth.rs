use laravel::http::{IntoResponse, Next, StatusCode, middleware};
use laravel::prelude::*;
use serde_json::json;

use crate::support::{constant_time_eq, sha256_hex};

pub const CONSOLE_SESSION_KEY: &str = "amv_console_authed";
pub const CONSOLE_USER_ID_KEY: &str = "amv_console_user_id";
pub const CONSOLE_IS_ADMIN_KEY: &str = "amv_console_is_admin";

#[derive(Debug, Clone, Copy, PartialEq, Eq)]
pub struct ConsoleActor {
    pub user_id: i64,
    pub is_admin: bool,
}

pub fn configured_password() -> Option<String> {
    std::env::var("DASHBOARD_PASSWORD")
        .ok()
        .map(|s| s.trim().to_string())
        .filter(|s| !s.is_empty())
}

pub fn expected_api_token(password: &str) -> String {
    let app_key = std::env::var("APP_KEY").unwrap_or_else(|_| "amvgateway-default-key".to_string());
    sha256_hex(&format!("amv-console:{app_key}:{password}"))
}

pub fn expected_user_api_token(user_id: i64) -> String {
    let app_key = std::env::var("APP_KEY").unwrap_or_else(|_| "amvgateway-default-key".to_string());
    let sig = sha256_hex(&format!("amv-user-console:{app_key}:{user_id}"));
    format!("u:{user_id}:{sig}")
}

pub fn console_token_for_actor(actor: ConsoleActor) -> String {
    if actor.user_id == 0 {
        configured_password()
            .map(|pw| expected_api_token(&pw))
            .unwrap_or_default()
    } else {
        expected_user_api_token(actor.user_id)
    }
}

pub fn resolve_web_actor(request: &Request) -> Option<ConsoleActor> {
    if let Ok(session) = request.session() {
        if let Some(uid) = session.get::<i64>(CONSOLE_USER_ID_KEY) {
            if uid > 0 {
                let is_admin = session.get::<bool>(CONSOLE_IS_ADMIN_KEY).unwrap_or(false);
                return Some(ConsoleActor {
                    user_id: uid,
                    is_admin,
                });
            }
            if uid == 0 && session.get::<String>(CONSOLE_SESSION_KEY).as_deref() == Some("1") {
                return Some(ConsoleActor {
                    user_id: 0,
                    is_admin: true,
                });
            }
        }
        if session.get::<String>(CONSOLE_SESSION_KEY).as_deref() == Some("1") {
            return Some(ConsoleActor {
                user_id: 0,
                is_admin: true,
            });
        }
    }

    if configured_password().is_none() {
        return Some(ConsoleActor {
            user_id: 0,
            is_admin: true,
        });
    }

    None
}

pub fn resolve_api_actor(request: &Request) -> Option<ConsoleActor> {
    if let Some(token) = request
        .headers()
        .get("x-console-token")
        .and_then(|v| v.to_str().ok())
        .map(str::trim)
        .filter(|v| !v.is_empty())
    {
        if let Some(rest) = token.strip_prefix("u:")
            && let Some((uid_str, _)) = rest.split_once(':')
            && let Ok(uid) = uid_str.parse::<i64>()
            && uid > 0
            && constant_time_eq(token, &expected_user_api_token(uid))
        {
            return Some(ConsoleActor {
                user_id: uid,
                is_admin: false,
            });
        }

        if let Some(password) = configured_password()
            && constant_time_eq(token, &expected_api_token(&password))
        {
            return Some(ConsoleActor {
                user_id: 0,
                is_admin: true,
            });
        }
    }

    resolve_web_actor(request)
}

pub fn is_web_authenticated(request: &Request) -> bool {
    resolve_web_actor(request).is_some()
}

pub fn is_api_authenticated(request: &Request) -> bool {
    resolve_api_actor(request).is_some()
}

fn is_protected_web_path(path: &str) -> bool {
    if path != "/console" && !path.starts_with("/console/") {
        return false;
    }
    !matches!(
        path,
        "/console/login"
            | "/console/register"
            | "/console/logout"
            | "/console/auth/google"
            | "/console/auth/google/callback"
    )
}

fn is_protected_api_path(path: &str) -> bool {
    path.starts_with("/api/providers")
        || path.starts_with("/api/keys")
        || path.starts_with("/api/plugins")
        || path.starts_with("/api/skills")
        || path.starts_with("/api/console/telemetry")
        || path.starts_with("/api/admin")
}

#[middleware]
pub async fn console_auth_middleware(request: Request, next: Next) -> Response {
    let path = request.uri().path().to_string();

    if is_protected_web_path(&path) && !is_web_authenticated(&request) {
        return (StatusCode::FOUND, "")
            .with_header("location", "/console/login")
            .into_response();
    }

    if is_protected_api_path(&path) {
        let Some(actor) = resolve_api_actor(&request) else {
            return (
                StatusCode::UNAUTHORIZED,
                Json(json!({ "message": "Unauthorized. Silakan login ke Console terlebih dahulu." })),
            )
                .into_response();
        };

        if path.starts_with("/api/admin") && !actor.is_admin {
            return (
                StatusCode::FORBIDDEN,
                Json(json!({ "message": "Akses ditolak. Hanya Admin yang dapat mengakses endpoint ini." })),
            )
                .into_response();
        }
    }

    next.run(request).await
}
