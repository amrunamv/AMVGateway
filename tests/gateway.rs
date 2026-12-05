use app::models::{GatewayKey, Provider, RequestLog};
use app::support::sha256_hex;
use laravel::http::client;
use laravel::model::create;
use laravel::testing::prelude::*;

#[laravel::test]
async fn chat_completions_rejects_invalid_bearer_token(app: Application) {
    app.post("/api/v1/chat/completions")
        .json(json!({
            "messages": [{ "role": "user", "content": "Halo" }]
        }))
        .await
        .assert_status(401);
}

#[laravel::test]
async fn chat_completions_enforces_daily_token_quota(app: Application) {
    let raw_token = "amv_quota_exhausted_key_123456";
    create!(GatewayKey {
        name: "Quota Exhausted".to_string(),
        key_prefix: "amv_quota_ex".to_string(),
        key_hash: sha256_hex(raw_token),
        daily_token_limit: 500,
        tokens_used_today: 500,
        is_active: true,
    })
    .await
    .unwrap();

    app.post("/api/v1/chat/completions")
        .header("authorization", format!("Bearer {raw_token}"))
        .json(json!({
            "messages": [{ "role": "user", "content": "Halo" }]
        }))
        .await
        .assert_status(429);
}

#[laravel::test]
async fn chat_completions_proxies_caches_and_logs_tokens(app: Application) {
    let http = client::fake().with(
        "primary.example.test/v1/chat/completions",
        json!({
            "id": "chatcmpl-1",
            "model": "gpt-4o-mini",
            "choices": [{
                "index": 0,
                "message": { "role": "assistant", "content": "Halo dari AMVGateway!" }
            }],
            "usage": {
                "prompt_tokens": 10,
                "completion_tokens": 15,
                "total_tokens": 25
            }
        }),
    );

    app.post("/api/providers")
        .json(json!({
            "name": "Primary AI",
            "slug": "primary",
            "base_url": "https://primary.example.test/v1",
            "api_key": "sk-primary",
            "default_model": "gpt-4o-mini",
            "priority": 10,
            "is_active": true
        }))
        .await
        .assert_created();

    let key_res = app
        .post("/api/keys")
        .json(json!({
            "name": "Test App",
            "daily_token_limit": 10000
        }))
        .await;
    key_res.assert_created();
    let plain_token = key_res.json()["plain_token"].as_str().unwrap().to_string();

    let payload = json!({
        "messages": [{ "role": "user", "content": "Tes caching" }]
    });

    app.post("/api/v1/chat/completions")
        .header("authorization", format!("Bearer {plain_token}"))
        .json(payload.clone())
        .await
        .assert_ok()
        .assert_header("x-amv-cache", "MISS")
        .assert_header("x-amv-provider", "primary");

    app.post("/api/v1/chat/completions")
        .header("authorization", format!("Bearer {plain_token}"))
        .json(payload)
        .await
        .assert_ok()
        .assert_header("x-amv-cache", "HIT")
        .assert_header("x-amv-provider", "cache");

    http.assert_sent_count(1);

    let key = GatewayKey::query().first().await.unwrap().unwrap();
    assert_eq!(key.tokens_used_today, 25);

    let log_count = RequestLog::query().count().await.unwrap();
    assert_eq!(log_count, 2);
}

