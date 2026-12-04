use std::collections::HashMap;
use std::sync::{OnceLock, RwLock};
use std::time::{Duration, Instant};

use laravel::http::{IntoResponse, StatusCode, client};
use laravel::inertia::{self, props};
use laravel::model::{create, update};
use laravel::prelude::*;
use laravel::time::ToSpan;
use laravel::validation::ValidRequest;
use serde_json::{Value, json};

use crate::http::middleware::console_auth::{
    CONSOLE_IS_ADMIN_KEY, CONSOLE_SESSION_KEY, CONSOLE_USER_ID_KEY, configured_password,
    is_web_authenticated, resolve_api_actor,
};
use crate::models::User;
use crate::support::{constant_time_eq, sha256_hex};

const MAX_LOGIN_ATTEMPTS: u32 = 10;
const LOGIN_WINDOW: Duration = Duration::from_secs(300);
pub const GOOGLE_STATE_SESSION_KEY: &str = "amv_google_oauth_state";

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

fn google_client_id() -> Option<String> {
    std::env::var("GOOGLE_OAUTH_CLIENT_ID")
        .or_else(|_| std::env::var("GOOGLE_CLIENT_ID"))
        .ok()
        .map(|s| s.trim().to_string())
        .filter(|s| !s.is_empty())
}

fn google_client_secret() -> Option<String> {
    std::env::var("GOOGLE_OAUTH_CLIENT_SECRET")
        .or_else(|_| std::env::var("GOOGLE_CLIENT_SECRET"))
        .ok()
        .map(|s| s.trim().to_string())
        .filter(|s| !s.is_empty())
}

pub fn google_oauth_configured() -> bool {
    google_client_id().is_some() && google_client_secret().is_some()
}

fn google_redirect_uri() -> String {
    if let Ok(explicit) = std::env::var("GOOGLE_OAUTH_REDIRECT_URI")
        .or_else(|_| std::env::var("GOOGLE_REDIRECT_URI"))
    {
        let trimmed = explicit.trim();
        if !trimmed.is_empty() {
            return trimmed.to_string();
        }
    }
    let app_url = std::env::var("APP_URL")
        .unwrap_or_else(|_| "https://ai.amvsd.id".to_string())
        .trim_end_matches('/')
        .to_string();
    format!("{app_url}/console/oauth/callback")
}

fn url_encode(raw: &str) -> String {
    let mut out = String::with_capacity(raw.len());
    for b in raw.bytes() {
        match b {
            b'A'..=b'Z' | b'a'..=b'z' | b'0'..=b'9' | b'-' | b'_' | b'.' | b'~' => {
                out.push(b as char);
            }
            _ => out.push_str(&format!("%{:02X}", b)),
        }
    }
    out
}

fn url_decode(raw: &str) -> String {
    let mut bytes = Vec::with_capacity(raw.len());
    let raw_bytes = raw.as_bytes();
    let mut i = 0;
    while i < raw_bytes.len() {
        if raw_bytes[i] == b'%'
            && i + 2 < raw_bytes.len()
            && let Ok(hex_str) = std::str::from_utf8(&raw_bytes[i + 1..i + 3])
            && let Ok(val) = u8::from_str_radix(hex_str, 16)
        {
            bytes.push(val);
            i += 3;
            continue;
        }
        if raw_bytes[i] == b'+' {
            bytes.push(b' ');
        } else {
            bytes.push(raw_bytes[i]);
        }
        i += 1;
    }
    String::from_utf8_lossy(&bytes).to_string()
}

fn parse_query_params(query: Option<&str>) -> HashMap<String, String> {
    let mut map = HashMap::new();
    let Some(q) = query else {
        return map;
    };
    for pair in q.split('&') {
        if let Some((k, v)) = pair.split_once('=') {
            map.insert(url_decode(k), url_decode(v));
        }
    }
    map
}

fn random_hex_token() -> String {
    let nanos = std::time::SystemTime::now()
        .duration_since(std::time::UNIX_EPOCH)
        .map(|d| d.as_nanos())
        .unwrap_or(0);
    let pid = std::process::id();
    sha256_hex(&format!("amv-oauth:{nanos}:{pid}:{}", laravel::now()))
}

#[laravel::input]
#[validate(anyone)]
pub struct LoginInput {
    pub email: Option<String>,
    #[validate(required)]
    pub password: String,
}

#[laravel::input]
#[validate(anyone)]
pub struct RegisterInput {
    #[validate(required, min_length(2), max_length(80))]
    pub name: String,
    #[validate(required, email, max_length(160))]
    pub email: String,
    #[validate(required, min_length(8), max_length(128))]
    pub password: String,
}

