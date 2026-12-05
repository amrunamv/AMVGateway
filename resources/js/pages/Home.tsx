import { Head, Link, usePage } from '@inertiajs/react';
import { useEffect, useState } from 'react';

import InteractiveCliPreview from '../components/InteractiveCliPreview';
import { Lang, TRANSLATIONS } from '../i18n/landing';

const PROVIDERS = [
    {
        name: 'OpenAI / ChatGPT',
        slug: 'openai',
        icon: '/images/providers/openai.svg',
        url: 'https://api.openai.com/v1',
    },
    {
        name: 'Google Gemini',
        slug: 'gemini',
        icon: '/images/providers/gemini.svg',
        url: 'https://generativelanguage.googleapis.com/v1beta/openai',
    },
    {
        name: 'Anthropic Claude',
        slug: 'claude',
        icon: '/images/providers/claude.svg',
        url: 'https://api.anthropic.com/v1',
    },
    { name: 'DeepSeek', slug: 'deepseek', icon: '/images/providers/deepseek.svg', url: 'https://api.deepseek.com/v1' },
    { name: 'Groq', slug: 'groq', icon: '/images/providers/groq.svg', url: 'https://api.groq.com/openai/v1' },
    { name: 'Ollama', slug: 'ollama', icon: '/images/providers/ollama.svg', url: 'http://127.0.0.1:11434/v1' },
    { name: 'Mistral AI', slug: 'mistral', icon: '/images/providers/mistral.svg', url: 'https://api.mistral.ai/v1' },
    { name: 'xAI Grok', slug: 'grok', icon: '/images/providers/grok.svg', url: 'https://api.x.ai/v1' },
    {
        name: 'Qwen',
        slug: 'qwen',
        icon: '/images/providers/qwen.svg',
        url: 'https://dashscope-intl.aliyuncs.com/compatible-mode/v1',
    },
    { name: 'Muse AI', slug: 'muse', icon: '/images/providers/muse.svg', url: 'Custom / OpenAI-compatible' },
    {
        name: 'OpenRouter',
        slug: 'openrouter',
        icon: '/images/providers/openrouter.svg',
        url: 'https://openrouter.ai/api/v1',
    },
    {
        name: 'Perplexity',
        slug: 'perplexity',
        icon: '/images/providers/perplexity.svg',
        url: 'https://api.perplexity.ai',
    },
    {
        name: 'Cohere',
        slug: 'cohere',
        icon: '/images/providers/cohere.svg',
        url: 'https://api.cohere.ai/compatibility/v1',
    },
    {
        name: 'HuggingFace',
        slug: 'huggingface',
        icon: '/images/providers/huggingface.svg',
        url: 'https://router.huggingface.co/v1',
    },
    {
        name: 'Together AI',
        slug: 'together',
        icon: '/images/providers/together.svg',
        url: 'https://api.together.xyz/v1',
    },
    {
        name: 'Fireworks AI',
        slug: 'fireworks',
        icon: '/images/providers/fireworks.svg',
        url: 'https://api.fireworks.ai/inference/v1',
    },
    {
        name: 'Cerebras',
        slug: 'cerebras',
        icon: '/images/providers/cerebras.svg',
        url: 'https://api.cerebras.ai/v1',
    },
    {
        name: 'NVIDIA NIM',
        slug: 'nvidia',
        icon: '/images/providers/nvidia.svg',
        url: 'https://integrate.api.nvidia.com/v1',
    },
    {
        name: 'SambaNova',
        slug: 'sambanova',
        icon: '/images/providers/sambanova.svg',
        url: 'https://api.sambanova.ai/v1',
    },
    {
        name: 'Moonshot Kimi',
        slug: 'moonshot',
        icon: '/images/providers/moonshot.svg',
        url: 'https://api.moonshot.cn/v1',
    },
];

const EXTRA_PROVIDERS = [
    'Z.AI GLM',
    'Zhipu BigModel',
    'MiniMax',
    'SiliconFlow',
    'DeepInfra',
    'Novita AI',
    'Nebius Studio',
    'Hyperbolic',
    'Chutes AI',
    'Featherless',
    'Kluster AI',
    'Lambda',
    'Lepton AI',
    'AI21 Jamba',
    'Reka AI',
    'StepFun',
    '01.AI Yi',
    'Baichuan',
    'ByteDance Doubao',
    'GitHub Models',
    'LM Studio',
    'vLLM / TGI',
];

const SNIPPETS: Record<string, string> = {
    cURL: `curl -X POST https://ai.amvsd.id/api/v1/chat/completions \\
  -H "Authorization: Bearer amv_your_gateway_key" \\
  -H "Content-Type: application/json" \\
  -d '{
    "model": "gpt-4o-mini",
    "messages": [{ "role": "user", "content": "Halo AMVGateway!" }]
  }'`,
    Python: `from openai import OpenAI

client = OpenAI(
    base_url="https://ai.amvsd.id/api/v1",
    api_key="amv_your_gateway_key",
)

res = client.chat.completions.create(
    model="gemini-2.5-flash",
    messages=[{"role": "user", "content": "Explain Rust in 1 sentence."}],
)
print(res.choices[0].message.content)`,
    'Node.js': `import OpenAI from "openai";

const client = new OpenAI({
  baseURL: "https://ai.amvsd.id/api/v1",
  apiKey: "amv_your_gateway_key",
});

const res = await client.chat.completions.create({
  model: "deepseek-chat",
  messages: [{ role: "user", content: "Hello from Node.js!" }],
});
console.log(res.choices[0].message.content);`,
    Embeddings: `curl -X POST https://ai.amvsd.id/api/v1/embeddings \\
  -H "Authorization: Bearer amv_your_gateway_key" \\
  -H "Content-Type: application/json" \\
  -d '{
    "model": "text-embedding-3-small",
    "input": "AMVGateway Unified AI Router"
  }'`,
    'AMV CLI': `# Headless + JSONL streaming & guardrails
amv -C . --mode agent --auto --json-events --max-turns 20 --max-tokens 40000 "Audit dan perbaiki test"

# Benchmark & self-optimize harness
amv eval spec.json
amv optimize spec.json

# Persistent JSON-RPC / MCP stdio server
amv serve --stdio`,
};

const FOCUS_RING = 'focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-blue-700';

const INTERACTIVE_BTN = 'transition-all duration-150 ease-out active:scale-[0.98]';

const CARD_LIFT =
    'transition-all duration-200 ease-out hover:-translate-y-0.5 hover:border-slate-300 hover:shadow-[0_10px_28px_-14px_rgba(15,23,42,0.14)]';