#[laravel::test]
async fn chat_completions_falls_back_to_secondary_provider(app: Application) {
    let http = client::fake().with("primary.example.test/*", 503).with(
        "backup.example.test/*",
        json!({
            "id": "chatcmpl-fallback",
            "model": "llama-3.3-70b",
            "choices": [{
                "index": 0,
                "message": { "role": "assistant", "content": "Fallback sukses!" }
            }],
            "usage": { "prompt_tokens": 5, "completion_tokens": 7, "total_tokens": 12 }
        }),
    );

    create!(Provider {
        name: "Primary Down".to_string(),
        slug: "primary-down".to_string(),
        base_url: "https://primary.example.test/v1".to_string(),
        api_key: Some("sk-1".to_string()),
        default_model: "gpt-4o-mini".to_string(),
        priority: 10,
        is_active: true,
    })
    .await
    .unwrap();

    create!(Provider {
        name: "Backup Healthy".to_string(),
        slug: "backup-ok".to_string(),
        base_url: "https://backup.example.test/v1".to_string(),
        api_key: Some("sk-2".to_string()),
        default_model: "llama-3.3-70b".to_string(),
        priority: 20,
        is_active: true,
    })
    .await
    .unwrap();

    let raw_token = "amv_fallback_test_key_123456";
    create!(GatewayKey {
        name: "Fallback Client".to_string(),
        key_prefix: "amv_fallback".to_string(),
        key_hash: sha256_hex(raw_token),
        daily_token_limit: 5000,
        tokens_used_today: 0,
        is_active: true,
    })
    .await
    .unwrap();

    app.post("/api/v1/chat/completions")
        .header("authorization", format!("Bearer {raw_token}"))
        .json(json!({
            "messages": [{ "role": "user", "content": "Coba fallback" }]
        }))
        .await
        .assert_ok()
        .assert_header("x-amv-provider", "backup-ok");
    http.assert_sent_count(2);
}

#[laravel::test]
async fn gateway_key_rbac_and_usage_endpoint(app: Application) {
    create!(Provider {
        name: "Primary".to_string(),
        slug: "openai".to_string(),
        base_url: "https://openai.example.test/v1".to_string(),
        api_key: Some("sk-1".to_string()),
        default_model: "gpt-4o-mini".to_string(),
        priority: 10,
        is_active: true,
    })
    .await
    .unwrap();

    let raw_token = "amv_rbac_test_key_123456";
    create!(GatewayKey {
        name: "Restricted App".to_string(),
        key_prefix: "amv_rbac_tes".to_string(),
        key_hash: sha256_hex(raw_token),
        daily_token_limit: 5000,
        tokens_used_today: 1200,
        rpm_limit: 30,
        allowed_providers: Some("openai".to_string()),
        allowed_models: Some("gpt-4o-*".to_string()),
        is_active: true,
    })
    .await
    .unwrap();

    app.get("/api/v1/usage")
        .header("authorization", format!("Bearer {raw_token}"))
        .await
        .assert_ok()
        .assert_json_path("remaining_tokens", 3800);

    app.get("/api/v1/skills")
        .header("authorization", format!("Bearer {raw_token}"))
        .await
        .assert_ok();

    app.get("/api/v1/plugins")
        .header("authorization", format!("Bearer {raw_token}"))
        .await
        .assert_ok();

    app.post("/api/v1/chat/completions")
        .header("authorization", format!("Bearer {raw_token}"))
        .json(json!({
            "model": "claude-3-5-sonnet",
            "messages": [{ "role": "user", "content": "Test" }]
        }))
        .await
        .assert_status(403);
}

#[laravel::test]
async fn anthropic_messages_endpoint_proxies_and_translates(app: Application) {
    let http = client::fake().with(
        "openai.example.test/v1/chat/completions",
        json!({
            "id": "chatcmpl-anth-1",
            "model": "gpt-4o-mini",
            "choices": [{
                "index": 0,
                "finish_reason": "stop",
                "message": { "role": "assistant", "content": "Halo Anthropic!" }
            }],
            "usage": {
                "prompt_tokens": 8,
                "completion_tokens": 4,
                "total_tokens": 12
            }
        }),
    );

    create!(Provider {
        name: "OpenAI".to_string(),
        slug: "openai".to_string(),
        base_url: "https://openai.example.test/v1".to_string(),
        api_key: Some("sk-1".to_string()),
        default_model: "gpt-4o-mini".to_string(),
        priority: 10,
        is_active: true,
    })
    .await
    .unwrap();

    let raw_token = "amv_anth_test_key_123456";
    create!(GatewayKey {
        name: "Claude Client".to_string(),
        key_prefix: "amv_anth_tes".to_string(),
        key_hash: sha256_hex(raw_token),
        daily_token_limit: 5000,
        tokens_used_today: 0,
        is_active: true,
    })
    .await
    .unwrap();

    app.post("/api/v1/messages")
        .header("x-api-key", raw_token)
        .json(json!({
            "model": "gpt-4o-mini",
            "system": "Be concise",
            "messages": [{ "role": "user", "content": "Hi" }],
            "max_tokens": 128
        }))
        .await
        .assert_ok()
        .assert_json_path("type", "message")
        .assert_json_path("content.0.text", "Halo Anthropic!");
    http.assert_sent_count(1);
}

