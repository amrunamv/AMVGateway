use app::http::middleware::console_auth::expected_user_api_token;
use app::models::{GatewayKey, Provider, User};
use app::support::sha256_hex;
use laravel::model::create;
use laravel::testing::prelude::*;

#[laravel::test]
async fn tenants_cannot_see_or_modify_each_others_providers_or_keys(app: Application) {
    let pw_a = laravel::hash::make("password-a-123").await.unwrap();
    let pw_b = laravel::hash::make("password-b-123").await.unwrap();

    let user_a = create!(User {
        name: "Tenant A".to_string(),
        email: "tenant-a@example.com".to_string(),
        role: "user".to_string(),
        plan: "free".to_string(),
        password: pw_a,
    })
    .await
    .unwrap();

    let user_b = create!(User {
        name: "Tenant B".to_string(),
        email: "tenant-b@example.com".to_string(),
        role: "user".to_string(),
        plan: "byok_pro".to_string(),
        password: pw_b,
    })
    .await
    .unwrap();

    let token_a = expected_user_api_token(user_a.id);
    let token_b = expected_user_api_token(user_b.id);

    // Both tenants create a provider with the exact same slug "openai"
    app.post("/api/providers")
        .header("x-console-token", token_a.clone())
        .json(json!({
            "name": "OpenAI Tenant A",
            "slug": "openai",
            "base_url": "https://api.openai.com/v1",
            "api_key": "sk-tenant-a-secret",
            "default_model": "gpt-4o-mini-a"
        }))
        .await
        .assert_status(201);

    let res_b = app
        .post("/api/providers")
        .header("x-console-token", token_b.clone())
        .json(json!({
            "name": "OpenAI Tenant B",
            "slug": "openai",
            "base_url": "https://api.openai.com/v1",
            "api_key": "sk-tenant-b-secret",
            "default_model": "gpt-4o-mini-b"
        }))
        .await;
    res_b.assert_status(201);
    let provider_b_id = res_b.json()["id"].as_i64().unwrap();

    // Tenant A only sees Tenant A's provider
    let list_a = app
        .get("/api/providers")
        .header("x-console-token", token_a.clone())
        .await;
    list_a.assert_status(200);
    let arr_a = list_a.json();
    assert_eq!(arr_a.as_array().unwrap().len(), 1);
    assert_eq!(arr_a[0]["name"], "OpenAI Tenant A");

    // Tenant A cannot modify or delete Tenant B's provider
    app.patch(format!("/api/providers/{provider_b_id}"))
        .header("x-console-token", token_a.clone())
        .json(json!({ "is_active": false }))
        .await
        .assert_status(404);

    app.delete(format!("/api/providers/{provider_b_id}"))
        .header("x-console-token", token_a.clone())
        .await
        .assert_status(404);

    // Tenant A cannot access admin user listing
    app.get("/api/admin/users")
        .header("x-console-token", token_a)
        .await
        .assert_status(403);

    // Gateway API key for Tenant A only sees Tenant A's models on /api/v1/models
    let raw_key_a = "amv_tenant_a_key_1234567890";
    create!(GatewayKey {
        user_id: user_a.id,
        name: "Key A".to_string(),
        key_prefix: "amv_tenant_a".to_string(),
        key_hash: sha256_hex(raw_key_a),
        daily_token_limit: 10_000,
        is_active: true,
    })
    .await
    .unwrap();

    let models_a = app
        .get("/api/v1/models")
        .header("authorization", format!("Bearer {raw_key_a}"))
        .await;
    models_a.assert_status(200);
    let model_ids: Vec<String> = models_a.json()["data"]
        .as_array()
        .unwrap()
        .iter()
        .filter_map(|m| m["id"].as_str().map(ToString::to_string))
        .collect();
    assert!(model_ids.iter().any(|id| id == "gpt-4o-mini-a"));
    assert!(!model_ids.iter().any(|id| id == "gpt-4o-mini-b"));

    // Confirm Provider table still has both isolated rows
    let total = Provider::query().count().await.unwrap();
    assert_eq!(total, 2);
}
