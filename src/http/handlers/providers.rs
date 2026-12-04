use std::collections::HashMap;
use std::sync::{OnceLock, RwLock};
use std::time::{Instant, SystemTime, UNIX_EPOCH};

use laravel::cache;
use laravel::http::{IntoResponse, StatusCode, client};
use laravel::model::{create, update};
use laravel::prelude::*;
use laravel::time::ToSpan;
use laravel::validation::ValidRequest;
use serde_json::{Value, json};
use sha2::{Digest, Sha256};

use crate::http::middleware::console_auth::resolve_api_actor;
use crate::models::Provider;
use crate::support::{sha256_hex, validate_external_url};

fn pkce_challenge_s256(verifier: &str) -> String {
    const TBL: &[u8; 64] = b"ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789-_";
    let digest = Sha256::digest(verifier.as_bytes());
    let mut out = String::with_capacity(43);
    for chunk in digest.chunks(3) {
        let b0 = chunk[0] as usize;
        let b1 = *chunk.get(1).unwrap_or(&0) as usize;
        let b2 = *chunk.get(2).unwrap_or(&0) as usize;
        out.push(TBL[(b0 >> 2) & 0x3F] as char);
        out.push(TBL[((b0 & 0x03) << 4) | ((b1 >> 4) & 0x0F)] as char);
        if chunk.len() > 1 {
            out.push(TBL[((b1 & 0x0F) << 2) | ((b2 >> 6) & 0x03)] as char);
        }
        if chunk.len() > 2 {
            out.push(TBL[b2 & 0x3F] as char);
        }
    }
    out
}

#[derive(Clone)]
struct PendingOAuth {
    user_id: i64,
    name: String,
    slug: String,
    base_url: String,
    default_model: String,
    priority: i64,
    oauth_client_id: String,
    oauth_client_secret: String,
    token_url: String,
    redirect_uri: String,
    preset: String,
    code_verifier: Option<String>,
    created_at: i64,
}

static PENDING_OAUTH: OnceLock<RwLock<HashMap<String, PendingOAuth>>> = OnceLock::new();

fn oauth_store() -> &'static RwLock<HashMap<String, PendingOAuth>> {
    PENDING_OAUTH.get_or_init(|| RwLock::new(HashMap::new()))
}

fn now_epoch_secs() -> i64 {
    SystemTime::now()
        .duration_since(UNIX_EPOCH)
        .map(|d| d.as_secs() as i64)
        .unwrap_or(0)
}

fn url_encode(input: &str) -> String {
    let mut out = String::with_capacity(input.len());
    for b in input.bytes() {
        match b {
            b'A'..=b'Z' | b'a'..=b'z' | b'0'..=b'9' | b'-' | b'_' | b'.' | b'~' => {
                out.push(b as char);
            }
            _ => out.push_str(&format!("%{:02X}", b)),
        }
    }
    out
}

fn parse_query_params(query: Option<&str>) -> HashMap<String, String> {
    let mut map = HashMap::new();
    let Some(q) = query else { return map };
    for pair in q.split('&') {
        let mut kv = pair.splitn(2, '=');
        if let (Some(k), Some(v)) = (kv.next(), kv.next()) {
            let decoded = url_decode(v);
            map.insert(k.to_string(), decoded);
        }
    }
    map
}

fn url_decode(input: &str) -> String {
    let bytes = input.as_bytes();
    let mut out = Vec::with_capacity(bytes.len());
    let mut i = 0;
    while i < bytes.len() {
        if bytes[i] == b'%' && i + 2 < bytes.len() {
            if let Ok(hex) = std::str::from_utf8(&bytes[i + 1..i + 3])
                && let Ok(val) = u8::from_str_radix(hex, 16)
            {
                out.push(val);
                i += 3;
                continue;
            }
        } else if bytes[i] == b'+' {
            out.push(b' ');
            i += 1;
            continue;
        }
        out.push(bytes[i]);
        i += 1;
    }
    String::from_utf8_lossy(&out).to_string()
}

#[laravel::input]
#[validate(anyone)]
pub struct StoreProvider {
    #[validate(required, max_length(100))]
    pub name: String,
    #[validate(required, max_length(60))]
    pub slug: String,
    #[validate(required, url)]
    pub base_url: String,
    pub api_key: Option<String>,
    #[validate(required, max_length(120))]
    pub default_model: String,
    #[validate(min_value(1), max_value(1000))]
    pub priority: Option<i64>,
    pub is_active: Option<bool>,
    pub auth_type: Option<String>,
    pub refresh_token: Option<String>,
    pub oauth_client_id: Option<String>,
    pub oauth_client_secret: Option<String>,
    pub token_expires_at: Option<i64>,
}

#[laravel::input]
#[validate(anyone)]
pub struct ToggleProvider {
    pub is_active: Option<bool>,
    pub name: Option<String>,
    pub base_url: Option<String>,
    pub default_model: Option<String>,
    pub priority: Option<i64>,
    pub api_key: Option<String>,
}

#[laravel::input]
#[validate(anyone)]
pub struct OAuthStartInput {
    pub preset: Option<String>,
    pub name: Option<String>,
    pub slug: Option<String>,
    pub base_url: Option<String>,
    pub default_model: Option<String>,
    pub priority: Option<i64>,
    pub oauth_client_id: Option<String>,
    pub oauth_client_secret: Option<String>,
    pub auth_url: Option<String>,
    pub token_url: Option<String>,
    pub scope: Option<String>,
}

