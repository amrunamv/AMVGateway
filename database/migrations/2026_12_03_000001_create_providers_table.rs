use laravel::db::AnyTransaction;

pub async fn migrate(tx: &mut AnyTransaction<'_>) -> laravel::Result<()> {
    tx.schema()
        .create("providers", |table| {
            table.id();
            table.string("name");
            table.string("slug").unique();
            table.string("base_url");
            table.string("api_key").nullable();
            table.string("default_model");
            table.integer("priority").default(100);
            table.boolean("is_active").default(true);
            table.timestamps();

            table.index(["is_active", "priority"]);
        })
        .await
}
