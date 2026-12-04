use laravel::http::{IntoResponse, StatusCode};
use laravel::model::{create, update};
use laravel::prelude::*;
use laravel::validation::ValidRequest;

use crate::http::middleware::console_auth::resolve_api_actor;
use crate::models::Plugin;

#[laravel::input]
#[validate(anyone)]
pub struct StorePlugin {
    #[validate(required, max_length(100))]
    pub name: String,
    #[validate(required, max_length(60))]
    pub slug: String,
    pub version: Option<String>,
    pub source: Option<String>,
    pub hook: Option<String>,
    #[validate(required, max_length(255))]
    pub description: String,
    pub config_json: Option<String>,
    pub is_active: Option<bool>,
}

#[laravel::input]
#[validate(anyone)]
pub struct UpdatePlugin {
    pub is_active: Option<bool>,
    pub config_json: Option<String>,
}

pub async fn index(request: Request) -> laravel::Result<Json<Vec<Plugin>>> {
    let uid = resolve_api_actor(&request).map(|a| a.user_id).unwrap_or(0);
    let plugins = Plugin::query()
        .filter(Plugin::user_id.eq(uid))
        .order_by(Plugin::id.desc())
        .get()
        .await?;

    Ok(Json(plugins))
}

pub async fn store(
    input: ValidRequest<StorePlugin>,
) -> Result<(StatusCode, Json<Plugin>), (StatusCode, Json<serde_json::Value>)> {
    let (form, request) = input.into_parts();
    let uid = resolve_api_actor(&request).map(|a| a.user_id).unwrap_or(0);
    if Plugin::query()
        .filter(Plugin::user_id.eq(uid))
        .filter(Plugin::slug.eq(form.slug.as_str()))
        .first()
        .await
        .ok()
        .flatten()
        .is_some()
    {
        return Err((
            StatusCode::UNPROCESSABLE_ENTITY,
            Json(serde_json::json!({ "message": "Slug plugin sudah digunakan di akun Anda." })),
        ));
    }
    let config_str = form
        .config_json
        .filter(|s| !s.trim().is_empty())
        .unwrap_or_else(|| "{}".to_string());

    if serde_json::from_str::<serde_json::Value>(&config_str).is_err() {
        return Err((
            StatusCode::UNPROCESSABLE_ENTITY,
            Json(serde_json::json!({ "message": "config_json harus berupa JSON yang valid." })),
        ));
    }

    let plugin = create!(Plugin {
        user_id: uid,
        name: form.name,
        slug: form.slug,
        version: form.version.unwrap_or_else(|| "1.0.0".to_string()),
        source: form.source.unwrap_or_else(|| "catalog".to_string()),
        hook: form.hook.unwrap_or_else(|| "pre_request".to_string()),
        description: form.description,
        config_json: config_str,
        is_active: form.is_active.unwrap_or(true),
    })
    .await
    .map_err(|e| {
        (
            StatusCode::INTERNAL_SERVER_ERROR,
            Json(serde_json::json!({ "message": e.to_string() })),
        )
    })?;

    Ok((StatusCode::CREATED, Json(plugin)))
}

pub async fn update(
    mut plugin: Plugin,
    input: ValidRequest<UpdatePlugin>,
) -> Result<Response, (StatusCode, Json<serde_json::Value>)> {
    let (form, request) = input.into_parts();
    let uid = resolve_api_actor(&request).map(|a| a.user_id).unwrap_or(0);
    if plugin.user_id != uid {
        return Ok(StatusCode::NOT_FOUND.into_response());
    }
    if let Some(ref cfg) = form.config_json
        && serde_json::from_str::<serde_json::Value>(cfg).is_err()
    {
        return Err((
            StatusCode::UNPROCESSABLE_ENTITY,
            Json(serde_json::json!({ "message": "config_json harus berupa JSON yang valid." })),
        ));
    }

    update!(plugin {
        is_active: form.is_active.unwrap_or(plugin.is_active),
        config_json: form.config_json.unwrap_or_else(|| plugin.config_json.clone()),
    })
    .await
    .map_err(|e| {
        (
            StatusCode::INTERNAL_SERVER_ERROR,
            Json(serde_json::json!({ "message": e.to_string() })),
        )
    })?;

    Ok(Json(plugin).into_response())
}

pub async fn v1_index(request: Request) -> laravel::Result<Response> {
    let Some(key) = crate::actions::proxy_chat::authenticate_key(request.bearer_token()).await? else {
        return Ok((
            StatusCode::UNAUTHORIZED,
            Json(serde_json::json!({ "error": { "message": "Invalid or inactive AMVGateway API key." } })),
        )
            .into_response());
    };

    let plugins = Plugin::query()
        .filter(Plugin::user_id.eq(key.user_id))
        .filter(Plugin::is_active.eq(true))
        .order_by(Plugin::id.desc())
        .get()
        .await?;

    let items: Vec<serde_json::Value> = plugins
        .into_iter()
        .map(|p| {
            serde_json::json!({
                "slug": p.slug,
                "name": p.name,
                "version": p.version,
                "source": p.source,
                "hook": p.hook,
                "description": p.description,
                "is_active": p.is_active,
            })
        })
        .collect();

    Ok(Json(items).into_response())
}

pub async fn destroy(plugin: Plugin, request: Request) -> laravel::Result<StatusCode> {
    let uid = resolve_api_actor(&request).map(|a| a.user_id).unwrap_or(0);
    if plugin.user_id != uid {
        return Ok(StatusCode::NOT_FOUND);
    }
    plugin.delete().await?;

    Ok(StatusCode::NO_CONTENT)
}
