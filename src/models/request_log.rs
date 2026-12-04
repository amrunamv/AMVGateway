use laravel::model::{BelongsTo, model};
use laravel::time::Timestamp;

use crate::models::GatewayKey;

#[model]
pub struct RequestLog {
    pub id: i64,
    #[default]
    pub user_id: i64,
    pub gateway_key_id: i64,
    pub provider_slug: String,
    pub model: String,
    #[default]
    pub prompt_tokens: i64,
    #[default]
    pub completion_tokens: i64,
    #[default]
    pub total_tokens: i64,
    #[default]
    pub cost_usd_micros: i64,
    #[default]
    pub latency_ms: i64,
    pub status_code: i64,
    #[default]
    pub cached: bool,
    pub error_message: Option<String>,
    pub created_at: Timestamp,
    pub updated_at: Timestamp,

    #[belongs_to]
    pub gateway_key: BelongsTo<GatewayKey>,
}