pub async fn index(request: Request) -> laravel::Result<Json<Vec<Provider>>> {
    let uid = resolve_api_actor(&request).map(|a| a.user_id).unwrap_or(0);
    let providers = Provider::query()
        .filter(Provider::user_id.eq(uid))
        .order_by(Provider::priority.asc())
        .order_by(Provider::id.asc())
        .get()
        .await?;

    Ok(Json(providers))
}

pub async fn store(
    input: ValidRequest<StoreProvider>,
) -> Result<(StatusCode, Json<Provider>), (StatusCode, Json<Value>)> {
    let (form, request) = input.into_parts();
    let uid = resolve_api_actor(&request).map(|a| a.user_id).unwrap_or(0);
    if Provider::query()
        .filter(Provider::user_id.eq(uid))
        .filter(Provider::slug.eq(form.slug.as_str()))
        .first()
        .await
        .ok()
        .flatten()
        .is_some()
    {
        return Err((
            StatusCode::UNPROCESSABLE_ENTITY,
            Json(json!({ "message": "Slug provider sudah digunakan di akun Anda." })),
        ));
    }
    if let Err(msg) = validate_external_url(&form.base_url, true) {
        return Err((StatusCode::UNPROCESSABLE_ENTITY, Json(json!({ "message": msg }))));
    }

    let auth_type = form
        .auth_type
        .map(|s| s.trim().to_lowercase())
        .filter(|s| !s.is_empty())
        .unwrap_or_else(|| "api_key".to_string());

    let provider = create!(Provider {
        user_id: uid,
        name: form.name,
        slug: form.slug,
        base_url: form.base_url,
        api_key: form.api_key.filter(|s| !s.trim().is_empty()),
        default_model: form.default_model,
        priority: form.priority.unwrap_or(100),
        is_active: form.is_active.unwrap_or(true),
        auth_type,
        refresh_token: form.refresh_token.filter(|s| !s.trim().is_empty()),
        oauth_client_id: form.oauth_client_id.filter(|s| !s.trim().is_empty()),
        oauth_client_secret: form.oauth_client_secret.filter(|s| !s.trim().is_empty()),
        token_expires_at: form.token_expires_at,
        auth_status: "configured".to_string(),
    })
    .await
    .map_err(|e| {
        (
            StatusCode::INTERNAL_SERVER_ERROR,
            Json(json!({ "message": e.to_string() })),
        )
    })?;

    Ok((StatusCode::CREATED, Json(provider)))
}

pub async fn update(
    mut provider: Provider,
    input: ValidRequest<ToggleProvider>,
) -> laravel::Result<Response> {
    let (form, request) = input.into_parts();
    let uid = resolve_api_actor(&request).map(|a| a.user_id).unwrap_or(0);
    if provider.user_id != uid {
        return Ok(StatusCode::NOT_FOUND.into_response());
    }

    let is_active = form.is_active.unwrap_or(provider.is_active);
    let name = form.name.filter(|s| !s.trim().is_empty()).unwrap_or_else(|| provider.name.clone());
    let base_url = form.base_url.filter(|s| !s.trim().is_empty()).unwrap_or_else(|| provider.base_url.clone());
    let default_model = form.default_model.filter(|s| !s.trim().is_empty()).unwrap_or_else(|| provider.default_model.clone());
    let priority = form.priority.unwrap_or(provider.priority);
    let api_key = match form.api_key {
        Some(k) if !k.trim().is_empty() => Some(k.trim().to_string()),
        _ => provider.api_key.clone(),
    };

    update!(provider {
        is_active,
        name,
        base_url,
        default_model,
        priority,
        api_key,
    })
    .await?;

    Ok(Json(provider).into_response())
}

pub async fn destroy(provider: Provider, request: Request) -> laravel::Result<StatusCode> {
    let uid = resolve_api_actor(&request).map(|a| a.user_id).unwrap_or(0);
    if provider.user_id != uid {
        return Ok(StatusCode::NOT_FOUND);
    }
    provider.delete().await?;

    Ok(StatusCode::NO_CONTENT)
}

