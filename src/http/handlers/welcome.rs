use laravel::inertia::{self, Page, props};

pub async fn show() -> Page {
    inertia::render("Home", props! { laravelVersion => laravel::VERSION })
}

pub async fn docs() -> Page {
    inertia::render("Docs", props! {})
}
