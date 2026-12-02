use std::collections::HashSet;

use laravel::http::{IntoResponse, StatusCode, client};
use laravel::prelude::*;
use laravel::validation::ValidRequest;
use serde_json::{Value, json};

use crate::actions::proxy_chat::{ProxyOutcome, authenticate_key, proxy_chat};
use crate::actions::ChatCompletionInput;
use crate::models::Provider;

pub async fn store(input: ValidRequest<ChatCompletionInput>) -> laravel::Result<ProxyOutcome> {
    let (form, request) = input.into_parts();

    let Some(key) = authenticate_key(request.bearer_token()).await? else {
        return Ok(ProxyOutcome::Error {
            status: StatusCode::UNAUTHORIZED,
            message: "Invalid or inactive AMVGateway API key.".to_string(),
        });
    };

    proxy_chat(key, form).await
}

pub async fn models(request: Request) -> laravel::Result<Response> {
    let Some(_key) = authenticate_key(request.bearer_token()).await? else {
        return Ok((
            StatusCode::UNAUTHORIZED,
            Json(json!({ "error": { "message": "Invalid or inactive AMVGateway API key." } })),
        )
            .into_response());
    };

    let providers = Provider::query()
        .filter(Provider::is_active.eq(true))
        .order_by(Provider::priority.asc())
        .order_by(Provider::id.asc())
        .get()
        .await?;

    let mut items: Vec<Value> = Vec::new();
    let mut seen: HashSet<String> = HashSet::new();

    for provider in providers {
        if seen.insert(format!("{}:{}", provider.slug, provider.default_model)) {
            items.push(json!({
                "id": provider.default_model,
                "object": "model",
                "owned_by": provider.slug,
                "provider_name": provider.name,
                "is_default": true,
            }));
        }

        let url = format!("{}/models", provider.base_url.trim_end_matches('/'));
        let mut req = client::get(&url);
        if provider.auth_type == "x_api_key" {
            if let Some(ref k) = provider.api_key {
                req = req.header("x-api-key", k).header("anthropic-version", "2023-06-01");
            }
        } else if provider.auth_type != "none" {
            if let Some(ref k) = provider.api_key {
                req = req.token(k);
            }
        }

        if let Ok(resp) = req.send().await {
            if resp.status().is_success() {
                if let Ok(body) = resp.json::<Value>() {
                    if let Some(arr) = body["data"].as_array() {
                        for m in arr {
                            if let Some(id) = m["id"].as_str() {
                                let clean_id = id.strip_prefix("models/").unwrap_or(id);
                                if seen.insert(format!("{}:{}", provider.slug, clean_id)) {
                                    items.push(json!({
                                        "id": clean_id,
                                        "object": "model",
                                        "owned_by": provider.slug,
                                        "provider_name": provider.name,
                                        "is_default": clean_id == provider.default_model,
                                    }));
                                }
                            }
                        }
                    }
                }
            }
        }
    }

    Ok((
        StatusCode::OK,
        Json(json!({
            "object": "list",
            "data": items,
        })),
    )
        .into_response())
}