pub async fn test_connection(
    mut provider: Provider,
    request: Request,
) -> laravel::Result<(StatusCode, Json<Value>)> {
    let uid = resolve_api_actor(&request).map(|a| a.user_id).unwrap_or(0);
    if provider.user_id != uid {
        return Ok((StatusCode::NOT_FOUND, Json(json!({ "ok": false, "message": "Provider tidak ditemukan." }))));
    }
    refresh_provider_token_if_needed(&mut provider).await;
    let base_clean = provider.base_url.trim_end_matches('/');
    let models_url = if provider.auth_type == "oauth" && base_clean.contains("generativelanguage.googleapis.com") && base_clean.ends_with("/openai") {
        format!("{}/models", base_clean.trim_end_matches("/openai"))
    } else {
        format!("{base_clean}/models")
    };
    let started = Instant::now();

    let mut req = client::get(&models_url);
    if provider.auth_type == "x_api_key" {
        if let Some(key) = crate::actions::proxy_chat::parse_provider_api_keys(provider.api_key.as_deref()).first() {
            req = req.header("x-api-key", key).header("anthropic-version", "2023-06-01");
        }
    } else if provider.auth_type != "none"
        && let Some(key) = crate::actions::proxy_chat::parse_provider_api_keys(provider.api_key.as_deref()).first()
    {
        req = req.token(key);
    }

    match req.send().await {
        Ok(resp) => {
            let status_u16 = resp.status().as_u16();
            let latency_ms = started.elapsed().as_millis() as u64;
            let ok = resp.status().is_success();
            let body_val = resp.json::<Value>().unwrap_or_else(|_| json!({}));
            let models_count = body_val["data"]
                .as_array()
                .or_else(|| body_val["models"].as_array())
                .map(|a| a.len())
                .unwrap_or(0);

            let new_status = if ok { "connected" } else { "error" };
            let _ = update!(provider {
                auth_status: new_status.to_string()
            })
            .await;

            Ok((
                if ok { StatusCode::OK } else { StatusCode::BAD_GATEWAY },
                Json(json!({
                    "ok": ok,
                    "status": status_u16,
                    "latency_ms": latency_ms,
                    "models_count": models_count,
                    "auth_status": new_status,
                    "message": if ok {
                        format!("Terhubung ({latency_ms} ms, {models_count} model terdeteksi)")
                    } else {
                        body_val["error"]["message"]
                            .as_str()
                            .unwrap_or("Koneksi ditolak oleh upstream provider")
                            .to_string()
                    }
                })),
            ))
        }
        Err(err) => {
            let _ = update!(provider {
                auth_status: "error".to_string()
            })
            .await;
            Ok((
                StatusCode::BAD_GATEWAY,
                Json(json!({
                    "ok": false,
                    "status": 502,
                    "latency_ms": started.elapsed().as_millis() as u64,
                    "models_count": 0,
                    "auth_status": "error",
                    "message": format!("Gagal menghubungi endpoint: {err}"),
                })),
            ))
        }
    }
}

