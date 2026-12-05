use laravel::model::model;
use laravel::time::Timestamp;

#[model]
pub struct CliRun {
    pub id: i64,
    #[default]
    pub user_id: i64,
    pub run_id: String,
    pub model: String,
    pub provider: String,
    #[default]
    pub mode: String,
    #[default]
    pub ok: bool,
    #[default]
    pub turns: i64,
    #[default]
    pub tokens: i64,
    #[default]
    pub duration_ms: i64,
    #[default]
    pub stopped_reason: String,
    #[default]
    pub tool_calls_count: i64,
    #[default]
    pub files_modified_json: String,
    pub created_at: Timestamp,
    pub updated_at: Timestamp,
}
