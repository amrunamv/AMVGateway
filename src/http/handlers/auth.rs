use laravel::http::{IntoResponse, StatusCode};
use laravel::inertia::{self, props};
use laravel::prelude::*;
use serde_json::json;

use crate::http::middleware::console_auth::{
    CONSOLE_SESSION_KEY, configured_password, is_web_authenticated,
};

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

pub async fn login(session: Session, Valid(form): Valid<LoginInput>) -> Response {
    if let Some(expected_pw) = configured_password() {
        if form.password != expected_pw {
            return (
                StatusCode::UNAUTHORIZED,
                Json(json!({ "message": "Password salah. Periksa DASHBOARD_PASSWORD di .env." })),
            )
                .into_response();
        }
    }

    session.put(CONSOLE_SESSION_KEY, "1");

    (StatusCode::OK, Json(json!({ "ok": true }))).into_response()
}

pub async fn logout(request: Request) -> Response {
    if let Ok(session) = request.session() {
        session.forget(CONSOLE_SESSION_KEY);
    }

    (StatusCode::OK, Json(json!({ "ok": true }))).into_response()
}