pub async fn oauth_start(input: ValidRequest<OAuthStartInput>) -> Result<Json<Value>, (StatusCode, Json<Value>)> {
    let (form, request) = input.into_parts();
    let uid = resolve_api_actor(&request).map(|a| a.user_id).unwrap_or(0);
    let state = sha256_hex(&format!("{}:{}", laravel::str::random(32), now_epoch_secs()));
    let app_url = std::env::var("APP_URL").unwrap_or_else(|_| "https://ai.amvsd.id".to_string());
    let redirect_uri = format!("{}/console/oauth/callback", app_url.trim_end_matches('/'));
    let preset = form.preset.unwrap_or_default().trim().to_ascii_lowercase();

    if preset == "openrouter" {
        let verifier = laravel::str::random(64);
        let challenge = pkce_challenge_s256(&verifier);
        let callback_with_state = format!("{redirect_uri}?state={}", url_encode(&state));
        let now = now_epoch_secs();
        if let Ok(mut guard) = oauth_store().write() {
            guard.retain(|_, v| now - v.created_at <= 600);
            guard.insert(
                state.clone(),
                PendingOAuth {
                    user_id: uid,
                    name: form.name.filter(|s| !s.trim().is_empty()).unwrap_or_else(|| "OpenRouter".to_string()),
                    slug: form.slug.filter(|s| !s.trim().is_empty()).unwrap_or_else(|| "openrouter".to_string()),
                    base_url: form.base_url.filter(|s| !s.trim().is_empty()).unwrap_or_else(|| "https://openrouter.ai/api/v1".to_string()),
                    default_model: form.default_model.filter(|s| !s.trim().is_empty()).unwrap_or_else(|| "openai/gpt-4o-mini".to_string()),
                    priority: form.priority.unwrap_or(20),
                    oauth_client_id: String::new(),
                    oauth_client_secret: String::new(),
                    token_url: "https://openrouter.ai/api/v1/auth/keys".to_string(),
                    redirect_uri: callback_with_state.clone(),
                    preset: "openrouter".to_string(),
                    code_verifier: Some(verifier),
                    created_at: now,
                },
            );
        }
        let authorize_url = format!(
            "https://openrouter.ai/auth?callback_url={}&code_challenge={}&code_challenge_method=S256",
            url_encode(&callback_with_state),
            url_encode(&challenge),
        );
        return Ok(Json(json!({ "authorize_url": authorize_url, "redirect_uri": callback_with_state, "state": state, "preset": "openrouter", "mode": "redirect" })));
    }

    if matches!(preset.as_str(), "codex" | "claude" | "copilot") {
        let verifier = laravel::str::random(64);
        let challenge = pkce_challenge_s256(&verifier);
        let now = now_epoch_secs();

        if preset == "copilot" {
            let client_id = form
                .oauth_client_id
                .filter(|s| !s.trim().is_empty())
                .unwrap_or_else(|| "Iv1.b507a08c87ecfe98".to_string());
            let body = format!("client_id={}&scope=read:user", url_encode(&client_id));
            let resp = client::post("https://github.com/login/device/code")
                .header("Accept", "application/json")
                .body(body, "application/x-www-form-urlencoded")
                .send()
                .await
                .map_err(|e| (StatusCode::BAD_GATEWAY, Json(json!({ "message": format!("Gagal meminta device code GitHub Copilot: {e}") }))))?;
            let dev_json: Value = resp
                .json()
                .map_err(|e| (StatusCode::BAD_GATEWAY, Json(json!({ "message": format!("Respon device code Copilot tidak valid: {e}") }))))?;
            let Some(device_code) = dev_json["device_code"].as_str().map(ToString::to_string) else {
                return Err((StatusCode::BAD_GATEWAY, Json(json!({ "message": dev_json["error_description"].as_str().unwrap_or("Gagal memulai GitHub Copilot Device Flow.") }))));
            };
            if let Ok(mut guard) = oauth_store().write() {
                guard.retain(|_, v| now - v.created_at <= 600);
                guard.insert(
                    state.clone(),
                    PendingOAuth {
                        user_id: uid,
                        name: form.name.filter(|s| !s.trim().is_empty()).unwrap_or_else(|| "GitHub Copilot".to_string()),
                        slug: form.slug.filter(|s| !s.trim().is_empty()).unwrap_or_else(|| "copilot".to_string()),
                        base_url: form.base_url.filter(|s| !s.trim().is_empty()).unwrap_or_else(|| "https://api.githubcopilot.com".to_string()),
                        default_model: form.default_model.filter(|s| !s.trim().is_empty()).unwrap_or_else(|| "gpt-4o".to_string()),
                        priority: form.priority.unwrap_or(15),
                        oauth_client_id: client_id,
                        oauth_client_secret: String::new(),
                        token_url: "https://github.com/login/oauth/access_token".to_string(),
                        redirect_uri: String::new(),
                        preset: "copilot".to_string(),
                        code_verifier: Some(device_code.clone()),
                        created_at: now,
                    },
                );
            }
            return Ok(Json(json!({
                "mode": "device_code",
                "preset": "copilot",
                "state": state,
                "device_code": device_code,
                "user_code": dev_json["user_code"],
                "verification_uri": dev_json["verification_uri"].as_str().unwrap_or("https://github.com/login/device"),
            })));
        }

        let (def_name, def_slug, def_base, def_model, def_cid, auth_base, tok_url, def_redirect, def_scope) = if preset == "codex" {
            (
                "OpenAI Codex (ChatGPT OAuth)",
                "codex",
                "https://chatgpt.com/backend-api/codex/responses",
                "gpt-5.3-codex",
                "app_EMoamEEZ73f0CkXaXp7hrann",
                "https://auth.openai.com/oauth/authorize",
                "https://auth.openai.com/oauth/token",
                "http://localhost:1455/auth/callback",
                "openid profile email offline_access",
            )
        } else {
            (
                "Anthropic Claude (Pro/Max OAuth)",
                "claude-oauth",
                "https://api.anthropic.com/v1",
                "claude-sonnet-4-20250514",
                "9d1c250a-e61b-44d9-88ed-5944d1962f5e",
                "https://claude.ai/oauth/authorize",
                "https://console.anthropic.com/v1/oauth/token",
                "https://console.anthropic.com/oauth/code/callback",
                "org:create_api_key user:profile user:inference",
            )
        };
        let client_id = form.oauth_client_id.filter(|s| !s.trim().is_empty()).unwrap_or_else(|| def_cid.to_string());
        let custom_redirect = form.auth_url.filter(|_| false).unwrap_or_else(|| def_redirect.to_string());
        if let Ok(mut guard) = oauth_store().write() {
            guard.retain(|_, v| now - v.created_at <= 600);
            guard.insert(
                state.clone(),
                PendingOAuth {
                    user_id: uid,
                    name: form.name.filter(|s| !s.trim().is_empty()).unwrap_or_else(|| def_name.to_string()),
                    slug: form.slug.filter(|s| !s.trim().is_empty()).unwrap_or_else(|| def_slug.to_string()),
                    base_url: form.base_url.filter(|s| !s.trim().is_empty()).unwrap_or_else(|| def_base.to_string()),
                    default_model: form.default_model.filter(|s| !s.trim().is_empty()).unwrap_or_else(|| def_model.to_string()),
                    priority: form.priority.unwrap_or(10),
                    oauth_client_id: client_id.clone(),
                    oauth_client_secret: String::new(),
                    token_url: tok_url.to_string(),
                    redirect_uri: custom_redirect.clone(),
                    preset: preset.clone(),
                    code_verifier: Some(verifier),
                    created_at: now,
                },
            );
        }
        let authorize_url = format!(
            "{auth_base}?response_type=code&client_id={}&redirect_uri={}&scope={}&code_challenge={}&code_challenge_method=S256&state={}",
            url_encode(&client_id),
            url_encode(&custom_redirect),
            url_encode(def_scope),
            url_encode(&challenge),
            url_encode(&state),
        );
        return Ok(Json(json!({
            "mode": "pkce_paste",
            "preset": preset,
            "state": state,
            "authorize_url": authorize_url,
            "redirect_uri": custom_redirect,
        })));
    }

    let name = form
        .name
        .filter(|s| !s.trim().is_empty())
        .unwrap_or_else(|| "Google Gemini".to_string());
    let slug = form
        .slug
        .filter(|s| !s.trim().is_empty())
        .unwrap_or_else(|| "gemini".to_string());
    let base_url = form
        .base_url
        .filter(|s| !s.trim().is_empty())
        .unwrap_or_else(|| "https://generativelanguage.googleapis.com/v1beta/openai".to_string());
    let default_model = form
        .default_model
        .filter(|s| !s.trim().is_empty())
        .unwrap_or_else(|| "gemini-2.5-flash".to_string());
    let client_id = form
        .oauth_client_id
        .filter(|s| !s.trim().is_empty())
        .or_else(|| std::env::var("GOOGLE_OAUTH_CLIENT_ID").ok().filter(|s| !s.trim().is_empty()))
        .ok_or_else(|| {
            (StatusCode::UNPROCESSABLE_ENTITY, Json(json!({ "message": "OAuth Client ID wajib diisi." })))
        })?;
    let client_secret = form
        .oauth_client_secret
        .filter(|s| !s.trim().is_empty())
        .or_else(|| std::env::var("GOOGLE_OAUTH_CLIENT_SECRET").ok().filter(|s| !s.trim().is_empty()))
        .ok_or_else(|| {
            (StatusCode::UNPROCESSABLE_ENTITY, Json(json!({ "message": "OAuth Client Secret wajib diisi." })))
        })?;

    let auth_url = form
        .auth_url
        .filter(|s| !s.trim().is_empty())
        .unwrap_or_else(|| "https://accounts.google.com/o/oauth2/v2/auth".to_string());
    let token_url = form
        .token_url
        .filter(|s| !s.trim().is_empty())
        .unwrap_or_else(|| "https://oauth2.googleapis.com/token".to_string());

    if let Err(msg) = validate_external_url(&base_url, true)
        .and_then(|_| validate_external_url(&auth_url, false))
        .and_then(|_| validate_external_url(&token_url, false))
    {
        return Err((StatusCode::UNPROCESSABLE_ENTITY, Json(json!({ "message": msg }))));
    }

    let scope = form
        .scope
        .filter(|s| !s.trim().is_empty())
        .unwrap_or_else(|| "https://www.googleapis.com/auth/generative-language.retriever".to_string());

    let now = now_epoch_secs();
    if let Ok(mut guard) = oauth_store().write() {
        guard.retain(|_, v| now - v.created_at <= 600);
        guard.insert(
            state.clone(),
            PendingOAuth {
                user_id: uid,
                name,
                slug,
                base_url,
                default_model,
                priority: form.priority.unwrap_or(10),
                oauth_client_id: client_id.clone(),
                oauth_client_secret: client_secret,
                token_url,
                redirect_uri: redirect_uri.clone(),
                preset: "oauth2".to_string(),
                code_verifier: None,
                created_at: now,
            },
        );
    }

    let authorize_url = format!(
        "{auth_url}?client_id={}&redirect_uri={}&response_type=code&scope={}&access_type=offline&prompt=consent&state={}",
        url_encode(&client_id),
        url_encode(&redirect_uri),
        url_encode(&scope),
        url_encode(&state),
    );

    Ok(Json(
        json!({ "authorize_url": authorize_url, "redirect_uri": redirect_uri }),
    ))
}

