use laravel::http::{IntoResponse, StatusCode};
use laravel::inertia::{self, Page, props};
use laravel::prelude::*;

use crate::http::middleware::console_auth::{configured_password, expected_api_token};
use crate::models::{GatewayKey, Plugin, Provider, RequestLog, Skill};

pub async fn index() -> laravel::Result<Page> {
    let providers = Provider::query()
        .order_by(Provider::priority.asc())
        .order_by(Provider::id.asc())
        .get()
        .await?;

    let gateway_keys = GatewayKey::query().order_by(GatewayKey::id.desc()).get().await?;

    let plugins = Plugin::query().order_by(Plugin::id.desc()).get().await?;

    let skills = Skill::query().order_by(Skill::id.desc()).get().await?;

    let recent_logs = RequestLog::query()
        .order_by(RequestLog::id.desc())
        .limit(50)
        .get()
        .await?;

    let total_requests = RequestLog::query().count().await?;
    let cache_hits = RequestLog::query().filter(RequestLog::cached.eq(true)).count().await?;
    let total_tokens: i64 = RequestLog::query().sum(RequestLog::total_tokens).await?.unwrap_or(0);
    let total_cost_micros: i64 = RequestLog::query().sum(RequestLog::cost_usd_micros).await?.unwrap_or(0);
    let total_cost_usd = (total_cost_micros as f64) / 1_000_000.0;

    let provider_slugs: Vec<String> = providers.iter().map(|p| p.slug.clone()).collect();
    let provider_health = crate::actions::proxy_chat::provider_health_snapshot(&provider_slugs);
    let mut provider_key_counts = serde_json::Map::new();
    for p in &providers {
        let cnt = crate::actions::proxy_chat::parse_provider_api_keys(p.api_key.as_deref()).len();
        provider_key_counts.insert(p.id.to_string(), serde_json::json!(cnt));
    }

    let console_token = configured_password()
        .map(|pw| expected_api_token(&pw))
        .unwrap_or_default();

    Ok(inertia::render(
        "Dashboard",
        props! {
            providers,
            gatewayKeys => gateway_keys,
            plugins,
            skills,
            recentLogs => recent_logs,
            consoleToken => console_token,
            providerHealth => provider_health,
            providerKeyCounts => serde_json::Value::Object(provider_key_counts),
            stats => serde_json::json!({
                "totalRequests": total_requests,
                "cacheHits": cache_hits,
                "totalTokens": total_tokens,
                "totalCostUsd": total_cost_usd,
                "activeProviders": providers.iter().filter(|p| p.is_active).count(),
                "activePlugins": plugins.iter().filter(|p| p.is_active).count(),
                "activeSkills": skills.iter().filter(|s| s.is_active).count(),
            }),
        },
    ))
}

pub async fn telemetry() -> laravel::Result<Json<serde_json::Value>> {
    let recent_logs = RequestLog::query()
        .order_by(RequestLog::id.desc())
        .limit(20)
        .get()
        .await?;

    let total_requests = RequestLog::query().count().await?;
    let cache_hits = RequestLog::query().filter(RequestLog::cached.eq(true)).count().await?;
    let total_tokens: i64 = RequestLog::query().sum(RequestLog::total_tokens).await?.unwrap_or(0);
    let total_cost_micros: i64 = RequestLog::query().sum(RequestLog::cost_usd_micros).await?.unwrap_or(0);
    let total_cost_usd = (total_cost_micros as f64) / 1_000_000.0;

    Ok(Json(serde_json::json!({
        "activeThinking": crate::actions::proxy_chat::current_thinking(),
        "recentLogs": recent_logs,
        "stats": {
            "totalRequests": total_requests,
            "cacheHits": cache_hits,
            "totalTokens": total_tokens,
            "totalCostUsd": total_cost_usd,
        }
    })))
}

pub async fn metrics() -> laravel::Result<Response> {
    let total_requests = RequestLog::query().count().await?;
    let cache_hits = RequestLog::query().filter(RequestLog::cached.eq(true)).count().await?;
    let total_tokens: i64 = RequestLog::query().sum(RequestLog::total_tokens).await?.unwrap_or(0);
    let total_cost_micros: i64 = RequestLog::query().sum(RequestLog::cost_usd_micros).await?.unwrap_or(0);
    let total_cost_usd = (total_cost_micros as f64) / 1_000_000.0;
    let open_circuits = crate::actions::proxy_chat::open_circuits_count();

    let body = format!(
        "# HELP amv_requests_total Total gateway requests\n\
# TYPE amv_requests_total counter\n\
amv_requests_total {total_requests}\n\
# HELP amv_cache_hits_total Total cached gateway responses\n\
# TYPE amv_cache_hits_total counter\n\
amv_cache_hits_total {cache_hits}\n\
# HELP amv_tokens_total Total tokens processed\n\
# TYPE amv_tokens_total counter\n\
amv_tokens_total {total_tokens}\n\
# HELP amv_cost_usd_total Estimated total upstream cost in USD\n\
# TYPE amv_cost_usd_total counter\n\
amv_cost_usd_total {total_cost_usd:.6}\n\
# HELP amv_providers_open_circuits Currently open provider circuit breakers\n\
# TYPE amv_providers_open_circuits gauge\n\
amv_providers_open_circuits {open_circuits}\n"
    );

    Ok((StatusCode::OK, body)
        .with_header("content-type", "text/plain; version=0.0.4; charset=utf-8")
        .into_response())
}
