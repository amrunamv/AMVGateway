use std::sync::{OnceLock, RwLock};
use std::time::Instant;

use laravel::cache;
use laravel::http::client;
use laravel::http::sse::EventStream;
use laravel::http::{IntoResponse, Response, StatusCode};
use laravel::prelude::*;
use laravel::stream::TryStreamExt;
use serde::Serialize;
use serde_json::{Value, json};

use crate::jobs::LogGatewayRequest;
use crate::models::{GatewayKey, Plugin, Provider, Skill};
use crate::support::sha256_hex;

#[derive(Clone)]
struct ActiveThinkingState {
    provider_slug: String,
    model: String,
    started: Instant,
}

static ACTIVE_THINKING: OnceLock<RwLock<Option<ActiveThinkingState>>> = OnceLock::new();

struct ThinkingGuard;

impl ThinkingGuard {
    fn start(provider_slug: &str, model: &str) -> Self {
        let lock = ACTIVE_THINKING.get_or_init(|| RwLock::new(None));
        if let Ok(mut guard) = lock.write() {
            *guard = Some(ActiveThinkingState {
                provider_slug: provider_slug.to_string(),
                model: model.to_string(),
                started: Instant::now(),
            });
        }
        Self
    }
}

impl Drop for ThinkingGuard {
    fn drop(&mut self) {
        if let Some(lock) = ACTIVE_THINKING.get() {
            if let Ok(mut guard) = lock.write() {
                *guard = None;
            }
        }
    }
}

pub fn current_thinking() -> Option<Value> {
    let lock = ACTIVE_THINKING.get()?;
    let guard = lock.read().ok()?;
    let state = guard.as_ref()?;
    Some(json!({
        "provider_slug": state.provider_slug,
        "model": state.model,
        "elapsed_ms": state.started.elapsed().as_millis() as u64,
    }))
}

#[derive(Debug, Clone, Serialize)]
#[laravel::input]
#[validate(anyone)]
pub struct ChatMessage {
    #[validate(required)]
    pub role: String,
    #[serde(skip_serializing_if = "Option::is_none")]
    pub content: Option<Value>,
    #[serde(skip_serializing_if = "Option::is_none")]
    pub tool_calls: Option<Vec<Value>>,
    #[serde(skip_serializing_if = "Option::is_none")]
    pub tool_call_id: Option<String>,
    #[serde(skip_serializing_if = "Option::is_none")]
    pub name: Option<String>,
}

#[laravel::input]
#[validate(anyone)]
pub struct ChatCompletionInput {
    pub model: Option<String>,
    pub provider: Option<String>,
    pub skill: Option<String>,
    #[validate(required)]
    pub messages: Vec<ChatMessage>,
    pub tools: Option<Vec<Value>>,
    pub tool_choice: Option<Value>,
    pub temperature: Option<f64>,
    pub max_tokens: Option<u32>,
    pub stream: Option<bool>,
}

pub enum ProxyOutcome {
    Json {
        status: StatusCode,
        body: Value,
        cached: bool,
        provider: String,
    },
    Stream(EventStream),
    Error {
        status: StatusCode,
        message: String,
    },
}

impl IntoResponse for ProxyOutcome {
    fn into_response(self) -> Response {
        match self {
            ProxyOutcome::Json {
                status,
                body,
                cached,
                provider,
            } => {
                let cache_header = if cached { "HIT" } else { "MISS" };
                (status, Json(body))
                    .with_header("x-amv-cache", cache_header)
                    .with_header("x-amv-provider", provider)
                    .into_response()
            }
            ProxyOutcome::Stream(stream) => stream.into_response(),
            ProxyOutcome::Error { status, message } => {
                (status, Json(json!({ "error": { "message": message } }))).into_response()
            }
        }
    }
}

pub async fn authenticate_key(bearer: Option<&str>) -> laravel::Result<Option<GatewayKey>> {
    let Some(token) = bearer.map(str::trim).filter(|t| !t.is_empty()) else {
        return Ok(None);
    };

    let hash = sha256_hex(token);
    GatewayKey::query()
        .filter(GatewayKey::key_hash.eq(hash) & GatewayKey::is_active.eq(true))
        .first()
        .await
}

