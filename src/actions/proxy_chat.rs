use std::collections::HashMap;
use std::sync::atomic::{AtomicU64, Ordering};
use std::sync::{OnceLock, RwLock};
use std::time::{Duration, Instant};

use laravel::cache;
use laravel::http::client;
use laravel::http::sse::EventStream;
use laravel::http::{IntoResponse, Response, StatusCode};
use laravel::prelude::*;
use laravel::stream::TryStreamExt;
use serde::Serialize;
use serde_json::{Value, json};

use crate::http::handlers::providers::{refresh_provider_token_if_needed, sync_provider_models};
use crate::jobs::LogGatewayRequest;
use crate::models::{GatewayKey, Plugin, Provider, Skill};
use crate::support::{sha256_hex, validate_external_url};

#[derive(Clone)]
struct ActiveThinkingState {
    provider_slug: String,
    model: String,
    started: Instant,
}

static ACTIVE_THINKING: OnceLock<RwLock<HashMap<u64, ActiveThinkingState>>> = OnceLock::new();
static NEXT_THINKING_ID: AtomicU64 = AtomicU64::new(1);
static PROVIDER_LATENCY: OnceLock<RwLock<HashMap<String, u64>>> = OnceLock::new();
static PROVIDER_KEY_RR: OnceLock<RwLock<HashMap<String, usize>>> = OnceLock::new();

pub fn parse_provider_api_keys(raw: Option<&str>) -> Vec<String> {
    let Some(text) = raw else {
        return Vec::new();
    };
    text.split(['\n', '\r', ','])
        .map(str::trim)
        .filter(|s| !s.is_empty())
        .map(str::to_string)
        .collect()
}

fn rotated_keys_for_provider(slug: &str, raw: Option<&str>) -> Vec<String> {
    let mut keys = parse_provider_api_keys(raw);
    if keys.len() <= 1 {
        return keys;
    }
    let lock = PROVIDER_KEY_RR.get_or_init(|| RwLock::new(HashMap::new()));
    let idx = if let Ok(mut guard) = lock.write() {
        let entry = guard.entry(slug.to_string()).or_insert(0);
        let cur = *entry % keys.len();
        *entry = (*entry + 1) % keys.len();
        cur
    } else {
        0
    };
    keys.rotate_left(idx);
    keys
}

fn record_provider_latency(slug: &str, ms: u64) {
    let lock = PROVIDER_LATENCY.get_or_init(|| RwLock::new(HashMap::new()));
    if let Ok(mut guard) = lock.write() {
        let entry = guard.entry(slug.to_string()).or_insert(ms);
        *entry = (*entry * 7 + ms * 3) / 10;
    }
}

fn provider_latency_ms(slug: &str) -> u64 {
    PROVIDER_LATENCY
        .get()
        .and_then(|lock| lock.read().ok())
        .and_then(|guard| guard.get(slug).copied())
        .unwrap_or(u64::MAX / 2)
}

struct ThinkingGuard {
    id: u64,
}

impl ThinkingGuard {
    fn start(provider_slug: &str, model: &str) -> Self {
        let id = NEXT_THINKING_ID.fetch_add(1, Ordering::Relaxed);
        let lock = ACTIVE_THINKING.get_or_init(|| RwLock::new(HashMap::new()));
        if let Ok(mut guard) = lock.write() {
            guard.insert(
                id,
                ActiveThinkingState {
                    provider_slug: provider_slug.to_string(),
                    model: model.to_string(),
                    started: Instant::now(),
                },
            );
        }
        Self { id }
    }
}

impl Drop for ThinkingGuard {
    fn drop(&mut self) {
        if let Some(lock) = ACTIVE_THINKING.get()
            && let Ok(mut guard) = lock.write()
        {
            guard.remove(&self.id);
        }
    }
}

