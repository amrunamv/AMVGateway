use laravel::prelude::*;
use serde_json::json;

use crate::http::handlers::{chat_completions, gateway_keys, providers};

pub fn routes(route: &mut Router) {
    route.get("/version", async || Json(json!({ "laravel": laravel::VERSION })));

    route.post("/v1/chat/completions", chat_completions::store);

    route.get("/providers", providers::index);
    route.post("/providers", providers::store);
    route.patch("/providers/{provider}", providers::update);
    route.delete("/providers/{provider}", providers::destroy);

    route.get("/keys", gateway_keys::index);
    route.post("/keys", gateway_keys::store);
    route.delete("/keys/{key}", gateway_keys::destroy);
}