#[laravel::input]
#[validate(anyone)]
pub struct UpdateUserPlanInput {
    #[validate(required)]
    pub plan: String,
    pub days: Option<i64>,
}

pub async fn show_login(request: Request) -> Response {
    if is_web_authenticated(&request) {
        return (StatusCode::FOUND, "")
            .with_header("location", "/console")
            .into_response();
    }

    let params = parse_query_params(request.uri().query());
    let oauth_error = params.get("error").cloned();

    inertia::render(
        "Login",
        props! {
            authEnabled => configured_password().is_some(),
            googleEnabled => google_oauth_configured(),
            oauthError => oauth_error,
        },
    )
    .into_response()
}

pub async fn show_register(request: Request) -> Response {
    if is_web_authenticated(&request) {
        return (StatusCode::FOUND, "")
            .with_header("location", "/console")
            .into_response();
    }

    inertia::render(
        "Register",
        props! {
            googleEnabled => google_oauth_configured(),
        },
    )
    .into_response()
}

pub async fn register(session: Session, input: ValidRequest<RegisterInput>) -> laravel::Result<Response> {
    let (form, request) = input.into_parts();
    let ip_key = client_key(&request);
    if is_rate_limited(&ip_key) {
        return Ok((
            StatusCode::TOO_MANY_REQUESTS,
            Json(json!({ "message": "Terlalu banyak percobaan registrasi. Coba lagi dalam 5 menit." })),
        )
            .into_response());
    }

    let email = form.email.trim().to_ascii_lowercase();
    let name = form.name.trim().to_string();
    if User::query().filter(User::email.eq(email.as_str())).first().await?.is_some() {
        record_failed_attempt(&ip_key);
        return Ok((
            StatusCode::UNPROCESSABLE_ENTITY,
            Json(json!({ "message": "Email sudah terdaftar. Silakan masuk atau gunakan Google OAuth." })),
        )
            .into_response());
    }

    let hashed = laravel::hash::make(&form.password).await?;
    let user = create!(User {
        name,
        email,
        email_verified_at: None::<laravel::time::Timestamp>,
        google_id: None::<String>,
        avatar_url: None::<String>,
        role: "user".to_string(),
        plan: "free".to_string(),
        plan_expires_at: None::<laravel::time::Timestamp>,
        password: hashed,
    })
    .await?;

    clear_attempts(&ip_key);
    session.forget(CONSOLE_SESSION_KEY);
    session.put(CONSOLE_USER_ID_KEY, user.id);
    session.put(CONSOLE_IS_ADMIN_KEY, false);

    Ok((
        StatusCode::CREATED,
        Json(json!({
            "ok": true,
            "user": {
                "id": user.id,
                "name": user.name,
                "email": user.email,
                "plan": user.plan,
            }
        })),
    )
        .into_response())
}

pub async fn login(session: Session, input: ValidRequest<LoginInput>) -> laravel::Result<Response> {
    let (form, request) = input.into_parts();
    let ip_key = client_key(&request);
    if is_rate_limited(&ip_key) {
        return Ok((
            StatusCode::TOO_MANY_REQUESTS,
            Json(json!({ "message": "Terlalu banyak percobaan login. Coba lagi dalam 5 menit." })),
        )
            .into_response());
    }

    let email_trimmed = form
        .email
        .as_deref()
        .map(str::trim)
        .filter(|s| !s.is_empty())
        .map(str::to_ascii_lowercase);

    if let Some(email) = email_trimmed {
        let Some(user) = User::query().filter(User::email.eq(email.as_str())).first().await? else {
            record_failed_attempt(&ip_key);
            return Ok((
                StatusCode::UNAUTHORIZED,
                Json(json!({ "message": "Email atau password salah." })),
            )
                .into_response());
        };

        if !laravel::hash::check(&form.password, user.password.as_str()).await {
            record_failed_attempt(&ip_key);
            return Ok((
                StatusCode::UNAUTHORIZED,
                Json(json!({ "message": "Email atau password salah." })),
            )
                .into_response());
        }

        clear_attempts(&ip_key);
        session.forget(CONSOLE_SESSION_KEY);
        session.put(CONSOLE_USER_ID_KEY, user.id);
        session.put(CONSOLE_IS_ADMIN_KEY, user.role == "admin");
        return Ok((StatusCode::OK, Json(json!({ "ok": true }))).into_response());
    }

    if let Some(expected_pw) = configured_password()
        && !constant_time_eq(&form.password, &expected_pw)
    {
        record_failed_attempt(&ip_key);
        return Ok((
            StatusCode::UNAUTHORIZED,
            Json(json!({ "message": "Password admin salah. Periksa DASHBOARD_PASSWORD di .env." })),
        )
            .into_response());
    }

    clear_attempts(&ip_key);
    session.put(CONSOLE_SESSION_KEY, "1");
    session.put(CONSOLE_USER_ID_KEY, 0_i64);
    session.put(CONSOLE_IS_ADMIN_KEY, true);

    Ok((StatusCode::OK, Json(json!({ "ok": true }))).into_response())
}

