use laravel::db::AnyTransaction;

pub async fn migrate(tx: &mut AnyTransaction<'_>) -> laravel::Result<()> {
    tx.schema()
        .create("cli_runs", |table| {
            table.id();
            table.integer("user_id").default(0);
            table.string("run_id");
            table.string("model");
            table.string("provider");
            table.string("mode").default("agent");
            table.boolean("ok").default(true);
            table.integer("turns").default(0);
            table.integer("tokens").default(0);
            table.integer("duration_ms").default(0);
            table.string("stopped_reason").default("completed");
            table.integer("tool_calls_count").default(0);
            table.text("files_modified_json").default("[]");
            table.timestamps();

            table.index(["user_id", "created_at"]);
        })
        .await
}
