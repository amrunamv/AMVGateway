use laravel::db::AnyTransaction;

pub async fn migrate(tx: &mut AnyTransaction<'_>) -> laravel::Result<()> {
    tx.schema()
        .alter("request_logs", |table| {
            table.big_integer("cost_usd_micros").default(0);
        })
        .await
}