#[laravel::test]
async fn openai_responses_endpoint_proxies_and_translates(app: Application) {
    let http = client::fake().with(
        "openai.example.test/v1/chat/completions",
        json!({
            "id": "chatcmpl-resp-1",
            "model": "gpt-4o-mini",
            "choices": [{
                "index": 0,
                "finish_reason": "stop",
                "message": { "role": "assistant", "content": "Halo Responses API!" }
            }],
            "usage": {
                "prompt_tokens": 5,
                "completion_tokens": 6,
                "total_tokens": 11
            }
        }),
    );

    create!(Provider {
        name: "OpenAI".to_string(),
        slug: "openai".to_string(),
        base_url: "https://openai.example.test/v1".to_string(),
        api_key: Some("sk-1".to_string()),
        default_model: "gpt-4o-mini".to_string(),
        priority: 10,
        is_active: true,
    })
    .await
    .unwrap();

    let raw_token = "amv_resp_test_key_123456";
    create!(GatewayKey {
        name: "Responses Client".to_string(),
        key_prefix: "amv_resp_tes".to_string(),
        key_hash: sha256_hex(raw_token),
        daily_token_limit: 5000,
        tokens_used_today: 0,
        is_active: true,
    })
    .await
    .unwrap();

    app.post("/api/v1/responses")
        .header("authorization", format!("Bearer {raw_token}"))
        .json(json!({
            "model": "gpt-4o-mini",
            "instructions": "Be brief",
            "input": "Halo"
        }))
        .await
        .assert_ok()
        .assert_json_path("object", "response")
        .assert_json_path("output_text", "Halo Responses API!");
    http.assert_sent_count(1);
}

#[laravel::test]
async fn provider_supports_multiple_api_keys_rotation(app: Application) {
    let parsed = app::actions::proxy_chat::parse_provider_api_keys(Some("sk-one\nsk-two, sk-three\n"));
    assert_eq!(parsed, vec!["sk-one", "sk-two", "sk-three"]);

    let http = client::fake().with(
        "multi.example.test/v1/chat/completions",
        json!({
            "id": "chatcmpl-multi-1",
            "model": "gpt-4o-mini",
            "choices": [{
                "index": 0,
                "finish_reason": "stop",
                "message": { "role": "assistant", "content": "Rotated OK!" }
            }],
            "usage": { "prompt_tokens": 3, "completion_tokens": 2, "total_tokens": 5 }
        }),
    );

    create!(Provider {
        name: "MultiKey".to_string(),
        slug: "multikey".to_string(),
        base_url: "https://multi.example.test/v1".to_string(),
        api_key: Some("sk-first\nsk-second".to_string()),
        default_model: "gpt-4o-mini".to_string(),
        priority: 10,
        is_active: true,
    })
    .await
    .unwrap();

    let raw_token = "amv_multikey_test_123456";
    create!(GatewayKey {
        name: "MultiKey Client".to_string(),
        key_prefix: "amv_multikey".to_string(),
        key_hash: sha256_hex(raw_token),
        daily_token_limit: 5000,
        tokens_used_today: 0,
        is_active: true,
    })
    .await
    .unwrap();

    app.post("/api/v1/chat/completions")
        .header("authorization", format!("Bearer {raw_token}"))
        .json(json!({
            "messages": [{ "role": "user", "content": "Hello" }]
        }))
        .await
        .assert_ok()
        .assert_header("x-amv-provider", "multikey");
    http.assert_sent_count(1);
}

