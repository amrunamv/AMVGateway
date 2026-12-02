use laravel::http::StatusCode;
use laravel::model::create;
use laravel::prelude::*;
use serde::Serialize;

use crate::models::GatewayKey;
use crate::support::generate_gateway_token;

#[laravel::input]
#[validate(anyone)]
pub struct StoreGatewayKey {
    #[validate(required, max_length(100))]
    pub name: String,
    #[validate(min_value(100))]
    pub daily_token_limit: Option<i64>,
}

#[derive(Serialize)]
pub struct CreatedGatewayKey {
    pub key: GatewayKey,
    pub plain_token: String,
}

pub async fn index() -> laravel::Result<Json<Vec<GatewayKey>>> {
    let keys = GatewayKey::query()
        .order_by(GatewayKey::id.desc())
        .get()
        .await?;

    Ok(Json(keys))
}

pub async fn store(
    Valid(form): Valid<StoreGatewayKey>,
) -> laravel::Result<(StatusCode, Json<CreatedGatewayKey>)> {
    let (plain_token, key_prefix, key_hash) = generate_gateway_token();

    let key = create!(GatewayKey {
        name: form.name,
        key_prefix,
        key_hash,
        daily_token_limit: form.daily_token_limit.unwrap_or(100_000),
        tokens_used_today: 0,
        is_active: true,
    })
    .await?;

    Ok((
        StatusCode::CREATED,
        Json(CreatedGatewayKey { key, plain_token }),
    ))
}

pub async fn destroy(key: GatewayKey) -> laravel::Result<StatusCode> {
    key.delete().await?;

    Ok(StatusCode::NO_CONTENT)
}