export default function Home() {
    const pageProps = usePage<{ lang?: Lang; seo?: { title?: string; description?: string } }>().props;
    const [lang, setLang] = useState<Lang>(() => {
        if (typeof window !== 'undefined') {
            const urlLang = new URLSearchParams(window.location.search).get('lang');
            if (urlLang === 'id' || urlLang === 'en' || urlLang === 'zh') return urlLang;
            if (pageProps.lang === 'id' || pageProps.lang === 'en' || pageProps.lang === 'zh') {
                return pageProps.lang;
            }
            const saved = window.localStorage.getItem('amv_lang');
            if (saved === 'id' || saved === 'en' || saved === 'zh') return saved;
        }
        return 'id';
    });
    const t = TRANSLATIONS[lang];

    useEffect(() => {
        if (typeof document !== 'undefined') {
            document.documentElement.lang = lang;
        }
    }, [lang]);

    function switchLang(next: Lang) {
        setLang(next);
        if (typeof window !== 'undefined') {
            window.localStorage.setItem('amv_lang', next);
            const url = new URL(window.location.href);
            if (next === 'id') {
                url.searchParams.delete('lang');
            } else {
                url.searchParams.set('lang', next);
            }
            window.history.replaceState({}, '', `${url.pathname}${url.search}${url.hash}`);
        }
    }

    const [cliTab, setCliTab] = useState<'unix' | 'win'>('unix');
    const [serverTab, setServerTab] = useState<'unix' | 'win' | 'git'>('unix');
    const [codeTab, setCodeTab] = useState<'cURL' | 'Python' | 'Node.js' | 'Embeddings' | 'AMV CLI'>('cURL');
    const [copiedCli, setCopiedCli] = useState(false);
    const [copiedServer, setCopiedServer] = useState(false);
    const [copiedCode, setCopiedCode] = useState(false);
    const [copiedSlug, setCopiedSlug] = useState<string | null>(null);
    const [showAllProviders, setShowAllProviders] = useState(false);
    const [mobileNavOpen, setMobileNavOpen] = useState(false);
    const [qrisOpen, setQrisOpen] = useState(false);
    const [copiedNmid, setCopiedNmid] = useState(false);

    useEffect(() => {
        if (!qrisOpen && !mobileNavOpen) return;
        function handleKeyDown(e: KeyboardEvent) {
            if (e.key === 'Escape') {
                if (qrisOpen) setQrisOpen(false);
                if (mobileNavOpen) setMobileNavOpen(false);
            }
        }
        window.addEventListener('keydown', handleKeyDown);
        return () => window.removeEventListener('keydown', handleKeyDown);
    }, [qrisOpen, mobileNavOpen]);

    const cliCmd =
        cliTab === 'unix'
            ? 'curl -fsSL https://ai.amvsd.id/install-cli.sh | sh'
            : 'irm https://ai.amvsd.id/install-cli.ps1 | iex';

    const serverCmd =
        serverTab === 'unix'
            ? 'curl -fsSL https://ai.amvsd.id/install.sh | sh'
            : serverTab === 'win'
              ? 'irm https://ai.amvsd.id/install.ps1 | iex'
              : 'git clone https://github.com/amrunamv/AMVGateway.git && cd AMVGateway && cp .env.example .env && npm install && npm run build && laravel migrate && npm run dev';

    function copyCli() {
        void navigator.clipboard?.writeText(cliCmd);
        setCopiedCli(true);
        setTimeout(() => setCopiedCli(false), 1800);
    }

    function copyServer() {
        void navigator.clipboard?.writeText(serverCmd);
        setCopiedServer(true);
        setTimeout(() => setCopiedServer(false), 1800);
    }

    function copyCode() {
        void navigator.clipboard?.writeText(SNIPPETS[codeTab]);
        setCopiedCode(true);
        setTimeout(() => setCopiedCode(false), 1800);
    }

    function copyProviderSlug(slug: string) {
        void navigator.clipboard?.writeText(slug);
        setCopiedSlug(slug);
        setTimeout(() => setCopiedSlug((cur) => (cur === slug ? null : cur)), 1500);
    }

    function copyNmid() {
        void navigator.clipboard?.writeText('ID1026520211099');
        setCopiedNmid(true);
        setTimeout(() => setCopiedNmid(false), 1800);
    }

    const extraProvidersLabel =
        lang === 'zh'
            ? showAllProviders
                ? '收起额外 22+ 提供商'
                : '展开查看全部 22+ 兼容提供商'
            : lang === 'en'
              ? showAllProviders
                  ? 'Hide 22+ additional providers'
                  : 'Show 22+ additional OpenAI-compatible providers'
              : showAllProviders
                ? 'Sembunyikan 22+ provider lainnya'
                : 'Lihat 22+ provider kompatibel lainnya';

    return (
        <div className="min-h-screen overflow-x-hidden bg-[#FAF9F7] text-[#0F172A]">
            <Head
                title={
                    lang === 'zh'
                        ? 'AMVGateway: 开源 Rust AI 网关、模型路由与编程代理 CLI'
                        : lang === 'en'
                          ? 'AMVGateway: Open-Source Rust AI Gateway, Model Router & Coding Agent CLI'
                          : 'AMVGateway: Unified AI Gateway Open-Source Rust, Router Model & Coding Agent CLI'
                }
            >
                <meta
                    name="description"
                    content={
                        lang === 'zh'
                            ? '基于 Rust 构建的开源统一 AI 网关与模型路由器，支持 42+ AI 提供商、Combo Chains、RTK Token 压缩、429/5xx 自动故障转移及 AMV CLI v3.2.0。'
                            : lang === 'en'
                              ? 'Open-source Rust Unified AI Gateway & Model Router for 42+ AI providers with Combo Chains, RTK Token Saver, 429/5xx auto-fallback, RBAC, and AMV CLI v3.2.0.'
                              : 'Unified AI Gateway & Model Router open-source berbasis Rust untuk 42+ provider AI dengan Combo Chains, RTK Token Saver, auto-fallback 429/5xx, RBAC, dan AMV CLI v3.2.0.'
                    }
                />
            </Head>

            <header className="sticky top-0 z-20 border-b border-slate-200 bg-[#FAF9F7]/95 backdrop-blur-sm">
                <div className="mx-auto flex max-w-6xl items-center justify-between gap-2 px-3 py-2.5 sm:gap-3 sm:px-6 sm:py-3">
                    <Link href="/" className={`flex shrink-0 items-center rounded ${FOCUS_RING}`}>
                        <img
                            src="/images/amv-gateway-logo.webp?v=4"
                            alt="AMVGateway"
                            width={826}
                            height={293}
                            decoding="async"
                            className="h-6 w-[68px] object-contain sm:h-9 sm:w-[101px]"
                        />
                    </Link>

                    <nav
                        aria-label="Primary"
                        className="flex min-w-0 items-center gap-1.5 text-xs font-semibold text-slate-700 sm:gap-3"
                    >
                        <a
                            href="#cli-agent"
                            className={`hidden rounded px-2 py-1.5 hover:text-slate-950 md:inline-block ${FOCUS_RING}`}
                        >
                            {t.nav.cli}
                        </a>
                        <a
                            href="#providers"
                            className={`hidden rounded px-2 py-1.5 hover:text-slate-950 lg:inline-block ${FOCUS_RING}`}
                        >
                            Providers
                        </a>
                        <a
                            href="#pricing"
                            className={`hidden rounded px-2 py-1.5 hover:text-slate-950 md:inline-block ${FOCUS_RING}`}
                        >
                            {t.nav.pricing}
                        </a>
                        <Link
                            href="/docs"
                            className={`hidden rounded px-2 py-1.5 hover:text-slate-950 sm:inline-block ${FOCUS_RING}`}
                        >
                            {t.nav.docs}
                        </Link>
                        <a
                            href="#faq"
                            className={`hidden rounded px-2 py-1.5 hover:text-slate-950 md:inline-block ${FOCUS_RING}`}
                        >
                            {t.nav.faq}
                        </a>
                        <Link
                            href="/console"
                            className={`inline-flex min-h-[40px] items-center rounded-md border border-slate-300 bg-white px-2.5 py-1.5 text-slate-900 transition-colors hover:border-blue-700 hover:text-blue-700 sm:min-h-[36px] sm:px-3 ${FOCUS_RING}`}
                        >
                            {t.nav.console}
                        </Link>

                        <div
                            role="group"
                            aria-label="Language"
                            className="inline-flex shrink-0 rounded-md border border-slate-300 bg-white p-0.5 text-[11px] font-bold"
                        >
                            {(
                                [
                                    { code: 'id', label: 'ID' },
                                    { code: 'en', label: 'EN' },
                                    { code: 'zh', label: '中文' },
                                ] as const
                            ).map((opt) => (
                                <button
                                    key={opt.code}
                                    type="button"
                                    aria-pressed={lang === opt.code}
                                    onClick={() => switchLang(opt.code)}
                                    className={`min-h-[36px] cursor-pointer rounded px-2 py-1 transition-colors sm:min-h-[28px] sm:py-0.5 ${FOCUS_RING} ${
                                        lang === opt.code
                                            ? 'bg-blue-700 text-white'
                                            : 'text-slate-700 hover:bg-slate-100 hover:text-slate-950'
                                    }`}
                                >
                                    {opt.label}
                                </button>
                            ))}
                        </div>

                        <button
                            type="button"
                            aria-expanded={mobileNavOpen}
                            aria-label="Toggle navigation menu"
                            onClick={() => setMobileNavOpen((prev) => !prev)}
                            className={`inline-flex min-h-[44px] min-w-[44px] cursor-pointer items-center justify-center rounded-md border border-slate-300 bg-white text-slate-800 hover:bg-slate-100 md:hidden ${FOCUS_RING}`}
                        >
                            {mobileNavOpen ? (
                                <svg
                                    aria-hidden="true"
                                    viewBox="0 0 24 24"
                                    fill="none"
                                    stroke="currentColor"
                                    strokeWidth={2}
                                    strokeLinecap="round"
                                    strokeLinejoin="round"
                                    className="h-5 w-5"
                                >
                                    <path d="M18 6 6 18" />
                                    <path d="m6 6 12 12" />
                                </svg>
                            ) : (
                                <svg
                                    aria-hidden="true"
                                    viewBox="0 0 24 24"
                                    fill="none"
                                    stroke="currentColor"
                                    strokeWidth={2}
                                    strokeLinecap="round"
                                    strokeLinejoin="round"
                                    className="h-5 w-5"
                                >
                                    <path d="M4 6h16" />
                                    <path d="M4 12h16" />
                                    <path d="M4 18h16" />
                                </svg>
                            )}
                        </button>
                    </nav>
                </div>

                {mobileNavOpen && (
                    <div className="amv-panel-in border-t border-slate-200 bg-white px-4 py-3 md:hidden">
                        <div className="flex flex-col gap-1 text-sm font-semibold text-slate-800">
                            <Link
                                href="/docs"
                                onClick={() => setMobileNavOpen(false)}
                                className={`flex min-h-[44px] items-center rounded px-2 hover:bg-slate-100 ${FOCUS_RING}`}
                            >
                                {t.nav.docs}
                            </Link>
                            <a
                                href="#cli-agent"
                                onClick={() => setMobileNavOpen(false)}
                                className={`flex min-h-[44px] items-center rounded px-2 hover:bg-slate-100 ${FOCUS_RING}`}
                            >
                                {t.nav.cli}
                            </a>
                            <a
                                href="#providers"
                                onClick={() => setMobileNavOpen(false)}
                                className={`flex min-h-[44px] items-center rounded px-2 hover:bg-slate-100 ${FOCUS_RING}`}
                            >
                                {t.providers.title}
                            </a>
                            <a
                                href="#pricing"
                                onClick={() => setMobileNavOpen(false)}
                                className={`flex min-h-[44px] items-center rounded px-2 hover:bg-slate-100 ${FOCUS_RING}`}
                            >
                                {t.nav.pricing}
                            </a>
                            <a
                                href="#install-server"
                                onClick={() => setMobileNavOpen(false)}
                                className={`flex min-h-[44px] items-center rounded px-2 hover:bg-slate-100 ${FOCUS_RING}`}
                            >
                                {t.serverInstall.title}
                            </a>
                            <a
                                href="#faq"
                                onClick={() => setMobileNavOpen(false)}
                                className={`flex min-h-[44px] items-center rounded px-2 hover:bg-slate-100 ${FOCUS_RING}`}
                            >
                                {t.nav.faq}
                            </a>
                            <a
                                href="https://github.com/amrunamv/AMVGateway.git"
                                target="_blank"
                                rel="noreferrer"
                                className={`flex min-h-[44px] items-center rounded px-2 hover:bg-slate-100 ${FOCUS_RING}`}
                            >
                                GitHub
                            </a>
                        </div>
                    </div>
                )}
            </header>

            <main className="mx-auto max-w-6xl space-y-12 overflow-x-hidden px-4 py-6 sm:space-y-24 sm:px-6 sm:py-14">
                <section className="grid items-center gap-8 lg:grid-cols-12 lg:gap-12">
                    <div className="min-w-0 lg:col-span-7">
                        <h1 className="text-balance text-[1.875rem] font-bold leading-[1.15] tracking-tight text-slate-950 sm:text-5xl lg:text-[3.25rem] lg:leading-[1.08]">
                            {t.hero.titleStart}
                            <span className="font-serif font-normal italic text-blue-700">{t.hero.titleAccent}</span>
                        </h1>
                        <p className="mt-4 max-w-[65ch] text-base leading-relaxed text-slate-700">
                            {t.hero.subtitlePre}
                            {t.hero.subtitlePost}
                        </p>

                        <div className="mt-7 rounded-xl border border-slate-300 bg-white p-4 shadow-[0_14px_34px_-18px_rgba(15,23,42,0.16)] sm:p-5">
                            <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
                                <span className="text-xs font-bold text-slate-900">{t.hero.cliCardTitle}</span>
                                <div className="flex flex-wrap items-center gap-2">
                                    <a
                                        href="/amv"
                                        download="amv"
                                        className={`inline-flex min-h-[44px] items-center rounded-md border border-blue-200 bg-blue-50 px-3 py-1.5 text-xs font-semibold text-blue-800 hover:bg-blue-100 sm:min-h-[34px] ${INTERACTIVE_BTN} ${FOCUS_RING}`}
                                    >
                                        Download CLI + TUI
                                    </a>
                                    <button
                                        type="button"
                                        onClick={copyCli}
                                        className={`inline-flex min-h-[44px] cursor-pointer items-center rounded-md border px-3 py-1.5 text-xs font-semibold sm:min-h-[34px] ${INTERACTIVE_BTN} ${FOCUS_RING} ${
                                            copiedCli
                                                ? 'border-emerald-600 bg-emerald-50 text-emerald-800'
                                                : 'border-slate-300 bg-white text-slate-800 hover:bg-slate-100'
                                        }`}
                                    >
                                        {copiedCli ? t.hero.copied : t.hero.copy}
                                    </button>
                                </div>
                            </div>

                            <div className="mb-3 flex flex-wrap gap-2">
                                <button
                                    type="button"
                                    aria-pressed={cliTab === 'unix'}
                                    onClick={() => setCliTab('unix')}
                                    className={`min-h-[44px] cursor-pointer rounded-md px-3.5 py-2 text-xs font-semibold transition-colors sm:min-h-[34px] sm:py-1.5 ${FOCUS_RING} ${
                                        cliTab === 'unix'
                                            ? 'bg-blue-700 text-white'
                                            : 'bg-slate-100 text-slate-800 hover:bg-slate-200'
                                    }`}
                                >
                                    {t.hero.osUnix}
                                </button>
                                <button
                                    type="button"
                                    aria-pressed={cliTab === 'win'}
                                    onClick={() => setCliTab('win')}
                                    className={`min-h-[44px] cursor-pointer rounded-md px-3.5 py-2 text-xs font-semibold transition-colors sm:min-h-[34px] sm:py-1.5 ${FOCUS_RING} ${
                                        cliTab === 'win'
                                            ? 'bg-blue-700 text-white'
                                            : 'bg-slate-100 text-slate-800 hover:bg-slate-200'
                                    }`}
                                >
                                    {t.hero.osWin}
                                </button>
                            </div>

                            <pre className="overflow-x-auto rounded-lg bg-[#0B1120] px-4 py-3 text-xs font-medium text-emerald-300">
                                <code>{cliCmd}</code>
                            </pre>

                            <div className="mt-3 flex flex-wrap items-center gap-x-3 gap-y-1.5 text-xs text-slate-700">
                                <span>
                                    TUI:{' '}
                                    <code className="rounded bg-slate-100 px-1.5 py-0.5 font-semibold text-slate-900">
                                        amv --tui
                                    </code>
                                </span>
                                <span aria-hidden="true" className="text-slate-400">
                                    /
                                </span>
                                <span>
                                    MCP/LSP:{' '}
                                    <code className="rounded bg-slate-100 px-1.5 py-0.5 font-semibold text-slate-900">
                                        amv serve --stdio
                                    </code>
                                </span>
                                <span aria-hidden="true" className="text-slate-400">
                                    /
                                </span>
                                <span>
                                    Eval:{' '}
                                    <code className="rounded bg-slate-100 px-1.5 py-0.5 font-semibold text-slate-900">
                                        amv eval
                                    </code>
                                </span>
                                <span aria-hidden="true" className="text-slate-400">
                                    /
                                </span>
                                <span>
                                    Update:{' '}
                                    <code className="rounded bg-slate-100 px-1.5 py-0.5 font-semibold text-slate-900">
                                        amv update
                                    </code>
                                </span>
                            </div>
                        </div>

                        <div className="mt-6 flex flex-wrap items-center gap-3">
                            <a
                                href="#quickstart"
                                className={`inline-flex min-h-[44px] items-center rounded-lg bg-blue-700 px-5 py-2.5 text-sm font-semibold text-white hover:bg-blue-800 ${INTERACTIVE_BTN} ${FOCUS_RING}`}
                            >
                                {t.hero.ctaGetStarted}
                            </a>
                            <Link
                                href="/console"
                                className={`inline-flex min-h-[44px] items-center rounded-lg border border-slate-300 bg-white px-5 py-2.5 text-sm font-semibold text-slate-900 hover:border-slate-400 hover:bg-slate-50 ${INTERACTIVE_BTN} ${FOCUS_RING}`}
                            >
                                {t.hero.ctaConsole}
                            </Link>
                            <div className="flex items-center gap-3 pl-1 text-xs font-semibold text-slate-700">
                                <Link href="/docs" className={`rounded px-1 py-1 hover:text-slate-950 ${FOCUS_RING}`}>
                                    {t.hero.ctaDocs}
                                </Link>
                                <span aria-hidden="true" className="text-slate-400">
                                    ·
                                </span>
                                <a
                                    href="https://github.com/amrunamv/AMVGateway"
                                    target="_blank"
                                    rel="noreferrer"
                                    className={`rounded px-1 py-1 hover:text-slate-950 ${FOCUS_RING}`}
                                >
                                    {t.hero.ctaGithub}
                                </a>
                            </div>
                        </div>
                    </div>

                    <div className="flex min-h-[200px] min-w-0 items-center justify-center sm:min-h-[320px] lg:col-span-5 lg:min-h-[380px]">
                        <InteractiveMascot
                            src="/images/karakter-2.webp?v=3"
                            alt="AMVGateway AI Router Mascot"
                            width={888}
                            height={743}
                            fetchPriority="high"
                            imgClassName="h-auto w-[220px] max-w-full object-contain sm:w-[360px] lg:w-[440px]"
                        />
                    </div>
                </section>

                <InteractiveCliPreview lang={lang} />

                <section id="architecture" className="scroll-mt-20 border-t border-slate-200 pt-12 sm:pt-16">
                    <div className="max-w-2xl">
                        <h2 className="text-2xl font-bold tracking-tight text-slate-950 sm:text-3xl">
                            {t.architecture.title}
                        </h2>
                        <p className="mt-2 text-sm leading-relaxed text-slate-700">{t.architecture.subtitle}</p>
                    </div>

                    <div className="relative mt-8 grid gap-4 sm:gap-6 md:grid-cols-3">
                        <div
                            aria-hidden="true"
                            className="pointer-events-none absolute top-9 right-16 left-16 hidden h-px bg-slate-200 md:block"
                        />
                        {t.architecture.items.map((stage, idx) => (
                            <div
                                key={stage.title}
                                className={`relative flex min-w-0 flex-col justify-between break-words rounded-xl border border-slate-200 bg-white p-5 sm:p-6 ${CARD_LIFT}`}
                            >
                                <div>
                                    <span className="inline-flex h-6 min-w-[2rem] items-center justify-center rounded bg-blue-50 px-2 font-mono text-xs font-bold tabular-nums text-blue-700 ring-1 ring-blue-200">
                                        0{idx + 1}
                                    </span>
                                    <h3 className="mt-3 text-base font-bold text-slate-950">{stage.title}</h3>
                                    <p className="mt-2 text-xs leading-relaxed text-slate-700">{stage.desc}</p>
                                </div>
                            </div>
                        ))}
                    </div>
                </section>

                <section id="cli-agent" className="scroll-mt-20 grid gap-6 sm:gap-8 lg:grid-cols-12 lg:gap-10">
                    <div className="min-w-0 lg:col-span-4">
                        <div className="lg:sticky lg:top-24">
                            <p className="font-mono text-xs font-bold text-amber-700">{t.cliAgent.badge}</p>
                            <h2 className="mt-2 text-2xl font-bold tracking-tight text-slate-950 sm:text-3xl">
                                {t.cliAgent.title}
                            </h2>
                            <p className="mt-3 text-sm leading-relaxed text-slate-700">{t.cliAgent.subtitle}</p>
                        </div>
                    </div>

                    <div className="min-w-0 divide-y divide-slate-200 rounded-xl border border-slate-200 bg-white lg:col-span-8">
                        {t.cliAgent.items.map((item) => (
                            <div
                                key={item.title}
                                className="p-5 transition-colors duration-150 hover:bg-slate-50/70 sm:p-6"
                            >
                                <code className="inline-block max-w-full break-all rounded bg-[#0B1120] px-2.5 py-1 font-mono text-[11px] font-semibold text-emerald-300">
                                    {item.cmd}
                                </code>
                                <h3 className="mt-3 text-base font-bold text-slate-950">{item.title}</h3>
                                <p className="mt-1.5 text-xs leading-relaxed text-slate-700">{item.desc}</p>
                            </div>
                        ))}
                    </div>
                </section>

                <section id="providers" className="scroll-mt-20 border-t border-slate-200 pt-12 sm:pt-16">
                    <div className="flex flex-wrap items-end justify-between gap-4">
                        <div className="max-w-2xl">
                            <h2 className="text-2xl font-bold tracking-tight text-slate-950 sm:text-3xl">
                                {t.providers.title}
                            </h2>
                            <p className="mt-1.5 text-sm text-slate-700">{t.providers.subtitle}</p>
                        </div>
                        <button
                            type="button"
                            aria-expanded={showAllProviders}
                            onClick={() => setShowAllProviders((prev) => !prev)}
                            className={`min-h-[44px] cursor-pointer rounded-md border border-slate-300 bg-white px-3.5 py-2 text-xs font-semibold text-slate-800 transition-colors hover:border-blue-700 hover:text-blue-700 sm:min-h-[36px] sm:py-1.5 ${FOCUS_RING}`}
                        >
                            {extraProvidersLabel}
                        </button>
                    </div>

                    <div className="mt-6 grid grid-cols-2 gap-3 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5">
                        {PROVIDERS.map((p) => (
                            <button
                                key={p.slug}
                                type="button"
                                title={p.url}
                                onClick={() => copyProviderSlug(p.slug)}
                                className={`group flex min-h-[88px] w-full min-w-0 cursor-pointer flex-col items-center justify-center rounded-xl border p-3.5 text-center sm:p-4 ${INTERACTIVE_BTN} ${FOCUS_RING} ${
                                    copiedSlug === p.slug
                                        ? 'border-emerald-600 bg-emerald-50/60'
                                        : 'border-slate-200 bg-white hover:-translate-y-0.5 hover:border-blue-700 hover:bg-blue-50/40 hover:shadow-[0_8px_20px_-12px_rgba(29,78,216,0.22)]'
                                }`}
                            >
                                <img
                                    src={p.icon}
                                    alt={p.name}
                                    width={32}
                                    height={32}
                                    loading="lazy"
                                    decoding="async"
                                    className="h-8 w-8 object-contain"
                                    onError={(e) => {
                                        e.currentTarget.style.display = 'none';
                                    }}
                                />
                                <span className="mt-2.5 max-w-full break-words text-xs font-bold text-slate-900">
                                    {p.name}
                                </span>
                                <code className="mt-0.5 font-mono text-[11px] font-medium text-slate-700">
                                    {copiedSlug === p.slug ? t.hero.copied : p.slug}
                                </code>
                            </button>
                        ))}
                    </div>

                    {showAllProviders && (
                        <div className="amv-panel-in mt-4 rounded-xl border border-slate-200 bg-white p-4">
                            <div className="flex flex-wrap gap-2">
                                {EXTRA_PROVIDERS.map((extra) => (
                                    <span
                                        key={extra}
                                        className="rounded-md border border-slate-200 bg-[#FAF9F7] px-2.5 py-1 text-[11px] font-semibold text-slate-800"
                                    >
                                        {extra}
                                    </span>
                                ))}
                            </div>
                        </div>
                    )}
                </section>

                <section id="quickstart" className="scroll-mt-20 grid gap-8 lg:grid-cols-12">
                    <div className="min-w-0 rounded-xl border border-slate-300 bg-white p-5 sm:p-6 lg:col-span-7">
                        <h2 className="text-xl font-bold text-slate-950">{t.quickstart.title}</h2>
                        <p className="mt-1.5 text-xs leading-relaxed text-slate-700">
                            {t.quickstart.subtitlePre}
                            <code className="font-mono font-semibold text-slate-950">https://ai.amvsd.id/api/v1</code>
                            {t.quickstart.subtitlePost}
                        </p>

                        <div className="mt-4 flex flex-wrap items-center justify-between gap-2">
                            <div className="flex flex-wrap gap-1.5">
                                {(['cURL', 'Python', 'Node.js', 'Embeddings', 'AMV CLI'] as const).map((tab) => (
                                    <button
                                        key={tab}
                                        type="button"
                                        aria-pressed={codeTab === tab}
                                        onClick={() => setCodeTab(tab)}
                                        className={`min-h-[44px] cursor-pointer rounded-md px-3 py-2 text-xs font-semibold transition-colors sm:min-h-[34px] sm:py-1.5 ${FOCUS_RING} ${
                                            codeTab === tab
                                                ? 'bg-blue-700 text-white'
                                                : 'bg-slate-100 text-slate-800 hover:bg-slate-200'
                                        }`}
                                    >
                                        {tab}
                                    </button>
                                ))}
                            </div>
                            <button
                                type="button"
                                onClick={copyCode}
                                className={`min-h-[44px] cursor-pointer rounded-md border border-slate-300 bg-white px-3 py-2 text-xs font-semibold text-slate-800 hover:bg-slate-100 sm:min-h-[34px] sm:py-1.5 ${FOCUS_RING}`}
                            >
                                {copiedCode ? t.hero.copied : t.hero.copy}
                            </button>
                        </div>

                        <pre className="mt-3 overflow-x-auto rounded-lg bg-[#0B1120] p-4 text-xs leading-relaxed text-slate-100">
                            <code>{SNIPPETS[codeTab]}</code>
                        </pre>
                    </div>

                    <div className="flex min-w-0 flex-col justify-between gap-6 lg:col-span-5">
                        <div>
                            <h2 className="text-xl font-bold text-slate-950">{t.features.title}</h2>
                            <dl className="mt-4 divide-y divide-slate-200 rounded-xl border border-slate-200 bg-white">
                                {t.features.items.map((item) => (
                                    <div key={item.title} className="p-4">
                                        <dt className="text-sm font-bold text-slate-950">{item.title}</dt>
                                        <dd className="mt-1 text-xs leading-relaxed text-slate-700">{item.desc}</dd>
                                    </div>
                                ))}
                            </dl>
                        </div>

                        <div className="flex flex-col items-center gap-4 rounded-xl border border-slate-200 bg-white p-5 text-center sm:flex-row sm:text-left">
                            <InteractiveMascot
                                src="/images/karakter-1.webp?v=3"
                                alt="AMVGateway Assistant Mascot"
                                width={354}
                                height={428}
                                loading="lazy"
                                imgClassName="h-28 w-24 shrink-0 object-contain"
                            />
                            <div className="min-w-0">
                                <p className="text-sm font-bold text-slate-950">{t.features.mascotTitle}</p>
                                <p className="mt-1 text-xs leading-relaxed text-slate-700">{t.features.mascotDesc}</p>
                                <Link
                                    href="/console"
                                    className={`mt-3 inline-flex min-h-[44px] items-center rounded-lg bg-blue-700 px-4 py-2 text-xs font-semibold text-white transition-colors hover:bg-blue-800 sm:min-h-[36px] ${FOCUS_RING}`}
                                >
                                    {t.features.mascotCta}
                                </Link>
                            </div>
                        </div>
                    </div>
                </section>

                <section
                    id="install-server"
                    className="scroll-mt-20 rounded-xl border border-slate-300 bg-white p-4 sm:p-8"
                >
                    <div className="grid items-center gap-6 lg:grid-cols-12">
                        <div className="min-w-0 lg:col-span-5">
                            <h2 className="text-xl font-bold text-slate-950">{t.serverInstall.title}</h2>
                            <p className="mt-1.5 text-xs leading-relaxed text-slate-700">{t.serverInstall.subtitle}</p>
                            <div className="mt-4 flex flex-wrap gap-2">
                                <button
                                    type="button"
                                    aria-pressed={serverTab === 'unix'}
                                    onClick={() => setServerTab('unix')}
                                    className={`min-h-[44px] cursor-pointer rounded-md px-3 py-2 text-xs font-semibold sm:min-h-[34px] sm:py-1.5 ${FOCUS_RING} ${
                                        serverTab === 'unix'
                                            ? 'bg-blue-700 text-white'
                                            : 'bg-slate-100 text-slate-800 hover:bg-slate-200'
                                    }`}
                                >
                                    {t.serverInstall.tabUnix}
                                </button>
                                <button
                                    type="button"
                                    aria-pressed={serverTab === 'win'}
                                    onClick={() => setServerTab('win')}
                                    className={`min-h-[44px] cursor-pointer rounded-md px-3 py-2 text-xs font-semibold sm:min-h-[34px] sm:py-1.5 ${FOCUS_RING} ${
                                        serverTab === 'win'
                                            ? 'bg-blue-700 text-white'
                                            : 'bg-slate-100 text-slate-800 hover:bg-slate-200'
                                    }`}
                                >
                                    {t.serverInstall.tabWin}
                                </button>
                                <button
                                    type="button"
                                    aria-pressed={serverTab === 'git'}
                                    onClick={() => setServerTab('git')}
                                    className={`min-h-[44px] cursor-pointer rounded-md px-3 py-2 text-xs font-semibold sm:min-h-[34px] sm:py-1.5 ${FOCUS_RING} ${
                                        serverTab === 'git'
                                            ? 'bg-blue-700 text-white'
                                            : 'bg-slate-100 text-slate-800 hover:bg-slate-200'
                                    }`}
                                >
                                    {t.serverInstall.tabGit}
                                </button>
                            </div>
                        </div>

                        <div className="min-w-0 lg:col-span-7">
                            <div className="mb-2 flex justify-end">
                                <button
                                    type="button"
                                    onClick={copyServer}
                                    className={`min-h-[44px] cursor-pointer rounded-md border border-slate-300 bg-white px-3 py-1.5 text-xs font-semibold text-slate-800 hover:bg-slate-100 sm:min-h-[32px] ${FOCUS_RING}`}
                                >
                                    {copiedServer ? t.hero.copied : t.hero.copy}
                                </button>
                            </div>
                            <pre className="overflow-x-auto rounded-lg bg-[#0B1120] px-4 py-3.5 text-xs font-medium text-sky-300">
                                <code>{serverCmd}</code>
                            </pre>
                        </div>
                    </div>
                </section>

                <section id="pricing" className="scroll-mt-20">
                    <div className="max-w-2xl">
                        <h2 className="text-2xl font-bold tracking-tight text-slate-950 sm:text-3xl">
                            {t.pricing.title}
                        </h2>
                        <p className="mt-2 text-sm leading-relaxed text-slate-700">{t.pricing.subtitle}</p>
                    </div>

                    <div className="mt-8 grid gap-6 lg:grid-cols-3">
                        <div
                            className={`flex min-w-0 flex-col justify-between rounded-xl border border-slate-200 bg-white p-5 sm:p-6 ${CARD_LIFT}`}
                        >
                            <div>
                                <h3 className="text-lg font-bold text-slate-950">{t.pricing.selfHosted.name}</h3>
                                <div className="mt-3 flex items-baseline gap-2">
                                    <span className="text-3xl font-bold tabular-nums text-slate-950">
                                        {t.pricing.selfHosted.price}
                                    </span>
                                    <span className="text-xs font-semibold text-slate-700">
                                        {t.pricing.selfHosted.period}
                                    </span>
                                </div>
                                <p className="mt-2 text-xs leading-relaxed text-slate-700">
                                    {t.pricing.selfHosted.desc}
                                </p>
                                <ul className="mt-5 space-y-2.5 text-xs text-slate-800">
                                    {t.pricing.selfHosted.features.map((feat) => (
                                        <li key={feat} className="flex items-start gap-2.5">
                                            <span className="mt-1.5 h-1.5 w-1.5 shrink-0 rounded-full bg-slate-500" />
                                            <span>{feat}</span>
                                        </li>
                                    ))}
                                </ul>
                            </div>
                            <a
                                href="#install-server"
                                className={`mt-6 inline-flex min-h-[44px] items-center justify-center rounded-lg border border-slate-300 bg-white px-4 py-2.5 text-xs font-bold text-slate-900 transition-colors hover:bg-slate-50 ${FOCUS_RING}`}
                            >
                                {t.pricing.selfHosted.cta}
                            </a>
                        </div>

                        <div className="flex min-w-0 flex-col justify-between rounded-xl border-2 border-blue-700 bg-white p-5 shadow-[0_14px_34px_-18px_rgba(29,78,216,0.25)] transition-transform duration-200 ease-out hover:-translate-y-0.5 sm:p-6">
                            <div>
                                <div className="flex items-center justify-between gap-2">
                                    <h3 className="text-lg font-bold text-slate-950">{t.pricing.hostedByok.name}</h3>
                                    <span className="rounded bg-amber-50 px-2 py-0.5 text-[11px] font-bold text-amber-800 ring-1 ring-amber-300">
                                        {t.pricing.popularLabel}
                                    </span>
                                </div>
                                <div className="mt-3 flex items-baseline gap-2">
                                    <span className="text-3xl font-bold tabular-nums text-blue-700">
                                        {t.pricing.hostedByok.price}
                                    </span>
                                    <span className="text-xs font-semibold text-slate-700">
                                        {t.pricing.hostedByok.period}
                                    </span>
                                </div>
                                <p className="mt-2 text-xs leading-relaxed text-slate-700">
                                    {t.pricing.hostedByok.desc}
                                </p>
                                <ul className="mt-5 space-y-2.5 text-xs text-slate-800">
                                    {t.pricing.hostedByok.features.map((feat) => (
                                        <li key={feat} className="flex items-start gap-2.5">
                                            <span className="mt-1.5 h-1.5 w-1.5 shrink-0 rounded-full bg-blue-700" />
                                            <span>{feat}</span>
                                        </li>
                                    ))}
                                </ul>
                            </div>
                            <button
                                type="button"
                                onClick={() => setQrisOpen(true)}
                                className={`mt-6 inline-flex min-h-[44px] cursor-pointer items-center justify-center rounded-lg bg-blue-700 px-4 py-2.5 text-xs font-bold text-white transition-colors hover:bg-blue-800 ${FOCUS_RING}`}
                            >
                                {t.pricing.hostedByok.cta}
                            </button>
                        </div>

                        <div
                            className={`flex min-w-0 flex-col justify-between rounded-xl border border-slate-200 bg-white p-5 sm:p-6 ${CARD_LIFT}`}
                        >
                            <div>
                                <h3 className="text-lg font-bold text-slate-950">{t.pricing.enterprise.name}</h3>
                                <div className="mt-3 flex items-baseline gap-2">
                                    <span className="text-3xl font-bold tabular-nums text-slate-950">
                                        {t.pricing.enterprise.price}
                                    </span>
                                    <span className="text-xs font-semibold text-slate-700">
                                        {t.pricing.enterprise.period}
                                    </span>
                                </div>
                                <p className="mt-2 text-xs leading-relaxed text-slate-700">
                                    {t.pricing.enterprise.desc}
                                </p>
                                <ul className="mt-5 space-y-2.5 text-xs text-slate-800">
                                    {t.pricing.enterprise.features.map((feat) => (
                                        <li key={feat} className="flex items-start gap-2.5">
                                            <span className="mt-1.5 h-1.5 w-1.5 shrink-0 rounded-full bg-slate-500" />
                                            <span>{feat}</span>
                                        </li>
                                    ))}
                                </ul>
                            </div>
                            <a
                                href="https://amvsd.id"
                                target="_blank"
                                rel="noreferrer"
                                className={`mt-6 inline-flex min-h-[44px] items-center justify-center rounded-lg border border-slate-300 bg-white px-4 py-2.5 text-xs font-bold text-slate-900 transition-colors hover:bg-slate-50 ${FOCUS_RING}`}
                            >
                                {t.pricing.enterprise.cta}
                            </a>
                        </div>
                    </div>
                </section>

                <section
                    id="faq"
                    className="scroll-mt-20 grid gap-8 border-t border-slate-200 pt-12 sm:pt-16 lg:grid-cols-12"
                >
                    <div className="lg:col-span-4">
                        <h2 className="text-2xl font-bold tracking-tight text-slate-950">{t.faq.title}</h2>
                        <p className="mt-2 text-sm leading-relaxed text-slate-700">{t.faq.subtitle}</p>
                        <Link
                            href="/docs"
                            className={`mt-4 inline-flex min-h-[44px] items-center text-xs font-bold text-blue-700 underline underline-offset-4 hover:text-blue-900 sm:min-h-[32px] ${FOCUS_RING}`}
                        >
                            {t.hero.ctaDocs}
                        </Link>
                    </div>

                    <div className="min-w-0 space-y-3 lg:col-span-8">
                        {t.faq.items.map((item, idx) => (
                            <details
                                key={item.q}
                                open={idx === 0}
                                className="group rounded-xl border border-slate-200 bg-white p-4 sm:p-5"
                            >
                                <summary
                                    className={`flex min-h-[44px] cursor-pointer list-none items-center justify-between gap-3 rounded text-sm font-bold text-slate-950 sm:min-h-[28px] ${FOCUS_RING}`}
                                >
                                    <span>{item.q}</span>
                                    <span className="shrink-0 font-mono text-sm font-bold text-slate-700 transition-transform group-open:rotate-45">
                                        +
                                    </span>
                                </summary>
                                <p className="mt-2.5 text-xs leading-relaxed text-slate-700">{item.a}</p>
                            </details>
                        ))}
                    </div>
                </section>
            </main>

            <footer className="border-t border-slate-200 bg-white py-12">
                <div className="mx-auto grid max-w-6xl gap-8 px-4 sm:px-6 lg:grid-cols-12">
                    <div className="space-y-3 lg:col-span-4">
                        <img
                            src="/images/amv-gateway-logo.webp?v=4"
                            alt="AMVGateway"
                            width={826}
                            height={293}
                            loading="lazy"
                            decoding="async"
                            className="h-7 w-[79px] object-contain"
                        />
                        <p className="text-xs leading-relaxed text-slate-700">
                            {t.footer.developedBy} <strong className="text-slate-950">Amrun Khakim</strong>, PT AMV
                            Studio Development, Pekalongan, Indonesia.
                        </p>
                    </div>

                    <div className="grid gap-8 sm:grid-cols-3 lg:col-span-8">
                        <div>
                            <h3 className="text-xs font-bold uppercase tracking-wide text-slate-950">
                                {t.footer.colPlatform}
                            </h3>
                            <ul className="mt-3 space-y-2 text-xs text-slate-700">
                                <li>
                                    <Link href="/console" className={`rounded hover:text-slate-950 ${FOCUS_RING}`}>
                                        {t.nav.console}
                                    </Link>
                                </li>
                                <li>
                                    <a href="#providers" className={`rounded hover:text-slate-950 ${FOCUS_RING}`}>
                                        {t.providers.title}
                                    </a>
                                </li>
                                <li>
                                    <a href="#quickstart" className={`rounded hover:text-slate-950 ${FOCUS_RING}`}>
                                        OpenAI SDK Quickstart
                                    </a>
                                </li>
                                <li>
                                    <a href="#architecture" className={`rounded hover:text-slate-950 ${FOCUS_RING}`}>
                                        {t.architecture.title}
                                    </a>
                                </li>
                            </ul>
                        </div>

                        <div>
                            <h3 className="text-xs font-bold uppercase tracking-wide text-slate-950">
                                {t.footer.colCli}
                            </h3>
                            <ul className="mt-3 space-y-2 text-xs text-slate-700">
                                <li>
                                    <a href="#cli-agent" className={`rounded hover:text-slate-950 ${FOCUS_RING}`}>
                                        {t.cliAgent.badge}
                                    </a>
                                </li>
                                <li>
                                    <a href="#install-server" className={`rounded hover:text-slate-950 ${FOCUS_RING}`}>
                                        {t.serverInstall.title}
                                    </a>
                                </li>
                                <li>
                                    <Link href="/docs" className={`rounded hover:text-slate-950 ${FOCUS_RING}`}>
                                        {t.nav.docs}
                                    </Link>
                                </li>
                                <li>
                                    <a href="#faq" className={`rounded hover:text-slate-950 ${FOCUS_RING}`}>
                                        {t.nav.faq}
                                    </a>
                                </li>
                            </ul>
                        </div>

                        <div>
                            <h3 className="text-xs font-bold uppercase tracking-wide text-slate-950">
                                {t.footer.colResources}
                            </h3>
                            <ul className="mt-3 space-y-2 text-xs text-slate-700">
                                <li>
                                    <Link href="/privacy" className={`rounded hover:text-slate-950 ${FOCUS_RING}`}>
                                        {t.footer.privacy}
                                    </Link>
                                </li>
                                <li>
                                    <Link href="/terms" className={`rounded hover:text-slate-950 ${FOCUS_RING}`}>
                                        {t.footer.terms}
                                    </Link>
                                </li>
                                <li>
                                    <Link href="/disclaimer" className={`rounded hover:text-slate-950 ${FOCUS_RING}`}>
                                        {t.footer.disclaimer}
                                    </Link>
                                </li>
                                <li>
                                    <Link href="/sitemap" className={`rounded hover:text-slate-950 ${FOCUS_RING}`}>
                                        {t.footer.sitemapHtml}
                                    </Link>
                                </li>
                                <li>
                                    <a href="/sitemap.xml" className={`rounded hover:text-slate-950 ${FOCUS_RING}`}>
                                        {t.footer.sitemapXml}
                                    </a>
                                </li>
                                <li>
                                    <a href="/llms.txt" className={`rounded hover:text-slate-950 ${FOCUS_RING}`}>
                                        llms.txt
                                    </a>
                                </li>
                                <li>
                                    <a
                                        href="https://github.com/amrunamv/AMVGateway.git"
                                        target="_blank"
                                        rel="noreferrer"
                                        className={`rounded hover:text-slate-950 ${FOCUS_RING}`}
                                    >
                                        GitHub
                                    </a>
                                </li>
                                <li>
                                    <a
                                        href="https://amvsd.id"
                                        target="_blank"
                                        rel="noreferrer"
                                        className={`rounded hover:text-slate-950 ${FOCUS_RING}`}
                                    >
                                        amvsd.id
                                    </a>
                                </li>
                            </ul>
                        </div>
                    </div>
                </div>
            </footer>

            {qrisOpen && (
                <div
                    className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/60 p-4"
                    role="dialog"
                    aria-modal="true"
                    aria-labelledby="qris-modal-title"
                    onClick={(e) => {
                        if (e.target === e.currentTarget) setQrisOpen(false);
                    }}
                >
                    <div className="amv-panel-in max-h-[90vh] w-full max-w-lg overflow-y-auto rounded-2xl border border-slate-200 bg-white p-6 shadow-xl">
                        <div className="flex items-start justify-between gap-4">
                            <div>
                                <h3 id="qris-modal-title" className="text-lg font-bold text-slate-950">
                                    {t.pricing.qris.title}
                                </h3>
                                <p className="mt-1 text-xs leading-relaxed text-slate-700">{t.pricing.qris.subtitle}</p>
                            </div>
                            <button
                                type="button"
                                onClick={() => setQrisOpen(false)}
                                aria-label={t.pricing.qris.close}
                                className={`min-h-[44px] cursor-pointer rounded-lg border border-slate-300 px-3 py-1.5 text-xs font-bold text-slate-800 hover:bg-slate-100 sm:min-h-[34px] ${FOCUS_RING}`}
                            >
                                {t.pricing.qris.close}
                            </button>
                        </div>

                        <div className="mt-4 flex flex-col items-center rounded-xl border border-slate-200 bg-[#FAF9F7] p-4">
                            <div className="rounded-xl border border-slate-200 bg-white p-2.5">
                                <img
                                    src="/images/qris-amvsd.png?v=2"
                                    alt="QRIS AMVSD (NMID: ID1026520211099)"
                                    width={220}
                                    height={220}
                                    className="h-52 w-52 object-contain"
                                />
                            </div>
                            <div className="mt-2.5 flex flex-wrap items-center justify-center gap-2 text-[11px]">
                                <span className="font-bold text-slate-900">QRIS AMVSD · NMID ID1026520211099</span>
                                <a
                                    href="/images/qris-amvsd.png?v=2"
                                    download="QRIS-AMVSD-ID1026520211099.png"
                                    className={`inline-flex min-h-[36px] items-center rounded-md border border-slate-300 bg-white px-2.5 py-1 font-bold text-slate-800 hover:bg-slate-100 ${FOCUS_RING}`}
                                >
                                    Download QRIS
                                </a>
                            </div>
                        </div>

                        <div className="mt-4 rounded-xl border border-blue-200 bg-blue-50/60 p-4">
                            <dl className="grid grid-cols-1 gap-2.5 text-xs sm:grid-cols-2">
                                <div>
                                    <dt className="font-semibold text-slate-700">{t.pricing.qris.merchantLabel}</dt>
                                    <dd className="mt-0.5 font-bold text-slate-950">AMVSD</dd>
                                </div>
                                <div>
                                    <dt className="font-semibold text-slate-700">{t.pricing.qris.amountLabel}</dt>
                                    <dd className="mt-0.5 font-bold tabular-nums text-blue-800">
                                        {t.pricing.qris.amountValue}
                                    </dd>
                                </div>
                                <div className="sm:col-span-2">
                                    <dt className="font-semibold text-slate-700">{t.pricing.qris.nmidLabel}</dt>
                                    <dd className="mt-0.5 flex flex-wrap items-center justify-between gap-2">
                                        <code className="rounded bg-white px-2 py-1 font-mono text-xs font-bold text-slate-950 ring-1 ring-slate-300">
                                            ID1026520211099
                                        </code>
                                        <button
                                            type="button"
                                            onClick={copyNmid}
                                            className={`min-h-[36px] cursor-pointer rounded-md border border-blue-300 bg-white px-2.5 py-1 text-[11px] font-bold text-blue-800 hover:bg-blue-50 ${FOCUS_RING}`}
                                        >
                                            {copiedNmid ? t.pricing.qris.copiedNmid : t.pricing.qris.copyNmid}
                                        </button>
                                    </dd>
                                </div>
                                <div>
                                    <dt className="font-semibold text-slate-700">{t.pricing.qris.locationLabel}</dt>
                                    <dd className="mt-0.5 font-semibold text-slate-900">
                                        Kab. Pekalongan (Kode Pos 51164)
                                    </dd>
                                </div>
                                <div>
                                    <dt className="font-semibold text-slate-700">{t.pricing.qris.categoryLabel}</dt>
                                    <dd className="mt-0.5 font-semibold text-slate-900">UMI (Usaha Mikro)</dd>
                                </div>
                                <div>
                                    <dt className="font-semibold text-slate-700">{t.pricing.qris.providerLabel}</dt>
                                    <dd className="mt-0.5 font-semibold text-slate-900">DANA (ID: 93600915)</dd>
                                </div>
                                <div>
                                    <dt className="font-semibold text-slate-700">{t.pricing.qris.currencyLabel}</dt>
                                    <dd className="mt-0.5 font-semibold text-slate-900">IDR (Rupiah)</dd>
                                </div>
                            </dl>
                        </div>

                        <div className="mt-4">
                            <h4 className="text-xs font-bold text-slate-950">{t.pricing.qris.stepsTitle}</h4>
                            <ol className="mt-2 list-decimal space-y-1.5 pl-4 text-xs leading-relaxed text-slate-700">
                                {t.pricing.qris.steps.map((step) => (
                                    <li key={step}>{step}</li>
                                ))}
                            </ol>
                        </div>

                        <div className="mt-5 flex flex-wrap items-center justify-end gap-2">
                            <button
                                type="button"
                                onClick={() => setQrisOpen(false)}
                                className={`min-h-[44px] cursor-pointer rounded-lg border border-slate-300 bg-white px-4 py-2 text-xs font-bold text-slate-800 hover:bg-slate-50 ${FOCUS_RING}`}
                            >
                                {t.pricing.qris.close}
                            </button>
                            <a
                                href={`https://wa.me/6281391782567?text=${encodeURIComponent(
                                    lang === 'zh'
                                        ? '您好 AMVSD，我已通过 QRIS (NMID: ID1026520211099) 支付 Hosted Cloud BYOK Pro (Rp 49.000)。以下是我的付款凭证和控制台账号：'
                                        : lang === 'en'
                                          ? 'Hello AMVSD, I have paid Rp 49.000 via QRIS (NMID: ID1026520211099) for Hosted Cloud BYOK Pro. Here is my payment proof and Console account:'
                                          : 'Halo AMVSD, saya sudah transfer QRIS Rp 49.000 (NMID: ID1026520211099) untuk aktivasi Hosted Cloud BYOK Pro. Berikut bukti transfer & akun Console saya:',
                                )}`}
                                target="_blank"
                                rel="noreferrer"
                                className={`inline-flex min-h-[44px] items-center rounded-lg bg-emerald-700 px-4 py-2 text-xs font-bold text-white hover:bg-emerald-800 ${FOCUS_RING}`}
                            >
                                {t.pricing.qris.confirmCta}
                            </a>
                        </div>
                    </div>
                </div>
            )}
        </div>
    );
}

