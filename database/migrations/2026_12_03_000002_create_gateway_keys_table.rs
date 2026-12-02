use laravel::db::AnyTransaction;

pub async fn migrate(tx: &mut AnyTransaction<'_>) -> laravel::Result<()> {
    tx.schema()
        .create("gateway_keys", |table| {
            table.id();
            table.string("name");
            table.string("key_prefix");
            table.string("key_hash").unique();
            table.big_integer("daily_token_limit").default(100000);
            table.big_integer("tokens_used_today").default(0);
            table.boolean("is_active").default(true);
            table.timestamps();
        })
        .await
}
