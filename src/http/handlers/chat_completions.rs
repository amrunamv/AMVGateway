use laravel::http::StatusCode;
use laravel::validation::ValidRequest;

use crate::actions::proxy_chat::{ProxyOutcome, authenticate_key, proxy_chat};
use crate::actions::ChatCompletionInput;

pub async fn store(input: ValidRequest<ChatCompletionInput>) -> laravel::Result<ProxyOutcome> {
    let (form, request) = input.into_parts();

    let Some(key) = authenticate_key(request.bearer_token()).await? else {
        return Ok(ProxyOutcome::Error {
            status: StatusCode::UNAUTHORIZED,
            message: "Invalid or inactive AMVGateway API key.".to_string(),
        });
    };

    proxy_chat(key, form).await
}
