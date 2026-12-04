use laravel::model::model;
use laravel::time::Timestamp;

#[model]
pub struct Skill {
    pub id: i64,
    #[default]
    pub user_id: i64,
    pub name: String,
    pub slug: String,
    pub description: String,
    pub source_url: Option<String>,
    pub instructions: String,
    pub default_model: Option<String>,
    #[default]
    pub is_active: bool,
    pub created_at: Timestamp,
    pub updated_at: Timestamp,
}
