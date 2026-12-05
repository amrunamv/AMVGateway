use serde_json::json;

const BASE_URL: &str = "https://ai.amvsd.id";

pub fn parse_lang(query: Option<&str>) -> &'static str {
    let Some(q) = query else {
        return "id";
    };
    for pair in q.split('&') {
        if let Some((k, v)) = pair.split_once('=')
            && k == "lang"
        {
            return match v {
                "en" => "en",
                "zh" => "zh",
                _ => "id",
            };
        }
    }
    "id"
}

fn normalize_path(path: &str) -> &str {
    if path.is_empty() || path == "/" {
        "/"
    } else {
        path.trim_end_matches('/')
    }
}

fn localized_url(base_path: &str, lang: &str) -> String {
    match lang {
        "en" => format!("{BASE_URL}{base_path}?lang=en"),
        "zh" => format!("{BASE_URL}{base_path}?lang=zh"),
        _ => format!("{BASE_URL}{base_path}"),
    }
}

pub fn build_seo_payload(path: &str, query: Option<&str>) -> (&'static str, serde_json::Value) {
    let lang = parse_lang(query);
    let base_path = normalize_path(path);

    let canonical_url = localized_url(base_path, lang);
    let hreflang_id = localized_url(base_path, "id");
    let hreflang_en = localized_url(base_path, "en");
    let hreflang_zh = localized_url(base_path, "zh");
    let hreflang_default = localized_url(base_path, "id");

    let (
        og_locale,
        og_locale_alt_1,
        og_locale_alt_2,
        title,
        description,
        keywords,
        og_title,
        og_description,
        twitter_title,
        twitter_description,
        software_desc,
        howto_name,
        howto_desc,
        howto_steps,
        faqs,
        noscript,
    ) = match lang {
        "en" => (
            "en_US",
            "id_ID",
            "zh_CN",
            "AMVGateway — Open-Source Rust AI Gateway, Model Router & Coding Agent CLI",
            "Open-source Rust Unified AI Gateway & Model Router for 42+ AI providers (OpenAI, Gemini, Claude, DeepSeek, Groq, OpenRouter, Mistral, Grok, Together, Fireworks, Cerebras, Z.AI, Ollama). Supports Consumer OAuth (Codex/Claude/Copilot), Combo Chains, RTK Token Saver, 429/5xx auto-fallback, RBAC, and AMV CLI v3.4.0.",
            "AMVGateway, AMV CLI, Coding Agent CLI, Rust AI Gateway, OpenAI Compatible Router, Anthropic Messages API, OpenAI Responses API, Model Combo Chains, Unified AI Gateway, LLM Auto Fallback, SSE Streaming, Response Caching, Token Quota, Cost Tracking, OpenRouter PKCE OAuth, Codebase Memory, Self Hosted AI Router, Gemini, Claude, DeepSeek, Groq, Mistral, xAI Grok, Ollama, PT AMV Studio Development, ai.amvsd.id",
            "AMVGateway — Open-Source Rust AI Gateway & Model Router (42+ Providers)",
            "Route 42+ AI providers (OpenAI, Gemini, Claude, DeepSeek, Groq, OpenRouter, Mistral, Grok, Together, Fireworks, Cerebras, Ollama) through one endpoint with Combo Chains, 429/5xx auto-fallback, RBAC, and cost tracking.",
            "AMVGateway — Open-Source Rust AI Gateway & Model Router (42+ Providers)",
            "Rust-based Unified AI Gateway for 42+ AI providers with Combo Chains, priority auto-fallback (429/5xx), OpenAI Responses & Anthropic Messages API, caching, and AMV CLI v3.4.0.",
            "Open-source Rust Unified OpenAI-compatible AI Gateway & Model Router for 42+ AI providers with Combo Chains, priority auto-fallback, OpenAI Responses & Anthropic Messages API, multi-key rotation, RBAC, cost tracking, and AMV Coding Agent CLI v3.4.0.",
            "How to Use AMVGateway & AMV CLI in 3 Steps",
            "Quick steps to install AMV Coding Agent CLI and route 42+ AI providers through a single AMVGateway endpoint.",
            json!([
                {
                    "@type": "HowToStep",
                    "position": 1,
                    "name": "Connect AI Providers or Consumer OAuth",
                    "text": "Open the AMVGateway Console at https://ai.amvsd.id/console and pick from 42+ provider presets or sign in with OpenRouter PKCE, ChatGPT/Codex, Claude Pro, or GitHub Copilot."
                },
                {
                    "@type": "HowToStep",
                    "position": 2,
                    "name": "Create a Gateway API Key (Custom or Unlimited)",
                    "text": "Generate an amv_... key in the API Keys tab with custom daily quota limits or 0 for Unlimited, plus per-key model/provider RBAC."
                },
                {
                    "@type": "HowToStep",
                    "position": 3,
                    "name": "Run AMV CLI or OpenAI/Anthropic SDKs",
                    "text": "Install AMV CLI v3.4.0 via curl -fsSL https://ai.amvsd.id/install-cli.sh | sh and run amv --tui, or point your SDK base_url to https://ai.amvsd.id/api/v1."
                }
            ]),
            json!([
                {
                    "@type": "Question",
                    "name": "What is AMVGateway?",
                    "acceptedAnswer": {
                        "@type": "Answer",
                        "text": "AMVGateway is an open-source Rust Unified AI Gateway for routing 42+ AI providers (OpenAI, Gemini, Claude, DeepSeek, Groq, OpenRouter, Mistral, Grok, Together, Fireworks, Cerebras, Ollama, and more) through a single /api/v1/chat/completions endpoint."
                    }
                },
                {
                    "@type": "Question",
                    "name": "How do Auto-Fallback and Model Combo Chains work in AMVGateway?",
                    "acceptedAnswer": {
                        "@type": "Answer",
                        "text": "When a primary provider returns 402, 429, or 5xx, AMVGateway automatically switches to the next active provider by priority or Combo Chain order (combo:<slug>) without interrupting your application."
                    }
                },
                {
                    "@type": "Question",
                    "name": "Is AMVGateway compatible with Anthropic Claude Code and OpenAI Responses API?",
                    "acceptedAnswer": {
                        "@type": "Answer",
                        "text": "Yes. Alongside /api/v1/chat/completions and /api/v1/embeddings, AMVGateway provides /api/v1/messages (Anthropic Messages format) and /api/v1/responses (OpenAI Responses format) with automatic schema translation."
                    }
                },
                {
                    "@type": "Question",
                    "name": "Does AMVGateway support Response Caching, RBAC, and Cost Tracking?",
                    "acceptedAnswer": {
                        "@type": "Answer",
                        "text": "Yes. Identical non-streaming requests are served from cache with the x-amv-cache: HIT header, each Gateway API Key (amv_...) supports model/provider RBAC, daily token quotas, and real-time USD cost estimation."
                    }
                },
                {
                    "@type": "Question",
                    "name": "How do I install Skills and Plugins in AMVGateway?",
                    "acceptedAnswer": {
                        "@type": "Answer",
                        "text": "From the AMVGateway Console or AMV CLI (/skill install), you can install guardrail/cache/webhook/rtk-token-saver plugins and import SKILL.md instructions from URLs, GitHub, or local paths."
                    }
                }
            ]),
            json!({
                "nav_label": "Main Navigation",
                "nav_home": "Home",
                "nav_docs": "API Docs",
                "nav_console": "Gateway Console",
                "nav_sitemap": "Sitemap",
                "h1": "AMVGateway — One AI Gateway for Every Model",
                "intro": "Route all LLM requests—from OpenAI, Gemini, Claude, to Ollama—through one /api/v1/chat/completions endpoint. Built in Rust for minimal latency with automatic 429/5xx priority fallback, SSE streaming, and response caching.",
                "cta_start": "Get Started",
                "cta_github": "View on GitHub",
                "features_title": "Key Features",
                "features": [
                    { "title": "Priority Auto-Fallback:", "desc": "Automatically switches to backup providers in priority order on 429 or 5xx errors." },
                    { "title": "OpenAI-Compatible API:", "desc": "Simply point your SDK base URL to /api/v1/chat/completions without rewriting existing code." },
                    { "title": "SSE Streaming & Response Caching:", "desc": "Real-time token streaming while saving token costs on repeated non-streaming requests." },
                    { "title": "Quota Control & Extensibility:", "desc": "Enforce daily token quotas, RBAC, plugins, and SKILL.md workflows." }
                ],
                "cli_title": "AMV Coding Agent CLI v3.4.0",
                "cli_desc": "Terminal coding agent with Hybrid/Standalone Engine (--hybrid, --standalone, /engine), 32 zero-duplicate tools, AGENT/PLAN/CHAT modes, Codebase Memory, LSP diagnostics, /benchmark, /fix, /review, and /swarm.",
                "providers_title": "42+ Supported AI Providers",
                "quickstart_title": "Quick Start",
                "faq_title": "Frequently Asked Questions (FAQ)",
                "faq": [
                    {
                        "q": "What is AMVGateway?",
                        "a": "AMVGateway is an open-source Rust Unified AI Gateway for routing OpenAI, Gemini, Claude, DeepSeek, Groq, OpenRouter, Ollama, and 35+ more providers through /api/v1/chat/completions."
                    },
                    {
                        "q": "How does Auto-Fallback work in AMVGateway?",
                        "a": "If the primary provider returns 402, 429, or 5xx, AMVGateway automatically fails over to the next active provider by priority without breaking your app flow."
                    }
                ],
                "footer_prefix": "Developed by Amrun Khakim — ",
                "footer_suffix": ", Pekalongan, Indonesia."
            }),
        ),
        "zh" => (
            "zh_CN",
            "id_ID",
            "en_US",
            "AMVGateway — 开源 Rust AI 网关、模型路由与编程代理 CLI",
            "基于 Rust 构建的开源统一 AI 网关与模型路由器，支持 42+ AI 提供商（OpenAI、Gemini、Claude、DeepSeek、Groq、OpenRouter、Mistral、Grok、Together、Fireworks、Cerebras、Z.AI、Ollama）。支持消费者 OAuth（Codex/Claude/Copilot）、Combo Chains 组合链、RTK Token 压缩、429/5xx 自动故障转移、RBAC 及 AMV CLI v3.4.0。",
            "AMVGateway, AMV CLI, 编程代理 CLI, Rust AI 网关, OpenAI 兼容路由, Anthropic Messages API, OpenAI Responses API, 模型组合链, 统一 AI 网关, LLM 自动故障转移, SSE 流式传输, 响应缓存, Token 配额, 成本追踪, OpenRouter PKCE OAuth, 代码库记忆, 自托管 AI 路由, Gemini, Claude, DeepSeek, Groq, Ollama, PT AMV Studio Development, ai.amvsd.id",
            "AMVGateway — 开源 Rust AI 网关与模型路由器（42+ 提供商）",
            "通过单一端点路由 42+ AI 提供商（OpenAI、Gemini、Claude、DeepSeek、Groq、OpenRouter、Mistral、Grok、Together、Fireworks、Cerebras、Ollama），支持组合链、429/5xx 自动故障转移、RBAC 与实时成本追踪。",
            "AMVGateway — 开源 Rust AI 网关与模型路由器（42+ 提供商）",
            "基于 Rust 的统一 AI 网关，支持 42+ AI 提供商、组合链、优先级自动故障转移（429/5xx）、OpenAI Responses 与 Anthropic Messages API、缓存及 AMV CLI v3.4.0。",
            "基于 Rust 的开源统一 OpenAI 兼容 AI 网关与模型路由器，支持 42+ AI 提供商、组合链、优先级自动故障转移、OpenAI Responses 与 Anthropic Messages API、多密钥轮换、RBAC、成本追踪及 AMV 编程代理 CLI v3.4.0。",
            "3 步快速使用 AMVGateway 与 AMV CLI",
            "快速安装 AMV 编程代理 CLI 并通过单一 AMVGateway 端点路由 42+ AI 提供商。",
            json!([
                {
                    "@type": "HowToStep",
                    "position": 1,
                    "name": "连接 AI 提供商或消费者 OAuth",
                    "text": "打开 AMVGateway 控制台 https://ai.amvsd.id/console，选择 42+ 预设提供商或通过 OpenRouter PKCE、ChatGPT/Codex、Claude Pro 或 GitHub Copilot 登录。"
                },
                {
                    "@type": "HowToStep",
                    "position": 2,
                    "name": "创建网关 API 密钥（自定义或无限配额）",
                    "text": "在 API Keys 标签页创建 amv_... 密钥，可设置每日 Token 配额或 0（无限）以及模型/提供商级 RBAC 权限。"
                },
                {
                    "@type": "HowToStep",
                    "position": 3,
                    "name": "运行 AMV CLI 或 OpenAI/Anthropic SDK",
                    "text": "执行 curl -fsSL https://ai.amvsd.id/install-cli.sh | sh 安装 AMV CLI v3.4.0 并运行 amv --tui，或将 SDK 的 base_url 指向 https://ai.amvsd.id/api/v1。"
                }
            ]),
            json!([
                {
                    "@type": "Question",
                    "name": "什么是 AMVGateway？",
                    "acceptedAnswer": {
                        "@type": "Answer",
                        "text": "AMVGateway 是基于 Rust 的开源统一 AI 网关，可通过单一端点 /api/v1/chat/completions 路由 42+ AI 提供商（OpenAI、Gemini、Claude、DeepSeek、Groq、OpenRouter、Mistral、Grok、Together、Fireworks、Cerebras、Ollama 等）。"
                    }
                },
                {
                    "@type": "Question",
                    "name": "AMVGateway 的自动故障转移和模型组合链如何工作？",
                    "acceptedAnswer": {
                        "@type": "Answer",
                        "text": "当主提供商返回 402、429 或 5xx 状态码时，AMVGateway 会按优先级或组合链顺序（combo:<slug>）自动切换到下一个可用提供商，不中断应用流程。"
                    }
                },
                {
                    "@type": "Question",
                    "name": "AMVGateway 是否兼容 Anthropic Claude Code 和 OpenAI Responses API？",
                    "acceptedAnswer": {
                        "@type": "Answer",
                        "text": "是的。除了 /api/v1/chat/completions 和 /api/v1/embeddings，AMVGateway 还提供 /api/v1/messages（Anthropic Messages 格式）和 /api/v1/responses（OpenAI Responses 格式）并支持自动格式转换。"
                    }
                },
                {
                    "@type": "Question",
                    "name": "AMVGateway 是否支持响应缓存、RBAC 和成本追踪？",
                    "acceptedAnswer": {
                        "@type": "Answer",
                        "text": "是的。相同的非流式请求会命中缓存并返回 x-amv-cache: HIT 响应头；每个网关 API 密钥（amv_...）支持模型/提供商 RBAC 限制、每日 Token 配额和实时美元成本估算。"
                    }
                },
                {
                    "@type": "Question",
                    "name": "如何在 AMVGateway 中安装 Skill 和插件？",
                    "acceptedAnswer": {
                        "@type": "Answer",
                        "text": "通过 AMVGateway 控制台或 AMV CLI（/skill install），您可以安装 guardrail/cache/webhook/rtk-token-saver 插件，并从 URL、GitHub 或本地路径导入 SKILL.md 指令。"
                    }
                }
            ]),
            json!({
                "nav_label": "主导航",
                "nav_home": "首页",
                "nav_docs": "API 文档",
                "nav_console": "网关控制台",
                "nav_sitemap": "网站地图",
                "h1": "AMVGateway — 面向所有模型的统一 AI 网关",
                "intro": "通过单一端点 /api/v1/chat/completions 路由所有 LLM 请求（OpenAI、Gemini、Claude 到 Ollama）。基于 Rust 构建，具备极低延迟、429/5xx 优先级自动故障转移、SSE 流式传输和响应缓存。",
                "cta_start": "立即开始",
                "cta_github": "查看 GitHub",
                "features_title": "核心特性",
                "features": [
                    { "title": "优先级自动故障转移：", "desc": "发生 429 或 5xx 错误时按优先级自动切换到备用提供商。" },
                    { "title": "OpenAI 兼容 API：", "desc": "只需将 SDK 的 base URL 指向 /api/v1/chat/completions，无需重写现有代码。" },
                    { "title": "SSE 流式传输与响应缓存：", "desc": "支持实时流式响应，同时通过重复请求缓存节省 Token 成本。" },
                    { "title": "配额控制与可扩展性：", "desc": "支持每日 Token 配额、RBAC 权限控制、插件体系及 SKILL.md 工作流。" }
                ],
                "cli_title": "AMV 编程代理 CLI v3.4.0",
                "cli_desc": "终端编程代理，支持混合/独立引擎（--hybrid、--standalone、/engine）、32 个零重复工具、AGENT/PLAN/CHAT 模式、代码库记忆、LSP 诊断、/benchmark、/fix、/review 和 /swarm。",
                "providers_title": "支持 42+ AI 提供商",
                "quickstart_title": "快速开始",
                "faq_title": "常见问题 (FAQ)",
                "faq": [
                    {
                        "q": "什么是 AMVGateway？",
                        "a": "AMVGateway 是基于 Rust 的开源统一 AI 网关，通过 /api/v1/chat/completions 路由 OpenAI、Gemini、Claude、DeepSeek、Groq、OpenRouter、Ollama 等 42+ 提供商。"
                    },
                    {
                        "q": "AMVGateway 的自动故障转移如何工作？",
                        "a": "当主提供商返回 402、429 或 5xx 时，AMVGateway 会按优先级自动切换到下一个可用提供商，确保业务不中断。"
                    }
                ],
                "footer_prefix": "由 Amrun Khakim 开发 — ",
                "footer_suffix": "，印度尼西亚北加浪岸。"
            }),
        ),
        _ => (
            "id_ID",
            "en_US",
            "zh_CN",
            "AMVGateway — Open-Source Rust AI Gateway, Model Router & Coding Agent CLI",
            "Unified AI Gateway & Model Router open-source berbasis Rust untuk 42+ provider AI (OpenAI, Gemini, Claude, DeepSeek, Groq, OpenRouter, Mistral, Grok, Together, Fireworks, Cerebras, Z.AI, Ollama). Mendukung Consumer OAuth (Codex/Claude/Copilot), Combo Chains, RTK Token Saver, auto-fallback 429/5xx, RBAC, dan AMV CLI v3.4.0.",
            "AMVGateway, AMV CLI, Coding Agent CLI, AI Gateway Indonesia, OpenAI Compatible Router, Anthropic Messages API, OpenAI Responses API, Model Combo Chains, Unified AI Gateway Rust, LLM Auto Fallback, SSE Streaming, Response Caching, Token Quota, Cost Tracking, OpenRouter PKCE OAuth, Codebase Memory, Self Hosted AI Router, Gemini, Claude, DeepSeek, Groq, Mistral, xAI Grok, Together AI, Fireworks AI, Cerebras, Ollama, PT AMV Studio Development, Amrun Khakim, ai.amvsd.id",
            "AMVGateway — Open-Source Rust AI Gateway & Model Router (42+ Providers)",
            "Rutekan 42+ provider AI (OpenAI, Gemini, Claude, DeepSeek, Groq, OpenRouter, Mistral, Grok, Together, Fireworks, Cerebras, Ollama) dalam satu endpoint dengan Combo Chains, auto-fallback 429/5xx, RBAC, dan cost tracking.",
            "AMVGateway — Open-Source Rust AI Gateway & Model Router (42+ Providers)",
            "Unified AI Gateway berbasis Rust untuk 42+ provider AI dengan Combo Chains, priority auto-fallback (429/5xx), OpenAI Responses & Anthropic Messages API, caching, dan AMV CLI v3.4.0.",
            "Unified OpenAI-compatible AI Gateway & Model Router berbasis Rust untuk 42+ provider AI dengan Combo Chains, priority auto-fallback, OpenAI Responses & Anthropic Messages API, multi-key rotation, RBAC, cost tracking, dan AMV Coding Agent CLI v3.4.0.",
            "Cara Menggunakan AMVGateway & AMV CLI dalam 3 Langkah",
            "Langkah cepat menginstal AMV Coding Agent CLI dan merutekan 42+ provider AI melalui satu endpoint AMVGateway.",
            json!([
                {
                    "@type": "HowToStep",
                    "position": 1,
                    "name": "Hubungkan Provider AI atau Consumer OAuth",
                    "text": "Buka Console AMVGateway di https://ai.amvsd.id/console lalu pilih salah satu dari 42+ preset provider atau login langsung via OpenRouter PKCE, ChatGPT/Codex, Claude Pro, atau GitHub Copilot."
                },
                {
                    "@type": "HowToStep",
                    "position": 2,
                    "name": "Buat Gateway API Key (Custom atau Unlimited)",
                    "text": "Buat key amv_... di tab API Keys dengan batas kuota harian kustom atau 0 untuk Unlimited serta aturan RBAC model/provider."
                },
                {
                    "@type": "HowToStep",
                    "position": 3,
                    "name": "Jalankan AMV CLI atau SDK OpenAI/Anthropic",
                    "text": "Install AMV CLI v3.4.0 dengan curl -fsSL https://ai.amvsd.id/install-cli.sh | sh lalu jalankan amv --tui, atau arahkan base_url SDK Anda ke https://ai.amvsd.id/api/v1."
                }
            ]),
            json!([
                {
                    "@type": "Question",
                    "name": "Apa itu AMVGateway?",
                    "acceptedAnswer": {
                        "@type": "Answer",
                        "text": "AMVGateway adalah Unified AI Gateway open-source berbasis Rust untuk merutekan 42+ provider AI (OpenAI, Gemini, Claude, DeepSeek, Groq, OpenRouter, Mistral, Grok, Together, Fireworks, Cerebras, Ollama, dan lainnya) dalam satu endpoint /api/v1/chat/completions."
                    }
                },
                {
                    "@type": "Question",
                    "name": "Bagaimana cara kerja Auto-Fallback dan Model Combo Chains pada AMVGateway?",
                    "acceptedAnswer": {
                        "@type": "Answer",
                        "text": "Jika provider utama mengembalikan status 402, 429, atau 5xx, AMVGateway otomatis berpindah ke provider aktif berikutnya berdasarkan prioritas atau urutan Combo Chain (combo:<slug>) tanpa memutus alur aplikasi."
                    }
                },
                {
                    "@type": "Question",
                    "name": "Apakah AMVGateway kompatibel dengan Anthropic Claude Code dan OpenAI Responses API?",
                    "acceptedAnswer": {
                        "@type": "Answer",
                        "text": "Ya. Selain /api/v1/chat/completions dan /api/v1/embeddings, AMVGateway menyediakan endpoint /api/v1/messages (Anthropic Messages format) dan /api/v1/responses (OpenAI Responses format) beserta translasi skema otomatis."
                    }
                },
                {
                    "@type": "Question",
                    "name": "Apakah AMVGateway mendukung Response Caching, RBAC, dan Cost Tracking?",
                    "acceptedAnswer": {
                        "@type": "Answer",
                        "text": "Ya. Request non-streaming yang identik disajikan dari cache dengan header x-amv-cache: HIT, setiap Gateway API Key (amv_...) mendukung pembatasan model/provider (RBAC), kuota token harian, serta pencatatan estimasi biaya real-time dalam USD."
                    }
                },
                {
                    "@type": "Question",
                    "name": "Bagaimana cara memasang Skill dan Plugin di AMVGateway?",
                    "acceptedAnswer": {
                        "@type": "Answer",
                        "text": "Melalui Console AMVGateway maupun AMV CLI (/skill install), Anda dapat memasang plugin guardrail/cache/webhook/rtk-token-saver dan mengimpor instruksi SKILL.md dari URL, GitHub, atau path lokal."
                    }
                }
            ]),
            json!({
                "nav_label": "Navigasi Utama",
                "nav_home": "Beranda",
                "nav_docs": "Dokumentasi API",
                "nav_console": "Console Gateway",
                "nav_sitemap": "Sitemap",
                "h1": "AMVGateway — Satu AI Gateway untuk Semua Model",
                "intro": "Arahkan seluruh permintaan LLM—dari OpenAI, Gemini, Claude, hingga Ollama—melalui satu endpoint /api/v1/chat/completions. Dibangun dengan Rust untuk latensi minimal, dilengkapi priority auto-fallback otomatis saat error 429/5xx, SSE streaming, dan response caching.",
                "cta_start": "Mulai Sekarang",
                "cta_github": "Lihat di GitHub",
                "features_title": "Fitur Utama",
                "features": [
                    { "title": "Priority Auto-Fallback:", "desc": "Otomatis beralih ke provider cadangan sesuai urutan prioritas saat terjadi error 429 atau 5xx." },
                    { "title": "OpenAI-Compatible API:", "desc": "Cukup ubah base URL ke /api/v1/chat/completions tanpa merombak kode SDK yang sudah ada." },
                    { "title": "SSE Streaming & Response Caching:", "desc": "Mendukung respons real-time sekaligus menghemat biaya token melalui caching respons berulang." },
                    { "title": "Kontrol Kuota & Ekstensibilitas:", "desc": "Batasi penggunaan token harian dan perluas kapabilitas gateway melalui sistem plugin serta SKILL.md." }
                ],
                "cli_title": "AMV Coding Agent CLI v3.4.0",
                "cli_desc": "Terminal coding agent lengkap dengan Hybrid/Standalone Engine (--hybrid, --standalone, /engine), 32 tool tanpa duplikasi, mode AGENT/PLAN/CHAT, Codebase Memory, LSP, /benchmark, /fix, /review, dan /swarm.",
                "providers_title": "42+ Provider AI yang Didukung",
                "quickstart_title": "Quick Start",
                "faq_title": "Pertanyaan Umum (FAQ)",
                "faq": [
                    {
                        "q": "Apa itu AMVGateway?",
                        "a": "AMVGateway adalah Unified AI Gateway open-source berbasis Rust untuk merutekan OpenAI, Gemini, Claude, DeepSeek, Groq, OpenRouter, dan Ollama dalam satu endpoint /api/v1/chat/completions."
                    },
                    {
                        "q": "Bagaimana cara kerja Auto-Fallback pada AMVGateway?",
                        "a": "Jika provider utama mengembalikan status 402, 429, atau 5xx, AMVGateway otomatis berpindah ke provider aktif berikutnya berdasarkan prioritas tanpa memutus alur aplikasi."
                    }
                ],
                "footer_prefix": "Dikembangkan oleh Amrun Khakim — ",
                "footer_suffix": ", Pekalongan, Indonesia."
            }),
        ),
    };

    let json_ld_obj = json!({
        "@context": "https://schema.org",
        "@graph": [
            {
                "@type": "Organization",
                "@id": "https://amvsd.id/#organization",
                "name": "PT AMV Studio Development",
                "alternateName": "AMV Studio",
                "url": "https://amvsd.id/",
                "logo": "https://ai.amvsd.id/images/amv-logo.webp",
                "founder": {
                    "@type": "Person",
                    "name": "Amrun Khakim"
                },
                "address": {
                    "@type": "PostalAddress",
                    "addressLocality": "Kabupaten Pekalongan",
                    "addressRegion": "Jawa Tengah",
                    "postalCode": "51164",
                    "addressCountry": "ID"
                },
                "sameAs": [
                    "https://github.com/amrunamv/AMVGateway",
                    "https://amvsd.id/"
                ]
            },
            {
                "@type": "WebSite",
                "@id": "https://ai.amvsd.id/#website",
                "url": canonical_url,
                "name": "AMVGateway",
                "publisher": { "@id": "https://amvsd.id/#organization" },
                "inLanguage": ["id-ID", "en-US", "zh-CN"]
            },
            {
                "@type": "SoftwareApplication",
                "@id": "https://ai.amvsd.id/#software",
                "name": "AMVGateway",
                "softwareVersion": "3.4.0",
                "applicationCategory": "DeveloperApplication",
                "operatingSystem": "Linux, macOS, Windows",
                "programmingLanguage": "Rust",
                "inLanguage": ["id-ID", "en-US", "zh-CN"],
                "url": canonical_url,
                "downloadUrl": "https://ai.amvsd.id/install.sh",
                "softwareHelp": hreflang_id,
                "image": "https://ai.amvsd.id/images/karakter-2.webp",
                "description": software_desc,
                "featureList": [
                    "42+ AI Providers (OpenAI, Gemini, Claude, DeepSeek, Groq, OpenRouter, Mistral, Grok, Qwen, Perplexity, Cohere, HuggingFace, Together, Fireworks, Cerebras, NVIDIA NIM, SambaNova, Moonshot, Z.AI, DeepInfra, SiliconFlow, Novita, LM Studio, vLLM, Ollama, Muse)",
                    "Consumer Subscription OAuth (OpenAI Codex, Claude Pro/Max, GitHub Copilot, OpenRouter PKCE) with Auto-Refresh",
                    "RTK Token Saver Plugin & CLI Compressor (20-40% input token savings on git diff, trees, and logs)",
                    "Model Combo Chains & Priority Auto-Fallback (402/429/5xx)",
                    "OpenAI Chat Completions, Responses API, Embeddings & Anthropic Messages API",
                    "Per-Key RBAC, Unlimited/Custom Daily Token Quota, RPM Limiter & Real-Time USD Cost Tracking",
                    "AMV Coding Agent CLI v3.4.0 with Hybrid/Standalone Engine, 32 Zero-Duplicate Tools, Pure-ANSI TUI, LSP & Knowledge Graph"
                ],
                "license": "https://opensource.org/licenses/MIT",
                "author": { "@id": "https://amvsd.id/#organization" },
                "offers": [
                    {
                        "@type": "Offer",
                        "name": "Self-Hosted BYOK (MIT Open-Source)",
                        "price": "0",
                        "priceCurrency": "IDR",
                        "availability": "https://schema.org/InStock"
                    },
                    {
                        "@type": "Offer",
                        "name": "Hosted Cloud BYOK Pro",
                        "price": "49000",
                        "priceCurrency": "IDR",
                        "priceSpecification": {
                            "@type": "UnitPriceSpecification",
                            "price": "49000",
                            "priceCurrency": "IDR",
                            "billingDuration": "P1M"
                        },
                        "availability": "https://schema.org/InStock"
                    }
                ],
                "dateModified": "2026-12-05"
            },
            {
                "@type": "WebPage",
                "@id": format!("{canonical_url}#webpage"),
                "url": canonical_url,
                "name": title,
                "description": description,
                "inLanguage": og_locale.replace('_', "-"),
                "isPartOf": { "@id": "https://ai.amvsd.id/#website" },
                "about": { "@id": "https://ai.amvsd.id/#software" },
                "dateModified": "2026-12-05",
                "speakable": {
                    "@type": "SpeakableSpecification",
                    "cssSelector": ["h1", "#architecture", "#faq"]
                }
            },
            {
                "@type": "BreadcrumbList",
                "itemListElement": if base_path == "/" {
                    json!([
                        {
                            "@type": "ListItem",
                            "position": 1,
                            "name": "Home",
                            "item": "https://ai.amvsd.id/"
                        }
                    ])
                } else {
                    json!([
                        {
                            "@type": "ListItem",
                            "position": 1,
                            "name": "Home",
                            "item": "https://ai.amvsd.id/"
                        },
                        {
                            "@type": "ListItem",
                            "position": 2,
                            "name": title,
                            "item": canonical_url
                        }
                    ])
                }
            },
            {
                "@type": "WebAPI",
                "@id": "https://ai.amvsd.id/#api",
                "name": "AMVGateway Unified AI API",
                "url": "https://ai.amvsd.id/api/v1/chat/completions",
                "documentation": "https://ai.amvsd.id/openapi.json",
                "provider": { "@id": "https://amvsd.id/#organization" }
            },
            {
                "@type": "FAQPage",
                "inLanguage": og_locale.replace('_', "-"),
                "mainEntity": faqs
            },
            {
                "@type": "HowTo",
                "inLanguage": og_locale.replace('_', "-"),
                "name": howto_name,
                "description": howto_desc,
                "step": howto_steps
            }
        ]
    });

    let (title, description, og_title, og_description, twitter_title, twitter_description) =
        match (base_path, lang) {
            ("/privacy", "en") => (
                "Privacy Policy — AMVGateway (ai.amvsd.id)",
                "How AMVGateway and PT AMV Studio Development handle BYOK credentials, SHA-256 gateway keys, telemetry, and QRIS verification.",
                "Privacy Policy — AMVGateway",
                "How AMVGateway handles BYOK credentials, SHA-256 gateway keys, and privacy.",
                "Privacy Policy — AMVGateway",
                "Privacy policy for AMVGateway, Hosted BYOK Console, and AMV CLI.",
            ),
            ("/privacy", "zh") => (
                "隐私政策 — AMVGateway (ai.amvsd.id)",
                "了解 AMVGateway 与 PT AMV Studio Development 如何处理 BYOK 凭据、SHA-256 网关密钥、日志及 QRIS 核验信息。",
                "隐私政策 — AMVGateway",
                "AMVGateway BYOK 凭据与隐私保护说明。",
                "隐私政策 — AMVGateway",
                "AMVGateway 网关与 AMV CLI 隐私政策。",
            ),
            ("/privacy", _) => (
                "Kebijakan Privasi — AMVGateway (ai.amvsd.id)",
                "Penjelasan pengelolaan kredensial BYOK, hash SHA-256 Gateway Key, log penggunaan, dan verifikasi QRIS pada AMVGateway.",
                "Kebijakan Privasi — AMVGateway",
                "Pengelolaan kredensial BYOK, keamanan key SHA-256, dan privasi di AMVGateway.",
                "Kebijakan Privasi — AMVGateway",
                "Kebijakan privasi resmi AMVGateway & AMV CLI oleh PT AMV Studio Development.",
            ),
            ("/terms", "en") => (
                "Terms of Service — AMVGateway (ai.amvsd.id)",
                "Terms governing the MIT open-source AMVGateway software, Hosted Cloud BYOK Pro (QRIS AMVSD), and acceptable use.",
                "Terms of Service — AMVGateway",
                "Terms of Service for AMVGateway open-source & Hosted Cloud BYOK Pro.",
                "Terms of Service — AMVGateway",
                "Terms of Service for AMVGateway & Hosted BYOK Pro.",
            ),
            ("/terms", "zh") => (
                "服务条款 — AMVGateway (ai.amvsd.id)",
                "AMVGateway 开源软件（MIT）与 Hosted Cloud BYOK Pro（QRIS AMVSD）服务条款与使用规范。",
                "服务条款 — AMVGateway",
                "AMVGateway 与托管云 BYOK Pro 服务条款。",
                "服务条款 — AMVGateway",
                "AMVGateway 网关与托管云服务条款。",
            ),
            ("/terms", _) => (
                "Syarat & Ketentuan — AMVGateway (ai.amvsd.id)",
                "Syarat dan ketentuan penggunaan perangkat lunak open-source AMVGateway (MIT) dan layanan Hosted Cloud BYOK Pro via QRIS AMVSD.",
                "Syarat & Ketentuan — AMVGateway",
                "Syarat dan ketentuan AMVGateway open-source serta Hosted Cloud BYOK Pro.",
                "Syarat & Ketentuan — AMVGateway",
                "Syarat & Ketentuan layanan AMVGateway oleh PT AMV Studio Development.",
            ),
            ("/disclaimer", "en") => (
                "Disclaimer — AMVGateway (ai.amvsd.id)",
                "Disclaimer regarding third-party AI model outputs, non-affiliation with upstream providers, and MIT AS-IS warranty.",
                "Disclaimer — AMVGateway",
                "Disclaimer for third-party AI outputs and MIT AS-IS software.",
                "Disclaimer — AMVGateway",
                "Official disclaimer for AMVGateway and AMV CLI.",
            ),
            ("/disclaimer", "zh") => (
                "免责声明 — AMVGateway (ai.amvsd.id)",
                "关于第三方 AI 模型输出、无官方品牌关联及 MIT 开源协议按原样（AS IS）提供的免责声明。",
                "免责声明 — AMVGateway",
                "AMVGateway 第三方 AI 输出与开源协议免责声明。",
                "免责声明 — AMVGateway",
                "AMVGateway 与 AMV CLI 免责声明。",
            ),
            ("/disclaimer", _) => (
                "Penafian (Disclaimer) — AMVGateway (ai.amvsd.id)",
                "Penafian terkait keluaran model AI pihak ketiga, ketiadaan afiliasi merek provider, dan ketentuan garansi AS IS Lisensi MIT.",
                "Penafian (Disclaimer) — AMVGateway",
                "Batasan tanggung jawab keluaran AI pihak ketiga dan lisensi MIT AMVGateway.",
                "Penafian (Disclaimer) — AMVGateway",
                "Penafian resmi AMVGateway & AMV CLI oleh PT AMV Studio Development.",
            ),
            _ => (
                title,
                description,
                og_title,
                og_description,
                twitter_title,
                twitter_description,
            ),
        };

    let json_ld = serde_json::to_string_pretty(&json_ld_obj).unwrap_or_default();

    let payload = json!({
        "html_lang": lang,
        "og_locale": og_locale,
        "og_locale_alt_1": og_locale_alt_1,
        "og_locale_alt_2": og_locale_alt_2,
        "canonical_url": canonical_url,
        "hreflang_id": hreflang_id,
        "hreflang_en": hreflang_en,
        "hreflang_zh": hreflang_zh,
        "hreflang_default": hreflang_default,
        "title": title,
        "description": description,
        "keywords": keywords,
        "og_title": og_title,
        "og_description": og_description,
        "twitter_title": twitter_title,
        "twitter_description": twitter_description,
        "json_ld": json_ld,
        "noscript": noscript,
    });

    (lang, payload)
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn parses_supported_languages_with_id_default() {
        assert_eq!(parse_lang(None), "id");
        assert_eq!(parse_lang(Some("foo=bar")), "id");
        assert_eq!(parse_lang(Some("lang=id")), "id");
        assert_eq!(parse_lang(Some("lang=en")), "en");
        assert_eq!(parse_lang(Some("foo=1&lang=zh&bar=2")), "zh");
        assert_eq!(parse_lang(Some("lang=fr")), "id");
    }

    #[test]
    fn builds_distinct_canonical_and_hreflang_urls_per_language() {
        let (lang_en, payload_en) = build_seo_payload("/docs", Some("lang=en"));
        assert_eq!(lang_en, "en");
        assert_eq!(payload_en["canonical_url"], "https://ai.amvsd.id/docs?lang=en");
        assert_eq!(payload_en["hreflang_id"], "https://ai.amvsd.id/docs");
        assert_eq!(payload_en["hreflang_en"], "https://ai.amvsd.id/docs?lang=en");
        assert_eq!(payload_en["hreflang_zh"], "https://ai.amvsd.id/docs?lang=zh");
        assert_eq!(payload_en["hreflang_default"], "https://ai.amvsd.id/docs");
        assert_eq!(payload_en["og_locale"], "en_US");

        let (lang_zh, payload_zh) = build_seo_payload("/", Some("lang=zh"));
        assert_eq!(lang_zh, "zh");
        assert_eq!(payload_zh["canonical_url"], "https://ai.amvsd.id/?lang=zh");
        assert_eq!(payload_zh["og_locale"], "zh_CN");

        let json_ld_str = payload_zh["json_ld"].as_str().expect("json_ld string");
        let parsed: serde_json::Value = serde_json::from_str(json_ld_str).expect("valid json-ld");
        assert_eq!(parsed["@graph"][1]["inLanguage"], json!(["id-ID", "en-US", "zh-CN"]));
    }
}
