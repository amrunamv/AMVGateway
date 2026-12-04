use laravel::console::{Console, command};

use crate::http::handlers::providers::sync_provider_models;
use crate::models::Provider;

/// Sync available models from all active upstream providers and heal deprecated default models.
#[command("providers:sync-models")]
async fn sync_models(console: &mut Console) -> laravel::Result<()> {
    let providers = Provider::query()
        .filter(Provider::is_active.eq(true))
        .order_by(Provider::priority.asc())
        .get()
        .await?;

    let mut total_synced = 0usize;
    for mut provider in providers {
        let models = sync_provider_models(&mut provider).await;
        console.line(format!(
            "[{}] {} models synced (default: {})",
            provider.slug,
            models.len(),
            provider.default_model
        ));
        total_synced += 1;
    }

    console.line(format!("Synced models for {total_synced} active providers."));
    Ok(())
}
