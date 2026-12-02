use laravel::prelude::*;
use serde_json::json;

use crate::http::handlers::{chat_completions, dashboard, gateway_keys, plugins, providers, skills};

pub fn routes(route: &mut Router) {
    route.get("/version", async || Json(json!({ "laravel": laravel::VERSION })));

    route.get("/console/telemetry", dashboard::telemetry);

    route.get("/v1/models", chat_completions::models);
    route.post("/v1/chat/completions", chat_completions::store);

    route.get("/providers", providers::index);
    route.post("/providers", providers::store);
    route.post("/providers/oauth/start", providers::oauth_start);
    route.post("/providers/{provider}/test", providers::test_connection);
    route.patch("/providers/{provider}", providers::update);
    route.delete("/providers/{provider}", providers::destroy);

    route.get("/keys", gateway_keys::index);
    route.post("/keys", gateway_keys::store);
    route.delete("/keys/{key}", gateway_keys::destroy);

    route.get("/plugins", plugins::index);
    route.post("/plugins", plugins::store);
    route.patch("/plugins/{plugin}", plugins::update);
    route.delete("/plugins/{plugin}", plugins::destroy);

    route.get("/skills", skills::index);
    route.post("/skills", skills::store);
    route.patch("/skills/{skill}", skills::update);
    route.delete("/skills/{skill}", skills::destroy);
}
