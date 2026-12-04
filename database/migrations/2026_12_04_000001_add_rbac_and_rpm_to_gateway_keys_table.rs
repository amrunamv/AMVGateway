use laravel::db::AnyTransaction;

pub async fn migrate(tx: &mut AnyTransaction<'_>) -> laravel::Result<()> {
    tx.schema()
        .alter("gateway_keys", |table| {
            table.integer("rpm_limit").default(60);
            table.text("allowed_providers").nullable();
            table.text("allowed_models").nullable();
        })
        .await
}
