use laravel::config;
use laravel::config::cors::{Allowed, Cors};
use laravel::time::ToSpan;

#[config::section]
fn cors() -> Cors {
    Cors {
        paths: vec!["api/*".to_owned()],
        methods: Allowed::Any,
        origins: Allowed::Any,
        origin_patterns: Vec::new(),
        headers: Allowed::Any,
        exposed_headers: vec!["x-amv-cache".parse().unwrap(), "x-amv-provider".parse().unwrap()],
        max_age: Some(0.seconds().into()),
        credentials: false,
    }
}