pub fn current_thinking() -> Option<Value> {
    let lock = ACTIVE_THINKING.get()?;
    let guard = lock.read().ok()?;
    let active_count = guard.len();
    let state = guard.values().max_by_key(|s| s.started)?;
    Some(json!({
        "provider_slug": state.provider_slug,
        "model": state.model,
        "elapsed_ms": state.started.elapsed().as_millis() as u64,
        "active_count": active_count,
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
    Stream {
        stream: EventStream,
        provider: String,
    },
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
            ProxyOutcome::Stream { stream, provider } => stream.with_header("x-amv-provider", provider).into_response(),
            ProxyOutcome::Error { status, message } => {
                (status, Json(json!({ "error": { "message": message } }))).into_response()
            }
        }
    }
}

#[derive(Debug, Clone, Copy, PartialEq, Eq)]
pub enum StreamFormat {
    OpenAi,
    Anthropic,
    Responses,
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

pub async fn proxy_chat(key: GatewayKey, input: ChatCompletionInput) -> laravel::Result<ProxyOutcome> {
    proxy_chat_with_format(key, input, StreamFormat::OpenAi).await
}

pub async fn proxy_chat_with_format(
    key: GatewayKey,
    mut input: ChatCompletionInput,
    stream_format: StreamFormat,
) -> laravel::Result<ProxyOutcome> {
    if !key.has_quota_remaining() {
        return Ok(ProxyOutcome::Error {
            status: StatusCode::TOO_MANY_REQUESTS,
            message: "Daily token quota exceeded for this gateway key.".to_string(),
        });
    }

    if !check_and_record_rpm(key.id, key.rpm_limit) {
        return Ok(ProxyOutcome::Error {
            status: StatusCode::TOO_MANY_REQUESTS,
            message: "Rate limit (RPM) exceeded for this gateway key.".to_string(),
        });
    }

    if let Some(ref skill_slug) = input.skill.clone().filter(|s| !s.trim().is_empty())
        && let Some(skill) = Skill::query()
            .filter(
                Skill::user_id.eq(key.user_id)
                    & Skill::slug.eq(skill_slug.as_str())
                    & Skill::is_active.eq(true),
            )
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

    let active_plugins = Plugin::query()
        .filter(Plugin::user_id.eq(key.user_id))
        .filter(Plugin::is_active.eq(true))
        .get()
        .await?;

    let mut cache_ttl_secs: u64 = 300;
    let mut webhook_alerts: Vec<(String, Vec<i64>)> = Vec::new();
    let mut routing_strategy = String::from("priority");
    let mut model_aliases: HashMap<String, String> = HashMap::new();
    let mut combo_chains: HashMap<String, Vec<(String, String)>> = HashMap::new();

    for plugin in active_plugins {
        let cfg = serde_json::from_str::<Value>(&plugin.config_json).unwrap_or_else(|_| json!({}));
        match plugin.slug.as_str() {
            "system-guard" => {
                if let Some(prompt) = cfg
                    .get("system_prompt")
                    .and_then(|v| v.as_str())
                    .filter(|s| !s.is_empty())
                {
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
            "pii-redactor" => {
                let redact_email = cfg.get("redact_email").and_then(|v| v.as_bool()).unwrap_or(true);
                let redact_phone = cfg.get("redact_phone").and_then(|v| v.as_bool()).unwrap_or(true);
                for msg in &mut input.messages {
                    if let Some(Value::String(text)) = &mut msg.content {
                        *text = redact_pii_text(text, redact_email, redact_phone);
                    }
                }
            }
            "rtk-token-saver" => {
                let max_lines = cfg.get("max_lines").and_then(|v| v.as_u64()).unwrap_or(140).clamp(40, 600) as usize;
                let min_chars = cfg.get("min_chars").and_then(|v| v.as_u64()).unwrap_or(1800).clamp(400, 20_000) as usize;
                for msg in &mut input.messages {
                    if let Some(Value::String(text)) = &mut msg.content
                        && text.len() >= min_chars
                    {
                        *text = compress_rtk_text(text, max_lines);
                    }
                }
            }
            "response-cache" => {
                if let Some(ttl) = cfg.get("ttl_seconds").and_then(|v| v.as_u64()) {
                    cache_ttl_secs = ttl.clamp(10, 86_400);
                }
            }
            "webhook-alert" => {
                if let Some(url) = cfg
                    .get("webhook_url")
                    .and_then(|v| v.as_str())
                    .map(str::trim)
                    .filter(|s| !s.is_empty())
                {
                    let statuses = cfg
                        .get("on_status")
                        .and_then(|v| v.as_array())
                        .map(|arr| arr.iter().filter_map(|x| x.as_i64()).collect())
                        .unwrap_or_else(|| vec![500, 502, 503]);
                    webhook_alerts.push((url.to_string(), statuses));
                }
            }
            "model-router" => {
                if let Some(strategy) = cfg.get("strategy").and_then(|v| v.as_str()) {
                    routing_strategy = strategy.trim().to_ascii_lowercase();
                }
                if let Some(aliases) = cfg.get("aliases").and_then(|v| v.as_object()) {
                    for (alias, target) in aliases {
                        if let Some(t) = target.as_str().map(str::trim).filter(|s| !s.is_empty()) {
                            model_aliases.insert(alias.trim().to_ascii_lowercase(), t.to_string());
                        }
                    }
                }
                if let Some(combos) = cfg.get("combos").and_then(|v| v.as_object()) {
                    for (cname, steps) in combos {
                        if let Some(arr) = steps.as_array() {
                            let mut chain = Vec::new();
                            for item in arr {
                                if let Some(spec) = item.as_str().map(str::trim)
                                    && let Some((pslug, pmodel)) = spec.split_once(':')
                                {
                                    chain.push((pslug.trim().to_string(), pmodel.trim().to_string()));
                                }
                            }
                            if !chain.is_empty() {
                                combo_chains.insert(cname.trim().to_ascii_lowercase(), chain);
                            }
                        }
                    }
                }
            }
            _ => {}
        }
    }

    let mut combo_models: HashMap<String, String> = HashMap::new();
    let mut combo_order: HashMap<String, usize> = HashMap::new();
    if let Some(ref mut m) = input.model {
        let key_alias = m.trim().to_ascii_lowercase();
        if let Some(chain) = combo_chains.get(&key_alias) {
            let all_active = resolve_providers(key.user_id, input.provider.as_deref()).await?;
            for (step_idx, (pslug, pmodel)) in chain.iter().enumerate() {
                if let Some(found) = all_active.iter().find(|p| p.slug.eq_ignore_ascii_case(pslug))
                    && key.is_provider_allowed(&found.slug)
                    && key.is_model_allowed(pmodel)
                {
                    combo_models.entry(found.slug.clone()).or_insert_with(|| pmodel.clone());
                    combo_order.entry(found.slug.clone()).or_insert(step_idx);
                }
            }
        } else if let Some(mapped) = model_aliases.get(&key_alias) {
            *m = mapped.clone();
        }
    }

    let mut providers = resolve_providers(key.user_id, input.provider.as_deref()).await?;
    providers.retain(|p| key.is_provider_allowed(&p.slug));
    if !combo_order.is_empty() {
        providers.sort_by_key(|p| {
            (
                combo_order.get(&p.slug).copied().unwrap_or(usize::MAX),
                p.priority,
                p.id,
            )
        });
    }
    if providers.is_empty() {
        return Ok(ProxyOutcome::Error {
            status: StatusCode::FORBIDDEN,
            message: "No active or allowed AI providers configured for this gateway key.".to_string(),
        });
    }

    if routing_strategy == "lowest_latency" {
        providers.sort_by_key(|p| (provider_latency_ms(&p.slug), p.priority, p.id));
    }

    let requested_model = input
        .model
        .clone()
        .map(|m| m.trim().to_string())
        .filter(|m| !m.is_empty() && !m.eq_ignore_ascii_case("auto"));

    if combo_models.is_empty()
        && let Some(ref model_name) = requested_model
    {
        if !key.is_model_allowed(model_name) {
            return Ok(ProxyOutcome::Error {
                status: StatusCode::FORBIDDEN,
                message: format!("Model '{model_name}' is not allowed for this gateway key."),
            });
        }
    } else if combo_models.is_empty() {
        providers.retain(|p| key.is_model_allowed(&p.default_model));
        if providers.is_empty() {
            return Ok(ProxyOutcome::Error {
                status: StatusCode::FORBIDDEN,
                message: "No allowed models configured for this gateway key.".to_string(),
            });
        }
    }

    let is_stream = input.stream.unwrap_or(false);
    let has_tools = input.tools.as_ref().is_some_and(|t| !t.is_empty());

    if !is_stream && !has_tools {
        let cache_key = build_cache_key(key.user_id, &input, &providers[0]);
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
    let primary_slug = providers[0].slug.clone();
    let primary_default_model = providers[0].default_model.clone();
    let cache_key = build_cache_key(key.user_id, &input, &providers[0]);
    let all_open = providers.iter().all(|p| is_circuit_open(&p.slug));
    let total_providers = providers.len();

    for (idx, provider) in providers.iter_mut().enumerate() {
        let has_more_providers = idx + 1 < total_providers;
        if !all_open && is_circuit_open(&provider.slug) {
            continue;
        }
        refresh_provider_token_if_needed(provider).await;

        let model = if let Some(cm) = combo_models.get(&provider.slug) {
            cm.clone()
        } else if idx == 0 {
            requested_model
                .clone()
                .unwrap_or_else(|| provider.default_model.clone())
        } else {
            provider.default_model.clone()
        };
        let _thinking = ThinkingGuard::start(&provider.slug, &model);
        let is_anthropic = provider.auth_type == "x_api_key" || provider.base_url.contains("api.anthropic.com");
        let endpoint = if is_anthropic {
            format!("{}/messages", provider.base_url.trim_end_matches('/'))
        } else {
            format!("{}/chat/completions", provider.base_url.trim_end_matches('/'))
        };

        let mut payload = if is_anthropic {
            build_anthropic_payload(&model, &input, is_stream)
        } else {
            let mut p = json!({
                "model": model,
                "messages": input.messages,
                "stream": is_stream,
            });
            if let Some(ref tools) = input.tools {
                p["tools"] = json!(tools);
            }
            if let Some(ref tool_choice) = input.tool_choice {
                p["tool_choice"] = json!(tool_choice);
            }
            if let Some(temp) = input.temperature {
                p["temperature"] = json!(temp);
            }
            if let Some(max) = input.max_tokens {
                p["max_tokens"] = json!(max);
            }
            p
        };

        if is_stream {
            let candidate_keys = if provider.auth_type == "none" {
                vec![String::new()]
            } else {
                let k = rotated_keys_for_provider(&provider.slug, provider.api_key.as_deref());
                if k.is_empty() { vec![String::new()] } else { k }
            };

            let mut stream_ok = None;
            let mut stream_err = None;
            for api_key in &candidate_keys {
                let mut req = client::post(&endpoint).json(payload.clone());
                if provider.auth_type == "x_api_key" {
                    if !api_key.is_empty() {
                        req = req
                            .header("x-api-key", api_key)
                            .header("anthropic-version", "2023-06-01");
                    }
                } else if provider.auth_type != "none" && !api_key.is_empty() {
                    req = req.token(api_key);
                }
                match req.ensure_successful().stream().await {
                    Ok(s) => {
                        stream_ok = Some(s);
                        break;
                    }
                    Err(e) => {
                        stream_err = Some(e);
                    }
                }
            }

            let stream_res = match stream_ok {
                Some(s) => Ok(s),
                None => Err(stream_err.unwrap()),
            };

            match stream_res {
                Ok(streamed) => {
                    let mut events = streamed.events();
                    let provider_slug = provider.slug.clone();
                    let header_provider = provider.slug.clone();
                    let model_name = model.clone();
                    let key_id = key.id;

                    let sse = EventStream::channel(async move |sender| {
                        let mut prompt_tokens: i64 = 0;
                        let mut completion_tokens: i64 = 0;
                        let mut total_tokens: i64 = 0;
                        let mut sent_header_ev = false;
                        let mut anthropic_tool_map: HashMap<i64, usize> = HashMap::new();

                        while let Some(event) = events.try_next().await? {
                            let data = event.data();
                            if data == "[DONE]" {
                                break;
                            }
                            let openai_chunk_str = if is_anthropic {
                                match translate_anthropic_sse(data, &model_name, &mut anthropic_tool_map) {
                                    Some((out_chunk, p_tok, c_tok)) => {
                                        if p_tok > 0 {
                                            prompt_tokens = p_tok;
                                        }
                                        if c_tok > 0 {
                                            completion_tokens = c_tok;
                                        }
                                        total_tokens = prompt_tokens + completion_tokens;
                                        match out_chunk {
                                            Some(line) => line,
                                            None => continue,
                                        }
                                    }
                                    None => continue,
                                }
                            } else {
                                if let Ok(chunk) = serde_json::from_str::<Value>(data)
                                    && let Some(usage) = chunk.get("usage").filter(|u| u.is_object())
                                {
                                    prompt_tokens = usage["prompt_tokens"].as_i64().unwrap_or(prompt_tokens);
                                    completion_tokens = usage["completion_tokens"].as_i64().unwrap_or(completion_tokens);
                                    total_tokens = usage["total_tokens"]
                                        .as_i64()
                                        .unwrap_or(prompt_tokens + completion_tokens);
                                }
                                data.to_string()
                            };

                            match stream_format {
                                StreamFormat::OpenAi => {
                                    sender.send(openai_chunk_str).await?;
                                }
                                StreamFormat::Anthropic => {
                                    if !sent_header_ev {
                                        sent_header_ev = true;
                                        let start_ev = json!({
                                            "type": "message_start",
                                            "message": { "id": "msg_amv", "type": "message", "role": "assistant", "model": model_name, "content": [] }
                                        }).to_string();
                                        sender.send(start_ev).await?;
                                    }
                                    if let Ok(chunk) = serde_json::from_str::<Value>(&openai_chunk_str)
                                        && let Some(delta_txt) = chunk["choices"][0]["delta"]["content"].as_str()
                                        && !delta_txt.is_empty()
                                    {
                                        let delta_ev = json!({
                                            "type": "content_block_delta",
                                            "index": 0,
                                            "delta": { "type": "text_delta", "text": delta_txt }
                                        }).to_string();
                                        sender.send(delta_ev).await?;
                                    }
                                }
                                StreamFormat::Responses => {
                                    if !sent_header_ev {
                                        sent_header_ev = true;
                                        let created_ev = json!({
                                            "type": "response.created",
                                            "response": { "id": "resp_amv", "object": "response", "model": model_name, "status": "in_progress" }
                                        }).to_string();
                                        sender.send(created_ev).await?;
                                    }
                                    if let Ok(chunk) = serde_json::from_str::<Value>(&openai_chunk_str)
                                        && let Some(delta_txt) = chunk["choices"][0]["delta"]["content"].as_str()
                                        && !delta_txt.is_empty()
                                    {
                                        let delta_ev = json!({
                                            "type": "response.output_text.delta",
                                            "delta": delta_txt
                                        }).to_string();
                                        sender.send(delta_ev).await?;
                                    }
                                }
                            }
                        }

                        if stream_format == StreamFormat::Anthropic {
                            let stop_ev = json!({ "type": "message_stop" }).to_string();
                            let _ = sender.send(stop_ev).await;
                        } else if stream_format == StreamFormat::Responses {
                            let done_ev = json!({ "type": "response.completed" }).to_string();
                            let _ = sender.send(done_ev).await;
                        }

                        let latency = started.elapsed().as_millis() as i64;
                        record_provider_latency(&provider_slug, latency.max(0) as u64);
                        let _ = LogGatewayRequest {
                            gateway_key_id: key_id,
                            provider_slug,
                            model: model_name,
                            prompt_tokens,
                            completion_tokens,
                            total_tokens,
                            latency_ms: latency,
                            status_code: 200,
                            cached: false,
                            error_message: None,
                        }
                        .dispatch()
                        .await;

                        Ok(())
                    });

                    return Ok(ProxyOutcome::Stream {
                        stream: sse,
                        provider: header_provider,
                    });
                }
                Err(err) => {
                    let err_str = err.to_string();
                    let mut tried = vec![model.clone()];
                    if err_str.contains("404") {
                        sync_provider_models(provider).await;
                    }
                    if err_str.contains("404")
                        || (!has_more_providers && (err_str.contains("503") || err_str.contains("429")))
                    {
                        let backups = fallback_models_for_provider(provider, &tried).await;
                        let mut recovered = None;
                        for alt_model in backups {
                            tried.push(alt_model.clone());
                            let alt_payload = if is_anthropic {
                                build_anthropic_payload(&alt_model, &input, true)
                            } else {
                                let mut p = payload.clone();
                                p["model"] = json!(alt_model);
                                p
                            };
                            let mut alt_req = client::post(&endpoint).json(alt_payload);
                            if provider.auth_type == "x_api_key" {
                                if let Some(api_key) = provider.api_key.as_deref().filter(|k| !k.is_empty()) {
                                    alt_req = alt_req
                                        .header("x-api-key", api_key)
                                        .header("anthropic-version", "2023-06-01");
                                }
                            } else if provider.auth_type != "none"
                                && let Some(api_key) = provider.api_key.as_deref().filter(|k| !k.is_empty())
                            {
                                alt_req = alt_req.token(api_key);
                            }
                            if let Ok(streamed) = alt_req.ensure_successful().stream().await {
                                recovered = Some((streamed, alt_model));
                                break;
                            }
                        }
                        if let Some((streamed, alt_model)) = recovered {
                            let mut events = streamed.events();
                            let provider_slug = provider.slug.clone();
                            let header_provider = provider.slug.clone();
                            let key_id = key.id;
                            let sse = EventStream::channel(async move |sender| {
                                let mut prompt_tokens: i64 = 0;
                                let mut completion_tokens: i64 = 0;
                                let mut total_tokens: i64 = 0;
                                while let Some(event) = events.try_next().await? {
                                    let data = event.data();
                                    if data == "[DONE]" {
                                        break;
                                    }
                                    if let Ok(chunk) = serde_json::from_str::<Value>(data)
                                        && let Some(usage) = chunk.get("usage").filter(|u| u.is_object())
                                    {
                                        prompt_tokens = usage["prompt_tokens"].as_i64().unwrap_or(prompt_tokens);
                                        completion_tokens =
                                            usage["completion_tokens"].as_i64().unwrap_or(completion_tokens);
                                        total_tokens = usage["total_tokens"]
                                            .as_i64()
                                            .unwrap_or(prompt_tokens + completion_tokens);
                                    }
                                    sender.send(data).await?;
                                }
                                let latency = started.elapsed().as_millis() as i64;
                        record_provider_latency(&provider_slug, latency.max(0) as u64);
                                let _ = LogGatewayRequest {
                                    gateway_key_id: key_id,
                                    provider_slug,
                                    model: alt_model,
                                    prompt_tokens,
                                    completion_tokens,
                                    total_tokens,
                                    latency_ms: latency,
                                    status_code: 200,
                                    cached: false,
                                    error_message: None,
                                }
                                .dispatch()
                                .await;
                                Ok(())
                            });
                            return Ok(ProxyOutcome::Stream {
                                stream: sse,
                                provider: header_provider,
                            });
                        }
                    }
                    last_error = format!("Provider '{}' stream error: {}", provider.slug, err_str);
                    continue;
                }
            }
        } else {
            let candidate_keys = if provider.auth_type == "none" {
                vec![String::new()]
            } else {
                let k = rotated_keys_for_provider(&provider.slug, provider.api_key.as_deref());
                if k.is_empty() { vec![String::new()] } else { k }
            };
            let mut active_key = candidate_keys[0].clone();

            let build_req = |p: &Provider, body_payload: &Value, key_val: &str| {
                let mut req = client::post(&endpoint).json(body_payload.clone());
                if p.auth_type == "x_api_key" {
                    if !key_val.is_empty() {
                        req = req
                            .header("x-api-key", key_val)
                            .header("anthropic-version", "2023-06-01");
                    }
                } else if p.auth_type != "none" && !key_val.is_empty() {
                    req = req.token(key_val);
                }
                req
            };

            let mut active_model = model.clone();
            let mut resp_res = build_req(provider, &payload, &active_key).send().await;

            for next_key in candidate_keys.iter().skip(1) {
                let should_rotate = match &resp_res {
                    Ok(r) => matches!(r.status().as_u16(), 401 | 403 | 429) || r.status().is_server_error(),
                    Err(_) => true,
                };
                if !should_rotate {
                    break;
                }
                active_key = next_key.clone();
                resp_res = build_req(provider, &payload, &active_key).send().await;
            }

            if let Ok(ref resp) = resp_res {
                let code = resp.status().as_u16();
                if (code == 400 || code == 404) && active_model != provider.default_model {
                    active_model = provider.default_model.clone();
                    payload["model"] = json!(active_model);
                    resp_res = build_req(provider, &payload, &active_key).send().await;
                }
            }

            if let Ok(ref resp) = resp_res {
                let code = resp.status().as_u16();
                if code == 404 || (!has_more_providers && matches!(code, 429 | 503)) {
                    let mut tried = vec![active_model.clone()];
                    if code == 404 {
                        sync_provider_models(provider).await;
                    }
                    for alt_model in fallback_models_for_provider(provider, &tried).await {
                        tried.push(alt_model.clone());
                        payload["model"] = json!(alt_model);
                        let alt_res = build_req(provider, &payload, &active_key).send().await;
                        if let Ok(ref alt_resp) = alt_res
                            && alt_resp.successful()
                        {
                            active_model = alt_model;
                            resp_res = alt_res;
                            break;
                        }
                    }
                }
            }

            match resp_res {
                Ok(resp) if resp.successful() => {
                    record_provider_success(&provider.slug);
                    let raw_body: Value = resp.json()?;
                    let body = if is_anthropic {
                        translate_anthropic_response(&raw_body, &active_model)
                    } else {
                        raw_body
                    };
                    let prompt_tokens = body["usage"]["prompt_tokens"].as_i64().unwrap_or(0);
                    let completion_tokens = body["usage"]["completion_tokens"].as_i64().unwrap_or(0);
                    let total_tokens = body["usage"]["total_tokens"]
                        .as_i64()
                        .unwrap_or(prompt_tokens + completion_tokens);
                    let latency = started.elapsed().as_millis() as i64;
                    record_provider_latency(&provider.slug, latency.max(0) as u64);

                    if !has_tools {
                        let _ = cache::put(&cache_key, &body, Duration::from_secs(cache_ttl_secs)).await;
                    }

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
                    if code >= 500 || code == 429 {
                        record_provider_failure(&provider.slug);
                    }
                    last_error = format!("Provider '{}' returned HTTP {}", provider.slug, code);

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
                    record_provider_failure(&provider.slug);
                    last_error = format!("Provider '{}' transport error: {}", provider.slug, err);
                }
            }
        }
    }

    let latency = started.elapsed().as_millis() as i64;
    dispatch_webhook_alerts(&webhook_alerts, &primary_slug, 502, &last_error);

    let _ = LogGatewayRequest {
        gateway_key_id: key.id,
        provider_slug: primary_slug,
        model: requested_model.unwrap_or(primary_default_model),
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

async fn fallback_models_for_provider(provider: &mut Provider, tried: &[String]) -> Vec<String> {
    let cache_key = format!("amv:models:{}", provider.slug);
    let mut models = cache::get::<Vec<String>>(&cache_key)
        .await
        .ok()
        .flatten()
        .unwrap_or_default();
    if models.is_empty() {
        models = sync_provider_models(provider).await;
    }

    let preferred = [
        "gemini-flash-latest",
        "gemini-3-flash-preview",
        "gemini-3.1-flash-lite-preview",
        "gemini-pro-latest",
        "gemma-4-26b-a4b-it",
        "gpt-4o-mini",
        "deepseek-chat",
        "claude-3-5-sonnet-latest",
    ];

    let mut candidates: Vec<String> = Vec::new();
    for p in preferred {
        if models.iter().any(|m| m == p) && !tried.iter().any(|t| t == p) {
            candidates.push(p.to_string());
        }
    }
    for m in models {
        let low = m.to_ascii_lowercase();
        if !tried.iter().any(|t| t == &m)
            && !candidates.iter().any(|c| c == &m)
            && !low.contains("tts")
            && !low.contains("image")
            && !low.contains("embedding")
            && !low.contains("whisper")
            && !low.contains("banana")
        {
            candidates.push(m);
        }
        if !candidates.is_empty() {
            break;
        }
    }
    candidates.truncate(1);
    candidates
}

async fn resolve_providers(user_id: i64, preferred_slug: Option<&str>) -> laravel::Result<Vec<Provider>> {
    let mut providers = Provider::query()
        .filter(Provider::user_id.eq(user_id))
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

fn build_cache_key(user_id: i64, input: &ChatCompletionInput, primary: &Provider) -> String {
    let model = input.model.as_deref().unwrap_or(&primary.default_model);
    let raw = json!({
        "user_id": user_id,
        "model": model,
        "provider": input.provider,
        "messages": input.messages,
        "tools": input.tools,
        "tool_choice": input.tool_choice,
        "temperature": input.temperature,
        "max_tokens": input.max_tokens,
    })
    .to_string();

    format!("amv:chat:{}", sha256_hex(&raw))
}

fn compress_rtk_text(input: &str, max_lines: usize) -> String {
    let lines: Vec<&str> = input.lines().collect();
    if lines.len() <= max_lines {
        return input.to_string();
    }

    // For unified diffs (`diff --git`), drop unchanged context lines first to preserve all +/- hunks.
    let is_diff = lines.iter().any(|l| l.starts_with("diff --git ") || l.starts_with("@@ "));
    let filtered: Vec<&str> = if is_diff {
        let mut out = Vec::with_capacity(lines.len());
        let mut skipped_ctx = 0usize;
        for line in &lines {
            let important = line.starts_with("diff --git ")
                || line.starts_with("index ")
                || line.starts_with("--- ")
                || line.starts_with("+++ ")
                || line.starts_with("@@ ")
                || line.starts_with('+')
                || line.starts_with('-');
            if important {
                if skipped_ctx > 0 {
                    skipped_ctx = 0;
                }
                out.push(*line);
            } else {
                skipped_ctx += 1;
                if skipped_ctx <= 1 {
                    out.push(*line);
                }
            }
        }
        out
    } else {
        lines.into_iter().filter(|l| !l.trim().is_empty()).collect()
    };

    if filtered.len() <= max_lines {
        return filtered.join("\n");
    }

    let head = max_lines / 2;
    let tail = max_lines - head;
    let omitted = filtered.len().saturating_sub(head + tail);
    let mut result = Vec::with_capacity(max_lines + 1);
    result.extend_from_slice(&filtered[..head]);
    result.push("");
    let marker = format!("[... RTK Token Saver: {omitted} lines omitted ...]");
    let mut joined = result.join("\n");
    joined.push_str(&marker);
    joined.push('\n');
    joined.push_str(&filtered[filtered.len() - tail..].join("\n"));
    joined
}

fn redact_pii_text(input: &str, redact_email: bool, redact_phone: bool) -> String {
    let mut words: Vec<String> = Vec::new();
    for token in input.split(' ') {
        if redact_email && token.contains('@') && token.contains('.') {
            words.push("[REDACTED_EMAIL]".to_string());
            continue;
        }
        if redact_phone {
            let digits: usize = token.chars().filter(|c| c.is_ascii_digit()).count();
            let valid_phone_chars = token
                .chars()
                .all(|c| c.is_ascii_digit() || matches!(c, '+' | '-' | '(' | ')' | '.'));
            if digits >= 9 && valid_phone_chars {
                words.push("[REDACTED_PHONE]".to_string());
                continue;
            }
        }
        words.push(token.to_string());
    }
    words.join(" ")
}

fn dispatch_webhook_alerts(alerts: &[(String, Vec<i64>)], provider: &str, status_code: i64, error: &str) {
    for (url, statuses) in alerts {
        if !statuses.contains(&status_code) || validate_external_url(url, false).is_err() {
            continue;
        }
        let target = url.clone();
        let payload = json!({
            "event": "gateway_error",
            "provider": provider,
            "status_code": status_code,
            "error": error,
        });
        tokio::spawn(async move {
            let _ = client::post(&target).json(payload).send().await;
        });
    }
}

fn build_anthropic_payload(model: &str, input: &ChatCompletionInput, stream: bool) -> Value {
    let mut system_parts: Vec<String> = Vec::new();
    let mut messages: Vec<Value> = Vec::new();

    for m in &input.messages {
        let content_val = m.content.clone().unwrap_or_else(|| json!(""));
        if m.role == "system" {
            if let Some(s) = content_val.as_str() {
                system_parts.push(s.to_string());
            }
            continue;
        }

        if m.role == "tool" {
            let tool_use_id = m.tool_call_id.clone().unwrap_or_default();
            let text_content = match &content_val {
                Value::String(s) => s.clone(),
                other => other.to_string(),
            };
            let block = json!({
                "type": "tool_result",
                "tool_use_id": tool_use_id,
                "content": text_content,
            });
            // Merge consecutive tool_result blocks into one user message for Anthropic's alternating-role rule.
            if let Some(last) = messages.last_mut()
                && last["role"] == "user"
                && let Some(arr) = last["content"].as_array_mut()
            {
                arr.push(block);
            } else {
                messages.push(json!({ "role": "user", "content": [block] }));
            }
            continue;
        }

        if m.role == "assistant"
            && let Some(tcs) = m.tool_calls.as_ref().filter(|v| !v.is_empty())
        {
            let mut blocks: Vec<Value> = Vec::new();
            if let Some(s) = content_val.as_str().filter(|s| !s.is_empty()) {
                blocks.push(json!({ "type": "text", "text": s }));
            }
            for tc in tcs {
                let id = tc["id"].as_str().unwrap_or("toolu_amv");
                let name = tc["function"]["name"].as_str().unwrap_or("");
                let raw_args = tc["function"]["arguments"].as_str().unwrap_or("{}");
                let parsed_input = serde_json::from_str::<Value>(raw_args).unwrap_or_else(|_| json!({}));
                blocks.push(json!({
                    "type": "tool_use",
                    "id": id,
                    "name": name,
                    "input": parsed_input,
                }));
            }
            messages.push(json!({ "role": "assistant", "content": blocks }));
            continue;
        }

        let role = if m.role == "assistant" { "assistant" } else { "user" };
        messages.push(json!({ "role": role, "content": content_val }));
    }

    let mut payload = json!({
        "model": model,
        "max_tokens": input.max_tokens.unwrap_or(4096),
        "messages": messages,
        "stream": stream,
    });
    if !system_parts.is_empty() {
        payload["system"] = json!(system_parts.join("\n\n"));
    }
    if let Some(temp) = input.temperature {
        payload["temperature"] = json!(temp);
    }
    if let Some(ref tools) = input.tools
        && !tools.is_empty()
    {
        let mapped_tools: Vec<Value> = tools
            .iter()
            .filter_map(|t| {
                let fn_obj = if t.get("type").and_then(|v| v.as_str()) == Some("function") {
                    t.get("function")?
                } else {
                    t
                };
                let name = fn_obj.get("name")?.as_str()?;
                Some(json!({
                    "name": name,
                    "description": fn_obj.get("description").cloned().unwrap_or_else(|| json!("")),
                    "input_schema": fn_obj
                        .get("parameters")
                        .or_else(|| fn_obj.get("input_schema"))
                        .cloned()
                        .unwrap_or_else(|| json!({"type": "object", "properties": {}})),
                }))
            })
            .collect();
        if !mapped_tools.is_empty() {
            payload["tools"] = json!(mapped_tools);
        }
    }
    if let Some(ref tc) = input.tool_choice {
        match tc {
            Value::String(s) if s == "auto" => {
                payload["tool_choice"] = json!({ "type": "auto" });
            }
            Value::String(s) if s == "required" => {
                payload["tool_choice"] = json!({ "type": "any" });
            }
            Value::Object(obj) => {
                if let Some(name) = obj.get("function").and_then(|f| f.get("name")).and_then(|n| n.as_str()) {
                    payload["tool_choice"] = json!({ "type": "tool", "name": name });
                }
            }
            _ => {}
        }
    }
    payload
}

fn translate_anthropic_response(raw: &Value, model: &str) -> Value {
    let blocks = raw["content"].as_array();
    let text = blocks
        .map(|arr| {
            arr.iter()
                .filter_map(|b| b.get("text").and_then(|t| t.as_str()))
                .collect::<Vec<_>>()
                .join("")
        })
        .unwrap_or_default();

    let tool_calls: Vec<Value> = blocks
        .map(|arr| {
            arr.iter()
                .filter(|b| b.get("type").and_then(|t| t.as_str()) == Some("tool_use"))
                .map(|b| {
                    let id = b["id"].as_str().unwrap_or("call_amv");
                    let name = b["name"].as_str().unwrap_or("");
                    let args = serde_json::to_string(&b["input"]).unwrap_or_else(|_| "{}".to_string());
                    json!({
                        "id": id,
                        "type": "function",
                        "function": {
                            "name": name,
                            "arguments": args,
                        }
                    })
                })
                .collect()
        })
        .unwrap_or_default();

    let finish_reason = match raw["stop_reason"].as_str() {
        Some("tool_use") => "tool_calls",
        Some("max_tokens") => "length",
        _ => "stop",
    };

    let prompt_tokens = raw["usage"]["input_tokens"].as_i64().unwrap_or(0);
    let completion_tokens = raw["usage"]["output_tokens"].as_i64().unwrap_or(0);

    let mut message = json!({
        "role": "assistant",
        "content": if text.is_empty() && !tool_calls.is_empty() { Value::Null } else { json!(text) },
    });
    if !tool_calls.is_empty() {
        message["tool_calls"] = json!(tool_calls);
    }

    json!({
        "id": raw["id"].as_str().unwrap_or("chatcmpl-anthropic"),
        "object": "chat.completion",
        "model": raw["model"].as_str().unwrap_or(model),
        "choices": [{
            "index": 0,
            "message": message,
            "finish_reason": finish_reason,
        }],
        "usage": {
            "prompt_tokens": prompt_tokens,
            "completion_tokens": completion_tokens,
            "total_tokens": prompt_tokens + completion_tokens,
        }
    })
}

fn translate_anthropic_sse(
    data: &str,
    model: &str,
    tool_map: &mut HashMap<i64, usize>,
) -> Option<(Option<String>, i64, i64)> {
    let v = serde_json::from_str::<Value>(data).ok()?;
    let ev_type = v["type"].as_str().unwrap_or("");
    match ev_type {
        "message_start" => {
            let p_tok = v["message"]["usage"]["input_tokens"].as_i64().unwrap_or(0);
            Some((None, p_tok, 0))
        }
        "content_block_start" => {
            let cb = &v["content_block"];
            if cb["type"].as_str() == Some("tool_use") {
                let block_idx = v["index"].as_i64().unwrap_or(0);
                let tc_idx = tool_map.len();
                tool_map.insert(block_idx, tc_idx);
                let id = cb["id"].as_str().unwrap_or("call_amv");
                let name = cb["name"].as_str().unwrap_or("");
                let chunk = json!({
                    "id": "chatcmpl-anthropic",
                    "object": "chat.completion.chunk",
                    "model": model,
                    "choices": [{
                        "index": 0,
                        "delta": {
                            "tool_calls": [{
                                "index": tc_idx,
                                "id": id,
                                "type": "function",
                                "function": { "name": name, "arguments": "" }
                            }]
                        },
                        "finish_reason": Value::Null,
                    }]
                })
                .to_string();
                return Some((Some(chunk), 0, 0));
            }
            None
        }
        "content_block_delta" => {
            let delta_type = v["delta"]["type"].as_str().unwrap_or("");
            if delta_type == "input_json_delta" {
                let block_idx = v["index"].as_i64().unwrap_or(0);
                let tc_idx = *tool_map.get(&block_idx).unwrap_or(&0);
                let partial = v["delta"]["partial_json"].as_str().unwrap_or("");
                let chunk = json!({
                    "id": "chatcmpl-anthropic",
                    "object": "chat.completion.chunk",
                    "model": model,
                    "choices": [{
                        "index": 0,
                        "delta": {
                            "tool_calls": [{
                                "index": tc_idx,
                                "function": { "arguments": partial }
                            }]
                        },
                        "finish_reason": Value::Null,
                    }]
                })
                .to_string();
                return Some((Some(chunk), 0, 0));
            }
            let text = v["delta"]["text"].as_str()?;
            let chunk = json!({
                "id": "chatcmpl-anthropic",
                "object": "chat.completion.chunk",
                "model": model,
                "choices": [{
                    "index": 0,
                    "delta": { "content": text },
                    "finish_reason": Value::Null,
                }]
            })
            .to_string();
            Some((Some(chunk), 0, 0))
        }
        "message_delta" => {
            let c_tok = v["usage"]["output_tokens"].as_i64().unwrap_or(0);
            Some((None, 0, c_tok))
        }
        _ => None,
    }
}

#[derive(Clone, Default)]
struct CircuitState {
    failures: u32,
    open_until: Option<Instant>,
}

static CIRCUIT_BREAKER: OnceLock<RwLock<HashMap<String, CircuitState>>> = OnceLock::new();
static RPM_TRACKER: OnceLock<RwLock<HashMap<i64, Vec<Instant>>>> = OnceLock::new();

fn is_circuit_open(slug: &str) -> bool {
    let Some(lock) = CIRCUIT_BREAKER.get() else {
        return false;
    };
    let Ok(guard) = lock.read() else {
        return false;
    };
    matches!(guard.get(slug).and_then(|s| s.open_until), Some(until) if Instant::now() < until)
}

fn record_provider_success(slug: &str) {
    let lock = CIRCUIT_BREAKER.get_or_init(|| RwLock::new(HashMap::new()));
    if let Ok(mut guard) = lock.write() {
        guard.remove(slug);
    }
}

fn record_provider_failure(slug: &str) {
    let lock = CIRCUIT_BREAKER.get_or_init(|| RwLock::new(HashMap::new()));
    if let Ok(mut guard) = lock.write() {
        let entry = guard.entry(slug.to_string()).or_default();
        entry.failures += 1;
        if entry.failures >= 3 {
            entry.open_until = Some(Instant::now() + Duration::from_secs(30));
        }
    }
}

pub fn open_circuits_count() -> usize {
    let Some(lock) = CIRCUIT_BREAKER.get() else {
        return 0;
    };
    let Ok(guard) = lock.read() else {
        return 0;
    };
    let now = Instant::now();
    guard
        .values()
        .filter(|s| matches!(s.open_until, Some(until) if now < until))
        .count()
}

pub fn provider_health_snapshot(slugs: &[String]) -> Value {
    let now = Instant::now();
    let mut map = serde_json::Map::new();
    for slug in slugs {
        let open = CIRCUIT_BREAKER
            .get()
            .and_then(|l| l.read().ok())
            .and_then(|g| g.get(slug).and_then(|s| s.open_until))
            .is_some_and(|until| now < until);
        let avg_ms = PROVIDER_LATENCY
            .get()
            .and_then(|l| l.read().ok())
            .and_then(|g| g.get(slug).copied());
        map.insert(
            slug.clone(),
            json!({
                "circuitOpen": open,
                "avgLatencyMs": avg_ms,
            }),
        );
    }
    Value::Object(map)
}

fn check_and_record_rpm(key_id: i64, key_rpm_limit: i64) -> bool {
    if key_rpm_limit <= 0 {
        return true;
    }
    let limit = key_rpm_limit as usize;
    let lock = RPM_TRACKER.get_or_init(|| RwLock::new(HashMap::new()));
    let Ok(mut guard) = lock.write() else {
        return true;
    };
    let now = Instant::now();
    let window = Duration::from_secs(60);
    let stamps = guard.entry(key_id).or_default();
    stamps.retain(|t| now.duration_since(*t) < window);
    if stamps.len() >= limit {
        return false;
    }
    stamps.push(now);
    true
}

pub async fn proxy_embeddings(key: GatewayKey, mut payload: Value) -> laravel::Result<Response> {
    if !key.has_quota_remaining() || !check_and_record_rpm(key.id, key.rpm_limit) {
        return Ok((
            StatusCode::TOO_MANY_REQUESTS,
            Json(json!({ "error": { "message": "Quota or RPM limit exceeded." } })),
        )
            .into_response());
    }

    let mut providers = resolve_providers(key.user_id, payload["provider"].as_str()).await?;
    providers.retain(|p| key.is_provider_allowed(&p.slug));
    if let Some(m) = payload.get("model").and_then(|v| v.as_str()).filter(|s| !s.trim().is_empty())
        && !key.is_model_allowed(m)
    {
        return Ok((
            StatusCode::FORBIDDEN,
            Json(json!({ "error": { "message": format!("Model '{m}' is not allowed for this gateway key.") } })),
        )
            .into_response());
    }
    if providers.is_empty() {
        return Ok((
            StatusCode::SERVICE_UNAVAILABLE,
            Json(json!({ "error": { "message": "No active AI providers configured." } })),
        )
            .into_response());
    }

    let started = Instant::now();
    for mut provider in providers {
        refresh_provider_token_if_needed(&mut provider).await;
        if payload.get("model").and_then(|v| v.as_str()).is_none() {
            payload["model"] = json!(provider.default_model);
        }
        let endpoint = format!("{}/embeddings", provider.base_url.trim_end_matches('/'));
        let mut req = client::post(&endpoint).json(payload.clone());
        if provider.auth_type != "none"
            && let Some(api_key) = rotated_keys_for_provider(&provider.slug, provider.api_key.as_deref()).first()
        {
            req = req.token(api_key);
        }
        if let Ok(resp) = req.send().await
            && resp.successful()
            && let Ok(body) = resp.json::<Value>()
        {
            let total_tokens = body["usage"]["total_tokens"].as_i64().unwrap_or(0);
            let _ = LogGatewayRequest {
                gateway_key_id: key.id,
                provider_slug: provider.slug.clone(),
                model: payload["model"].as_str().unwrap_or("embeddings").to_string(),
                prompt_tokens: body["usage"]["prompt_tokens"].as_i64().unwrap_or(total_tokens),
                completion_tokens: 0,
                total_tokens,
                latency_ms: started.elapsed().as_millis() as i64,
                status_code: 200,
                cached: false,
                error_message: None,
            }
            .dispatch()
            .await;

            return Ok((StatusCode::OK, Json(body))
                .with_header("x-amv-provider", provider.slug)
                .into_response());
        }
    }

    Ok((
        StatusCode::BAD_GATEWAY,
        Json(json!({ "error": { "message": "All upstream embedding providers failed." } })),
    )
        .into_response())
}
