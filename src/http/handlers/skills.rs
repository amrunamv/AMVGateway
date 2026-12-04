use laravel::http::{IntoResponse, StatusCode, client};
use laravel::model::{create, update};
use laravel::prelude::*;
use laravel::validation::ValidRequest;

use crate::http::middleware::console_auth::resolve_api_actor;
use crate::models::Skill;
use crate::support::validate_external_url;

#[laravel::input]
#[validate(anyone)]
pub struct StoreSkill {
    pub name: Option<String>,
    pub slug: Option<String>,
    pub description: Option<String>,
    pub source_url: Option<String>,
    pub instructions: Option<String>,
    pub default_model: Option<String>,
    pub is_active: Option<bool>,
}

#[laravel::input]
#[validate(anyone)]
pub struct UpdateSkill {
    pub is_active: Option<bool>,
    pub instructions: Option<String>,
    pub default_model: Option<String>,
}

fn slugify(input: &str) -> String {
    let mut out = String::new();
    let mut prev_dash = false;
    for ch in input.trim().to_lowercase().chars() {
        if ch.is_ascii_alphanumeric() {
            out.push(ch);
            prev_dash = false;
        } else if !prev_dash && !out.is_empty() {
            out.push('-');
            prev_dash = true;
        }
    }
    out.trim_matches('-').to_string()
}

fn parse_skill_markdown(raw: &str) -> (Option<String>, Option<String>, String) {
    let trimmed = raw.trim();
    if let Some(rest) = trimmed.strip_prefix("---")
        && let Some(end_idx) = rest.find("\n---")
    {
        let frontmatter = &rest[..end_idx];
        let body = rest[end_idx + 4..].trim().to_string();
        let mut fm_name = None;
        let mut fm_desc = None;

        for line in frontmatter.lines() {
            let line = line.trim();
            if let Some(val) = line.strip_prefix("name:") {
                fm_name = Some(val.trim().trim_matches('"').trim_matches('\'').to_string());
            } else if let Some(val) = line.strip_prefix("description:") {
                fm_desc = Some(val.trim().trim_matches('"').trim_matches('\'').to_string());
            }
        }

        return (fm_name, fm_desc, body);
    }

    (None, None, trimmed.to_string())
}

pub async fn index(request: Request) -> laravel::Result<Json<Vec<Skill>>> {
    let uid = resolve_api_actor(&request).map(|a| a.user_id).unwrap_or(0);
    let skills = Skill::query()
        .filter(Skill::user_id.eq(uid))
        .order_by(Skill::id.desc())
        .get()
        .await?;

    Ok(Json(skills))
}

pub async fn store(
    input: ValidRequest<StoreSkill>,
) -> Result<(StatusCode, Json<Skill>), (StatusCode, Json<serde_json::Value>)> {
    let (form, request) = input.into_parts();
    let uid = resolve_api_actor(&request).map(|a| a.user_id).unwrap_or(0);
    let mut name = form.name.unwrap_or_default().trim().to_string();
    let mut description = form.description.unwrap_or_default().trim().to_string();
    let mut instructions = form.instructions.unwrap_or_default().trim().to_string();
    let source_url = form.source_url.map(|u| u.trim().to_string()).filter(|u| !u.is_empty());

    if instructions.is_empty()
        && let Some(ref url) = source_url
    {
        if let Err(msg) = validate_external_url(url, false) {
            return Err((
                StatusCode::UNPROCESSABLE_ENTITY,
                Json(serde_json::json!({ "message": msg })),
            ));
        }

        let resp = client::get(url).send().await.map_err(|e| {
            (
                StatusCode::BAD_GATEWAY,
                Json(serde_json::json!({ "message": format!("Gagal mengunduh SKILL.md: {e}") })),
            )
        })?;

        if !resp.status().is_success() {
            return Err((
                StatusCode::BAD_GATEWAY,
                Json(serde_json::json!({
                    "message": format!("URL SKILL.md mengembalikan status {}", resp.status().as_u16())
                })),
            ));
        }

        let raw_md = resp.text();

        let (fm_name, fm_desc, body) = parse_skill_markdown(&raw_md);
        if name.is_empty() {
            name = fm_name.unwrap_or_else(|| "Imported Skill".to_string());
        }
        if description.is_empty() {
            description = fm_desc.unwrap_or_else(|| "Diimpor dari SKILL.md".to_string());
        }
        instructions = body;
    }

    if name.is_empty() || instructions.is_empty() {
        return Err((
            StatusCode::UNPROCESSABLE_ENTITY,
            Json(serde_json::json!({
                "message": "Nama dan instruksi skill wajib diisi (atau berikan source_url SKILL.md yang valid)."
            })),
        ));
    }

    if description.is_empty() {
        description = format!("Skill {}", name);
    }

    let slug_raw = form.slug.unwrap_or_default();
    let slug = if slug_raw.trim().is_empty() {
        slugify(&name)
    } else {
        slugify(&slug_raw)
    };

    if slug.is_empty() {
        return Err((
            StatusCode::UNPROCESSABLE_ENTITY,
            Json(serde_json::json!({ "message": "Slug skill tidak valid." })),
        ));
    }

    let skill = create!(Skill {
        user_id: uid,
        name,
        slug,
        description,
        source_url,
        instructions,
        default_model: form
            .default_model
            .map(|m| m.trim().to_string())
            .filter(|m| !m.is_empty()),
        is_active: form.is_active.unwrap_or(true),
    })
    .await
    .map_err(|e| {
        (
            StatusCode::UNPROCESSABLE_ENTITY,
            Json(serde_json::json!({ "message": e.to_string() })),
        )
    })?;

    Ok((StatusCode::CREATED, Json(skill)))
}

pub async fn update(
    mut skill: Skill,
    input: ValidRequest<UpdateSkill>,
) -> laravel::Result<Response> {
    let (form, request) = input.into_parts();
    let uid = resolve_api_actor(&request).map(|a| a.user_id).unwrap_or(0);
    if skill.user_id != uid {
        return Ok(StatusCode::NOT_FOUND.into_response());
    }
    update!(skill {
        is_active: form.is_active.unwrap_or(skill.is_active),
        instructions: form.instructions.unwrap_or_else(|| skill.instructions.clone()),
        default_model: form.default_model.or_else(|| skill.default_model.clone()),
    })
    .await?;

    Ok(Json(skill).into_response())
}

pub async fn v1_index(request: Request) -> laravel::Result<Response> {
    let Some(key) = crate::actions::proxy_chat::authenticate_key(request.bearer_token()).await? else {
        return Ok((
            StatusCode::UNAUTHORIZED,
            Json(serde_json::json!({ "error": { "message": "Invalid or inactive AMVGateway API key." } })),
        )
            .into_response());
    };

    let skills = Skill::query()
        .filter(Skill::user_id.eq(key.user_id))
        .filter(Skill::is_active.eq(true))
        .order_by(Skill::id.desc())
        .get()
        .await?;

    Ok(Json(skills).into_response())
}

pub async fn destroy(skill: Skill, request: Request) -> laravel::Result<StatusCode> {
    let uid = resolve_api_actor(&request).map(|a| a.user_id).unwrap_or(0);
    if skill.user_id != uid {
        return Ok(StatusCode::NOT_FOUND);
    }
    skill.delete().await?;

    Ok(StatusCode::NO_CONTENT)
}
