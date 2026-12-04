use laravel::db::AnyTransaction;

pub async fn migrate(tx: &mut AnyTransaction<'_>) -> laravel::Result<()> {
    tx.schema()
        .alter("users", |table| {
            table.string("google_id").nullable().index();
            table.string("avatar_url").nullable();
            table.string("role").default("user");
            table.string("plan").default("free");
            table.timestamp("plan_expires_at").nullable();
        })
        .await?;

    tx.schema()
        .alter("gateway_keys", |table| {
            table.big_integer("user_id").default(0).index();
        })
        .await?;

    tx.schema()
        .alter("request_logs", |table| {
            table.big_integer("user_id").default(0).index();
        })
        .await?;

    tx.query(
        r#"
        CREATE TABLE providers_new (
            id INTEGER PRIMARY KEY AUTOINCREMENT NOT NULL,
            user_id INTEGER NOT NULL DEFAULT 0,
            name TEXT NOT NULL,
            slug TEXT NOT NULL,
            base_url TEXT NOT NULL,
            api_key TEXT NULL,
            default_model TEXT NOT NULL,
            priority INTEGER NOT NULL DEFAULT 100,
            is_active BOOLEAN NOT NULL DEFAULT 1,
            auth_type TEXT NOT NULL DEFAULT 'api_key',
            refresh_token TEXT NULL,
            oauth_client_id TEXT NULL,
            oauth_client_secret TEXT NULL,
            token_expires_at INTEGER NULL,
            auth_status TEXT NOT NULL DEFAULT 'connected',
            created_at TEXT NOT NULL,
            updated_at TEXT NOT NULL,
            UNIQUE(user_id, slug)
        );
        INSERT INTO providers_new (
            id, user_id, name, slug, base_url, api_key, default_model, priority, is_active,
            auth_type, refresh_token, oauth_client_id, oauth_client_secret, token_expires_at,
            auth_status, created_at, updated_at
        )
        SELECT
            id, 0, name, slug, base_url, api_key, default_model, priority, is_active,
            auth_type, refresh_token, oauth_client_id, oauth_client_secret, token_expires_at,
            auth_status, created_at, updated_at
        FROM providers;
        DROP TABLE providers;
        ALTER TABLE providers_new RENAME TO providers;
        CREATE INDEX idx_providers_user_active_priority ON providers (user_id, is_active, priority);
        "#,
    )
    .unprepared()
    .await?;

    tx.query(
        r#"
        CREATE TABLE plugins_new (
            id INTEGER PRIMARY KEY AUTOINCREMENT NOT NULL,
            user_id INTEGER NOT NULL DEFAULT 0,
            name TEXT NOT NULL,
            slug TEXT NOT NULL,
            version TEXT NOT NULL DEFAULT '1.0.0',
            source TEXT NOT NULL DEFAULT 'builtin',
            hook TEXT NOT NULL DEFAULT 'pre_request',
            description TEXT NOT NULL,
            config_json TEXT NOT NULL DEFAULT '{}',
            is_active BOOLEAN NOT NULL DEFAULT 1,
            created_at TEXT NOT NULL,
            updated_at TEXT NOT NULL,
            UNIQUE(user_id, slug)
        );
        INSERT INTO plugins_new (
            id, user_id, name, slug, version, source, hook, description, config_json, is_active,
            created_at, updated_at
        )
        SELECT
            id, 0, name, slug, version, source, hook, description, config_json, is_active,
            created_at, updated_at
        FROM plugins;
        DROP TABLE plugins;
        ALTER TABLE plugins_new RENAME TO plugins;
        CREATE INDEX idx_plugins_user_active_hook ON plugins (user_id, is_active, hook);
        "#,
    )
    .unprepared()
    .await?;

    tx.query(
        r#"
        CREATE TABLE skills_new (
            id INTEGER PRIMARY KEY AUTOINCREMENT NOT NULL,
            user_id INTEGER NOT NULL DEFAULT 0,
            name TEXT NOT NULL,
            slug TEXT NOT NULL,
            description TEXT NOT NULL,
            source_url TEXT NULL,
            instructions TEXT NOT NULL,
            default_model TEXT NULL,
            is_active BOOLEAN NOT NULL DEFAULT 1,
            created_at TEXT NOT NULL,
            updated_at TEXT NOT NULL,
            UNIQUE(user_id, slug)
        );
        INSERT INTO skills_new (
            id, user_id, name, slug, description, source_url, instructions, default_model, is_active,
            created_at, updated_at
        )
        SELECT
            id, 0, name, slug, description, source_url, instructions, default_model, is_active,
            created_at, updated_at
        FROM skills;
        DROP TABLE skills;
        ALTER TABLE skills_new RENAME TO skills;
        CREATE INDEX idx_skills_user_active ON skills (user_id, is_active);
        "#,
    )
    .unprepared()
    .await?;

    Ok(())
}