#[laravel::test]
async fn model_router_combo_chains_route_in_order(app: Application) {
    let http = client::fake().with(
        "combo-b.example.test/v1/chat/completions",
        json!({
            "id": "chatcmpl-combo-1",
            "model": "gpt-4o",
            "choices": [{
                "index": 0,
                "finish_reason": "stop",
                "message": { "role": "assistant", "content": "Combo routed!" }
            }],
            "usage": { "prompt_tokens": 4, "completion_tokens": 2, "total_tokens": 6 }
        }),
    );

    create!(Provider {
        name: "Combo A".to_string(),
        slug: "combo-a".to_string(),
        base_url: "https://combo-a.example.test/v1".to_string(),
        api_key: Some("sk-a".to_string()),
        default_model: "model-a".to_string(),
        priority: 10,
        is_active: true,
    })
    .await
    .unwrap();

    create!(Provider {
        name: "Combo B".to_string(),
        slug: "combo-b".to_string(),
        base_url: "https://combo-b.example.test/v1".to_string(),
        api_key: Some("sk-b".to_string()),
        default_model: "model-b".to_string(),
        priority: 50,
        is_active: true,
    })
    .await
    .unwrap();

    create!(app::models::Plugin {
        name: "Model Router".to_string(),
        slug: "model-router".to_string(),
        version: "1.0.0".to_string(),
        source: "catalog".to_string(),
        hook: "pre_request".to_string(),
        description: "Combo router".to_string(),
        config_json: json!({
            "combos": {
                "combo:coding": ["combo-b:gpt-4o", "combo-a:model-a"]
            }
        })
        .to_string(),
        is_active: true,
    })
    .await
    .unwrap();

    let raw_token = "amv_combo_test_key_123456";
    create!(GatewayKey {
        name: "Combo Client".to_string(),
        key_prefix: "amv_combo_te".to_string(),
        key_hash: sha256_hex(raw_token),
        daily_token_limit: 5000,
        tokens_used_today: 0,
        is_active: true,
    })
    .await
    .unwrap();

    app.post("/api/v1/chat/completions")
        .header("authorization", format!("Bearer {raw_token}"))
        .json(json!({
            "model": "combo:coding",
            "messages": [{ "role": "user", "content": "Route combo" }]
        }))
        .await
        .assert_ok()
        .assert_header("x-amv-provider", "combo-b");
    http.assert_sent_count(1);
}

#[laravel::test]
async fn openrouter_pkce_oauth_start_generates_authorize_url(app: Application) {
    let res = app
        .post("/api/providers/oauth/start")
        .json(json!({ "preset": "openrouter" }))
        .await;
    res.assert_ok();
    let body: serde_json::Value = res.json();
    let auth_url = body["authorize_url"].as_str().unwrap_or("");
    assert!(auth_url.starts_with("https://openrouter.ai/auth?callback_url="));
    assert!(auth_url.contains("code_challenge_method=S256"));
}

#[laravel::test]
async fn gateway_key_zero_daily_limit_is_unlimited(app: Application) {
    let created = app
        .post("/api/keys")
        .json(json!({
            "name": "Unlimited Key",
            "daily_token_limit": 0,
            "rpm_limit": 0
        }))
        .await;
    created.assert_status(201);
    let created_json: serde_json::Value = created.json();
    let plain_token = created_json["plain_token"].as_str().unwrap().to_string();
    let key_id = created_json["key"]["id"].as_i64().unwrap();
    assert_eq!(created_json["key"]["daily_token_limit"], 0);

    let key = GatewayKey::find(key_id).await.unwrap().unwrap();
    assert!(key.has_quota_remaining());

    let usage = app
        .get("/api/v1/usage")
        .header("authorization", format!("Bearer {plain_token}"))
        .await;
    usage.assert_ok();
    let usage_json: serde_json::Value = usage.json();
    assert_eq!(usage_json["daily_token_limit"], 0);
    assert_eq!(usage_json["is_unlimited"], true);
    assert!(usage_json["remaining_tokens"].is_null());
}

