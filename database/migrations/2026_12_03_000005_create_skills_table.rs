use laravel::db::AnyTransaction;

pub async fn migrate(tx: &mut AnyTransaction<'_>) -> laravel::Result<()> {
    tx.schema()
        .create("skills", |table| {
            table.id();
            table.string("name");
            table.string("slug").unique();
            table.string("description");
            table.string("source_url").nullable();
            table.text("instructions");
            table.string("default_model").nullable();
            table.boolean("is_active").default(true);
            table.timestamps();

            table.index(["is_active"]);
        })
        .await
}
