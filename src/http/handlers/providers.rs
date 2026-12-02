use laravel::http::StatusCode;
use laravel::model::{create, update};
use laravel::prelude::*;

use crate::models::Provider;

#[laravel::input]
#[validate(anyone)]
pub struct StoreProvider {
    #[validate(required, max_length(100))]
    pub name: String,
    #[validate(required, max_length(60), unique(Provider::slug))]
    pub slug: String,
    #[validate(required, url)]
    pub base_url: String,
    pub api_key: Option<String>,
    #[validate(required, max_length(120))]
    pub default_model: String,
    #[validate(min_value(1), max_value(1000))]
    pub priority: Option<i64>,
    pub is_active: Option<bool>,
}

#[laravel::input(fills = Provider)]
#[validate(anyone)]
pub struct ToggleProvider {
    pub is_active: bool,
}

pub async fn index() -> laravel::Result<Json<Vec<Provider>>> {
    let providers = Provider::query()
        .order_by(Provider::priority.asc())
        .order_by(Provider::id.asc())
        .get()
        .await?;

    Ok(Json(providers))
}

pub async fn store(Valid(form): Valid<StoreProvider>) -> laravel::Result<(StatusCode, Json<Provider>)> {
    let provider = create!(Provider {
        name: form.name,
        slug: form.slug,
        base_url: form.base_url,
        api_key: form.api_key,
        default_model: form.default_model,
        priority: form.priority.unwrap_or(100),
        is_active: form.is_active.unwrap_or(true),
    })
    .await?;

    Ok((StatusCode::CREATED, Json(provider)))
}

pub async fn update(
    mut provider: Provider,
    Valid(form): Valid<ToggleProvider>,
) -> laravel::Result<Json<Provider>> {
    update!(provider { ..form }).await?;

    Ok(Json(provider))
}

pub async fn destroy(provider: Provider) -> laravel::Result<StatusCode> {
    provider.delete().await?;

    Ok(StatusCode::NO_CONTENT)
}