fn oauth_token_url_for_provider(provider: &Provider) -> &'static str {
    let slug = provider.slug.to_ascii_lowercase();
    let base = provider.base_url.to_ascii_lowercase();
    if slug.contains("codex") || base.contains("chatgpt.com") || base.contains("openai.com") {
        "https://auth.openai.com/oauth/token"
    } else if slug.contains("claude") || base.contains("anthropic.com") {
        "https://console.anthropic.com/v1/oauth/token"
    } else if slug.contains("copilot") || base.contains("githubcopilot.com") {
        "https://github.com/login/oauth/access_token"
    } else {
        "https://oauth2.googleapis.com/token"
    }
}

pub async fn refresh_provider_token_if_needed(provider: &mut Provider) {
    if provider.auth_type != "oauth" {
        return;
    }
    let Some(expires_at) = provider.token_expires_at else {
        return;
    };
    if expires_at > now_epoch_secs() + 60 {
        return;
    }
    let (Some(refresh_tok), Some(client_id)) = (
        provider.refresh_token.as_deref(),
        provider.oauth_client_id.as_deref(),
    ) else {
        return;
    };

    let mut form_body = format!(
        "refresh_token={}&client_id={}&grant_type=refresh_token",
        url_encode(refresh_tok),
        url_encode(client_id),
    );
    if let Some(secret) = provider.oauth_client_secret.as_deref().filter(|s| !s.trim().is_empty()) {
        form_body.push_str(&format!("&client_secret={}", url_encode(secret)));
    }

    let Ok(resp) = client::post(oauth_token_url_for_provider(provider))
        .header("Accept", "application/json")
        .body(form_body, "application/x-www-form-urlencoded")
        .send()
        .await
    else {
        return;
    };

    if let Ok(token_json) = resp.json::<Value>()
        && let Some(new_access) = token_json["access_token"].as_str().map(ToString::to_string)
    {
        let expires_in = token_json["expires_in"].as_i64().unwrap_or(3600);
        let new_expires_at = now_epoch_secs() + expires_in;
        let _ = update!(provider {
            api_key: Some(new_access),
            token_expires_at: Some(new_expires_at),
            auth_status: "connected".to_string(),
        })
        .await;
    }
}

fn pick_best_default_model(models: &[String]) -> Option<String> {
    let preferred_exact = [
        "gemini-flash-latest",
        "gemini-3-flash-preview",
        "gpt-4o-mini",
        "deepseek-chat",
        "claude-3-5-sonnet-latest",
        "llama-3.3-70b-versatile",
    ];
    for p in preferred_exact {
        if let Some(found) = models.iter().find(|m| m.as_str() == p) {
            return Some(found.clone());
        }
    }
    models
        .iter()
        .find(|m| {
            let low = m.to_ascii_lowercase();
            !low.contains("tts")
                && !low.contains("image")
                && !low.contains("embedding")
                && !low.contains("whisper")
                && !low.contains("banana")
        })
        .cloned()
        .or_else(|| models.first().cloned())
}

