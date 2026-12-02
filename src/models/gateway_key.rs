use laravel::model::{Faker, HasMany, IntoCreate, create, factory, model};
use laravel::time::Timestamp;

use crate::models::RequestLog;

#[model]
pub struct GatewayKey {
    pub id: i64,
    pub name: String,
    pub key_prefix: String,
    #[serde(skip)]
    pub key_hash: String,
    #[default]
    pub daily_token_limit: i64,
    #[default]
    pub tokens_used_today: i64,
    #[default]
    pub is_active: bool,
    pub created_at: Timestamp,
    pub updated_at: Timestamp,

    #[has_many]
    pub request_logs: HasMany<RequestLog>,
}

impl GatewayKey {
    pub fn has_quota_remaining(&self) -> bool {
        self.tokens_used_today < self.daily_token_limit
    }
}

#[factory(GatewayKey)]
pub struct GatewayKeyFactory;

impl GatewayKeyFactory {
    fn definition(fake: &mut Faker) -> impl IntoCreate<GatewayKey> {
        let suffix: u32 = fake.unique().number(1000..9999);

        create!(GatewayKey {
            name: format!("App {}", suffix),
            key_prefix: format!("amv_{}", suffix),
            key_hash: format!("hash_{}", suffix),
            daily_token_limit: 100_000,
            tokens_used_today: 0,
            is_active: true,
        })
    }
}