pub async fn proxy_chat(key: GatewayKey, mut input: ChatCompletionInput) -> laravel::Result<ProxyOutcome> {
    if !key.has_quota_remaining() {
        return Ok(ProxyOutcome::Error {
            status: StatusCode::TOO_MANY_REQUESTS,
            message: "Daily token quota exceeded for this gateway key.".to_string(),
        });
    }

    if let Some(ref skill_slug) = input.skill.clone().filter(|s| !s.trim().is_empty()) {
        if let Some(skill) = Skill::query()
            .filter(Skill::slug.eq(skill_slug.as_str()) & Skill::is_active.eq(true))
            .first()
            .await?
        {
            input.messages.insert(
                0,
                ChatMessage {
                    role: "system".to_string(),
                    content: Some(json!(skill.instructions)),
                    tool_calls: None,
                    tool_call_id: None,
                    name: None,
                },
            );
            if input.model.is_none() {
                input.model = skill.default_model;
            }
        }
    }

    let active_plugins = Plugin::query()
        .filter(Plugin::is_active.eq(true))
        .get()
        .await?;

    for plugin in active_plugins {
        if plugin.slug == "system-guard" {
            if let Ok(cfg) = serde_json::from_str::<Value>(&plugin.config_json) {
                if let Some(prompt) = cfg.get("system_prompt").and_then(|v| v.as_str()).filter(|s| !s.is_empty()) {
                    input.messages.insert(
                        0,
                        ChatMessage {
                            role: "system".to_string(),
                            content: Some(json!(prompt)),
                            tool_calls: None,
                            tool_call_id: None,
                            name: None,
                        },
                    );
                }
            }
        }
    }

    let providers = resolve_providers(input.provider.as_deref()).await?;
    if providers.is_empty() {
        return Ok(ProxyOutcome::Error {
            status: StatusCode::SERVICE_UNAVAILABLE,
            message: "No active AI providers configured in AMVGateway.".to_string(),
        });
    }

    let is_stream = input.stream.unwrap_or(false);
    let has_tools = input.tools.as_ref().is_some_and(|t| !t.is_empty());
    let requested_model = input.model.clone();

    if !is_stream && !has_tools {
        let cache_key = build_cache_key(&input, &providers[0]);
        if let Some(cached_body) = cache::get::<Value>(&cache_key).await? {
            let model_name = cached_body["model"]
                .as_str()
                .unwrap_or(&providers[0].default_model)
                .to_string();

            LogGatewayRequest {
                gateway_key_id: key.id,
                provider_slug: "cache".to_string(),
                model: model_name,
                prompt_tokens: 0,
                completion_tokens: 0,
                total_tokens: 0,
                latency_ms: 1,
                status_code: 200,
                cached: true,
                error_message: None,
            }
            .dispatch()
            .await?;

            return Ok(ProxyOutcome::Json {
                status: StatusCode::OK,
                body: cached_body,
                cached: true,
                provider: "cache".to_string(),
            });
        }
    }

    let started = Instant::now();
    let mut last_error = String::from("All upstream providers failed.");

    for (idx, provider) in providers.iter().enumerate() {
        let model = if idx == 0 {
            requested_model
                .clone()
                .unwrap_or_else(|| provider.default_model.clone())
        } else {
            provider.default_model.clone()
        };
        let _thinking = ThinkingGuard::start(&provider.slug, &model);
        let endpoint = format!(
            "{}/chat/completions",
            provider.base_url.trim_end_matches('/')
        );

        let mut payload = json!({
            "model": model,
            "messages": input.messages,
            "stream": is_stream,
        });

        if let Some(ref tools) = input.tools {
            payload["tools"] = json!(tools);
        }
        if let Some(ref tool_choice) = input.tool_choice {
            payload["tool_choice"] = json!(tool_choice);
        }
        if let Some(temp) = input.temperature {
            payload["temperature"] = json!(temp);
        }
        if let Some(max) = input.max_tokens {
            payload["max_tokens"] = json!(max);
        }

        if is_stream {
            let mut req = client::post(&endpoint).json(payload);
            if provider.auth_type == "x_api_key" {
                if let Some(api_key) = provider.api_key.as_deref().filter(|k| !k.is_empty()) {
                    req = req.header("x-api-key", api_key).header("anthropic-version", "2023-06-01");
                }
            } else if provider.auth_type != "none" {
                if let Some(api_key) = provider.api_key.as_deref().filter(|k| !k.is_empty()) {
                    req = req.token(api_key);
                }
            }

            match req.ensure_successful().stream().await {
                Ok(streamed) => {
                    let mut events = streamed.events();
                    let provider_slug = provider.slug.clone();
                    let model_name = model.clone();
                    let key_id = key.id;
                    let latency = started.elapsed().as_millis() as i64;

                    let _ = LogGatewayRequest {
                        gateway_key_id: key_id,
                        provider_slug,
                        model: model_name,
                        prompt_tokens: 0,
                        completion_tokens: 0,
                        total_tokens: 0,
                        latency_ms: latency,
                        status_code: 200,
                        cached: false,
                        error_message: None,
                    }
                    .dispatch()
                    .await;

                    let sse = EventStream::channel(async move |sender| {
                        while let Some(event) = events.try_next().await? {
                            if event.data() == "[DONE]" {
                                break;
                            }
                            sender.send(event.data()).await?;
                        }
                        Ok(())
                    });

                    return Ok(ProxyOutcome::Stream(sse));
                }
                Err(err) => {
                    last_error = format!("Provider '{}' stream error: {}", provider.slug, err);
                    continue;
                }
            }
        } else {
            let build_req = |body_payload: &Value| {
                let mut req = client::post(&endpoint).json(body_payload.clone());
                if provider.auth_type == "x_api_key" {
                    if let Some(api_key) = provider.api_key.as_deref().filter(|k| !k.is_empty()) {
                        req = req.header("x-api-key", api_key).header("anthropic-version", "2023-06-01");
                    }
                } else if provider.auth_type != "none" {
                    if let Some(api_key) = provider.api_key.as_deref().filter(|k| !k.is_empty()) {
                        req = req.token(api_key);
                    }
                }
                req
            };

            let mut active_model = model.clone();
            let mut resp_res = build_req(&payload).send().await;

            if let Ok(ref resp) = resp_res {
                let code = resp.status().as_u16();
                if (code == 400 || code == 404) && active_model != provider.default_model {
                    active_model = provider.default_model.clone();
                    payload["model"] = json!(active_model);
                    resp_res = build_req(&payload).send().await;
                }
            }

            match resp_res {
                Ok(resp) if resp.successful() => {
                    let body: Value = resp.json()?;
                    let prompt_tokens = body["usage"]["prompt_tokens"].as_i64().unwrap_or(0);
                    let completion_tokens = body["usage"]["completion_tokens"].as_i64().unwrap_or(0);
                    let total_tokens = body["usage"]["total_tokens"]
                        .as_i64()
                        .unwrap_or(prompt_tokens + completion_tokens);
                    let latency = started.elapsed().as_millis() as i64;

                    let cache_key = build_cache_key(&input, &providers[0]);
                    let _ = cache::put(&cache_key, &body, 5.minutes()).await;

                    LogGatewayRequest {
                        gateway_key_id: key.id,
                        provider_slug: provider.slug.clone(),
                        model: active_model,
                        prompt_tokens,
                        completion_tokens,
                        total_tokens,
                        latency_ms: latency,
                        status_code: 200,
                        cached: false,
                        error_message: None,
                    }
                    .dispatch()
                    .await?;

                    return Ok(ProxyOutcome::Json {
                        status: StatusCode::OK,
                        body,
                        cached: false,
                        provider: provider.slug.clone(),
                    });
                }
                Ok(resp) => {
                    let code = resp.status().as_u16() as i64;
                    last_error = format!(
                        "Provider '{}' returned HTTP {}",
                        provider.slug,
                        code
                    );

                    // Only fail fast on 400 Bad Request; retry/fallback on 401/403/429/5xx.
                    if code == 400 {
                        let latency = started.elapsed().as_millis() as i64;
                        let _ = LogGatewayRequest {
                            gateway_key_id: key.id,
                            provider_slug: provider.slug.clone(),
                            model,
                            prompt_tokens: 0,
                            completion_tokens: 0,
                            total_tokens: 0,
                            latency_ms: latency,
                            status_code: code,
                            cached: false,
                            error_message: Some(last_error.clone()),
                        }
                        .dispatch()
                        .await;

                        return Ok(ProxyOutcome::Error {
                            status: StatusCode::BAD_REQUEST,
                            message: last_error,
                        });
                    }
                }
                Err(err) => {
                    last_error = format!("Provider '{}' transport error: {}", provider.slug, err);
                }
            }
        }
    }

    let latency = started.elapsed().as_millis() as i64;
    let _ = LogGatewayRequest {
        gateway_key_id: key.id,
        provider_slug: providers[0].slug.clone(),
        model: requested_model.unwrap_or_else(|| providers[0].default_model.clone()),
        prompt_tokens: 0,
        completion_tokens: 0,
        total_tokens: 0,
        latency_ms: latency,
        status_code: 502,
        cached: false,
        error_message: Some(last_error.clone()),
    }
    .dispatch()
    .await;

    Ok(ProxyOutcome::Error {
        status: StatusCode::BAD_GATEWAY,
        message: last_error,
    })
}

async fn resolve_providers(preferred_slug: Option<&str>) -> laravel::Result<Vec<Provider>> {
    let mut providers = Provider::query()
        .filter(Provider::is_active.eq(true))
        .order_by(Provider::priority.asc())
        .order_by(Provider::id.asc())
        .get()
        .await?;

    if let Some(slug) = preferred_slug.map(str::trim).filter(|s| !s.is_empty())
        && let Some(pos) = providers.iter().position(|p| p.slug == slug)
    {
        let preferred = providers.remove(pos);
        providers.insert(0, preferred);
    }

    Ok(providers)
}

fn build_cache_key(input: &ChatCompletionInput, primary: &Provider) -> String {
    let model = input.model.as_deref().unwrap_or(&primary.default_model);
    let raw = json!({
        "model": model,
        "provider": input.provider,
        "messages": input.messages,
        "temperature": input.temperature,
        "max_tokens": input.max_tokens,
    })
    .to_string();

    format!("amv:chat:{}", sha256_hex(&raw))
}
