use std::collections::HashSet;

use laravel::http::{IntoResponse, StatusCode, client};
use laravel::prelude::*;
use laravel::validation::ValidRequest;
use serde_json::{Value, json};

use crate::actions::{ChatCompletionInput, ChatMessage};
use crate::actions::proxy_chat::{
    ProxyOutcome, StreamFormat, authenticate_key, proxy_chat, proxy_chat_with_format, proxy_embeddings,
};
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

#[laravel::input]
#[validate(anyone)]
pub struct EmbeddingInput {
    pub model: Option<String>,
    pub provider: Option<String>,
    #[validate(required)]
    pub input: Value,
}

pub async fn embeddings(input: ValidRequest<EmbeddingInput>) -> laravel::Result<Response> {
    let (form, request) = input.into_parts();
    let Some(key) = authenticate_key(request.bearer_token()).await? else {
        return Ok((
            StatusCode::UNAUTHORIZED,
            Json(json!({ "error": { "message": "Invalid or inactive AMVGateway API key." } })),
        )
            .into_response());
    };

    let mut payload = json!({ "input": form.input });
    if let Some(m) = form.model {
        payload["model"] = json!(m);
    }
    if let Some(p) = form.provider {
        payload["provider"] = json!(p);
    }

    proxy_embeddings(key, payload).await
}

pub async fn models(request: Request) -> laravel::Result<Response> {
    let Some(key) = authenticate_key(request.bearer_token()).await? else {
        return Ok((
            StatusCode::UNAUTHORIZED,
            Json(json!({ "error": { "message": "Invalid or inactive AMVGateway API key." } })),
        )
            .into_response());
    };

    let providers = Provider::query()
        .filter(Provider::user_id.eq(key.user_id))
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
            if let Some(k) = crate::actions::proxy_chat::parse_provider_api_keys(provider.api_key.as_deref()).first() {
                req = req.header("x-api-key", k).header("anthropic-version", "2023-06-01");
            }
        } else if provider.auth_type != "none"
            && let Some(k) = crate::actions::proxy_chat::parse_provider_api_keys(provider.api_key.as_deref()).first()
        {
            req = req.token(k);
        }

        if let Ok(resp) = req.send().await
            && resp.status().is_success()
            && let Ok(body) = resp.json::<Value>()
            && let Some(arr) = body["data"].as_array()
        {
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

    Ok((
        StatusCode::OK,
        Json(json!({
            "object": "list",
            "data": items,
        })),
    )
        .into_response())
}

#[laravel::input]
#[validate(anyone)]
pub struct AnthropicMessagesInput {
    pub model: Option<String>,
    pub provider: Option<String>,
    pub system: Option<Value>,
    #[validate(required)]
    pub messages: Vec<Value>,
    pub max_tokens: Option<u32>,
    pub temperature: Option<f64>,
    pub tools: Option<Vec<Value>>,
    pub stream: Option<bool>,
}

