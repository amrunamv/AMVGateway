use laravel::model::{Faker, IntoCreate, create, factory, model};
use laravel::time::Timestamp;

#[model]
pub struct Provider {
    pub id: i64,
    #[default]
    pub user_id: i64,
    pub name: String,
    pub slug: String,
    pub base_url: String,
    #[serde(skip)]
    pub api_key: Option<String>,
    pub default_model: String,
    #[default]
    pub priority: i64,
    #[default]
    pub is_active: bool,
    #[default]
    pub auth_type: String,
    #[serde(skip)]
    pub refresh_token: Option<String>,
    pub oauth_client_id: Option<String>,
    #[serde(skip)]
    pub oauth_client_secret: Option<String>,
    pub token_expires_at: Option<i64>,
    #[default]
    pub auth_status: String,
    pub created_at: Timestamp,
    pub updated_at: Timestamp,
}

#[factory(Provider)]
pub struct ProviderFactory;

impl ProviderFactory {
    fn definition(fake: &mut Faker) -> impl IntoCreate<Provider> {
        let slug = format!("provider-{}", fake.unique().number::<u32>(1000..9999));

        create!(Provider {
            name: fake.company(),
            slug,
            base_url: "https://api.openai.com/v1".to_string(),
            api_key: Some("sk-test-key".to_string()),
            default_model: "gpt-4o-mini".to_string(),
            priority: 100,
            is_active: true,
            auth_type: "api_key".to_string(),
            refresh_token: None,
            oauth_client_id: None,
            oauth_client_secret: None,
            token_expires_at: None,
            auth_status: "configured".to_string(),
        })
    }
}
