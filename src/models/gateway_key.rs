use laravel::model::{Faker, HasMany, IntoCreate, create, factory, model};
use laravel::time::Timestamp;

use crate::models::RequestLog;

#[model]
pub struct GatewayKey {
    pub id: i64,
    #[default]
    pub user_id: i64,
    pub name: String,
    pub key_prefix: String,
    #[serde(skip)]
    pub key_hash: String,
    #[default]
    pub daily_token_limit: i64,
    #[default]
    pub tokens_used_today: i64,
    #[default]
    pub rpm_limit: i64,
    #[default]
    pub allowed_providers: Option<String>,
    #[default]
    pub allowed_models: Option<String>,
    #[default]
    pub is_active: bool,
    pub created_at: Timestamp,
    pub updated_at: Timestamp,

    #[has_many]
    pub request_logs: HasMany<RequestLog>,
}

impl GatewayKey {
    pub fn has_quota_remaining(&self) -> bool {
        self.daily_token_limit <= 0 || self.tokens_used_today < self.daily_token_limit
    }

    pub fn parsed_allowlist(raw: Option<&str>) -> Vec<String> {
        let Some(text) = raw.map(str::trim).filter(|s| !s.is_empty()) else {
            return Vec::new();
        };
        if text.starts_with('[')
            && let Ok(arr) = serde_json::from_str::<Vec<String>>(text)
        {
            return arr
                .into_iter()
                .map(|s| s.trim().to_string())
                .filter(|s| !s.is_empty())
                .collect();
        }
        text.split(',')
            .map(|s| s.trim().to_string())
            .filter(|s| !s.is_empty())
            .collect()
    }

    pub fn is_provider_allowed(&self, slug: &str) -> bool {
        let allowlist = Self::parsed_allowlist(self.allowed_providers.as_deref());
        if allowlist.is_empty() {
            return true;
        }
        allowlist.iter().any(|allowed| allowed.eq_ignore_ascii_case(slug))
    }

    pub fn is_model_allowed(&self, model: &str) -> bool {
        let allowlist = Self::parsed_allowlist(self.allowed_models.as_deref());
        if allowlist.is_empty() {
            return true;
        }
        let target = model.trim().to_ascii_lowercase();
        allowlist.iter().any(|pattern| {
            let pat = pattern.to_ascii_lowercase();
            if let Some(prefix) = pat.strip_suffix('*') {
                target.starts_with(prefix)
            } else {
                target == pat
            }
        })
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
