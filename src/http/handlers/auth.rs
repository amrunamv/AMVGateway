use std::collections::HashMap;
use std::sync::{OnceLock, RwLock};
use std::time::{Duration, Instant};

use laravel::http::{IntoResponse, StatusCode};
use laravel::inertia::{self, props};
use laravel::prelude::*;
use laravel::validation::ValidRequest;
use serde_json::json;

use crate::http::middleware::console_auth::{CONSOLE_SESSION_KEY, configured_password, is_web_authenticated};
use crate::support::constant_time_eq;

const MAX_LOGIN_ATTEMPTS: u32 = 10;
const LOGIN_WINDOW: Duration = Duration::from_secs(300);

static LOGIN_ATTEMPTS: OnceLock<RwLock<HashMap<String, (u32, Instant)>>> = OnceLock::new();

fn attempts_store() -> &'static RwLock<HashMap<String, (u32, Instant)>> {
    LOGIN_ATTEMPTS.get_or_init(|| RwLock::new(HashMap::new()))
}

fn client_key(request: &Request) -> String {
    request
        .headers()
        .get("x-forwarded-for")
        .or_else(|| request.headers().get("x-real-ip"))
        .and_then(|v| v.to_str().ok())
        .and_then(|s| s.split(',').next())
        .map(str::trim)
        .filter(|s| !s.is_empty())
        .unwrap_or("local")
        .to_string()
}

fn is_rate_limited(key: &str) -> bool {
    let Ok(mut guard) = attempts_store().write() else {
        return false;
    };
    let now = Instant::now();
    guard.retain(|_, (_, ts)| now.duration_since(*ts) < LOGIN_WINDOW);
    matches!(guard.get(key), Some((count, _)) if *count >= MAX_LOGIN_ATTEMPTS)
}

fn record_failed_attempt(key: &str) {
    if let Ok(mut guard) = attempts_store().write() {
        let now = Instant::now();
        let entry = guard.entry(key.to_string()).or_insert((0, now));
        if now.duration_since(entry.1) >= LOGIN_WINDOW {
            *entry = (1, now);
        } else {
            entry.0 += 1;
        }
    }
}

fn clear_attempts(key: &str) {
    if let Ok(mut guard) = attempts_store().write() {
        guard.remove(key);
    }
}

#[laravel::input]
#[validate(anyone)]
pub struct LoginInput {
    #[validate(required)]
    pub password: String,
}

pub async fn show_login(request: Request) -> Response {
    if is_web_authenticated(&request) {
        return (StatusCode::FOUND, "")
            .with_header("location", "/console")
            .into_response();
    }

    inertia::render(
        "Login",
        props! {
            authEnabled => configured_password().is_some(),
        },
    )
    .into_response()
}

pub async fn login(session: Session, input: ValidRequest<LoginInput>) -> Response {
    let (form, request) = input.into_parts();
    let ip_key = client_key(&request);
    if is_rate_limited(&ip_key) {
        return (
            StatusCode::TOO_MANY_REQUESTS,
            Json(json!({ "message": "Terlalu banyak percobaan login. Coba lagi dalam 5 menit." })),
        )
            .into_response();
    }

    if let Some(expected_pw) = configured_password()
        && !constant_time_eq(&form.password, &expected_pw)
    {
        record_failed_attempt(&ip_key);
        return (
            StatusCode::UNAUTHORIZED,
            Json(json!({ "message": "Password salah. Periksa DASHBOARD_PASSWORD di .env." })),
        )
            .into_response();
    }

    clear_attempts(&ip_key);
    session.put(CONSOLE_SESSION_KEY, "1");

    (StatusCode::OK, Json(json!({ "ok": true }))).into_response()
}

pub async fn logout(request: Request) -> Response {
    if let Ok(session) = request.session() {
        session.forget(CONSOLE_SESSION_KEY);
    }

    (StatusCode::OK, Json(json!({ "ok": true }))).into_response()
}
