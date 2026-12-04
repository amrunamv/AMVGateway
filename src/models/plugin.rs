use laravel::model::model;
use laravel::time::Timestamp;

#[model]
pub struct Plugin {
    pub id: i64,
    #[default]
    pub user_id: i64,
    pub name: String,
    pub slug: String,
    #[default]
    pub version: String,
    #[default]
    pub source: String,
    #[default]
    pub hook: String,
    pub description: String,
    #[default]
    pub config_json: String,
    #[default]
    pub is_active: bool,
    pub created_at: Timestamp,
    pub updated_at: Timestamp,
}