pub async fn sync_provider_models(provider: &mut Provider) -> Vec<String> {
    refresh_provider_token_if_needed(provider).await;
    let models_url = format!("{}/models", provider.base_url.trim_end_matches('/'));
    let mut req = client::get(&models_url);
    if provider.auth_type == "x_api_key" {
        if let Some(key) = crate::actions::proxy_chat::parse_provider_api_keys(provider.api_key.as_deref()).first() {
            req = req.header("x-api-key", key).header("anthropic-version", "2023-06-01");
        }
    } else if provider.auth_type != "none"
        && let Some(key) = crate::actions::proxy_chat::parse_provider_api_keys(provider.api_key.as_deref()).first()
    {
        req = req.token(key);
    }

    let Ok(resp) = req.send().await else {
        return Vec::new();
    };
    if !resp.status().is_success() {
        return Vec::new();
    }
    let Ok(body_val) = resp.json::<Value>() else {
        return Vec::new();
    };
    let mut models: Vec<String> = Vec::new();
    if let Some(arr) = body_val["data"].as_array() {
        for m in arr {
            if let Some(id) = m["id"].as_str() {
                let clean = id.strip_prefix("models/").unwrap_or(id).to_string();
                if !models.contains(&clean) {
                    models.push(clean);
                }
            }
        }
    }

    if !models.is_empty() {
        let _ = cache::put(&format!("amv:models:{}", provider.slug), &models, 360.minutes()).await;
        if !models.iter().any(|m| m == &provider.default_model)
            && let Some(best) = pick_best_default_model(&models)
        {
            let _ = update!(provider {
                default_model: best,
                auth_status: "connected".to_string(),
            })
            .await;
        }
    }

    models
}

pub async fn sync_models_endpoint(mut provider: Provider, request: Request) -> Response {
    let uid = resolve_api_actor(&request).map(|a| a.user_id).unwrap_or(0);
    if provider.user_id != uid {
        return (StatusCode::NOT_FOUND, Json(json!({ "ok": false, "message": "Provider tidak ditemukan." }))).into_response();
    }
    let models = sync_provider_models(&mut provider).await;
    Json(json!({
        "ok": !models.is_empty(),
        "default_model": provider.default_model,
        "models_count": models.len(),
        "models": models,
    })).into_response()
}

