use laravel::http::{IntoResponse, Next, StatusCode, middleware};
use laravel::prelude::*;
use serde_json::json;

use crate::support::{constant_time_eq, sha256_hex};

pub const CONSOLE_SESSION_KEY: &str = "amv_console_authed";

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

pub fn is_web_authenticated(request: &Request) -> bool {
    if configured_password().is_none() {
        return true;
    }

    request
        .session()
        .ok()
        .and_then(|session| session.get::<String>(CONSOLE_SESSION_KEY))
        .as_deref()
        == Some("1")
}

pub fn is_api_authenticated(request: &Request) -> bool {
    let Some(password) = configured_password() else {
        return true;
    };
    let expected = expected_api_token(&password);

    request
        .headers()
        .get("x-console-token")
        .and_then(|v| v.to_str().ok())
        .map(|v| constant_time_eq(v.trim(), &expected))
        .unwrap_or(false)
}

fn is_protected_web_path(path: &str) -> bool {
    (path == "/console" || path.starts_with("/console/")) && path != "/console/login" && path != "/console/logout"
}

fn is_protected_api_path(path: &str) -> bool {
    path.starts_with("/api/providers")
        || path.starts_with("/api/keys")
        || path.starts_with("/api/plugins")
        || path.starts_with("/api/skills")
        || path.starts_with("/api/console/telemetry")
}

#[middleware]
pub async fn console_auth_middleware(request: Request, next: Next) -> Response {
    let path = request.uri().path().to_string();

    if is_protected_web_path(&path) && !is_web_authenticated(&request) {
        return (StatusCode::FOUND, "")
            .with_header("location", "/console/login")
            .into_response();
    }

    if is_protected_api_path(&path) && !is_api_authenticated(&request) {
        return (
            StatusCode::UNAUTHORIZED,
            Json(json!({ "message": "Unauthorized. Silakan login ke Console terlebih dahulu." })),
        )
            .into_response();
    }

    next.run(request).await
}
