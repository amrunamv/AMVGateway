use laravel::model::{create, update};
use laravel::queue::{Queueable, job};

use crate::models::{GatewayKey, RequestLog};

#[derive(Queueable)]
pub struct LogGatewayRequest {
    pub gateway_key_id: i64,
    pub provider_slug: String,
    pub model: String,
    pub prompt_tokens: i64,
    pub completion_tokens: i64,
    pub total_tokens: i64,
    pub latency_ms: i64,
    pub status_code: i64,
    pub cached: bool,
    pub error_message: Option<String>,
}

#[job]
impl LogGatewayRequest {
    pub async fn handle(self) -> laravel::Result<()> {
        let total = self.total_tokens;
        let key_id = self.gateway_key_id;

        create!(RequestLog {
            gateway_key_id: key_id,
            provider_slug: self.provider_slug,
            model: self.model,
            prompt_tokens: self.prompt_tokens,
            completion_tokens: self.completion_tokens,
            total_tokens: total,
            latency_ms: self.latency_ms,
            status_code: self.status_code,
            cached: self.cached,
            error_message: self.error_message,
        })
        .await?;

        if total > 0
            && let Some(mut key) = GatewayKey::find(key_id).await?
        {
            let updated_total = key.tokens_used_today + total;
            update!(key { tokens_used_today: updated_total }).await?;
        }

        Ok(())
    }
}
