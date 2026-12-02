use laravel::inertia::{self, Page, props};

use crate::models::{GatewayKey, Provider, RequestLog};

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

    Ok(inertia::render(
        "Dashboard",
        props! {
            providers,
            gatewayKeys => gateway_keys,
            recentLogs => recent_logs,
            stats => serde_json::json!({
                "totalRequests": total_requests,
                "cacheHits": cache_hits,
                "totalTokens": total_tokens,
                "activeProviders": providers.iter().filter(|p| p.is_active).count(),
            }),
        },
    ))
}
