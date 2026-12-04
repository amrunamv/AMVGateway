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
            title: '42+ Provider AI yang Didukung',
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
                    title: 'Combo Chains, Circuit Breaker & Fallback',
                    desc: 'Susun rantai model (combo:coding) & auto-fallback 402/429/5xx dengan isolasi circuit breaker 30 detik.',
                },
                {
                    title: 'Consumer OAuth & Multi-Key Rotation',
                    desc: 'Hubungkan ChatGPT/Codex, Claude Pro/Max, GitHub Copilot, & OpenRouter PKCE dengan auto-refresh + pooling banyak API key.',
                },
                {
                    title: 'RTK Token Saver & Response Caching',
                    desc: 'Kompresi otomatis git diff/tree/log (hemat 20–40% token input) plus caching respons berulang ber-TTL.',
                },
                {
                    title: 'RBAC, Unlimited Quota & Cost Tracking',
                    desc: 'Batasi model/provider per key, kuota harian kustom atau Unlimited (0), pelacakan biaya USD real-time, & Prometheus /api/metrics.',
                },
            ],
            mascotTitle: 'Siap Jalankan Gateway AI Anda?',
            mascotDesc: 'Kelola 42+ provider, Combo Chains, plugin RTK, dan pantau routing tree 4-tahap secara realtime di Console.',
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
            badge: 'AMV Coding Agent CLI v3.1.0',
            title: 'Terminal Coding Agent Lengkap — Setara Antigravity & Claude Code',
            subtitle:
                'Jalankan `amv` (`--tui` Pure-ANSI atau REPL) dengan Mode Engine Hybrid/Standalone (`--hybrid` / `--standalone`), 32 Tools (0 duplikat), Parallel Swarm, Worktree, `/benchmark`, `/fix`, dan `/review`.',
            items: [
                {
                    cmd: '--tui · --hybrid · --standalone · /engine',
                    title: 'Pure-ANSI TUI, Hybrid Engine & Type-Ahead',
                    desc: 'Animasi progress bar, live `PLAN` sidebar, ketik antrean perintah saat memproses, plus failover otomatis ke Ollama lokal saat offline.',
                },
                {
                    cmd: '/benchmark · /fix · /review · /swarm',
                    title: 'Multi-Model Arena, Auto-Fix & Parallel Swarm',
                    desc: 'Adu hingga 4 model paralel (`/benchmark`), self-healing test loop (`/fix`), audit `git diff` (`/review`), dan `/swarm` hingga 4 sub-agent.',
                },
                {
                    cmd: '--worktree · -c / -r · /add-dir · /undo turn',
                    title: 'Worktree Isolation, Session Resume & Multi-Dir',
                    desc: 'Isolasi eksperimen git (`--worktree`), lanjutkan sesi terakhir (`-c` / `-r`), akses lintas direktori (`/add-dir`), serta `/checkpoint` & `/restore`.',
                },
                {
                    cmd: 'define_subagent · schedule · browser · workflow',
                    title: 'Subagent Registry, Scheduler, Browser & DAG',
                    desc: 'Persona subagent kustom (`define_subagent`), timer/cron (`schedule_task`), screenshot headless (`browser_action`), dan orkestrasi Python (`run_workflow`).',
                },
                {
                    cmd: '/lsp · /mcp · /index · /map · .claude/commands',
                    title: 'LSP, MCP (Tools+Resources) & Custom Commands',
                    desc: 'Integrasi LSP + MCP stdio/HTTP/SSE, Codebase Knowledge Graph (`trace_symbol`), serta custom commands dari `.amv/commands/*.md` & `.claude/commands/*.md`.',
                },
                {
                    cmd: '/cost · /usage · /doctor · --json · amv upgrade',
                    title: 'Cost Tracking, Multi-Stack Doctor & CI/CD',
                    desc: 'Pelacakan biaya & RTK Token Saver (`/cost`), diagnosa multi-stack `/doctor`, mode pipe `--json`, serta update instan `amv update` / `amv upgrade`.',
                },
            ],
        },
        architecture: {
            title: 'Arsitektur & Keamanan Enterprise-Ready',
            subtitle:
                'Dirancang di atas Rust (Tokio + Axum) dengan jejak memori rendah dan kontrol penuh atas trafik AI Anda.',
            items: [
                {
                    title: 'OpenAI + Responses + Anthropic + Embeddings',
                    desc: 'Arahkan SDK OpenAI, Claude Code, LangChain, atau AMV CLI ke `/api/v1/chat/completions`, `/api/v1/responses`, `/api/v1/messages`, dan `/api/v1/embeddings`.',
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
            title: '42+ Supported AI Providers',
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
            badge: 'AMV Coding Agent CLI v3.1.0',
            title: 'Full Terminal Coding Agent — On Par with Antigravity & Claude Code',
            subtitle:
                'Run `amv` (Pure-ANSI `--tui` or REPL) with Hybrid/Standalone Engine (`--hybrid` / `--standalone`), 32 zero-duplicate tools, Parallel Swarm, Worktree, `/benchmark`, `/fix`, and `/review`.',
            items: [
                {
                    cmd: '--tui · --hybrid · --standalone · /engine',
                    title: 'Pure-ANSI TUI, Hybrid Engine & Type-Ahead',
                    desc: 'Animated progress bar, live `PLAN` sidebar, type-ahead command queue while running, and automatic failover to local Ollama when offline.',
                },
                {
                    cmd: '/benchmark · /fix · /review · /swarm',
                    title: 'Multi-Model Arena, Auto-Fix & Parallel Swarm',
                    desc: 'Benchmark up to 4 models side-by-side (`/benchmark`), self-healing test loop (`/fix`), `git diff` security audit (`/review`), and `/swarm`.',
                },
                {
                    cmd: '--worktree · -c / -r · /add-dir · /undo turn',
                    title: 'Worktree Isolation, Session Resume & Multi-Dir',
                    desc: 'Isolated git worktree sessions (`--worktree`), resume latest (`-c` / `-r`), cross-project `/add-dir`, plus `/checkpoint` & `/restore`.',
                },
                {
                    cmd: 'define_subagent · schedule · browser · workflow',
                    title: 'Subagent Registry, Scheduler, Browser & DAG',
                    desc: 'Custom subagent personas (`define_subagent`), timers (`schedule_task`), headless screenshots (`browser_action`), and Python workflows (`run_workflow`).',
                },
                {
                    cmd: '/lsp · /mcp · /index · /map · .claude/commands',
                    title: 'LSP, MCP (Tools+Resources) & Custom Commands',
                    desc: 'LSP + MCP stdio/HTTP/SSE, Codebase Knowledge Graph (`trace_symbol`), and custom commands from `.amv/commands/*.md` & `.claude/commands/*.md`.',
                },
                {
                    cmd: '/cost · /usage · /doctor · --json · amv upgrade',
                    title: 'Cost Tracking, Multi-Stack Doctor & CI/CD',
                    desc: 'Session cost & RTK Token Saver (`/cost`), multi-stack `/doctor`, `--json` pipe mode, and instant `amv update` / `amv upgrade`.',
                },
            ],
        },
        architecture: {
            title: 'Enterprise-Ready Architecture & Security',
            subtitle:
                'Built in Rust (Tokio + Axum) for minimal memory footprint and complete control over your AI traffic.',
            items: [
                {
                    title: 'OpenAI + Responses + Anthropic + Embeddings',
                    desc: 'Point OpenAI SDK, Claude Code, LangChain, or AMV CLI to `/api/v1/chat/completions`, `/api/v1/responses`, `/api/v1/messages`, and `/api/v1/embeddings`.',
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
            title: '支持 42+ 主流与本地 AI 模型提供商',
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
            badge: 'AMV Coding Agent CLI v3.0.0',
            title: '全功能终端编程助手 — 全面超越行业标准',
            subtitle:
                '支持轻量 REPL 与全屏 `--tui` 模式，内置持久 LSP、代码知识图谱、后台任务 `/jobs`、Git 检查点、`@image` 视觉与网关同步。',
            items: [
                {
                    cmd: '--tui · /mode · Alt+M · Ctrl+X',
                    title: '全屏 TUI、流式输出与多行输入',
                    desc: '支持全屏 curses TUI (`--tui`)、无 Emoji 思考动画、`"""..."""` 多行输入、`@file`/`@image` 视觉附件与 `!shell` 直通。',
                },
                {
                    cmd: '/lsp · get_diagnostics · /mcp',
                    title: '持久 LSP 与 MCP (stdio + HTTP/SSE)',
                    desc: '内置 rust-analyzer、pyright、tsserver、gopls、dart 持久 LSP 诊断，并支持 stdio 与 HTTP/SSE MCP 服务。',
                },
                {
                    cmd: '/jobs · /checkpoint · /undo turn',
                    title: '后台任务与 Git 检查点回滚',
                    desc: '支持后台运行构建/服务（`/jobs`）、按轮次撤销（`/undo turn`）以及 `/checkpoint` 与 `/restore` 恢复。',
                },
                {
                    cmd: '/index · /map · query_graph',
                    title: '代码知识图谱与仓库架构图',
                    desc: '构建符号调用关系图谱（`trace_symbol`）、生成项目架构图（`/map`）并在 `.amv/artifacts/` 持久化产物。',
                },
                {
                    cmd: '/permissions · /skill sync · /hook',
                    title: '细粒度权限、Skill 同步与 Hook',
                    desc: '支持 `.amv/permissions.json`（`allow`/`ask`/`deny`）、从网关同步技能（`/skill sync`）与生命周期钩子。',
                },
                {
                    cmd: '/usage · /commit · --json · amv update',
                    title: '配额查询、自动提交与 CI/CD 管道',
                    desc: '支持 `/usage` 配额查询、`/commit` 规范提交、`stdin` 管道 + `--json` 输出及 `amv update` 一键升级。',
                },
            ],
        },
        architecture: {
            title: '企业级 Rust 架构与安全隔离',
            subtitle: '基于 Rust（Tokio + Axum）打造，极低内存占用并完全掌控您的 AI 流量。',
            items: [
                {
                    title: 'OpenAI + Responses + Anthropic + Embeddings',
                    desc: '支持 /api/v1/chat/completions、/api/v1/responses、/api/v1/messages 与 /api/v1/embeddings。',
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
