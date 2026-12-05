use laravel::prelude::*;
use serde_json::json;

use crate::http::handlers::{auth, chat_completions, dashboard, gateway_keys, plugins, providers, skills};

pub fn routes(route: &mut Router) {
    route.get("/version", async || Json(json!({ "laravel": laravel::VERSION })));
    route.get("/metrics", dashboard::metrics);

    route.get("/console/telemetry", dashboard::telemetry);

    route.get("/v1/models", chat_completions::models);
    route.post("/v1/chat/completions", chat_completions::store);
    route.post("/v1/responses", chat_completions::responses);
    route.post("/v1/messages", chat_completions::messages);
    route.post("/v1/embeddings", chat_completions::embeddings);
    route.get("/v1/usage", gateway_keys::usage);
    route.get("/v1/skills", skills::v1_index);
    route.get("/v1/plugins", plugins::v1_index);
    route.post("/v1/cli/runs", dashboard::store_cli_run);

    route.get("/providers", providers::index);
    route.post("/providers", providers::store);
    route.post("/providers/oauth/start", providers::oauth_start);
    route.post("/providers/oauth/exchange", providers::oauth_exchange);
    route.post("/providers/{provider}/test", providers::test_connection);
    route.post("/providers/{provider}/sync-models", providers::sync_models_endpoint);
    route.patch("/providers/{provider}", providers::update);
    route.delete("/providers/{provider}", providers::destroy);

    route.get("/keys", gateway_keys::index);
    route.post("/keys", gateway_keys::store);
    route.patch("/keys/{gateway_key}", gateway_keys::update);
    route.delete("/keys/{gateway_key}", gateway_keys::destroy);

    route.get("/plugins", plugins::index);
    route.post("/plugins", plugins::store);
    route.patch("/plugins/{plugin}", plugins::update);
    route.delete("/plugins/{plugin}", plugins::destroy);

    route.get("/skills", skills::index);
    route.post("/skills", skills::store);
    route.patch("/skills/{skill}", skills::update);
    route.delete("/skills/{skill}", skills::destroy);

    route.get("/admin/users", auth::admin_list_users);
    route.post("/admin/users/{user}/plan", auth::admin_update_user_plan);
}
