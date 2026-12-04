use laravel::http::{IntoResponse, StatusCode};
use laravel::prelude::*;

use crate::http::handlers::{auth, dashboard, providers, welcome};

pub fn routes(route: &mut Router) {
    route.get("/", welcome::show);
    route.get("/docs", welcome::docs);
    route.get("/sitemap", welcome::sitemap);
    route.get("/privacy", welcome::privacy);
    route.get("/terms", welcome::terms);
    route.get("/disclaimer", welcome::disclaimer);
    route.get("/console", dashboard::index);
    route.get("/console/login", auth::show_login);
    route.post("/console/login", auth::login);
    route.get("/console/register", auth::show_register);
    route.post("/console/register", auth::register);
    route.post("/console/logout", auth::logout);
    route.get("/console/auth/google", auth::google_redirect);
    route.get("/console/auth/google/callback", auth::google_callback);
    route.get("/console/oauth/callback", providers::oauth_callback);
    route.get("/install.sh", async || {
        (StatusCode::OK, include_str!("../../public/install.sh"))
            .with_header("content-type", "text/x-shellscript; charset=utf-8")
            .into_response()
    });

    route.fallback(async || laravel::abort(404));
}
