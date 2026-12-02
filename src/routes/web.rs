use laravel::http::{IntoResponse, StatusCode};
use laravel::prelude::*;

use crate::http::handlers::{dashboard, welcome};

pub fn routes(route: &mut Router) {
    route.get("/", welcome::show);
    route.get("/docs", welcome::docs);
    route.get("/console", dashboard::index);
    route.get("/install.sh", async || {
        (
            StatusCode::OK,
            include_str!("../../public/install.sh"),
        )
            .with_header("content-type", "text/x-shellscript; charset=utf-8")
            .into_response()
    });

    route.fallback(async || laravel::abort(404));
}