pub async fn oauth_callback(session: Session, request: Request) -> Response {
    let params = parse_query_params(request.uri().query());
    if let Some(state) = params.get("state")
        && session
            .get::<String>(crate::http::handlers::auth::GOOGLE_STATE_SESSION_KEY)
            .as_deref()
            == Some(state.as_str())
    {
        return crate::http::handlers::auth::google_callback(session, request).await;
    }
    let Some(code) = params.get("code").cloned() else {
        return (StatusCode::FOUND, "")
            .with_header("location", "/console?oauth_error=missing_code")
            .into_response();
    };
    let Some(state) = params.get("state").cloned() else {
        return (StatusCode::FOUND, "")
            .with_header("location", "/console?oauth_error=missing_state")
            .into_response();
    };

    let pending = oauth_store().write().ok().and_then(|mut guard| guard.remove(&state));

    let Some(pending) = pending else {
        return (StatusCode::FOUND, "")
            .with_header("location", "/console?oauth_error=invalid_state")
            .into_response();
    };

    if pending.preset == "openrouter" {
        let Some(verifier) = pending.code_verifier else {
            return (StatusCode::FOUND, "")
                .with_header("location", "/console?oauth_error=missing_verifier")
                .into_response();
        };
        let resp = client::post(&pending.token_url)
            .json(json!({
                "code": code,
                "code_verifier": verifier,
                "code_challenge_method": "S256",
            }))
            .send()
            .await;
        let Ok(resp) = resp else {
            return (StatusCode::FOUND, "")
                .with_header("location", "/console?oauth_error=openrouter_exchange_failed")
                .into_response();
        };
        let Ok(body) = resp.json::<Value>() else {
            return (StatusCode::FOUND, "")
                .with_header("location", "/console?oauth_error=invalid_openrouter_json")
                .into_response();
        };
        let Some(or_key) = body["key"].as_str().map(ToString::to_string) else {
            return (StatusCode::FOUND, "")
                .with_header("location", "/console?oauth_error=no_openrouter_key")
                .into_response();
        };
        if let Ok(Some(mut existing)) = Provider::query()
            .filter(Provider::user_id.eq(pending.user_id))
            .filter(Provider::slug.eq(pending.slug.as_str()))
            .first()
            .await
        {
            let merged = match existing.api_key.as_deref() {
                Some(prev) if !prev.trim().is_empty() => format!("{}\n{}", prev.trim(), or_key),
                _ => or_key,
            };
            let _ = update!(existing {
                api_key: Some(merged),
                auth_type: "api_key".to_string(),
                auth_status: "connected".to_string(),
                is_active: true,
            })
            .await;
        } else {
            let _ = create!(Provider {
                user_id: pending.user_id,
                name: pending.name,
                slug: pending.slug,
                base_url: pending.base_url,
                api_key: Some(or_key),
                default_model: pending.default_model,
                priority: pending.priority,
                is_active: true,
                auth_type: "api_key".to_string(),
                auth_status: "connected".to_string(),
            })
            .await;
        }
        return (StatusCode::FOUND, "")
            .with_header("location", "/console?oauth_connected=1")
            .into_response();
    }

    let form_body = format!(
        "code={}&client_id={}&client_secret={}&redirect_uri={}&grant_type=authorization_code",
        url_encode(&code),
        url_encode(&pending.oauth_client_id),
        url_encode(&pending.oauth_client_secret),
        url_encode(&pending.redirect_uri),
    );

    let resp = client::post(&pending.token_url)
        .body(form_body, "application/x-www-form-urlencoded")
        .send()
        .await;

    let Ok(resp) = resp else {
        return (StatusCode::FOUND, "")
            .with_header("location", "/console?oauth_error=token_exchange_failed")
            .into_response();
    };

    let Ok(token_json) = resp.json::<Value>() else {
        return (StatusCode::FOUND, "")
            .with_header("location", "/console?oauth_error=invalid_token_json")
            .into_response();
    };

    let Some(access_token) = token_json["access_token"].as_str().map(ToString::to_string) else {
        return (StatusCode::FOUND, "")
            .with_header("location", "/console?oauth_error=no_access_token")
            .into_response();
    };

    let refresh_token = token_json["refresh_token"].as_str().map(ToString::to_string);
    let expires_in = token_json["expires_in"].as_i64().unwrap_or(3600);
    let expires_at = now_epoch_secs() + expires_in;

    if let Ok(Some(mut existing)) = Provider::query()
        .filter(Provider::user_id.eq(pending.user_id))
        .filter(Provider::slug.eq(pending.slug.as_str()))
        .first()
        .await
    {
        let next_base = if existing.base_url == "https://api.openai.com/v1" && pending.base_url != "https://api.openai.com/v1" {
            pending.base_url.clone()
        } else {
            existing.base_url.clone()
        };
        let _ = update!(existing {
            base_url: next_base,
            api_key: Some(access_token),
            refresh_token: refresh_token.or_else(|| existing.refresh_token.clone()),
            oauth_client_id: Some(pending.oauth_client_id),
            oauth_client_secret: Some(pending.oauth_client_secret),
            token_expires_at: Some(expires_at),
            auth_type: "oauth".to_string(),
            auth_status: "connected".to_string(),
            is_active: true,
        })
        .await;
    } else {
        let _ = create!(Provider {
            user_id: pending.user_id,
            name: pending.name,
            slug: pending.slug,
            base_url: pending.base_url,
            api_key: Some(access_token),
            default_model: pending.default_model,
            priority: pending.priority,
            is_active: true,
            auth_type: "oauth".to_string(),
            refresh_token,
            oauth_client_id: Some(pending.oauth_client_id),
            oauth_client_secret: Some(pending.oauth_client_secret),
            token_expires_at: Some(expires_at),
            auth_status: "connected".to_string(),
        })
        .await;
    }

    (StatusCode::FOUND, "")
        .with_header("location", "/console?oauth=connected")
        .into_response()
}

#[laravel::input]
#[validate(anyone)]
pub struct OAuthExchangeInput {
    pub state: Option<String>,
    pub code: Option<String>,
    pub access_token: Option<String>,
    pub refresh_token: Option<String>,
    pub preset: Option<String>,
    pub name: Option<String>,
    pub slug: Option<String>,
    pub base_url: Option<String>,
    pub default_model: Option<String>,
    pub priority: Option<i64>,
}

