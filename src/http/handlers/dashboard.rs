use laravel::http::{IntoResponse, StatusCode};
use laravel::inertia::{self, Page, props};
use laravel::model::create;
use laravel::prelude::*;

use crate::http::middleware::console_auth::{
    ConsoleActor, console_token_for_actor, resolve_api_actor, resolve_web_actor,
};
use crate::models::{CliRun, GatewayKey, Plugin, Provider, RequestLog, Skill, User};

fn cli_run_to_json(r: &CliRun) -> serde_json::Value {
    let files: serde_json::Value = serde_json::from_str(&r.files_modified_json).unwrap_or_else(|_| serde_json::json!([]));
    serde_json::json!({
        "id": r.id,
        "userId": r.user_id,
        "runId": r.run_id,
        "model": r.model,
        "provider": r.provider,
        "mode": r.mode,
        "ok": r.ok,
        "turns": r.turns,
        "tokens": r.tokens,
        "durationMs": r.duration_ms,
        "stoppedReason": r.stopped_reason,
        "toolCallsCount": r.tool_calls_count,
        "filesModified": files,
        "createdAt": r.created_at,
    })
}

pub async fn store_cli_run(request: Request) -> laravel::Result<Response> {
    let uid = resolve_api_actor(&request).map(|a| a.user_id).unwrap_or(0);
    let body = request.json::<serde_json::Value>().unwrap_or_else(|_| serde_json::json!({}));
    let files_json = body
        .get("files_modified")
        .map(|v| serde_json::to_string(v).unwrap_or_else(|_| "[]".to_string()))
        .unwrap_or_else(|| "[]".to_string());

    let run = create!(CliRun {
        user_id: uid,
        run_id: body.get("run_id").and_then(|v| v.as_str()).unwrap_or("cli").to_string(),
        model: body.get("model").and_then(|v| v.as_str()).unwrap_or("auto").to_string(),
        provider: body.get("provider").and_then(|v| v.as_str()).unwrap_or("auto").to_string(),
        mode: body.get("mode").and_then(|v| v.as_str()).unwrap_or("agent").to_string(),
        ok: body.get("ok").and_then(|v| v.as_bool()).unwrap_or(true),
        turns: body.get("turns").and_then(|v| v.as_i64()).unwrap_or(0),
        tokens: body.get("tokens").and_then(|v| v.as_i64()).unwrap_or(0),
        duration_ms: body.get("duration_ms").and_then(|v| v.as_i64()).unwrap_or(0),
        stopped_reason: body.get("stopped_reason").and_then(|v| v.as_str()).unwrap_or("completed").to_string(),
        tool_calls_count: body.get("tool_calls_count").and_then(|v| v.as_i64()).unwrap_or(0),
        files_modified_json: files_json,
    })
    .await?;

    Ok((StatusCode::CREATED, Json(serde_json::json!({ "ok": true, "run": cli_run_to_json(&run) }))).into_response())
}

