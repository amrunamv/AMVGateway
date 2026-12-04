use laravel::http::StatusCode;
use laravel::model::{create, update};
use laravel::prelude::*;
use serde::Serialize;
use serde_json::json;

use crate::actions::proxy_chat::authenticate_key;
use crate::models::GatewayKey;
use crate::support::generate_gateway_token;

#[laravel::input]
#[validate(anyone)]
pub struct StoreGatewayKey {
    #[validate(required, max_length(100))]
    pub name: String,
    #[validate(min_value(0))]
    pub daily_token_limit: Option<i64>,
    #[validate(min_value(0))]
    pub rpm_limit: Option<i64>,
    pub allowed_providers: Option<String>,
    pub allowed_models: Option<String>,
}

#[laravel::input]
#[validate(anyone)]
pub struct UpdateGatewayKey {
    #[validate(max_length(100))]
    pub name: Option<String>,
    #[validate(min_value(0))]
    pub daily_token_limit: Option<i64>,
    #[validate(min_value(0))]
    pub rpm_limit: Option<i64>,
    pub allowed_providers: Option<String>,
    pub allowed_models: Option<String>,
    pub is_active: Option<bool>,
}

#[derive(Serialize)]
pub struct CreatedGatewayKey {
    pub key: GatewayKey,
    pub plain_token: String,
}

pub async fn index() -> laravel::Result<Json<Vec<GatewayKey>>> {
    let keys = GatewayKey::query().order_by(GatewayKey::id.desc()).get().await?;

    Ok(Json(keys))
}

pub async fn store(Valid(form): Valid<StoreGatewayKey>) -> laravel::Result<(StatusCode, Json<CreatedGatewayKey>)> {
    let (plain_token, key_prefix, key_hash) = generate_gateway_token();
    let allowed_providers = form
        .allowed_providers
        .map(|s| s.trim().to_string())
        .filter(|s| !s.is_empty());
    let allowed_models = form
        .allowed_models
        .map(|s| s.trim().to_string())
        .filter(|s| !s.is_empty());

    let key = create!(GatewayKey {
        name: form.name,
        key_prefix,
        key_hash,
        daily_token_limit: form.daily_token_limit.unwrap_or(100_000),
        tokens_used_today: 0,
        rpm_limit: form.rpm_limit.unwrap_or(60),
        allowed_providers,
        allowed_models,
        is_active: true,
    })
    .await?;

    Ok((StatusCode::CREATED, Json(CreatedGatewayKey { key, plain_token })))
}

pub async fn update(mut key: GatewayKey, Valid(form): Valid<UpdateGatewayKey>) -> laravel::Result<Json<GatewayKey>> {
    let name = form.name.unwrap_or_else(|| key.name.clone());
    let daily_token_limit = form.daily_token_limit.unwrap_or(key.daily_token_limit);
    let rpm_limit = form.rpm_limit.unwrap_or(key.rpm_limit);
    let is_active = form.is_active.unwrap_or(key.is_active);
    let allowed_providers = match form.allowed_providers {
        Some(v) => {
            let trimmed = v.trim().to_string();
            if trimmed.is_empty() { None } else { Some(trimmed) }
        }
        None => key.allowed_providers.clone(),
    };
    let allowed_models = match form.allowed_models {
        Some(v) => {
            let trimmed = v.trim().to_string();
            if trimmed.is_empty() { None } else { Some(trimmed) }
        }
        None => key.allowed_models.clone(),
    };

    update!(key {
        name,
        daily_token_limit,
        rpm_limit,
        allowed_providers,
        allowed_models,
        is_active,
    })
    .await?;

    Ok(Json(key))
}

pub async fn usage(request: Request) -> laravel::Result<Response> {
    let Some(key) = authenticate_key(request.bearer_token()).await? else {
        return Ok((
            StatusCode::UNAUTHORIZED,
            Json(json!({ "error": { "message": "Invalid or inactive AMVGateway API key." } })),
        )
            .into_response());
    };

    let is_unlimited = key.daily_token_limit <= 0;
    let remaining: Option<i64> = if is_unlimited {
        None
    } else {
        Some((key.daily_token_limit - key.tokens_used_today).max(0))
    };
    Ok(Json(json!({
        "id": key.id,
        "name": key.name,
        "key_prefix": key.key_prefix,
        "daily_token_limit": key.daily_token_limit,
        "is_unlimited": is_unlimited,
        "tokens_used_today": key.tokens_used_today,
        "remaining_tokens": remaining,
        "rpm_limit": key.rpm_limit,
        "allowed_providers": GatewayKey::parsed_allowlist(key.allowed_providers.as_deref()),
        "allowed_models": GatewayKey::parsed_allowlist(key.allowed_models.as_deref()),
        "is_active": key.is_active,
    }))
    .into_response())
}

pub async fn destroy(key: GatewayKey) -> laravel::Result<StatusCode> {
    key.delete().await?;

    Ok(StatusCode::NO_CONTENT)
}
