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

    let gateway_keys = GatewayKey::query()
        .order_by(GatewayKey::id.desc())
        .get()
        .await?;

    let plugins = Plugin::query()
        .order_by(Plugin::id.desc())
        .get()
        .await?;

    let skills = Skill::query()
        .order_by(Skill::id.desc())
        .get()
        .await?;

    let recent_logs = RequestLog::query()
        .order_by(RequestLog::id.desc())
        .limit(50)
        .get()
        .await?;

    let total_requests = RequestLog::query().count().await?;
    let cache_hits = RequestLog::query()
        .filter(RequestLog::cached.eq(true))
        .count()
        .await?;
    let total_tokens: i64 = RequestLog::query()
        .sum(RequestLog::total_tokens)
        .await?
        .unwrap_or(0);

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
            stats => serde_json::json!({
                "totalRequests": total_requests,
                "cacheHits": cache_hits,
                "totalTokens": total_tokens,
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
    let cache_hits = RequestLog::query()
        .filter(RequestLog::cached.eq(true))
        .count()
        .await?;
    let total_tokens: i64 = RequestLog::query()
        .sum(RequestLog::total_tokens)
        .await?
        .unwrap_or(0);

    Ok(Json(serde_json::json!({
        "activeThinking": crate::actions::proxy_chat::current_thinking(),
        "recentLogs": recent_logs,
        "stats": {
            "totalRequests": total_requests,
            "cacheHits": cache_hits,
            "totalTokens": total_tokens,
        }
    })))
}
