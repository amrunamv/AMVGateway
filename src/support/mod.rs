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

pub fn constant_time_eq(a: &str, b: &str) -> bool {
    let a = a.as_bytes();
    let b = b.as_bytes();
    if a.len() != b.len() {
        return false;
    }
    let mut diff = 0u8;
    for (x, y) in a.iter().zip(b.iter()) {
        diff |= x ^ y;
    }
    diff == 0
}

pub fn validate_external_url(raw: &str, allow_localhost: bool) -> Result<(), &'static str> {
    let trimmed = raw.trim();
    let rest = if let Some(r) = trimmed.strip_prefix("https://") {
        r
    } else if let Some(r) = trimmed.strip_prefix("http://") {
        if !allow_localhost {
            return Err("URL eksternal harus menggunakan HTTPS.");
        }
        r
    } else {
        return Err("URL harus diawali dengan http:// atau https://.");
    };

    let authority = rest.split(['/', '?', '#']).next().unwrap_or("");
    let host_port = authority.rsplit('@').next().unwrap_or("");
    let host = if host_port.starts_with('[') {
        host_port
            .strip_prefix('[')
            .and_then(|s| s.split(']').next())
            .unwrap_or("")
    } else {
        host_port.split(':').next().unwrap_or("")
    }
    .to_ascii_lowercase();

    if host.is_empty() {
        return Err("Host URL tidak valid.");
    }

    if let Ok(ip) = host.parse::<std::net::IpAddr>() {
        let is_loopback = ip.is_loopback();
        let is_blocked = match ip {
            std::net::IpAddr::V4(v4) => {
                v4.is_unspecified() || v4.is_link_local() || v4.is_private() || (v4.is_loopback() && !allow_localhost)
            }
            std::net::IpAddr::V6(v6) => {
                v6.is_unspecified()
                    || (v6.is_loopback() && !allow_localhost)
                    || (v6.segments()[0] & 0xfe00 == 0xfc00)
                    || (v6.segments()[0] & 0xffc0 == 0xfe80)
            }
        };
        if is_blocked || (is_loopback && !allow_localhost) {
            return Err("Alamat IP internal/privat tidak diizinkan.");
        }
    } else if !allow_localhost && (host == "localhost" || host.ends_with(".local") || host.ends_with(".internal")) {
        return Err("Host lokal/internal tidak diizinkan.");
    }

    Ok(())
}
