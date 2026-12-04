use laravel::console::{Console, command};
use laravel::model::update;

use crate::models::GatewayKey;

/// Reset daily token usage counters for all gateway keys.
#[command("gateway:reset-quotas")]
async fn reset_quotas(console: &mut Console) -> laravel::Result<()> {
    let keys = GatewayKey::query()
        .filter(GatewayKey::tokens_used_today.gt(0))
        .get()
        .await?;

    let mut count = 0usize;
    for mut key in keys {
        update!(key { tokens_used_today: 0 }).await?;
        count += 1;
    }

    console.line(format!("Reset daily token usage for {count} gateway keys."));
    Ok(())
}
