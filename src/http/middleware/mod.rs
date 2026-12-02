pub mod console_auth;
mod handle_inertia_requests;

use laravel::http::{Next, middleware};
use laravel::prelude::*;

pub use console_auth::console_auth_middleware;
pub use handle_inertia_requests::HandleInertiaRequests;

#[middleware]
pub async fn example_middleware(request: Request, next: Next) -> Response {
    next.run(request).await
}
