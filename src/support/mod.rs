use laravel::str;
use sha2::{Digest, Sha256};

pub fn sha256_hex(input: &str) -> String {
    let digest = Sha256::digest(input.as_bytes());
    let mut out = String::with_capacity(digest.len() * 2);

    for byte in digest {
        use std::fmt::Write;
        let _ = write!(&mut out, "{byte:02x}");
    }

    out
}

pub fn generate_gateway_token() -> (String, String, String) {
    let raw = format!("amv_{}", str::random(36));
    let prefix = raw[..12].to_string();
    let hash = sha256_hex(&raw);

    (raw, prefix, hash)
}
