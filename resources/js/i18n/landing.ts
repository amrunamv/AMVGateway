export type Lang = 'id' | 'en' | 'zh';

export const TRANSLATIONS: Record<
    Lang,
    {
        nav: { docs: string; console: string; cli: string; faq: string; sitemap: string };
        hero: {
            titleStart: string;
            titleAccent: string;
            subtitlePre: string;
            subtitlePost: string;
            cliCardTitle: string;
            copy: string;
            copied: string;
            osUnix: string;
            osWin: string;
            ctaConsole: string;
            ctaDocs: string;
            ctaGetStarted: string;
            ctaGithub: string;
        };
        cliPreview: {
            title: string;
            subtitle: string;
            presetAsk: string;
            presetCmd: string;
            initialGreeting: string;
            thinking: string;
            placeholder: string;
            send: string;
        };
        serverInstall: {
            title: string;
            subtitle: string;
            tabUnix: string;
            tabWin: string;
            tabGit: string;
        };
        providers: {
            title: string;
            subtitle: string;
        };
        quickstart: {
            title: string;
            subtitlePre: string;
            subtitlePost: string;
        };
        features: {
            title: string;
            items: { title: string; desc: string }[];
            mascotTitle: string;
            mascotDesc: string;
            mascotCta: string;
        };
        faq: {
            title: string;
            subtitle: string;
            items: { q: string; a: string }[];
        };
        cliAgent: {
            badge: string;
            title: string;
            subtitle: string;
            items: { cmd: string; title: string; desc: string }[];
        };
        architecture: {
            title: string;
            subtitle: string;
            items: { title: string; desc: string }[];
        };
        footer: {
            developedBy: string;
            colPlatform: string;
            colCli: string;
            colResources: string;
            sitemapHtml: string;
            sitemapXml: string;
        };
    }