function InteractiveMascot({
    src,
    alt,
    imgClassName,
    width,
    height,
    loading,
    fetchPriority,
}: {
    src: string;
    alt: string;
    imgClassName?: string;
    width?: number;
    height?: number;
    loading?: 'lazy' | 'eager';
    fetchPriority?: 'high' | 'low' | 'auto';
}) {
    const [tilt, setTilt] = useState({ rx: 0, ry: 0, hovered: false });

    function handleMove(e: React.MouseEvent<HTMLDivElement>) {
        if (typeof window !== 'undefined' && window.matchMedia?.('(prefers-reduced-motion: reduce)').matches) {
            return;
        }
        const rect = e.currentTarget.getBoundingClientRect();
        const px = (e.clientX - rect.left) / rect.width - 0.5;
        const py = (e.clientY - rect.top) / rect.height - 0.5;
        setTilt({
            rx: Number((-py * 12).toFixed(2)),
            ry: Number((px * 14).toFixed(2)),
            hovered: true,
        });
    }

    return (
        <div
            onMouseMove={handleMove}
            onMouseLeave={() => setTilt({ rx: 0, ry: 0, hovered: false })}
            className="group relative flex items-center justify-center p-2"
            style={{ perspective: '900px' }}
        >
            <div
                className="amv-float relative transition-transform duration-300 ease-out motion-reduce:animate-none"
                style={{
                    transform: tilt.hovered
                        ? `rotateX(${tilt.rx}deg) rotateY(${tilt.ry}deg) translateY(-6px) scale(1.03)`
                        : undefined,
                }}
            >
                <img
                    src={src}
                    alt={alt}
                    width={width}
                    height={height}
                    loading={loading}
                    fetchPriority={fetchPriority}
                    decoding="async"
                    className={`relative z-10 object-contain drop-shadow-[0_14px_22px_rgba(15,23,42,0.14)] transition-all duration-300 ${
                        imgClassName ?? ''
                    }`}
                />
            </div>
        </div>
    );
}