pub async fn messages(input: ValidRequest<AnthropicMessagesInput>) -> laravel::Result<Response> {
    let (form, request) = input.into_parts();
    let token = request
        .bearer_token()
        .map(str::to_string)
        .or_else(|| {
            request
                .headers()
                .get("x-api-key")
                .and_then(|v| v.to_str().ok())
                .map(str::to_string)
        });

    let Some(key) = authenticate_key(token.as_deref()).await? else {
        return Ok((
            StatusCode::UNAUTHORIZED,
            Json(json!({
                "type": "error",
                "error": { "type": "authentication_error", "message": "Invalid or inactive AMVGateway API key." }
            })),
        )
            .into_response());
    };

    let mut chat_messages: Vec<ChatMessage> = Vec::new();
    if let Some(sys) = form.system {
        let sys_text = match sys {
            Value::String(s) => s,
            Value::Array(arr) => arr
                .iter()
                .filter_map(|item| item.get("text").and_then(|t| t.as_str()))
                .collect::<Vec<_>>()
                .join("\n"),
            other => other.to_string(),
        };
        if !sys_text.trim().is_empty() {
            chat_messages.push(ChatMessage {
                role: "system".to_string(),
                content: Some(json!(sys_text)),
                tool_calls: None,
                tool_call_id: None,
                name: None,
            });
        }
    }

    for msg in form.messages {
        let role = msg
            .get("role")
            .and_then(|r| r.as_str())
            .unwrap_or("user")
            .to_string();
        let content_val = msg.get("content").cloned();
        let normalized_content = match content_val {
            Some(Value::Array(parts)) => {
                let text = parts
                    .iter()
                    .filter_map(|p| p.get("text").and_then(|t| t.as_str()))
                    .collect::<Vec<_>>()
                    .join("\n");
                Some(json!(text))
            }
            other => other,
        };
        chat_messages.push(ChatMessage {
            role,
            content: normalized_content,
            tool_calls: None,
            tool_call_id: None,
            name: None,
        });
    }

    let normalized_tools = form.tools.map(|tools_vec| {
        tools_vec
            .into_iter()
            .map(|t| {
                if t.get("type").and_then(|v| v.as_str()) == Some("function") {
                    t
                } else if let Some(name) = t.get("name").and_then(|v| v.as_str()) {
                    json!({
                        "type": "function",
                        "function": {
                            "name": name,
                            "description": t.get("description").cloned().unwrap_or_else(|| json!("")),
                            "parameters": t.get("input_schema").cloned().unwrap_or_else(|| json!({"type": "object", "properties": {}})),
                        }
                    })
                } else {
                    t
                }
            })
            .collect()
    });

    let chat_input = ChatCompletionInput {
        model: form.model,
        provider: form.provider,
        skill: None,
        messages: chat_messages,
        tools: normalized_tools,
        tool_choice: None,
        temperature: form.temperature,
        max_tokens: form.max_tokens,
        stream: form.stream,
    };

    match proxy_chat_with_format(key, chat_input, StreamFormat::Anthropic).await? {
        ProxyOutcome::Json {
            status,
            body,
            cached,
            provider,
        } => {
            let text = body["choices"][0]["message"]["content"]
                .as_str()
                .unwrap_or("")
                .to_string();
            let model = body["model"].as_str().unwrap_or("unknown").to_string();
            let input_tokens = body["usage"]["prompt_tokens"].as_i64().unwrap_or(0);
            let output_tokens = body["usage"]["completion_tokens"].as_i64().unwrap_or(0);
            let stop_reason = match body["choices"][0]["finish_reason"].as_str() {
                Some("length") => "max_tokens",
                Some("tool_calls") => "tool_use",
                _ => "end_turn",
            };
            let id = body["id"]
                .as_str()
                .map(str::to_string)
                .unwrap_or_else(|| "msg_amvgateway".to_string());

            let mut content_blocks: Vec<Value> = Vec::new();
            if !text.is_empty() {
                content_blocks.push(json!({ "type": "text", "text": text }));
            }
            if let Some(tool_calls) = body["choices"][0]["message"]["tool_calls"].as_array() {
                for tc in tool_calls {
                    let tc_id = tc["id"].as_str().unwrap_or("toolu_amv");
                    let fn_name = tc["function"]["name"].as_str().unwrap_or("");
                    let raw_args = tc["function"]["arguments"].as_str().unwrap_or("{}");
                    let parsed_input = serde_json::from_str::<Value>(raw_args).unwrap_or_else(|_| json!({}));
                    content_blocks.push(json!({
                        "type": "tool_use",
                        "id": tc_id,
                        "name": fn_name,
                        "input": parsed_input,
                    }));
                }
            }
            if content_blocks.is_empty() {
                content_blocks.push(json!({ "type": "text", "text": "" }));
            }

            Ok((
                status,
                Json(json!({
                    "id": id,
                    "type": "message",
                    "role": "assistant",
                    "model": model,
                    "content": content_blocks,
                    "stop_reason": stop_reason,
                    "usage": {
                        "input_tokens": input_tokens,
                        "output_tokens": output_tokens
                    }
                })),
            )
                .with_header("x-amv-cache", if cached { "HIT" } else { "MISS" })
                .with_header("x-amv-provider", provider)
                .into_response())
        }
        other => Ok(other.into_response()),
    }
}