> = {
    id: {
        nav: { docs: 'Dokumentasi', console: 'Console', cli: 'AMV CLI', faq: 'FAQ', sitemap: 'Sitemap' },
        hero: {
            titleStart: 'Satu AI Gateway untuk ',
            titleAccent: 'Semua Model',
            subtitlePre:
                'Arahkan seluruh permintaan LLM—dari OpenAI, Gemini, Claude, hingga Ollama—melalui satu endpoint /api/v1/chat/completions. Dibangun dengan Rust untuk latensi minimal, priority auto-fallback 429/5xx, SSE streaming, dan response caching',
            subtitlePost: '.',
            cliCardTitle: 'Install AMV CLI (Untuk Terminal Anda)',
            copy: 'Salin',
            copied: 'Tersalin!',
            osUnix: 'Linux / macOS',
            osWin: 'Windows (PowerShell)',
            ctaConsole: 'Buka Console',
            ctaDocs: 'Dokumentasi',
            ctaGetStarted: 'Mulai Sekarang',
            ctaGithub: 'Lihat di GitHub',
        },
        cliPreview: {
            title: 'AMV CLI',
            subtitle: 'Simulasi langsung pengalaman terminal amv seperti OpenCode / Gemini CLI.',
            presetAsk: 'Tanya AI',
            presetCmd: 'Buatkan fungsi Rust cek bilangan prima',
            initialGreeting:
                'Halo! Saya AMVGateway CLI. Ketik pertanyaan atau perintah slash (/help, /model, /provider, /skill) di bawah untuk mencoba.',
            thinking: 'AMVGateway sedang berpikir...',
            placeholder: 'Ketik pertanyaan atau /help, /model, /provider, /skill, /clear...',
            send: 'Kirim',
        },
        serverInstall: {
            title: 'Install Server AMVGateway (Self-Hosted)',
            subtitle: 'Khusus jika Anda ingin menghosting server AMVGateway di VPS atau komputer sendiri.',
            tabUnix: 'Linux / macOS',
            tabWin: 'Windows (PowerShell)',
            tabGit: 'Manual Git Clone',
        },
        providers: {
            title: 'Provider AI yang Didukung',
            subtitle: 'Rutekan permintaan ke berbagai model cloud maupun lokal dari satu endpoint terpadu.',
        },
        quickstart: {
            title: 'Quick Start — OpenAI SDK Compatible',
            subtitlePre: 'Arahkan klien OpenAI Anda ke ',
            subtitlePost: ' dan ganti model kapan saja tanpa mengubah kode aplikasi.',
        },
        features: {
            title: 'Fitur Utama',
            items: [
                {
                    title: 'Circuit Breaker & Auto-Fallback',
                    desc: 'Otomatis beralih ke provider cadangan saat 429/5xx dan mengisolasi provider bermasalah selama 30 detik.',
                },
                {
                    title: 'OpenAI & Native Anthropic API',
                    desc: 'Kompatibel dengan /api/v1/chat/completions, /api/v1/embeddings, serta translasi native Anthropic /v1/messages.',
                },
                {
                    title: 'SSE Streaming & Response Caching',
                    desc: 'Mendukung live streaming sekaligus menghemat kuota token melalui caching respons berulang dengan TTL kustom.',
                },
                {
                    title: 'RPM Limiter, Kuota & /api/metrics',
                    desc: 'Kontrol kuota token harian, pembatas RPM per API key, reset otomatis, dan endpoint Prometheus /api/metrics.',
                },
            ],
            mascotTitle: 'Siap Jalankan Gateway AI Anda?',
            mascotDesc: 'Kelola provider, plugin, skill, dan pantau aliran AI secara realtime di Console.',
            mascotCta: 'Masuk ke Console',
        },
        faq: {
            title: 'Pertanyaan Umum (FAQ)',
            subtitle: 'Ringkasan teknis mengenai arsitektur, auto-fallback, MCP, dan keamanan AMVGateway.',
            items: [
                {
                    q: 'Apa itu AMVGateway?',
                    a: 'Unified AI Gateway & Model Router open-source berbasis Rust yang kompatibel penuh dengan OpenAI (/api/v1/chat/completions, /api/v1/embeddings, /api/v1/models) serta adapter native Anthropic /v1/messages.',
                },
                {
                    q: 'Bagaimana cara kerja Circuit Breaker & Auto-Fallback?',
                    a: 'Jika provider utama gagal 3 kali berturut-turut (429/5xx), circuit breaker menandainya cooldown 30 detik agar trafik langsung diarahkan ke provider cadangan tanpa membuang latensi.',
                },
                {
                    q: 'Bagaimana cara menggunakan AMV Coding Agent CLI & Shortcut-nya?',
                    a: 'Install via 1 baris perintah lalu jalankan `amv`. Tersedia mode AGENT (live streaming + grep_search + multi_edit), PLAN, CHAT, shortcut Alt+M (ganti mode), Ctrl+X (auto-approve), ESC (clear), Ctrl+C (batal), dan Ctrl+J / Alt+Enter (multi-line).',
                },
                {
                    q: 'Apakah AMV CLI mendukung MCP Server, Memory, Skill & Hook?',
                    a: 'Ya. Mendukung MCP Client (.amv/mcp.json & /mcp), Codebase Memory (/index), Artifact Store (/artifacts), web search (/web), skill installer (/skill), serta lifecycle hooks (pre_tool, post_tool, post_edit, on_session_start).',
                },
                {
                    q: 'Apakah tersedia Observability, Caching, Kuota & Plugin?',
                    a: 'Ya. Tersedia endpoint Prometheus /api/metrics, response cache TTL kustom, kuota harian + RPM rate limiter per key amv_..., OAuth auto-refresh, serta plugin aktif (system-guard, pii-redactor, response-cache, webhook-alert).',
                },
            ],
        },
        cliAgent: {
            badge: 'AMV Coding Agent CLI v2.6.0',
            title: 'Terminal Coding Agent Lengkap — Setara Standar Industri',
            subtitle:
                'Jalankan `amv` di proyek Anda dengan live SSE streaming, MCP Client, regex grep_search, multi_edit, auto-compact context, dan shortcut interaktif.',
            items: [
                {
                    cmd: '/mode · Alt+M · Ctrl+X',
                    title: 'Agent Streaming & Shortcut',
                    desc: 'Live SSE streaming di mode agent/plan/chat, ganti mode cepat (Alt+M), toggle auto-approve (Ctrl+X), ESC clear, Ctrl+C cancel, dan Ctrl+J multi-line.',
                },
                {
                    cmd: '/mcp · .amv/mcp.json',
                    title: 'MCP Client & Tool Discovery',
                    desc: 'Hubungkan AMV CLI ke MCP server eksternal (database, GitHub, browser, Docker) via stdio JSON-RPC dan jalankan tool-nya langsung di loop agent.',
                },
                {
                    cmd: 'grep_search · multi_edit · /undo',
                    title: 'Regex Grep, Multi-Edit & Auto-Compact',
                    desc: 'Pencarian kode regex + glob filter, multi-edit atomik dalam 1 file, auto-compact konteks otomatis, serta /undo aman.',
                },
                {
                    cmd: '/index · /memory · /artifacts',
                    title: 'Codebase Memory & Artifact Store',
                    desc: 'Indeks simbol proyek per-workspace ke .amv/codebase_index.json serta simpan rencana & catatan arsitektur persisten di .amv/artifacts/.',
                },
                {
                    cmd: '/skill install <src> · /hook',
                    title: 'Skill Installer & Lifecycle Hooks',
                    desc: 'Install SKILL.md dari URL, GitHub owner/repo, atau path lokal, serta pasang hook pre_tool, post_tool, post_edit, dan on_session_start.',
                },
                {
                    cmd: '/fork · /web · /doctor · amv update',
                    title: 'Session Fork, Web Search & Self-Update',
                    desc: 'Branching sesi (/fork & /resume), pencarian web live (/web), diagnostik gateway (/doctor), dan pembaruan CLI instan via `amv update`.',
                },
            ],
        },
        architecture: {
            title: 'Arsitektur & Keamanan Enterprise-Ready',
            subtitle:
                'Dirancang di atas Rust (Tokio + Axum) dengan jejak memori rendah dan kontrol penuh atas trafik AI Anda.',
            items: [
                {
                    title: 'OpenAI + Anthropic + Embeddings',
                    desc: 'Arahkan SDK OpenAI, LangChain, cURL, atau AMV CLI ke /api/v1/chat/completions, /api/v1/embeddings & /api/v1/models dengan translasi Anthropic otomatis.',
                },
                {
                    title: 'Circuit Breaker, RPM & Prometheus',
                    desc: 'Setiap key amv_... di-hash SHA-256 dengan kuota harian, RPM limiter, circuit breaker 30 detik, dan metrik live di /api/metrics.',
                },
                {
                    title: 'Plugin Guardrail & Proteksi SSRF',
                    desc: 'Aktifkan system-guard, pii-redactor, response-cache, dan webhook-alert dari Console dengan validasi URL anti-SSRF.',
                },
            ],
        },
        footer: {
            developedBy: 'Lisensi MIT · Dikembangkan oleh',
            colPlatform: 'Platform',
            colCli: 'AMV CLI & Panduan',
            colResources: 'Sumber Daya & SEO',
            sitemapHtml: 'Peta Situs (HTML)',
            sitemapXml: 'Sitemap XML',
        },
    },
    en: {
        nav: { docs: 'Docs', console: 'Console', cli: 'AMV CLI', faq: 'FAQ', sitemap: 'Sitemap' },
        hero: {
            titleStart: 'One AI Gateway for ',
            titleAccent: 'Every Model',
            subtitlePre:
                'Route every LLM request—from OpenAI, Gemini, Claude, to Ollama—through a single /api/v1/chat/completions endpoint. Built in Rust for minimal latency, 429/5xx priority auto-fallback, SSE streaming, and response caching',
            subtitlePost: '.',
            cliCardTitle: 'Install AMV CLI (For Your Terminal)',
            copy: 'Copy',
            copied: 'Copied!',
            osUnix: 'Linux / macOS',
            osWin: 'Windows (PowerShell)',
            ctaConsole: 'Open Console',
            ctaDocs: 'Documentation',
            ctaGetStarted: 'Get Started',
            ctaGithub: 'View on GitHub',
        },
        cliPreview: {
            title: 'AMV CLI',
            subtitle: 'Live simulation of the amv terminal experience like OpenCode / Gemini CLI.',
            presetAsk: 'Ask AI',
            presetCmd: 'Write a Rust function to check prime numbers',
            initialGreeting:
                'Hello! I am AMVGateway CLI. Type a question or slash command (/help, /model, /provider, /skill) below to try.',
            thinking: 'AMVGateway is thinking...',
            placeholder: 'Type a question or /help, /model, /provider, /skill, /clear...',
            send: 'Send',
        },
        serverInstall: {
            title: 'Install AMVGateway Server (Self-Hosted)',
            subtitle: 'Use this if you want to host your own AMVGateway server on a VPS or local machine.',
            tabUnix: 'Linux / macOS',
            tabWin: 'Windows (PowerShell)',
            tabGit: 'Manual Git Clone',
        },
        providers: {
            title: 'Supported AI Providers',
            subtitle: 'Route seamlessly across cloud and local AI models from one unified endpoint.',
        },
        quickstart: {
            title: 'Quick Start — OpenAI SDK Compatible',
            subtitlePre: 'Point any OpenAI client to ',
            subtitlePost: ' and switch models anytime without changing your application code.',
        },
        features: {
            title: 'Core Features',
            items: [
                {
                    title: 'Circuit Breaker & Auto-Fallback',
                    desc: 'Automatically fails over on 429/5xx and isolates unhealthy providers for 30s to avoid wasted latency.',
                },
                {
                    title: 'OpenAI & Native Anthropic API',
                    desc: 'Compatible with /api/v1/chat/completions, /api/v1/embeddings, and native Anthropic /v1/messages translation.',
                },
                {
                    title: 'SSE Streaming & Response Caching',
                    desc: 'Supports real-time streaming while cutting token costs through repeat caching with custom TTL.',
                },
                {
                    title: 'RPM Limiter, Quotas & /api/metrics',
                    desc: 'Enforce daily token quotas, per-key RPM rate limits, scheduled resets, and Prometheus /api/metrics.',
                },
            ],
            mascotTitle: 'Ready to Run Your AI Gateway?',
            mascotDesc: 'Manage providers, plugins, skills, and monitor AI traffic in real time from the Console.',
            mascotCta: 'Open Console',
        },
        faq: {
            title: 'Frequently Asked Questions',
            subtitle: 'Technical overview of AMVGateway architecture, auto-fallback, MCP, and security.',
            items: [
                {
                    q: 'What is AMVGateway?',
                    a: 'An open-source Rust Unified AI Gateway & Model Router compatible with OpenAI (/api/v1/chat/completions, /api/v1/embeddings, /api/v1/models) plus a native Anthropic /v1/messages adapter.',
                },
                {
                    q: 'How do Circuit Breaker & Auto-Fallback work?',
                    a: 'After 3 consecutive 429/5xx failures, the circuit breaker cools down that provider for 30 seconds and routes directly to the next active provider.',
                },
                {
                    q: 'How do I use AMV Coding Agent CLI & its Shortcuts?',
                    a: 'Install in 1 line and run `amv`. Supports AGENT streaming + grep_search + multi_edit, PLAN, CHAT, Alt+M (cycle mode), Ctrl+X (auto-approve), ESC (clear), Ctrl+C (cancel), and Ctrl+J / Alt+Enter (multi-line).',
                },
                {
                    q: 'Does AMV CLI support MCP Servers, Memory, Skills & Hooks?',
                    a: 'Yes. Includes an MCP Client (.amv/mcp.json & /mcp), Codebase Memory (/index), Artifact Store (/artifacts), live web search (/web), skill installer (/skill), and lifecycle hooks (pre_tool, post_tool, post_edit, on_session_start).',
                },
                {
                    q: 'Does it include Observability, Caching, Quotas & Plugins?',
                    a: 'Yes. Exposes Prometheus /api/metrics, custom-TTL response cache, daily token quotas + RPM limiter per amv_... key, OAuth auto-refresh, and active plugins (system-guard, pii-redactor, response-cache, webhook-alert).',
                },
            ],
        },
        cliAgent: {
            badge: 'AMV Coding Agent CLI v2.6.0',
            title: 'Full Terminal Coding Agent — Industry-Standard Parity',
            subtitle:
                'Run `amv` in any project with live agent SSE streaming, MCP Client, regex grep_search, multi_edit, auto-compact context, and interactive shortcuts.',
            items: [
                {
                    cmd: '/mode · Alt+M · Ctrl+X',
                    title: 'Agent Streaming & Shortcuts',
                    desc: 'Live SSE streaming across agent/plan/chat, cycle mode (Alt+M), toggle auto-approve (Ctrl+X), ESC clear, Ctrl+C cancel, and Ctrl+J multi-line.',
                },
                {
                    cmd: '/mcp · .amv/mcp.json',
                    title: 'MCP Client & Tool Discovery',
                    desc: 'Connect AMV CLI to external MCP servers (databases, GitHub, browser, Docker) via stdio JSON-RPC right inside the agent loop.',
                },
                {
                    cmd: 'grep_search · multi_edit · /undo',
                    title: 'Regex Grep, Multi-Edit & Auto-Compact',
                    desc: 'Regex search with glob filters, atomic multi-edit in a single file, automatic context compaction, and safe /undo.',
                },
                {
                    cmd: '/index · /memory · /artifacts',
                    title: 'Codebase Memory & Artifact Store',
                    desc: 'Index per-workspace symbols into .amv/codebase_index.json and persist plans & architecture notes in .amv/artifacts/.',
                },
                {
                    cmd: '/skill install <src> · /hook',
                    title: 'Skill Installer & Lifecycle Hooks',
                    desc: 'Install SKILL.md from URLs, GitHub owner/repo, or local paths, and configure pre_tool, post_tool, post_edit, and on_session_start hooks.',
                },
                {
                    cmd: '/fork · /web · /doctor · amv update',
                    title: 'Session Fork, Web Search & Self-Update',
                    desc: 'Branch conversations (/fork & /resume), search the live web (/web), run /doctor diagnostics, and self-update via `amv update`.',
                },
            ],
        },
        architecture: {
            title: 'Enterprise-Ready Architecture & Security',
            subtitle:
                'Built in Rust (Tokio + Axum) for minimal memory footprint and complete control over your AI traffic.',
            items: [
                {
                    title: 'OpenAI + Anthropic + Embeddings',
                    desc: 'Point OpenAI SDK, LangChain, cURL, or AMV CLI to /api/v1/chat/completions, /api/v1/embeddings & /api/v1/models with native Anthropic translation.',
                },
                {
                    title: 'Circuit Breaker, RPM & Prometheus',
                    desc: 'SHA-256 hashed amv_... keys with daily token quotas, RPM rate limiting, 30s circuit breakers, and live /api/metrics.',
                },
                {
                    title: 'Guardrail Plugins & SSRF Protection',
                    desc: 'Enable system-guard, pii-redactor, response-cache, and webhook-alert from the Console with built-in SSRF validation.',
                },
            ],
        },
        footer: {
            developedBy: 'MIT License · Developed by',
            colPlatform: 'Platform',
            colCli: 'AMV CLI & Guides',
            colResources: 'Resources & SEO',
            sitemapHtml: 'Sitemap (HTML)',
            sitemapXml: 'Sitemap XML',
        },
    },
    zh: {
        nav: { docs: '文档', console: '控制台', cli: 'AMV CLI', faq: '常见问题', sitemap: '网站地图' },
        hero: {
            titleStart: '统一 AI 网关，连接',
            titleAccent: '所有大模型',
            subtitlePre:
                '通过统一的 /api/v1/chat/completions 接口路由 OpenAI、Gemini、Claude 与 Ollama。基于 Rust 打造极低延迟，内置 429/5xx 优先级自动故障转移、SSE 流式输出与响应缓存',
            subtitlePost: '。',
            cliCardTitle: '安装 AMV CLI（终端工具）',
            copy: '复制',
            copied: '已复制!',
            osUnix: 'Linux / macOS',
            osWin: 'Windows (PowerShell)',
            ctaConsole: '打开控制台',
            ctaDocs: '阅读文档',
            ctaGetStarted: '立即开始',
            ctaGithub: '查看 GitHub',
        },
        cliPreview: {
            title: 'AMV CLI',
            subtitle: '像 OpenCode / Gemini CLI 一样在终端中直接体验交互式 AI 对话。',
            presetAsk: '提问 AI',
            presetCmd: '用 Rust 写一个判断质数的函数',
            initialGreeting:
                '你好！我是 AMVGateway CLI。请在下方输入问题或斜杠命令（/help, /model, /provider, /skill）进行体验。',
            thinking: 'AMVGateway 正在思考...',
            placeholder: '输入问题或 /help, /model, /provider, /skill, /clear...',
            send: '发送',
        },
        serverInstall: {
            title: '安装 AMVGateway 服务端（自托管）',
            subtitle: '如果您希望在自己的 VPS 或本地服务器上部署 AMVGateway 服务端，请使用以下命令。',
            tabUnix: 'Linux / macOS',
            tabWin: 'Windows (PowerShell)',
            tabGit: '手动 Git 克隆',
        },
        providers: {
            title: '支持的 AI 模型提供商',
            subtitle: '通过单一统一接口无缝路由云端与本地大模型。',
        },
        quickstart: {
            title: '快速开始 — 兼容 OpenAI SDK',
            subtitlePre: '只需将任何 OpenAI 客户端的 Base URL 指向 ',
            subtitlePost: '，即可随时切换模型而无需修改业务代码。',
        },
        features: {
            title: '核心特性',
            items: [
                {
                    title: '优先级自动故障转移',
                    desc: '当主提供商返回 429 或 5xx 错误时，按优先级自动切换至备用提供商。',
                },
                {
                    title: '兼容 OpenAI 接口',
                    desc: '只需将 Base URL 指向 /api/v1/chat/completions，无需重写现有 SDK 代码。',
                },
                {
                    title: 'SSE 流式输出与响应缓存',
                    desc: '支持实时流式响应，并通过重复请求缓存大幅节省 Token 成本。',
                },
                {
                    title: '配额控制与可扩展性',
                    desc: '支持按密钥限制每日 Token 配额，并通过插件系统与 SKILL.md 扩展网关能力。',
                },
            ],
            mascotTitle: '准备好启动您的 AI 网关了吗？',
            mascotDesc: '在控制台管理提供商、插件、技能并实时监控 AI 路由状态。',
            mascotCta: '进入控制台',
        },
        faq: {
            title: '常见问题 (FAQ)',
            subtitle: '关于 AMVGateway 架构、自动故障转移、缓存与安全机制的技术说明。',
            items: [
                {
                    q: '什么是 AMVGateway？',
                    a: '基于 Rust 构建的开源统一 AI 网关与模型路由器，完全兼容 OpenAI (/api/v1/chat/completions) 接口，支持连接 Gemini、OpenAI、Claude、DeepSeek、Groq、OpenRouter、Muse AI 和 Ollama。',
                },
                {
                    q: '跨提供商自动故障转移如何工作？',
                    a: '每个提供商都设有优先级。当主提供商失败（402、429 或 5xx）时，AMVGateway 会自动切换至下一个活跃提供商并使用其默认模型。',
                },
                {
                    q: '如何在终端中使用 AMV Coding Agent CLI？',
                    a: '通过一行命令（install-cli.sh / install-cli.ps1）安装后运行 `amv`。支持 AGENT 模式（读写编辑文件与执行命令）、PLAN（只读架构规划）、CHAT、自动审批（/auto）以及目录切换（/cd）。',
                },
                {
                    q: 'AMV CLI 是否支持代码库记忆、网页搜索、Skill 安装与 Hook？',
                    a: '支持。内置 /index 与 /memory（.amv/codebase_index.json）、持久化产物存储（/artifacts）、实时网页搜索（search_web 与 /web）、/skill install、生命周期钩子（/hook）以及 /fork 与 /resume。',
                },
                {
                    q: '是否支持 OAuth、缓存、配额、插件与技能？',
                    a: '支持。涵盖 API Key 与 OAuth 2.0 认证、5 分钟响应缓存 (x-amv-cache: HIT)、按 amv_... 密钥划分的每日 Token 配额、防护插件以及 SKILL.md 导入。',
                },
            ],
        },
        cliAgent: {
            badge: 'AMV Coding Agent CLI v2.6.0',
            title: '全功能终端编程助手 — 对标行业旗舰',
            subtitle:
                '在任意项目目录运行 `amv`，支持 Agent SSE 流式输出、MCP Client、正则 grep_search、multi_edit、自动上下文压缩与快捷键。',
            items: [
                {
                    cmd: '/mode · Alt+M · Ctrl+X',
                    title: 'Agent 流式输出与快捷键',
                    desc: 'agent/plan/chat 全模式实时流式输出，支持 Alt+M 切换模式、Ctrl+X 自动审批、ESC 清空、Ctrl+C 取消与 Ctrl+J 多行输入。',
                },
                {
                    cmd: '/mcp · .amv/mcp.json',
                    title: 'MCP Client 与工具发现',
                    desc: '通过 stdio JSON-RPC 连接外部 MCP 服务（数据库、GitHub、浏览器、Docker），直接在 Agent 工具链中调用。',
                },
                {
                    cmd: 'grep_search · multi_edit · /undo',
                    title: '正则搜索、批量编辑与自动压缩',
                    desc: '支持带 Glob 过滤的正则检索、单文件原子级 multi_edit、自动上下文压缩与安全 /undo。',
                },
                {
                    cmd: '/index · /memory · /artifacts',
                    title: '代码库记忆与产物存储',
                    desc: '将工作区符号索引至 .amv/codebase_index.json，并在 .amv/artifacts/ 持久化保存规划与架构笔记。',
                },
                {
                    cmd: '/skill install <src> · /hook',
                    title: 'Skill 安装器与生命周期 Hook',
                    desc: '支持安装 SKILL.md，并配置 pre_tool、post_tool、post_edit 与 on_session_start 钩子。',
                },
                {
                    cmd: '/fork · /web · /doctor · amv update',
                    title: '会话分支、搜索与自更新',
                    desc: '支持 /fork 与 /resume 会话分支、实时网页搜索（/web）、网关体检（/doctor）及 `amv update` 一键升级。',
                },
            ],
        },
        architecture: {
            title: '企业级 Rust 架构与安全隔离',
            subtitle: '基于 Rust（Tokio + Axum）打造，极低内存占用并完全掌控您的 AI 流量。',
            items: [
                {
                    title: 'OpenAI + Anthropic + Embeddings',
                    desc: '支持 /api/v1/chat/completions、/api/v1/embeddings 与 /api/v1/models，内置 Anthropic 原生 /v1/messages 转换。',
                },
                {
                    title: '熔断器、RPM 限流与 Prometheus',
                    desc: 'SHA-256 密钥隔离、每日配额自动重置、RPM 限流、30 秒熔断保护与 /api/metrics 实时监控指标。',
                },
                {
                    title: '防护插件与 SSRF 防护',
                    desc: '在控制台启用 system-guard、pii-redactor、response-cache 与 webhook-alert，内置防 SSRF URL 校验。',
                },
            ],
        },
        footer: {
            developedBy: 'MIT 开源协议 · 开发者：',
            colPlatform: '平台入口',
            colCli: 'AMV CLI 与指南',
            colResources: '资源与站点地图',
            sitemapHtml: '网站地图 (HTML)',
            sitemapXml: 'Sitemap XML',
        },
    },
};