#[laravel::test]
async fn consumer_oauth_presets_and_rtk_token_saver_work(app: Application) {
    let codex = app
        .post("/api/providers/oauth/start")
        .json(json!({ "preset": "codex" }))
        .await;
    codex.assert_ok();
    let codex_json: serde_json::Value = codex.json();
    assert_eq!(codex_json["mode"], "pkce_paste");
    assert!(codex_json["authorize_url"]
        .as_str()
        .unwrap_or("")
        .starts_with("https://auth.openai.com/oauth/authorize?"));

    let claude = app
        .post("/api/providers/oauth/start")
        .json(json!({ "preset": "claude" }))
        .await;
    claude.assert_ok();
    let claude_json: serde_json::Value = claude.json();
    assert!(claude_json["authorize_url"]
        .as_str()
        .unwrap_or("")
        .starts_with("https://claude.ai/oauth/authorize?"));

    // Test RTK Token Saver plugin compressing oversized unified diff before forwarding
    let http = client::fake().with(
        "rtk.example.test/v1/chat/completions",
        json!({
            "id": "chatcmpl-rtk",
            "model": "gpt-4o-mini",
            "choices": [{ "index": 0, "message": { "role": "assistant", "content": "ok" }, "finish_reason": "stop" }],
            "usage": { "prompt_tokens": 20, "completion_tokens": 5, "total_tokens": 25 }
        }),
    );

    create!(Provider {
        name: "RTK Upstream".to_string(),
        slug: "rtk-upstream".to_string(),
        base_url: "https://rtk.example.test/v1".to_string(),
        api_key: Some("sk-rtk".to_string()),
        default_model: "gpt-4o-mini".to_string(),
        priority: 1,
        is_active: true,
        auth_type: "api_key".to_string(),
        auth_status: "configured".to_string(),
    })
    .await
    .unwrap();

    create!(app::models::Plugin {
        name: "RTK Token Saver".to_string(),
        slug: "rtk-token-saver".to_string(),
        version: "1.0.0".to_string(),
        source: "catalog".to_string(),
        hook: "pre_request".to_string(),
        description: "RTK Token Saver".to_string(),
        config_json: json!({ "max_lines": 40, "min_chars": 400 }).to_string(),
        is_active: true,
    })
    .await
    .unwrap();

    let raw_token = "amv_rtk_test_key_123456";
    create!(GatewayKey {
        name: "RTK Client".to_string(),
        key_prefix: "amv_rtk_test".to_string(),
        key_hash: sha256_hex(raw_token),
        daily_token_limit: 0,
        tokens_used_today: 0,
        is_active: true,
    })
    .await
    .unwrap();

    let mut big_diff = String::from("diff --git a/src/main.rs b/src/main.rs\n@@ -1,200 +1,200 @@\n");
    for i in 0..160 {
        big_diff.push_str(&format!(" unchanged context line number {i} with padding text\n"));
    }
    big_diff.push_str("+added important line\n");

    app.post("/api/v1/chat/completions")
        .header("authorization", format!("Bearer {raw_token}"))
        .json(json!({
            "model": "gpt-4o-mini",
            "messages": [{ "role": "user", "content": big_diff }]
        }))
        .await
        .assert_ok();

    http.assert_sent_count(1);
    http.assert_sent(|req| {
        let body = String::from_utf8_lossy(req.body());
        body.contains("+added important line")
            && !body.contains("unchanged context line number 150")
    });
}

#[laravel::test]
async fn cli_runs_persist_and_appear_in_telemetry(app: Application) {
    let created = app
        .post("/api/v1/cli/runs")
        .json(json!({
            "run_id": "eval-smoke-1",
            "model": "gemini-2.5-flash",
            "provider": "gemini",
            "mode": "agent",
            "ok": true,
            "turns": 3,
            "tokens": 420,
            "duration_ms": 850,
            "stopped_reason": "completed",
            "tool_calls_count": 2,
            "files_modified": ["src/main.rs"]
        }))
        .await;
    created.assert_status(201);

    let tel = app.get("/api/console/telemetry").await;
    tel.assert_ok();
    let tel_json: serde_json::Value = tel.json();
    let runs = tel_json["cliRuns"].as_array().expect("cliRuns array");
    assert_eq!(runs.len(), 1);
    assert_eq!(runs[0]["runId"], "eval-smoke-1");
    assert_eq!(runs[0]["turns"], 3);
    assert_eq!(runs[0]["tokens"], 420);
}
