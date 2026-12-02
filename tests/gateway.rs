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
    let plain_token = key_res.json()["plain_token"]
        .as_str()
        .unwrap()
        .to_string();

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
    let http = client::fake()
        .with("primary.example.test/*", 503)
        .with(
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
