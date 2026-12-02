use laravel::db::AnyTransaction;

pub async fn migrate(tx: &mut AnyTransaction<'_>) -> laravel::Result<()> {
    tx.schema()
        .create("request_logs", |table| {
            table.id();
            table.foreign_id("gateway_key_id").constrained().cascade_on_delete();
            table.string("provider_slug");
            table.string("model");
            table.integer("prompt_tokens").default(0);
            table.integer("completion_tokens").default(0);
            table.integer("total_tokens").default(0);
            table.integer("latency_ms").default(0);
            table.integer("status_code");
            table.boolean("cached").default(false);
            table.text("error_message").nullable();
            table.timestamps();

            table.index(["gateway_key_id", "created_at"]);
            table.index(["provider_slug", "created_at"]);
        })
        .await
}
