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

pub fn estimate_cost_usd_micros(model: &str, prompt_tokens: i64, completion_tokens: i64) -> i64 {
    let m = model.to_ascii_lowercase();
    // Rates in USD per 1M tokens (equivalent to micros per token).
    let (in_per_m, out_per_m) = if m.contains("gpt-4o-mini") || m.contains("gemini-2.0-flash") || m.contains("gemini-1.5-flash") || m.contains("haiku") {
        (0.15_f64, 0.60_f64)
    } else if m.contains("gpt-4o") || m.contains("gemini-2.5-pro") || m.contains("gemini-1.5-pro") {
        (2.50_f64, 10.00_f64)
    } else if m.contains("sonnet") {
        (3.00_f64, 15.00_f64)
    } else if m.contains("opus") {
        (15.00_f64, 75.00_f64)
    } else if m.contains("deepseek") {
        (0.27_f64, 1.10_f64)
    } else if m.contains("grok") {
        (2.00_f64, 10.00_f64)
    } else if m.contains("sonar") {
        (1.00_f64, 1.00_f64)
    } else if m.contains("command") {
        (0.50_f64, 1.50_f64)
    } else if m.contains("llama") || m.contains("groq") || m.contains("qwen") || m.contains("mistral") || m.contains("moonshot") || m.contains("kimi") {
        (0.20_f64, 0.60_f64)
    } else {
        (0.50_f64, 1.50_f64)
    };

    let input_cost = (prompt_tokens.max(0) as f64) * in_per_m;
    let output_cost = (completion_tokens.max(0) as f64) * out_per_m;
    (input_cost + output_cost).round() as i64
}

#[job]
impl LogGatewayRequest {
    pub async fn handle(self) -> laravel::Result<()> {
        let total = self.total_tokens;
        let key_id = self.gateway_key_id;
        let cost_usd_micros = if self.cached || total <= 0 {
            0
        } else {
            estimate_cost_usd_micros(&self.model, self.prompt_tokens, self.completion_tokens)
        };

        let key_opt = GatewayKey::find(key_id).await?;
        let tenant_user_id = key_opt.as_ref().map(|k| k.user_id).unwrap_or(0);

        create!(RequestLog {
            user_id: tenant_user_id,
            gateway_key_id: key_id,
            provider_slug: self.provider_slug,
            model: self.model,
            prompt_tokens: self.prompt_tokens,
            completion_tokens: self.completion_tokens,
            total_tokens: total,
            cost_usd_micros,
            latency_ms: self.latency_ms,
            status_code: self.status_code,
            cached: self.cached,
            error_message: self.error_message,
        })
        .await?;

        if total > 0
            && let Some(mut key) = key_opt
        {
            let updated_total = key.tokens_used_today + total;
            update!(key {
                tokens_used_today: updated_total
            })
            .await?;
        }

        Ok(())
    }
}
