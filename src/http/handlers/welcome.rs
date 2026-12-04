use laravel::inertia::{self, Page, props};

pub async fn show() -> Page {
    inertia::render("Home", props! { laravelVersion => laravel::VERSION })
}

pub async fn docs() -> Page {
    inertia::render("Docs", props! {})
}

pub async fn sitemap() -> Page {
    inertia::render("Sitemap", props! {})
}

pub async fn privacy() -> Page {
    inertia::render("Legal", props! { docType => "privacy" })
}

pub async fn terms() -> Page {
    inertia::render("Legal", props! { docType => "terms" })
}

pub async fn disclaimer() -> Page {
    inertia::render("Legal", props! { docType => "disclaimer" })
}
