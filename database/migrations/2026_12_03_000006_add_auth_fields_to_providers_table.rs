use laravel::db::AnyTransaction;

pub async fn migrate(tx: &mut AnyTransaction<'_>) -> laravel::Result<()> {
    tx.schema()
        .alter("providers", |table| {
            table.string("auth_type").default("api_key");
            table.text("refresh_token").nullable();
            table.string("oauth_client_id").nullable();
            table.string("oauth_client_secret").nullable();
            table.integer("token_expires_at").nullable();
            table.string("auth_status").default("configured");
        })
        .await
}