pub async fn logout(request: Request) -> Response {
    if let Ok(session) = request.session() {
        session.forget(CONSOLE_SESSION_KEY);
        session.forget(CONSOLE_USER_ID_KEY);
        session.forget(CONSOLE_IS_ADMIN_KEY);
    }

    (StatusCode::OK, Json(json!({ "ok": true }))).into_response()
}

pub async fn google_redirect(session: Session) -> Response {
    let Some(client_id) = google_client_id() else {
        return (StatusCode::FOUND, "")
            .with_header("location", "/console/login?error=google_not_configured")
            .into_response();
    };

    let state = random_hex_token();
    session.put(GOOGLE_STATE_SESSION_KEY, state.clone());

    let redirect_uri = google_redirect_uri();
    let auth_url = format!(
        "https://accounts.google.com/o/oauth2/v2/auth?client_id={}&redirect_uri={}&response_type=code&scope=openid%20email%20profile&state={}&access_type=online&prompt=select_account",
        url_encode(&client_id),
        url_encode(&redirect_uri),
        url_encode(&state),
    );

    (StatusCode::FOUND, "")
        .with_header("location", auth_url)
        .into_response()
}

pub async fn google_callback(session: Session, request: Request) -> Response {
    let params = parse_query_params(request.uri().query());
    if let Some(err) = params.get("error") {
        return (StatusCode::FOUND, "")
            .with_header(
                "location",
                format!("/console/login?error={}", url_encode(err)),
            )
            .into_response();
    }

    let Some(code) = params.get("code").filter(|s| !s.is_empty()) else {
        return (StatusCode::FOUND, "")
            .with_header("location", "/console/login?error=missing_code")
            .into_response();
    };

    let Some(state) = params.get("state") else {
        return (StatusCode::FOUND, "")
            .with_header("location", "/console/login?error=invalid_state")
            .into_response();
    };

    let expected_state = session.get::<String>(GOOGLE_STATE_SESSION_KEY);
    session.forget(GOOGLE_STATE_SESSION_KEY);
    if expected_state.as_deref() != Some(state.as_str()) {
        return (StatusCode::FOUND, "")
            .with_header("location", "/console/login?error=state_mismatch")
            .into_response();
    }

    let (Some(client_id), Some(client_secret)) = (google_client_id(), google_client_secret()) else {
        return (StatusCode::FOUND, "")
            .with_header("location", "/console/login?error=google_not_configured")
            .into_response();
    };

    let redirect_uri = google_redirect_uri();
    let token_body = format!(
        "code={}&client_id={}&client_secret={}&redirect_uri={}&grant_type=authorization_code",
        url_encode(code),
        url_encode(&client_id),
        url_encode(&client_secret),
        url_encode(&redirect_uri),
    );

    let Ok(token_resp) = client::post("https://oauth2.googleapis.com/token")
        .header("Accept", "application/json")
        .body(token_body, "application/x-www-form-urlencoded")
        .send()
        .await
    else {
        return (StatusCode::FOUND, "")
            .with_header("location", "/console/login?error=token_exchange_failed")
            .into_response();
    };

    let Ok(token_json) = token_resp.json::<Value>() else {
        return (StatusCode::FOUND, "")
            .with_header("location", "/console/login?error=invalid_token_response")
            .into_response();
    };

    let Some(access_token) = token_json["access_token"].as_str() else {
        return (StatusCode::FOUND, "")
            .with_header("location", "/console/login?error=missing_access_token")
            .into_response();
    };

    let Ok(user_resp) = client::get("https://openidconnect.googleapis.com/v1/userinfo")
        .header("Authorization", format!("Bearer {access_token}"))
        .header("Accept", "application/json")
        .send()
        .await
    else {
        return (StatusCode::FOUND, "")
            .with_header("location", "/console/login?error=userinfo_failed")
            .into_response();
    };

    let Ok(profile) = user_resp.json::<Value>() else {
        return (StatusCode::FOUND, "")
            .with_header("location", "/console/login?error=invalid_userinfo")
            .into_response();
    };

    let Some(email) = profile["email"]
        .as_str()
        .map(str::trim)
        .filter(|s| !s.is_empty())
        .map(str::to_ascii_lowercase)
    else {
        return (StatusCode::FOUND, "")
            .with_header("location", "/console/login?error=missing_email")
            .into_response();
    };

    let google_sub = profile["sub"].as_str().map(ToString::to_string);
    let display_name = profile["name"]
        .as_str()
        .map(str::trim)
        .filter(|s| !s.is_empty())
        .unwrap_or_else(|| email.split('@').next().unwrap_or("User"))
        .to_string();
    let avatar_url = profile["picture"].as_str().map(ToString::to_string);

    let existing = if let Some(ref gid) = google_sub {
        match User::query().filter(User::google_id.eq(gid.as_str())).first().await {
            Ok(Some(u)) => Some(u),
            Ok(None) => User::query()
                .filter(User::email.eq(email.as_str()))
                .first()
                .await
                .ok()
                .flatten(),
            Err(_) => None,
        }
    } else {
        User::query()
            .filter(User::email.eq(email.as_str()))
            .first()
            .await
            .ok()
            .flatten()
    };

    let user = if let Some(mut u) = existing {
        let next_gid = google_sub.or_else(|| u.google_id.clone());
        let next_avatar = avatar_url.or_else(|| u.avatar_url.clone());
        let next_verified = u.email_verified_at.or_else(|| Some(laravel::now().into()));
        let updated = update!(u {
            name: display_name,
            google_id: next_gid,
            avatar_url: next_avatar,
            email_verified_at: next_verified,
        })
        .await;
        match updated {
            Ok(_) => u,
            Err(_) => {
                return (StatusCode::FOUND, "")
                    .with_header("location", "/console/login?error=db_update_failed")
                    .into_response();
            }
        }
    } else {
        let Ok(random_pw) = laravel::hash::make(&random_hex_token()).await else {
            return (StatusCode::FOUND, "")
                .with_header("location", "/console/login?error=hash_failed")
                .into_response();
        };
        let created = create!(User {
            name: display_name,
            email,
            email_verified_at: Some(laravel::time::Timestamp::from(laravel::now())),
            google_id: google_sub,
            avatar_url,
            role: "user".to_string(),
            plan: "free".to_string(),
            plan_expires_at: None::<laravel::time::Timestamp>,
            password: random_pw,
        })
        .await;
        match created {
            Ok(saved) => saved,
            Err(_) => {
                return (StatusCode::FOUND, "")
                    .with_header("location", "/console/login?error=db_create_failed")
                    .into_response();
            }
        }
    };

    session.forget(CONSOLE_SESSION_KEY);
    session.put(CONSOLE_USER_ID_KEY, user.id);
    session.put(CONSOLE_IS_ADMIN_KEY, user.role == "admin");

    (StatusCode::FOUND, "")
        .with_header("location", "/console")
        .into_response()
}

