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
                    title: 'Priority Auto-Fallback',
                    desc: 'Otomatis beralih ke provider cadangan sesuai urutan prioritas saat terjadi error 429 atau 5xx.',
                },
                {
                    title: 'OpenAI-Compatible API',
                    desc: 'Cukup ubah base URL ke /api/v1/chat/completions tanpa merombak kode SDK yang sudah ada.',
                },
                {
                    title: 'SSE Streaming & Response Caching',
                    desc: 'Mendukung respons real-time sekaligus menghemat biaya token melalui caching respons berulang.',
                },
                {
                    title: 'Kontrol Kuota & Ekstensibilitas',
                    desc: 'Batasi penggunaan token harian per API key dan perluas kapabilitas gateway melalui plugin serta SKILL.md.',
                },
            ],
            mascotTitle: 'Siap Jalankan Gateway AI Anda?',
            mascotDesc: 'Kelola provider, plugin, skill, dan pantau aliran AI secara realtime di Console.',
            mascotCta: 'Masuk ke Console',
        },
        faq: {
            title: 'Pertanyaan Umum (FAQ)',
            subtitle: 'Ringkasan teknis mengenai arsitektur, auto-fallback, caching, dan keamanan AMVGateway.',
            items: [
                {
                    q: 'Apa itu AMVGateway?',
                    a: 'Unified AI Gateway & Model Router open-source berbasis Rust yang kompatibel penuh dengan OpenAI (/api/v1/chat/completions) untuk menghubungkan Gemini, OpenAI, Claude, DeepSeek, Groq, OpenRouter, Muse AI, dan Ollama.',
                },
                {
                    q: 'Bagaimana cara kerja Auto-Fallback Lintas Provider?',
                    a: 'Setiap provider memiliki prioritas. Jika provider utama gagal (402, 429, atau 5xx), AMVGateway otomatis berpindah ke provider cadangan berikutnya dan menyesuaikan default_model-nya.',
                },
                {
                    q: 'Bagaimana cara menggunakan AMV Coding Agent CLI di Terminal?',
                    a: 'Install via 1 baris perintah (install-cli.sh / install-cli.ps1), lalu jalankan `amv`. Tersedia mode AGENT (coding live baca/tulis/edit/run_command), PLAN (arsitek read-only), CHAT, Auto-Approve (/auto), dan pindah direktori (/cd).',
                },
                {
                    q: 'Apakah AMV CLI punya Codebase Memory, Web Search, Skill & Hook?',
                    a: 'Ya. Tersedia /index & /memory (.amv/codebase_index.json), Artifact Store (/artifacts), pencarian web live (search_web & /web), installer skill (/skill install <url|owner/repo|path>), lifecycle hooks (/hook), serta /fork (/frok) & /resume.',
                },
                {
                    q: 'Apakah mendukung OAuth, Caching, Kuota, Plugin & Skill?',
                    a: 'Ya. Mendukung koneksi API Key & OAuth 2.0, response cache 5 menit (x-amv-cache: HIT), kuota token harian per key amv_..., plugin guardrail/webhook, serta impor SKILL.md.',
                },
            ],
        },
        cliAgent: {
            badge: 'AMV Coding Agent CLI v2.5.0',
            title: 'Terminal Coding Agent Lengkap — Bukan Sekadar Chat',
            subtitle:
                'Jalankan `amv` langsung di direktori proyek Anda dengan kemampuan baca/edit/uji kode mandiri, memori codebase persisten, pencarian web, skill installer, dan lifecycle hooks.',
            items: [
                {
                    cmd: '/mode agent | plan | chat',
                    title: 'Coding Live & Auto-Approve',
                    desc: 'Inspeksi file, edit kode terarah, jalankan build/test otomatis, dan undo instan (/undo) dengan kontrol Auto-Approve (/auto on|off).',
                },
                {
                    cmd: '/index · /memory · /artifacts',
                    title: 'Codebase Memory & Artifact Store',
                    desc: 'Indeks simbol proyek per-workspace ke .amv/codebase_index.json serta simpan rencana & catatan arsitektur persisten di .amv/artifacts/.',
                },
                {
                    cmd: '/web <query> · search_web',
                    title: 'Pencarian Web Live & Fetch URL',
                    desc: 'Agent dan pengguna dapat mencari dokumentasi, error, atau referensi terbaru langsung dari terminal lalu membaca kontennya via fetch_url.',
                },
                {
                    cmd: '/skill install <src> · /hook',
                    title: 'Skill Installer & Lifecycle Hooks',
                    desc: 'Install SKILL.md dari URL, GitHub owner/repo, atau path lokal, serta pasang hook pre_tool, post_tool, dan on_session_start di .amv/hooks.json.',
                },
                {
                    cmd: '/fork · /sessions · /resume',
                    title: 'Session Branching & Resume',
                    desc: 'Buat cabang percakapan kapan saja (/fork atau /frok), daftar semua sesi workspace, dan pulihkan konteks sebelumnya dengan /resume.',
                },
                {
                    cmd: '/model · /cd · /changelog · /doctor',
                    title: 'Multi-Workspace & Diagnostik',
                    desc: 'Pilih model langsung dari server (/model), berpindah antar proyek (/cd), pantau rilis & git log (/changelog), serta cek kesehatan gateway (/doctor).',
                },
            ],
        },
        architecture: {
            title: 'Arsitektur & Keamanan Enterprise-Ready',
            subtitle: 'Dirancang di atas Rust (Tokio + Axum) dengan jejak memori rendah dan kontrol penuh atas trafik AI Anda.',
            items: [
                {
                    title: 'Endpoint Tunggal OpenAI-Compatible',
                    desc: 'Gunakan SDK OpenAI, LangChain, cURL, atau AMV CLI ke /api/v1/chat/completions & /api/v1/models dengan dukungan penuh tool calling.',
                },
                {
                    title: 'Hash SHA-256 & Isolasi Kuota',
                    desc: 'Setiap key amv_... di-hash SHA-256 di database dengan batas kuota token harian dan pencatatan penggunaan asinkron.',
                },
                {
                    title: 'Plugin Guardrail & Webhook',
                    desc: 'Aktifkan system-guard, pii-redactor, response-cache, dan webhook-alert langsung dari Console tanpa ubah kode aplikasi.',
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
                    title: 'Priority Auto-Fallback',
                    desc: 'Automatically switches to backup providers in priority order whenever 429 or 5xx errors occur.',
                },
                {
                    title: 'OpenAI-Compatible API',
                    desc: 'Simply point your base URL to /api/v1/chat/completions without rewriting existing SDK code.',
                },
                {
                    title: 'SSE Streaming & Response Caching',
                    desc: 'Supports real-time streaming while cutting token costs through repeat response caching.',
                },
                {
                    title: 'Quota Control & Extensibility',
                    desc: 'Enforce daily token limits per API key and extend gateway capabilities with plugins and SKILL.md.',
                },
            ],
            mascotTitle: 'Ready to Run Your AI Gateway?',
            mascotDesc: 'Manage providers, plugins, skills, and monitor AI traffic in real time from the Console.',
            mascotCta: 'Open Console',
        },
        faq: {
            title: 'Frequently Asked Questions',
            subtitle: 'Technical overview of AMVGateway architecture, auto-fallback, caching, and security.',
            items: [
                {
                    q: 'What is AMVGateway?',
                    a: 'An open-source Rust Unified AI Gateway & Model Router fully compatible with OpenAI (/api/v1/chat/completions) connecting Gemini, OpenAI, Claude, DeepSeek, Groq, OpenRouter, Muse AI, and Ollama.',
                },
                {
                    q: 'How does Cross-Provider Auto-Fallback work?',
                    a: 'Each provider has a priority number. If the primary provider fails (402, 429, or 5xx), AMVGateway automatically routes to the next active provider using its default_model.',
                },
                {
                    q: 'How do I use AMV Coding Agent CLI in my Terminal?',
                    a: 'Install with 1 command (install-cli.sh / install-cli.ps1) and run `amv`. Includes AGENT mode (live file read/write/edit/run_command), PLAN (read-only architect), CHAT, Auto-Approve (/auto), and directory switching (/cd).',
                },
                {
                    q: 'Does AMV CLI include Codebase Memory, Web Search, Skills & Hooks?',
                    a: 'Yes. Includes /index & /memory (.amv/codebase_index.json), Artifact Store (/artifacts), live web search (search_web & /web), skill installer (/skill install <url|owner/repo|path>), lifecycle hooks (/hook), and /fork & /resume.',
                },
                {
                    q: 'Does it support OAuth, Caching, Quotas, Plugins & Skills?',
                    a: 'Yes. Supports API Key & OAuth 2.0 connections, 5-minute response caching (x-amv-cache: HIT), daily token quotas per amv_... key, guardrail plugins, and SKILL.md imports.',
                },
            ],
        },
        cliAgent: {
            badge: 'AMV Coding Agent CLI v2.5.0',
            title: 'Full Terminal Coding Agent — Beyond Simple Chat',
            subtitle:
                'Run `amv` directly inside any project directory with autonomous code inspection/editing/testing, persistent codebase memory, live web search, skill installer, and lifecycle hooks.',
            items: [
                {
                    cmd: '/mode agent | plan | chat',
                    title: 'Live Coding & Auto-Approve',
                    desc: 'Inspect files, make surgical edits, run build/test checks, and instant /undo with configurable Auto-Approve (/auto on|off).',
                },
                {
                    cmd: '/index · /memory · /artifacts',
                    title: 'Codebase Memory & Artifact Store',
                    desc: 'Index per-workspace symbols into .amv/codebase_index.json and persist plans & architecture notes in .amv/artifacts/.',
                },
                {
                    cmd: '/web <query> · search_web',
                    title: 'Live Web Search & URL Fetch',
                    desc: 'Search docs, errors, and references live from the terminal or agent tool loop, then read pages via fetch_url.',
                },
                {
                    cmd: '/skill install <src> · /hook',
                    title: 'Skill Installer & Lifecycle Hooks',
                    desc: 'Install SKILL.md from URLs, GitHub owner/repo, or local paths, and configure pre_tool, post_tool, and on_session_start hooks.',
                },
                {
                    cmd: '/fork · /sessions · /resume',
                    title: 'Session Branching & Resume',
                    desc: 'Branch any conversation (/fork or /frok), list workspace snapshots, and restore prior sessions with /resume.',
                },
                {
                    cmd: '/model · /cd · /changelog · /doctor',
                    title: 'Multi-Workspace & Diagnostics',
                    desc: 'Pick live server models (/model), switch workspaces (/cd), inspect release & git history (/changelog), and run /doctor checks.',
                },
            ],
        },
        architecture: {
            title: 'Enterprise-Ready Architecture & Security',
            subtitle: 'Built in Rust (Tokio + Axum) for minimal memory footprint and complete control over your AI traffic.',
            items: [
                {
                    title: 'Single OpenAI-Compatible Endpoint',
                    desc: 'Point OpenAI SDK, LangChain, cURL, or AMV CLI to /api/v1/chat/completions & /api/v1/models with full tool-calling support.',
                },
                {
                    title: 'SHA-256 Keys & Quota Isolation',
                    desc: 'Every amv_... key is SHA-256 hashed in the database with per-key daily token limits and async usage logging.',
                },
                {
                    title: 'Guardrail Plugins & Webhooks',
                    desc: 'Enable system-guard, pii-redactor, response-cache, and webhook-alert from the Console without touching app code.',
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
            badge: 'AMV Coding Agent CLI v2.5.0',
            title: '全功能终端编程助手 — 不止于聊天',
            subtitle:
                '在任意项目目录直接运行 `amv`，具备自主读改测代码、持久化代码库记忆、实时网页搜索、Skill 安装器与生命周期 Hook。',
            items: [
                {
                    cmd: '/mode agent | plan | chat',
                    title: '实时编程与自动审批',
                    desc: '检查代码、精准编辑、自动运行构建测试，并支持 /undo 撤销与 /auto on|off 权限控制。',
                },
                {
                    cmd: '/index · /memory · /artifacts',
                    title: '代码库记忆与产物存储',
                    desc: '将工作区符号索引至 .amv/codebase_index.json，并在 .amv/artifacts/ 持久化保存规划与架构笔记。',
                },
                {
                    cmd: '/web <query> · search_web',
                    title: '实时网页搜索与抓取',
                    desc: '在终端或 Agent 工具链中实时搜索文档与报错信息，并通过 fetch_url 读取网页内容。',
                },
                {
                    cmd: '/skill install <src> · /hook',
                    title: 'Skill 安装器与生命周期 Hook',
                    desc: '支持从 URL、GitHub owner/repo 或本地路径安装 SKILL.md，并在 .amv/hooks.json 配置 pre_tool / post_tool 钩子。',
                },
                {
                    cmd: '/fork · /sessions · /resume',
                    title: '会话分支与恢复',
                    desc: '随时通过 /fork（或 /frok）分支对话，查看工作区快照列表并用 /resume 恢复上下文。',
                },
                {
                    cmd: '/model · /cd · /changelog · /doctor',
                    title: '多工作区与诊断工具',
                    desc: '实时拉取服务端模型列表（/model）、切换工作目录（/cd）、查看变更日志（/changelog）与网关体检（/doctor）。',
                },
            ],
        },
        architecture: {
            title: '企业级 Rust 架构与安全隔离',
            subtitle: '基于 Rust（Tokio + Axum）打造，极低内存占用并完全掌控您的 AI 流量。',
            items: [
                {
                    title: '统一 OpenAI 兼容接口',
                    desc: '支持 OpenAI SDK、LangChain、cURL 及 AMV CLI 直连 /api/v1/chat/completions 与 /api/v1/models，完整支持 Tool Calling。',
                },
                {
                    title: 'SHA-256 密钥与配额隔离',
                    desc: '所有 amv_... 密钥均经 SHA-256 哈希存储，支持按密钥设置每日 Token 上限与异步用量统计。',
                },
                {
                    title: '防护插件与 Webhook 告警',
                    desc: '在控制台一键启用 system-guard、pii-redactor、response-cache 与 webhook-alert，无需改动业务代码。',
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
