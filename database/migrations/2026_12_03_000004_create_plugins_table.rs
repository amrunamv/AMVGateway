use laravel::db::AnyTransaction;

pub async fn migrate(tx: &mut AnyTransaction<'_>) -> laravel::Result<()> {
    tx.schema()
        .create("plugins", |table| {
            table.id();
            table.string("name");
            table.string("slug").unique();
            table.string("version").default("1.0.0");
            table.string("source").default("builtin");
            table.string("hook").default("pre_request");
            table.string("description");
            table.text("config_json").default("{}");
            table.boolean("is_active").default(true);
            table.timestamps();

            table.index(["is_active", "hook"]);
        })
        .await
}