pub async fn admin_list_users(request: Request) -> laravel::Result<Response> {
    let Some(actor) = resolve_api_actor(&request) else {
        return Ok((StatusCode::UNAUTHORIZED, Json(json!({ "message": "Unauthorized" }))).into_response());
    };
    if !actor.is_admin {
        return Ok((StatusCode::FORBIDDEN, Json(json!({ "message": "Forbidden" }))).into_response());
    }

    let users = User::query().order_by(User::id.desc()).get().await?;
    Ok(Json(json!({ "data": users })).into_response())
}

pub async fn admin_update_user_plan(
    mut user: User,
    input: ValidRequest<UpdateUserPlanInput>,
) -> laravel::Result<Response> {
    let (form, request) = input.into_parts();
    let Some(actor) = resolve_api_actor(&request) else {
        return Ok((StatusCode::UNAUTHORIZED, Json(json!({ "message": "Unauthorized" }))).into_response());
    };
    if !actor.is_admin {
        return Ok((StatusCode::FORBIDDEN, Json(json!({ "message": "Forbidden" }))).into_response());
    }

    let plan = match form.plan.trim() {
        "byok_pro" => "byok_pro".to_string(),
        _ => "free".to_string(),
    };
    let expires_at: Option<laravel::time::Timestamp> = if plan == "byok_pro" {
        let days = form.days.unwrap_or(30).max(1);
        Some(laravel::time::Timestamp::from(laravel::now() + days.days()))
    } else {
        None
    };

    update!(user {
        plan,
        plan_expires_at: expires_at,
    })
    .await?;

    Ok(Json(json!({ "data": user })).into_response())
}