pub async fn oauth_exchange(input: ValidRequest<OAuthExchangeInput>) -> Result<Json<Provider>, (StatusCode, Json<Value>)> {
    let (form, request) = input.into_parts();
    let uid = resolve_api_actor(&request).map(|a| a.user_id).unwrap_or(0);
    if let Some(direct_access) = form.access_token.as_deref().map(str::trim).filter(|s| !s.is_empty()) {
        let slug = form.slug.filter(|s| !s.trim().is_empty()).unwrap_or_else(|| "consumer-oauth".to_string());
        let name = form.name.filter(|s| !s.trim().is_empty()).unwrap_or_else(|| slug.clone());
        let base_url = form.base_url.filter(|s| !s.trim().is_empty()).unwrap_or_else(|| "https://api.openai.com/v1".to_string());
        let default_model = form.default_model.filter(|s| !s.trim().is_empty()).unwrap_or_else(|| "gpt-4o-mini".to_string());
        let refresh = form.refresh_token.filter(|s| !s.trim().is_empty());
        let expires_at = now_epoch_secs() + 3600;
        let saved = if let Ok(Some(mut existing)) = Provider::query()
            .filter(Provider::user_id.eq(uid))
            .filter(Provider::slug.eq(slug.as_str()))
            .first()
            .await
        {
            let _ = update!(existing {
                api_key: Some(direct_access.to_string()),
                refresh_token: refresh.or_else(|| existing.refresh_token.clone()),
                token_expires_at: Some(expires_at),
                auth_type: "oauth".to_string(),
                auth_status: "connected".to_string(),
                is_active: true,
            })
            .await;
            existing
        } else {
            create!(Provider {
                user_id: uid,
                name,
                slug,
                base_url,
                api_key: Some(direct_access.to_string()),
                default_model,
                priority: form.priority.unwrap_or(10),
                is_active: true,
                auth_type: "oauth".to_string(),
                refresh_token: refresh,
                oauth_client_id: None,
                oauth_client_secret: None,
                token_expires_at: Some(expires_at),
                auth_status: "connected".to_string(),
            })
            .await
            .map_err(|e| (StatusCode::INTERNAL_SERVER_ERROR, Json(json!({ "message": format!("Gagal menyimpan provider: {e}") }))))?
        };
        return Ok(Json(saved));
    }

    let state = form.state.filter(|s| !s.trim().is_empty()).ok_or_else(|| {
        (StatusCode::UNPROCESSABLE_ENTITY, Json(json!({ "message": "Parameter state OAuth wajib diisi." })))
    })?;
    let pending = oauth_store()
        .write()
        .ok()
        .and_then(|mut g| g.remove(&state))
        .ok_or_else(|| {
            (StatusCode::UNPROCESSABLE_ENTITY, Json(json!({ "message": "Sesi OAuth kedaluwarsa atau tidak ditemukan. Ulangi login." })))
        })?;

    let mut form_body = if pending.preset == "copilot" {
        let dev_code = pending.code_verifier.as_deref().unwrap_or("");
        format!(
            "client_id={}&device_code={}&grant_type=urn:ietf:params:oauth:grant-type:device_code",
            url_encode(&pending.oauth_client_id),
            url_encode(dev_code),
        )
    } else {
        let raw_code = form.code.as_deref().map(str::trim).filter(|s| !s.is_empty()).ok_or_else(|| {
            (StatusCode::UNPROCESSABLE_ENTITY, Json(json!({ "message": "Authorization code wajib diisi." })))
        })?;
        // Support pasting full redirect URL or `code#state`
        let clean_code = raw_code
            .split("code=")
            .nth(1)
            .unwrap_or(raw_code)
            .split('&')
            .next()
            .unwrap_or(raw_code)
            .split('#')
            .next()
            .unwrap_or(raw_code)
            .trim();
        let verifier = pending.code_verifier.as_deref().unwrap_or("");
        format!(
            "grant_type=authorization_code&client_id={}&code={}&redirect_uri={}&code_verifier={}",
            url_encode(&pending.oauth_client_id),
            url_encode(clean_code),
            url_encode(&pending.redirect_uri),
            url_encode(verifier),
        )
    };
    if !pending.oauth_client_secret.is_empty() {
        form_body.push_str(&format!("&client_secret={}", url_encode(&pending.oauth_client_secret)));
    }

    let resp = client::post(&pending.token_url)
        .header("Accept", "application/json")
        .body(form_body, "application/x-www-form-urlencoded")
        .send()
        .await
        .map_err(|e| (StatusCode::BAD_GATEWAY, Json(json!({ "message": format!("Gagal menukar token OAuth: {e}") }))))?;

    let token_json: Value = resp
        .json()
        .map_err(|e| (StatusCode::BAD_GATEWAY, Json(json!({ "message": format!("Respon token OAuth tidak valid: {e}") }))))?;
    let Some(access_token) = token_json["access_token"].as_str().map(ToString::to_string) else {
        let msg = token_json["error_description"]
            .as_str()
            .or_else(|| token_json["error"].as_str())
            .unwrap_or("Token OAuth belum tersedia atau otorisasi ditolak.");
        return Err((StatusCode::BAD_GATEWAY, Json(json!({ "message": msg }))));
    };

    let refresh_token = token_json["refresh_token"].as_str().map(ToString::to_string);
    let expires_in = token_json["expires_in"].as_i64().unwrap_or(3600);
    let expires_at = now_epoch_secs() + expires_in;

    let saved = if let Ok(Some(mut existing)) = Provider::query()
        .filter(Provider::user_id.eq(pending.user_id))
        .filter(Provider::slug.eq(pending.slug.as_str()))
        .first()
        .await
    {
        let _ = update!(existing {
            api_key: Some(access_token),
            refresh_token: refresh_token.or_else(|| existing.refresh_token.clone()),
            oauth_client_id: Some(pending.oauth_client_id),
            oauth_client_secret: (!pending.oauth_client_secret.is_empty()).then_some(pending.oauth_client_secret),
            token_expires_at: Some(expires_at),
            auth_type: "oauth".to_string(),
            auth_status: "connected".to_string(),
            is_active: true,
        })
        .await;
        existing
    } else {
        create!(Provider {
            user_id: pending.user_id,
            name: pending.name,
            slug: pending.slug,
            base_url: pending.base_url,
            api_key: Some(access_token),
            default_model: pending.default_model,
            priority: pending.priority,
            is_active: true,
            auth_type: "oauth".to_string(),
            refresh_token,
            oauth_client_id: Some(pending.oauth_client_id),
            oauth_client_secret: (!pending.oauth_client_secret.is_empty()).then_some(pending.oauth_client_secret),
            token_expires_at: Some(expires_at),
            auth_status: "connected".to_string(),
        })
        .await
        .map_err(|e| (StatusCode::INTERNAL_SERVER_ERROR, Json(json!({ "message": format!("Gagal menyimpan provider OAuth: {e}") }))))?
    };

    Ok(Json(saved))
}