pub async fn index(request: Request) -> laravel::Result<Page> {
    let actor = resolve_web_actor(&request).unwrap_or(ConsoleActor {
        user_id: 0,
        is_admin: true,
    });
    let uid = actor.user_id;

    let providers = Provider::query()
        .filter(Provider::user_id.eq(uid))
        .order_by(Provider::priority.asc())
        .order_by(Provider::id.asc())
        .get()
        .await?;

    let gateway_keys = GatewayKey::query()
        .filter(GatewayKey::user_id.eq(uid))
        .order_by(GatewayKey::id.desc())
        .get()
        .await?;

    let plugins = Plugin::query()
        .filter(Plugin::user_id.eq(uid))
        .order_by(Plugin::id.desc())
        .get()
        .await?;

    let skills = Skill::query()
        .filter(Skill::user_id.eq(uid))
        .order_by(Skill::id.desc())
        .get()
        .await?;

    let recent_logs = RequestLog::query()
        .filter(RequestLog::user_id.eq(uid))
        .order_by(RequestLog::id.desc())
        .limit(50)
        .get()
        .await?;

    let total_requests = RequestLog::query()
        .filter(RequestLog::user_id.eq(uid))
        .count()
        .await?;
    let cache_hits = RequestLog::query()
        .filter(RequestLog::user_id.eq(uid))
        .filter(RequestLog::cached.eq(true))
        .count()
        .await?;
    let total_tokens: i64 = RequestLog::query()
        .filter(RequestLog::user_id.eq(uid))
        .sum(RequestLog::total_tokens)
        .await?
        .unwrap_or(0);
    let total_cost_micros: i64 = RequestLog::query()
        .filter(RequestLog::user_id.eq(uid))
        .sum(RequestLog::cost_usd_micros)
        .await?
        .unwrap_or(0);
    let total_cost_usd = (total_cost_micros as f64) / 1_000_000.0;

    let provider_slugs: Vec<String> = providers.iter().map(|p| p.slug.clone()).collect();
    let provider_health = crate::actions::proxy_chat::provider_health_snapshot(&provider_slugs);
    let mut provider_key_counts = serde_json::Map::new();
    for p in &providers {
        let cnt = crate::actions::proxy_chat::parse_provider_api_keys(p.api_key.as_deref()).len();
        provider_key_counts.insert(p.id.to_string(), serde_json::json!(cnt));
    }

    let console_token = console_token_for_actor(actor);
    let current_user = if uid > 0 {
        User::find(uid).await?.map(|u| {
            serde_json::json!({
                "id": u.id,
                "name": u.name,
                "email": u.email,
                "avatarUrl": u.avatar_url,
                "role": u.role,
                "plan": u.plan,
                "planExpiresAt": u.plan_expires_at,
                "isAdmin": actor.is_admin,
            })
        })
    } else {
        Some(serde_json::json!({
            "id": 0,
            "name": "System Admin",
            "email": "admin@ai.amvsd.id",
            "avatarUrl": serde_json::Value::Null,
            "role": "admin",
            "plan": "byok_pro",
            "planExpiresAt": serde_json::Value::Null,
            "isAdmin": true,
        }))
    };

    let cli_runs: Vec<serde_json::Value> = CliRun::query()
        .filter(CliRun::user_id.eq(uid))
        .order_by(CliRun::id.desc())
        .limit(20)
        .get()
        .await?
        .iter()
        .map(cli_run_to_json)
        .collect();

    Ok(inertia::render(
        "Dashboard",
        props! {
            providers,
            gatewayKeys => gateway_keys,
            plugins,
            skills,
            recentLogs => recent_logs,
            cliRuns => cli_runs,
            consoleToken => console_token,
            currentUser => current_user,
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

pub async fn telemetry(request: Request) -> laravel::Result<Json<serde_json::Value>> {
    let uid = resolve_api_actor(&request).map(|a| a.user_id).unwrap_or(0);
    let recent_logs = RequestLog::query()
        .filter(RequestLog::user_id.eq(uid))
        .order_by(RequestLog::id.desc())
        .limit(20)
        .get()
        .await?;

    let total_requests = RequestLog::query()
        .filter(RequestLog::user_id.eq(uid))
        .count()
        .await?;
    let cache_hits = RequestLog::query()
        .filter(RequestLog::user_id.eq(uid))
        .filter(RequestLog::cached.eq(true))
        .count()
        .await?;
    let total_tokens: i64 = RequestLog::query()
        .filter(RequestLog::user_id.eq(uid))
        .sum(RequestLog::total_tokens)
        .await?
        .unwrap_or(0);
    let total_cost_micros: i64 = RequestLog::query()
        .filter(RequestLog::user_id.eq(uid))
        .sum(RequestLog::cost_usd_micros)
        .await?
        .unwrap_or(0);
    let total_cost_usd = (total_cost_micros as f64) / 1_000_000.0;

    let cli_runs: Vec<serde_json::Value> = CliRun::query()
        .filter(CliRun::user_id.eq(uid))
        .order_by(CliRun::id.desc())
        .limit(20)
        .get()
        .await?
        .iter()
        .map(cli_run_to_json)
        .collect();

    Ok(Json(serde_json::json!({
        "activeThinking": crate::actions::proxy_chat::current_thinking(),
        "recentLogs": recent_logs,
        "cliRuns": cli_runs,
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