#[laravel::input]
#[validate(anyone)]
pub struct OpenAiResponsesInput {
    pub model: Option<String>,
    pub provider: Option<String>,
    pub instructions: Option<String>,
    #[validate(required)]
    pub input: Value,
    pub tools: Option<Vec<Value>>,
    pub temperature: Option<f64>,
    pub max_output_tokens: Option<u32>,
    pub stream: Option<bool>,
}

pub async fn responses(input: ValidRequest<OpenAiResponsesInput>) -> laravel::Result<Response> {
    let (form, request) = input.into_parts();
    let Some(key) = authenticate_key(request.bearer_token()).await? else {
        return Ok((
            StatusCode::UNAUTHORIZED,
            Json(json!({ "error": { "message": "Invalid or inactive AMVGateway API key." } })),
        )
            .into_response());
    };

    let mut chat_messages: Vec<ChatMessage> = Vec::new();
    if let Some(instr) = form.instructions.as_deref().map(str::trim).filter(|s| !s.is_empty()) {
        chat_messages.push(ChatMessage {
            role: "system".to_string(),
            content: Some(json!(instr)),
            tool_calls: None,
            tool_call_id: None,
            name: None,
        });
    }

    match form.input {
        Value::String(text) => {
            chat_messages.push(ChatMessage {
                role: "user".to_string(),
                content: Some(json!(text)),
                tool_calls: None,
                tool_call_id: None,
                name: None,
            });
        }
        Value::Array(items) => {
            for item in items {
                let role = item
                    .get("role")
                    .and_then(|r| r.as_str())
                    .unwrap_or("user")
                    .to_string();
                let content = item.get("content").cloned();
                chat_messages.push(ChatMessage {
                    role,
                    content,
                    tool_calls: None,
                    tool_call_id: None,
                    name: None,
                });
            }
        }
        other => {
            chat_messages.push(ChatMessage {
                role: "user".to_string(),
                content: Some(json!(other.to_string())),
                tool_calls: None,
                tool_call_id: None,
                name: None,
            });
        }
    }

    let chat_input = ChatCompletionInput {
        model: form.model,
        provider: form.provider,
        skill: None,
        messages: chat_messages,
        tools: form.tools,
        tool_choice: None,
        temperature: form.temperature,
        max_tokens: form.max_output_tokens,
        stream: form.stream,
    };

    match proxy_chat_with_format(key, chat_input, StreamFormat::Responses).await? {
        ProxyOutcome::Json {
            status,
            body,
            cached,
            provider,
        } => {
            let text = body["choices"][0]["message"]["content"]
                .as_str()
                .unwrap_or("")
                .to_string();
            let model = body["model"].as_str().unwrap_or("unknown").to_string();
            let input_tokens = body["usage"]["prompt_tokens"].as_i64().unwrap_or(0);
            let output_tokens = body["usage"]["completion_tokens"].as_i64().unwrap_or(0);
            let total_tokens = body["usage"]["total_tokens"]
                .as_i64()
                .unwrap_or(input_tokens + output_tokens);
            let id = body["id"]
                .as_str()
                .map(|s| format!("resp_{s}"))
                .unwrap_or_else(|| "resp_amvgateway".to_string());

            Ok((
                status,
                Json(json!({
                    "id": id,
                    "object": "response",
                    "status": "completed",
                    "model": model,
                    "output_text": text,
                    "output": [{
                        "type": "message",
                        "role": "assistant",
                        "content": [{
                            "type": "output_text",
                            "text": text
                        }]
                    }],
                    "usage": {
                        "input_tokens": input_tokens,
                        "output_tokens": output_tokens,
                        "total_tokens": total_tokens
                    }
                })),
            )
                .with_header("x-amv-cache", if cached { "HIT" } else { "MISS" })
                .with_header("x-amv-provider", provider)
                .into_response())
        }
        other => Ok(other.into_response()),
    }
}
