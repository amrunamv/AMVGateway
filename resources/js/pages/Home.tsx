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
};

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
    const [codeTab, setCodeTab] = useState<'cURL' | 'Python' | 'Node.js' | 'Embeddings'>('cURL');
    const [copiedCli, setCopiedCli] = useState(false);
    const [copiedServer, setCopiedServer] = useState(false);
    const [copiedCode, setCopiedCode] = useState(false);
    const [copiedSlug, setCopiedSlug] = useState<string | null>(null);
    const [mobileNavOpen, setMobileNavOpen] = useState(false);
    const [qrisOpen, setQrisOpen] = useState(false);
    const [copiedNmid, setCopiedNmid] = useState(false);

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

    return (
        <div className="min-h-screen overflow-x-hidden bg-gradient-to-b from-indigo-50/50 via-slate-50 to-white text-slate-900">
            <Head
                title={
                    lang === 'zh'
                        ? 'AMVGateway — 开源 Rust AI 网关、模型路由与编程代理 CLI'
                        : lang === 'en'
                          ? 'AMVGateway — Open-Source Rust AI Gateway, Model Router & Coding Agent CLI'
                          : 'AMVGateway — Open-Source Rust AI Gateway, Model Router & Coding Agent CLI'
                }
            />

            <header className="sticky top-0 z-20 border-b border-indigo-100 bg-white/90 backdrop-blur">
                <div className="mx-auto flex max-w-6xl items-center justify-between gap-2 px-4 py-3 sm:px-6 sm:py-3.5">
                    <Link href="/" className="flex shrink-0 items-center">
                        <img
                            src="/images/amv-gateway-logo.webp?v=4"
                            alt="AMVGateway — One AI Gateway for Every Model"
                            width={826}
                            height={293}
                            decoding="async"
                            className="h-7 w-[79px] object-contain sm:h-9 sm:w-[101px]"
                        />
                    </Link>

                    <nav className="flex min-w-0 items-center gap-2 text-xs font-semibold text-slate-700 sm:gap-4">
                        <a href="#cli-agent" className="hidden hover:text-slate-950 md:inline">
                            {t.nav.cli}
                        </a>
                        <a href="#pricing" className="hidden hover:text-slate-950 md:inline">
                            {t.nav.pricing}
                        </a>
                        <Link href="/docs" className="hidden hover:text-slate-950 sm:inline">
                            {t.nav.docs}
                        </Link>
                        <Link href="/console" className="rounded-md px-1.5 py-1 hover:text-slate-950">
                            {t.nav.console}
                        </Link>
                        <a href="#faq" className="hidden hover:text-slate-950 md:inline">
                            {t.nav.faq}
                        </a>
                        <Link href="/sitemap" className="hidden hover:text-slate-950 sm:inline">
                            {t.nav.sitemap}
                        </Link>
                        <a
                            href="https://github.com/amrunamv/AMVGateway.git"
                            target="_blank"
                            rel="noreferrer"
                            className="hidden hover:text-slate-950 sm:inline"
                        >
                            GitHub
                        </a>
                        <a
                            href="https://amvsd.id"
                            target="_blank"
                            rel="noreferrer"
                            className="hidden rounded-md border border-slate-200 bg-slate-100 px-2.5 py-1 text-slate-900 hover:bg-slate-200 sm:inline-block"
                        >
                            amvsd.id
                        </a>
                        <div className="inline-flex rounded-md border border-slate-200 bg-slate-100 p-0.5 text-[11px] font-bold">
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
                                    className={`rounded px-2 py-0.5 transition ${
                                        lang === opt.code
                                            ? 'bg-gradient-to-r from-indigo-600 to-pink-600 text-white'
                                            : 'text-slate-600 hover:text-slate-950'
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
                            className="inline-flex items-center rounded-md border border-slate-200 bg-white px-2.5 py-1 text-xs font-semibold text-slate-700 hover:bg-slate-100 md:hidden"
                        >
                            {mobileNavOpen ? '✕' : '☰'}
                        </button>
                    </nav>
                </div>
                {mobileNavOpen && (
                    <div className="border-t border-indigo-100 bg-white px-4 py-3 md:hidden">
                        <div className="flex flex-wrap gap-3 text-xs font-semibold text-slate-700">
                            <Link
                                href="/docs"
                                onClick={() => setMobileNavOpen(false)}
                                className="hover:text-slate-950 sm:hidden"
                            >
                                {t.nav.docs}
                            </Link>
                            <a
                                href="#cli-agent"
                                onClick={() => setMobileNavOpen(false)}
                                className="hover:text-slate-950"
                            >
                                {t.nav.cli}
                            </a>
                            <a
                                href="#install-server"
                                onClick={() => setMobileNavOpen(false)}
                                className="hover:text-slate-950"
                            >
                                {t.serverInstall.title}
                            </a>
                            <a href="#faq" onClick={() => setMobileNavOpen(false)} className="hover:text-slate-950">
                                {t.nav.faq}
                            </a>
                            <Link
                                href="/sitemap"
                                onClick={() => setMobileNavOpen(false)}
                                className="hover:text-slate-950"
                            >
                                {t.nav.sitemap}
                            </Link>
                            <a
                                href="https://github.com/amrunamv/AMVGateway.git"
                                target="_blank"
                                rel="noreferrer"
                                className="hover:text-slate-950"
                            >
                                GitHub
                            </a>
                            <a
                                href="https://amvsd.id"
                                target="_blank"
                                rel="noreferrer"
                                className="hover:text-slate-950"
                            >
                                amvsd.id
                            </a>
                        </div>
                    </div>
                )}
            </header>

            <main className="mx-auto max-w-6xl space-y-12 overflow-x-hidden px-4 py-8 sm:space-y-16 sm:px-6 sm:py-12">
                <section className="grid items-center gap-8 lg:grid-cols-12 lg:gap-10">
                    <div className="min-w-0 lg:col-span-7">
                        <h1 className="text-3xl font-extrabold tracking-tight text-slate-950 sm:text-4xl lg:text-5xl">
                            {t.hero.titleStart}
                            <span className="bg-gradient-to-r from-indigo-600 via-violet-600 to-pink-600 bg-clip-text text-transparent">
                                {t.hero.titleAccent}
                            </span>
                        </h1>
                        <p className="mt-4 text-base leading-relaxed text-slate-600">
                            {t.hero.subtitlePre}
                            {t.hero.subtitlePost}
                        </p>

                        <div className="mt-8 rounded-xl border border-indigo-100 bg-white p-4 text-left">
                            <div className="mb-2 flex items-center justify-between gap-2">
                                <span className="text-xs font-bold uppercase tracking-wide text-indigo-700">
                                    {t.hero.cliCardTitle}
                                </span>
                                <div className="flex flex-wrap items-center gap-2">
                                    <a
                                        href="/amv"
                                        download="amv"
                                        className="rounded-md border border-indigo-200 bg-indigo-50 px-2.5 py-1 text-xs font-semibold text-indigo-700 hover:bg-indigo-100"
                                    >
                                        Download CLI + TUI
                                    </a>
                                    <button
                                        type="button"
                                        onClick={copyCli}
                                        className="rounded-md border border-slate-200 px-2.5 py-1 text-xs font-semibold text-slate-700 hover:bg-slate-100"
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
                                    className={`rounded-md px-3 py-1 text-xs font-semibold ${
                                        cliTab === 'unix'
                                            ? 'bg-gradient-to-r from-indigo-600 to-pink-600 text-white'
                                            : 'bg-slate-100 text-slate-700 hover:bg-slate-200'
                                    }`}
                                >
                                    {t.hero.osUnix}
                                </button>
                                <button
                                    type="button"
                                    aria-pressed={cliTab === 'win'}
                                    onClick={() => setCliTab('win')}
                                    className={`rounded-md px-3 py-1 text-xs font-semibold ${
                                        cliTab === 'win'
                                            ? 'bg-gradient-to-r from-indigo-600 to-pink-600 text-white'
                                            : 'bg-slate-100 text-slate-700 hover:bg-slate-200'
                                    }`}
                                >
                                    {t.hero.osWin}
                                </button>
                            </div>
                            <pre className="overflow-x-auto rounded-lg bg-slate-950 px-4 py-3 text-xs font-medium text-emerald-300">
                                <code>{cliCmd}</code>
                            </pre>
                            <p className="mt-2 text-xs text-slate-600">
                                Full-Screen TUI: <code className="rounded bg-slate-100 px-1.5 py-0.5 font-semibold text-slate-900">amv --tui</code> · Auto-update: <code className="rounded bg-slate-100 px-1.5 py-0.5 font-semibold text-slate-900">amv update</code>
                            </p>
                        </div>

                        <div className="mt-6 flex flex-wrap items-center gap-3">
                            <a
                                href="#quickstart"
                                className="rounded-lg bg-gradient-to-r from-indigo-600 via-violet-600 to-pink-600 px-5 py-2.5 text-sm font-semibold text-white shadow-sm transition hover:opacity-95"
                            >
                                {t.hero.ctaGetStarted}
                            </a>
                            <Link
                                href="/console"
                                className="rounded-lg border border-indigo-200 bg-white px-5 py-2.5 text-sm font-semibold text-slate-900 hover:bg-indigo-50/50"
                            >
                                {t.hero.ctaConsole}
                            </Link>
                            <div className="flex items-center gap-3 pl-1 text-xs font-semibold text-slate-600">
                                <Link href="/docs" className="hover:text-slate-950">
                                    {t.hero.ctaDocs}
                                </Link>
                                <span aria-hidden="true" className="text-slate-300">
                                    •
                                </span>
                                <a
                                    href="https://github.com/amrunamv/AMVGateway"
                                    target="_blank"
                                    rel="noreferrer"
                                    className="hover:text-slate-950"
                                >
                                    {t.hero.ctaGithub}
                                </a>
                            </div>
                        </div>
                    </div>

                    <div className="flex min-h-[240px] min-w-0 items-center justify-center sm:min-h-[336px] lg:col-span-5 lg:min-h-[400px]">
                        <InteractiveMascot
                            src="/images/karakter-2.webp?v=3"
                            alt="AMVGateway AI Router Mascot"
                            width={888}
                            height={743}
                            fetchPriority="high"
                            imgClassName="h-auto w-[250px] max-w-full object-contain sm:w-[382px] lg:w-[459px]"
                        />
                    </div>
                </section>

                <InteractiveCliPreview lang={lang} />

                <section
                    id="cli-agent"
                    className="scroll-mt-20 rounded-2xl border border-indigo-100 bg-white p-6 sm:p-8"
                >
                    <div className="mb-6">
                        <span className="inline-block rounded-full border border-indigo-200 bg-indigo-50 px-3 py-1 text-[11px] font-bold uppercase tracking-wide text-indigo-700">
                            {t.cliAgent.badge}
                        </span>
                        <h2 className="mt-3 text-2xl font-bold text-slate-950">{t.cliAgent.title}</h2>
                        <p className="mt-1.5 max-w-3xl text-sm text-slate-600">{t.cliAgent.subtitle}</p>
                    </div>
                    <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
                        {t.cliAgent.items.map((item) => (
                            <div
                                key={item.title}
                                className="min-w-0 rounded-xl border border-slate-200 bg-slate-50/70 p-4 sm:p-5"
                            >
                                <code className="inline-block max-w-full break-all rounded bg-slate-900 px-2 py-0.5 text-[11px] font-semibold text-emerald-300">
                                    {item.cmd}
                                </code>
                                <h3 className="mt-2.5 text-sm font-bold text-slate-950">{item.title}</h3>
                                <p className="mt-1.5 text-xs leading-relaxed text-slate-600">{item.desc}</p>
                            </div>
                        ))}
                    </div>
                </section>

                <section id="pricing" className="scroll-mt-20">
                    <div className="mb-8 text-center">
                        <span className="inline-flex items-center rounded-full border border-indigo-200 bg-indigo-50 px-3 py-1 text-xs font-bold tracking-wide text-indigo-700">
                            {t.pricing.badge}
                        </span>
                        <h2 className="mt-3 text-2xl font-bold text-slate-950 sm:text-3xl">{t.pricing.title}</h2>
                        <p className="mx-auto mt-2 max-w-2xl text-sm text-slate-600">{t.pricing.subtitle}</p>
                    </div>

                    <div className="grid gap-6 lg:grid-cols-3">
                        <div className="flex flex-col justify-between rounded-2xl border border-slate-200 bg-white p-6">
                            <div>
                                <h3 className="text-lg font-bold text-slate-950">{t.pricing.selfHosted.name}</h3>
                                <div className="mt-3 flex items-baseline gap-2">
                                    <span className="text-3xl font-extrabold tabular-nums text-slate-950">
                                        {t.pricing.selfHosted.price}
                                    </span>
                                    <span className="text-xs font-semibold text-slate-600">
                                        {t.pricing.selfHosted.period}
                                    </span>
                                </div>
                                <p className="mt-2 text-xs leading-relaxed text-slate-600">
                                    {t.pricing.selfHosted.desc}
                                </p>
                                <ul className="mt-5 space-y-2.5 text-xs text-slate-700">
                                    {t.pricing.selfHosted.features.map((feat) => (
                                        <li key={feat} className="flex items-start gap-2">
                                            <span className="mt-0.5 h-1.5 w-1.5 shrink-0 rounded-full bg-slate-500" />
                                            <span>{feat}</span>
                                        </li>
                                    ))}
                                </ul>
                            </div>
                            <a
                                href="#install-server"
                                className="mt-6 inline-flex items-center justify-center rounded-lg border border-slate-300 bg-white px-4 py-2.5 text-xs font-bold text-slate-900 transition hover:bg-slate-50"
                            >
                                {t.pricing.selfHosted.cta}
                            </a>
                        </div>

                        <div className="relative flex flex-col justify-between rounded-2xl border-2 border-indigo-600 bg-white p-6">
                            <div>
                                <div className="flex items-center justify-between gap-2">
                                    <h3 className="text-lg font-bold text-slate-950">{t.pricing.hostedByok.name}</h3>
                                    <span className="rounded-full bg-indigo-600 px-2.5 py-0.5 text-[11px] font-bold text-white">
                                        {t.pricing.popularLabel}
                                    </span>
                                </div>
                                <div className="mt-3 flex items-baseline gap-2">
                                    <span className="text-3xl font-extrabold tabular-nums text-indigo-700">
                                        {t.pricing.hostedByok.price}
                                    </span>
                                    <span className="text-xs font-semibold text-slate-600">
                                        {t.pricing.hostedByok.period}
                                    </span>
                                </div>
                                <p className="mt-2 text-xs leading-relaxed text-slate-600">
                                    {t.pricing.hostedByok.desc}
                                </p>
                                <ul className="mt-5 space-y-2.5 text-xs text-slate-700">
                                    {t.pricing.hostedByok.features.map((feat) => (
                                        <li key={feat} className="flex items-start gap-2">
                                            <span className="mt-0.5 h-1.5 w-1.5 shrink-0 rounded-full bg-indigo-600" />
                                            <span>{feat}</span>
                                        </li>
                                    ))}
                                </ul>
                            </div>
                            <button
                                type="button"
                                onClick={() => setQrisOpen(true)}
                                className="mt-6 inline-flex cursor-pointer items-center justify-center rounded-lg bg-indigo-600 px-4 py-2.5 text-xs font-bold text-white transition hover:bg-indigo-700"
                            >
                                {t.pricing.hostedByok.cta}
                            </button>
                        </div>

                        <div className="flex flex-col justify-between rounded-2xl border border-slate-200 bg-white p-6">
                            <div>
                                <h3 className="text-lg font-bold text-slate-950">{t.pricing.enterprise.name}</h3>
                                <div className="mt-3 flex items-baseline gap-2">
                                    <span className="text-3xl font-extrabold tabular-nums text-slate-950">
                                        {t.pricing.enterprise.price}
                                    </span>
                                    <span className="text-xs font-semibold text-slate-600">
                                        {t.pricing.enterprise.period}
                                    </span>
                                </div>
                                <p className="mt-2 text-xs leading-relaxed text-slate-600">
                                    {t.pricing.enterprise.desc}
                                </p>
                                <ul className="mt-5 space-y-2.5 text-xs text-slate-700">
                                    {t.pricing.enterprise.features.map((feat) => (
                                        <li key={feat} className="flex items-start gap-2">
                                            <span className="mt-0.5 h-1.5 w-1.5 shrink-0 rounded-full bg-slate-500" />
                                            <span>{feat}</span>
                                        </li>
                                    ))}
                                </ul>
                            </div>
                            <a
                                href="https://amvsd.id"
                                target="_blank"
                                rel="noreferrer"
                                className="mt-6 inline-flex items-center justify-center rounded-lg border border-slate-300 bg-white px-4 py-2.5 text-xs font-bold text-slate-900 transition hover:bg-slate-50"
                            >
                                {t.pricing.enterprise.cta}
                            </a>
                        </div>
                    </div>
                </section>

                <section id="install-server" className="scroll-mt-20 rounded-2xl border border-slate-200 bg-white p-6">
                    <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
                        <div>
                            <h2 className="text-lg font-bold text-slate-950">{t.serverInstall.title}</h2>
                            <p className="text-xs text-slate-600">{t.serverInstall.subtitle}</p>
                        </div>
                        <button
                            type="button"
                            onClick={copyServer}
                            className="rounded-md border border-slate-200 px-2.5 py-1 text-xs font-semibold text-slate-700 hover:bg-slate-100"
                        >
                            {copiedServer ? t.hero.copied : t.hero.copy}
                        </button>
                    </div>
                    <div className="mb-3 flex flex-wrap gap-2">
                        <button
                            type="button"
                            aria-pressed={serverTab === 'unix'}
                            onClick={() => setServerTab('unix')}
                            className={`rounded-md px-3 py-1 text-xs font-semibold ${
                                serverTab === 'unix'
                                    ? 'bg-slate-900 text-white'
                                    : 'bg-slate-100 text-slate-700 hover:bg-slate-200'
                            }`}
                        >
                            {t.serverInstall.tabUnix}
                        </button>
                        <button
                            type="button"
                            aria-pressed={serverTab === 'win'}
                            onClick={() => setServerTab('win')}
                            className={`rounded-md px-3 py-1 text-xs font-semibold ${
                                serverTab === 'win'
                                    ? 'bg-slate-900 text-white'
                                    : 'bg-slate-100 text-slate-700 hover:bg-slate-200'
                            }`}
                        >
                            {t.serverInstall.tabWin}
                        </button>
                        <button
                            type="button"
                            aria-pressed={serverTab === 'git'}
                            onClick={() => setServerTab('git')}
                            className={`rounded-md px-3 py-1 text-xs font-semibold ${
                                serverTab === 'git'
                                    ? 'bg-slate-900 text-white'
                                    : 'bg-slate-100 text-slate-700 hover:bg-slate-200'
                            }`}
                        >
                            {t.serverInstall.tabGit}
                        </button>
                    </div>
                    <pre className="overflow-x-auto rounded-lg bg-slate-950 px-4 py-3 text-xs font-medium text-sky-300">
                        <code>{serverCmd}</code>
                    </pre>
                </section>

                <section id="providers" className="scroll-mt-20">
                    <div className="mb-6 text-center">
                        <h2 className="text-2xl font-bold text-slate-950">{t.providers.title}</h2>
                        <p className="mt-1 text-sm text-slate-600">{t.providers.subtitle}</p>
                    </div>

                    <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5">
                        {PROVIDERS.map((p) => (
                            <button
                                key={p.slug}
                                type="button"
                                title={p.url}
                                onClick={() => copyProviderSlug(p.slug)}
                                className="flex flex-col items-center rounded-xl border border-slate-200 bg-white p-4 text-center transition hover:border-indigo-300 hover:bg-indigo-50/30"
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
                                <span className="mt-2.5 text-xs font-bold text-slate-900">{p.name}</span>
                                <code className="mt-0.5 text-[11px] font-medium text-slate-600">
                                    {copiedSlug === p.slug ? t.hero.copied : p.slug}
                                </code>
                            </button>
                        ))}
                    </div>

                    <div className="mt-4 flex flex-wrap items-center justify-center gap-1.5">
                        {[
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
                        ].map((extra) => (
                            <span
                                key={extra}
                                className="rounded-full border border-slate-200 bg-white px-2.5 py-1 text-[11px] font-semibold text-slate-700"
                            >
                                {extra}
                            </span>
                        ))}
                    </div>
                </section>

                <section id="quickstart" className="scroll-mt-20 grid gap-6 lg:grid-cols-2">
                    <div className="min-w-0 rounded-xl border border-slate-200 bg-white p-4 sm:p-6">
                        <h2 className="text-lg font-bold text-slate-950">{t.quickstart.title}</h2>
                        <p className="mt-1 text-xs text-slate-600">
                            {t.quickstart.subtitlePre}
                            <code className="font-semibold text-slate-900">https://ai.amvsd.id/api/v1</code>
                            {t.quickstart.subtitlePost}
                        </p>

                        <div className="mt-4 flex flex-wrap items-center justify-between gap-2">
                            <div className="flex gap-2">
                                {(['cURL', 'Python', 'Node.js', 'Embeddings'] as const).map((tab) => (
                                    <button
                                        key={tab}
                                        type="button"
                                        aria-pressed={codeTab === tab}
                                        onClick={() => setCodeTab(tab)}
                                        className={`rounded-md px-3 py-1 text-xs font-semibold ${
                                            codeTab === tab
                                                ? 'bg-slate-900 text-white'
                                                : 'bg-slate-100 text-slate-700 hover:bg-slate-200'
                                        }`}
                                    >
                                        {tab}
                                    </button>
                                ))}
                            </div>
                            <button
                                type="button"
                                onClick={copyCode}
                                className="rounded-md border border-slate-200 px-2.5 py-1 text-xs font-semibold text-slate-700 hover:bg-slate-100"
                            >
                                {copiedCode ? t.hero.copied : t.hero.copy}
                            </button>
                        </div>

                        <pre className="mt-3 overflow-x-auto rounded-lg bg-slate-950 p-4 text-xs leading-relaxed text-slate-100">
                            <code>{SNIPPETS[codeTab]}</code>
                        </pre>
                    </div>

                    <div className="grid min-w-0 items-center gap-6 lg:grid-cols-12">
                        <div className="min-w-0 space-y-4 lg:col-span-8">
                            <h2 className="text-lg font-bold text-slate-950">{t.features.title}</h2>
                            <div className="grid gap-4 sm:grid-cols-2">
                                {t.features.items.map((item) => (
                                    <FeatureCard key={item.title} title={item.title} desc={item.desc} />
                                ))}
                            </div>
                        </div>
                        <div className="flex min-w-0 flex-col items-center p-4 text-center lg:col-span-4">
                            <InteractiveMascot
                                src="/images/karakter-1.webp?v=3"
                                alt="AMVGateway Assistant Mascot"
                                width={354}
                                height={428}
                                loading="lazy"
                                imgClassName="h-56 w-[185px] object-contain"
                            />
                            <p className="mt-3 text-sm font-bold text-slate-900">{t.features.mascotTitle}</p>
                            <p className="mt-1 text-xs text-slate-600">{t.features.mascotDesc}</p>
                            <Link
                                href="/console"
                                className="mt-4 rounded-lg bg-gradient-to-r from-indigo-600 via-violet-600 to-pink-600 px-4 py-2 text-xs font-semibold text-white shadow-sm transition hover:opacity-95"
                            >
                                {t.features.mascotCta}
                            </Link>
                        </div>
                    </div>
                </section>

                <section id="pricing" className="scroll-mt-20">
                    <div className="mb-8 text-center">
                        <span className="inline-flex items-center rounded-full border border-indigo-200 bg-indigo-50 px-3 py-1 text-xs font-bold tracking-wide text-indigo-700">
                            {t.pricing.badge}
                        </span>
                        <h2 className="mt-3 text-2xl font-bold text-slate-950 sm:text-3xl">{t.pricing.title}</h2>
                        <p className="mx-auto mt-2 max-w-2xl text-sm text-slate-600">{t.pricing.subtitle}</p>
                    </div>

                    <div className="grid gap-6 lg:grid-cols-3">
                        <div className="flex flex-col justify-between rounded-2xl border border-slate-200 bg-white p-6">
                            <div>
                                <h3 className="text-lg font-bold text-slate-950">{t.pricing.selfHosted.name}</h3>
                                <div className="mt-3 flex items-baseline gap-2">
                                    <span className="text-3xl font-extrabold tabular-nums text-slate-950">
                                        {t.pricing.selfHosted.price}
                                    </span>
                                    <span className="text-xs font-semibold text-slate-600">
                                        {t.pricing.selfHosted.period}
                                    </span>
                                </div>
                                <p className="mt-2 text-xs leading-relaxed text-slate-600">
                                    {t.pricing.selfHosted.desc}
                                </p>
                                <ul className="mt-5 space-y-2.5 text-xs text-slate-700">
                                    {t.pricing.selfHosted.features.map((feat) => (
                                        <li key={feat} className="flex items-start gap-2">
                                            <span className="mt-0.5 h-1.5 w-1.5 shrink-0 rounded-full bg-slate-500" />
                                            <span>{feat}</span>
                                        </li>
                                    ))}
                                </ul>
                            </div>
                            <a
                                href="#install-server"
                                className="mt-6 inline-flex items-center justify-center rounded-lg border border-slate-300 bg-white px-4 py-2.5 text-xs font-bold text-slate-900 transition hover:bg-slate-50"
                            >
                                {t.pricing.selfHosted.cta}
                            </a>
                        </div>

                        <div className="relative flex flex-col justify-between rounded-2xl border-2 border-indigo-600 bg-white p-6">
                            <div>
                                <div className="flex items-center justify-between gap-2">
                                    <h3 className="text-lg font-bold text-slate-950">{t.pricing.hostedByok.name}</h3>
                                    <span className="rounded-full bg-indigo-600 px-2.5 py-0.5 text-[11px] font-bold text-white">
                                        {t.pricing.popularLabel}
                                    </span>
                                </div>
                                <div className="mt-3 flex items-baseline gap-2">
                                    <span className="text-3xl font-extrabold tabular-nums text-indigo-700">
                                        {t.pricing.hostedByok.price}
                                    </span>
                                    <span className="text-xs font-semibold text-slate-600">
                                        {t.pricing.hostedByok.period}
                                    </span>
                                </div>
                                <p className="mt-2 text-xs leading-relaxed text-slate-600">
                                    {t.pricing.hostedByok.desc}
                                </p>
                                <ul className="mt-5 space-y-2.5 text-xs text-slate-700">
                                    {t.pricing.hostedByok.features.map((feat) => (
                                        <li key={feat} className="flex items-start gap-2">
                                            <span className="mt-0.5 h-1.5 w-1.5 shrink-0 rounded-full bg-indigo-600" />
                                            <span>{feat}</span>
                                        </li>
                                    ))}
                                </ul>
                            </div>
                            <button
                                type="button"
                                onClick={() => setQrisOpen(true)}
                                className="mt-6 inline-flex cursor-pointer items-center justify-center rounded-lg bg-indigo-600 px-4 py-2.5 text-xs font-bold text-white transition hover:bg-indigo-700"
                            >
                                {t.pricing.hostedByok.cta}
                            </button>
                        </div>

                        <div className="flex flex-col justify-between rounded-2xl border border-slate-200 bg-white p-6">
                            <div>
                                <h3 className="text-lg font-bold text-slate-950">{t.pricing.enterprise.name}</h3>
                                <div className="mt-3 flex items-baseline gap-2">
                                    <span className="text-3xl font-extrabold tabular-nums text-slate-950">
                                        {t.pricing.enterprise.price}
                                    </span>
                                    <span className="text-xs font-semibold text-slate-600">
                                        {t.pricing.enterprise.period}
                                    </span>
                                </div>
                                <p className="mt-2 text-xs leading-relaxed text-slate-600">
                                    {t.pricing.enterprise.desc}
                                </p>
                                <ul className="mt-5 space-y-2.5 text-xs text-slate-700">
                                    {t.pricing.enterprise.features.map((feat) => (
                                        <li key={feat} className="flex items-start gap-2">
                                            <span className="mt-0.5 h-1.5 w-1.5 shrink-0 rounded-full bg-slate-500" />
                                            <span>{feat}</span>
                                        </li>
                                    ))}
                                </ul>
                            </div>
                            <a
                                href="https://amvsd.id"
                                target="_blank"
                                rel="noreferrer"
                                className="mt-6 inline-flex items-center justify-center rounded-lg border border-slate-300 bg-white px-4 py-2.5 text-xs font-bold text-slate-900 transition hover:bg-slate-50"
                            >
                                {t.pricing.enterprise.cta}
                            </a>
                        </div>
                    </div>
                </section>

                <section id="install-server" className="scroll-mt-20 rounded-2xl border border-slate-200 bg-white p-6">
                    <div className="mb-6">
                        <h2 className="text-2xl font-bold text-slate-950">{t.faq.title}</h2>
                        <p className="mt-1 text-sm text-slate-600">{t.faq.subtitle}</p>
                    </div>
                    <div className="space-y-3">
                        {t.faq.items.map((item, idx) => (
                            <details
                                key={item.q}
                                open={idx === 0}
                                className="group rounded-xl border border-slate-200 bg-slate-50/50 p-4 open:bg-white"
                            >
                                <summary className="flex cursor-pointer list-none items-center justify-between gap-3 text-sm font-bold text-slate-950">
                                    <span>{item.q}</span>
                                    <span className="shrink-0 text-xs font-bold text-slate-500 transition-transform group-open:rotate-45">
                                        +
                                    </span>
                                </summary>
                                <p className="mt-2.5 text-xs leading-relaxed text-slate-600">{item.a}</p>
                            </details>
                        ))}
                    </div>
                </section>
            </main>

            <footer className="border-t border-slate-200 bg-white py-10">
                <div className="mx-auto max-w-6xl px-4 sm:px-6">
                    <div className="grid gap-8 sm:grid-cols-2 lg:grid-cols-4">
                        <div className="space-y-2">
                            <img
                                src="/images/amv-gateway-logo.webp?v=4"
                                alt="AMVGateway"
                                width={826}
                                height={293}
                                loading="lazy"
                                decoding="async"
                                className="h-7 w-[79px] object-contain"
                            />
                            <p className="text-xs leading-relaxed text-slate-600">
                                {t.footer.developedBy} <strong className="text-slate-900">Amrun Khakim</strong> — PT AMV
                                Studio Development, Pekalongan, Indonesia.
                            </p>
                        </div>

                        <div>
                            <h3 className="text-xs font-bold uppercase tracking-wide text-slate-900">
                                {t.footer.colPlatform}
                            </h3>
                            <ul className="mt-3 space-y-2 text-xs text-slate-600">
                                <li>
                                    <Link href="/console" className="hover:text-slate-950">
                                        {t.nav.console}
                                    </Link>
                                </li>
                                <li>
                                    <a href="#providers" className="hover:text-slate-950">
                                        {t.providers.title}
                                    </a>
                                </li>
                                <li>
                                    <a href="#quickstart" className="hover:text-slate-950">
                                        OpenAI SDK Quickstart
                                    </a>
                                </li>
                                <li>
                                    <a href="#architecture" className="hover:text-slate-950">
                                        {t.architecture.title}
                                    </a>
                                </li>
                            </ul>
                        </div>

                        <div>
                            <h3 className="text-xs font-bold uppercase tracking-wide text-slate-900">
                                {t.footer.colCli}
                            </h3>
                            <ul className="mt-3 space-y-2 text-xs text-slate-600">
                                <li>
                                    <a href="#cli-agent" className="hover:text-slate-950">
                                        {t.cliAgent.badge}
                                    </a>
                                </li>
                                <li>
                                    <a href="#install-server" className="hover:text-slate-950">
                                        {t.serverInstall.title}
                                    </a>
                                </li>
                                <li>
                                    <Link href="/docs" className="hover:text-slate-950">
                                        {t.nav.docs}
                                    </Link>
                                </li>
                                <li>
                                    <a href="#faq" className="hover:text-slate-950">
                                        {t.nav.faq}
                                    </a>
                                </li>
                            </ul>
                        </div>

                        <div>
                            <h3 className="text-xs font-bold uppercase tracking-wide text-slate-900">
                                {t.footer.colResources}
                            </h3>
                            <ul className="mt-3 space-y-2 text-xs text-slate-600">
                                <li>
                                    <Link href="/privacy" className="hover:text-slate-950">
                                        {t.footer.privacy}
                                    </Link>
                                </li>
                                <li>
                                    <Link href="/terms" className="hover:text-slate-950">
                                        {t.footer.terms}
                                    </Link>
                                </li>
                                <li>
                                    <Link href="/disclaimer" className="hover:text-slate-950">
                                        {t.footer.disclaimer}
                                    </Link>
                                </li>
                                <li>
                                    <Link href="/sitemap" className="hover:text-slate-950">
                                        {t.footer.sitemapHtml}
                                    </Link>
                                </li>
                                <li>
                                    <a href="/sitemap.xml" className="hover:text-slate-950">
                                        {t.footer.sitemapXml}
                                    </a>
                                </li>
                                <li>
                                    <a href="/llms.txt" className="hover:text-slate-950">
                                        llms.txt
                                    </a>
                                </li>
                                <li>
                                    <a
                                        href="https://github.com/amrunamv/AMVGateway.git"
                                        target="_blank"
                                        rel="noreferrer"
                                        className="hover:text-slate-950"
                                    >
                                        GitHub
                                    </a>
                                </li>
                                <li>
                                    <a
                                        href="https://amvsd.id"
                                        target="_blank"
                                        rel="noreferrer"
                                        className="hover:text-slate-950"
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
                    className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/60 p-4 backdrop-blur-xs"
                    role="dialog"
                    aria-modal="true"
                    aria-labelledby="qris-modal-title"
                >
                    <div className="max-h-[90vh] w-full max-w-lg overflow-y-auto rounded-2xl border border-slate-200 bg-white p-6 shadow-xl">
                        <div className="flex items-start justify-between gap-4">
                            <div>
                                <h3 id="qris-modal-title" className="text-lg font-bold text-slate-950">
                                    {t.pricing.qris.title}
                                </h3>
                                <p className="mt-1 text-xs leading-relaxed text-slate-600">{t.pricing.qris.subtitle}</p>
                            </div>
                            <button
                                type="button"
                                onClick={() => setQrisOpen(false)}
                                aria-label={t.pricing.qris.close}
                                className="rounded-lg border border-slate-200 px-2.5 py-1 text-xs font-bold text-slate-700 hover:bg-slate-100"
                            >
                                {t.pricing.qris.close}
                            </button>
                        </div>

                        <div className="mt-4 flex flex-col items-center rounded-xl border border-slate-200 bg-slate-50 p-4">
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
                                <span className="font-bold text-slate-800">QRIS AMVSD · NMID ID1026520211099</span>
                                <a
                                    href="/images/qris-amvsd.png?v=2"
                                    download="QRIS-AMVSD-ID1026520211099.png"
                                    className="rounded-md border border-slate-300 bg-white px-2.5 py-1 font-bold text-slate-800 hover:bg-slate-100"
                                >
                                    Download QRIS
                                </a>
                            </div>
                        </div>

                        <div className="mt-4 rounded-xl border border-indigo-200 bg-indigo-50/60 p-4">
                            <dl className="grid grid-cols-1 gap-2.5 text-xs sm:grid-cols-2">
                                <div>
                                    <dt className="font-semibold text-slate-600">{t.pricing.qris.merchantLabel}</dt>
                                    <dd className="mt-0.5 font-bold text-slate-950">AMVSD</dd>
                                </div>
                                <div>
                                    <dt className="font-semibold text-slate-600">{t.pricing.qris.amountLabel}</dt>
                                    <dd className="mt-0.5 font-extrabold tabular-nums text-indigo-700">
                                        {t.pricing.qris.amountValue}
                                    </dd>
                                </div>
                                <div className="sm:col-span-2">
                                    <dt className="font-semibold text-slate-600">{t.pricing.qris.nmidLabel}</dt>
                                    <dd className="mt-0.5 flex flex-wrap items-center justify-between gap-2">
                                        <code className="rounded bg-white px-2 py-1 font-mono text-xs font-bold text-slate-950 ring-1 ring-slate-200">
                                            ID1026520211099
                                        </code>
                                        <button
                                            type="button"
                                            onClick={copyNmid}
                                            className="cursor-pointer rounded-md border border-indigo-300 bg-white px-2.5 py-1 text-[11px] font-bold text-indigo-700 hover:bg-indigo-50"
                                        >
                                            {copiedNmid ? t.pricing.qris.copiedNmid : t.pricing.qris.copyNmid}
                                        </button>
                                    </dd>
                                </div>
                                <div>
                                    <dt className="font-semibold text-slate-600">{t.pricing.qris.locationLabel}</dt>
                                    <dd className="mt-0.5 font-semibold text-slate-900">
                                        Kab. Pekalongan (Kode Pos 51164)
                                    </dd>
                                </div>
                                <div>
                                    <dt className="font-semibold text-slate-600">{t.pricing.qris.categoryLabel}</dt>
                                    <dd className="mt-0.5 font-semibold text-slate-900">UMI (Usaha Mikro)</dd>
                                </div>
                                <div>
                                    <dt className="font-semibold text-slate-600">{t.pricing.qris.providerLabel}</dt>
                                    <dd className="mt-0.5 font-semibold text-slate-900">DANA (ID: 93600915)</dd>
                                </div>
                                <div>
                                    <dt className="font-semibold text-slate-600">{t.pricing.qris.currencyLabel}</dt>
                                    <dd className="mt-0.5 font-semibold text-slate-900">IDR (Rupiah)</dd>
                                </div>
                            </dl>
                        </div>

                        <div className="mt-4">
                            <h4 className="text-xs font-bold text-slate-900">{t.pricing.qris.stepsTitle}</h4>
                            <ol className="mt-2 list-decimal space-y-1.5 pl-4 text-xs leading-relaxed text-slate-600">
                                {t.pricing.qris.steps.map((step) => (
                                    <li key={step}>{step}</li>
                                ))}
                            </ol>
                        </div>

                        <div className="mt-5 flex flex-wrap items-center justify-end gap-2">
                            <button
                                type="button"
                                onClick={() => setQrisOpen(false)}
                                className="cursor-pointer rounded-lg border border-slate-300 bg-white px-4 py-2 text-xs font-bold text-slate-800 hover:bg-slate-50"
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
                                className="rounded-lg bg-emerald-600 px-4 py-2 text-xs font-bold text-white hover:bg-emerald-700"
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

function FeatureCard({ title, desc }: { title: string; desc: string }) {
    return (
        <div className="rounded-xl border border-slate-200 bg-white p-5">
            <h3 className="text-sm font-bold text-slate-950">{title}</h3>
            <p className="mt-1.5 text-xs leading-relaxed text-slate-600">{desc}</p>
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
            rx: Number((-py * 14).toFixed(2)),
            ry: Number((px * 16).toFixed(2)),
            hovered: true,
        });
    }

    return (
        <div
            onMouseMove={handleMove}
            onMouseLeave={() => setTilt({ rx: 0, ry: 0, hovered: false })}
            className="group relative flex cursor-pointer items-center justify-center p-2"
            style={{ perspective: '900px' }}
        >
            <div
                className={`pointer-events-none absolute inset-4 rounded-full bg-gradient-to-tr from-sky-400/20 via-indigo-400/15 to-fuchsia-400/20 blur-2xl transition-opacity duration-500 ${
                    tilt.hovered ? 'opacity-100' : 'opacity-40'
                }`}
            />
            <div
                className="amv-float relative transition-transform duration-300 ease-out motion-reduce:animate-none"
                style={{
                    transform: tilt.hovered
                        ? `rotateX(${tilt.rx}deg) rotateY(${tilt.ry}deg) translateY(-10px) scale(1.06)`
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
                    className={`relative z-10 object-contain drop-shadow-[0_18px_28px_rgba(15,23,42,0.16)] transition-all duration-300 group-hover:drop-shadow-[0_24px_36px_rgba(37,99,235,0.28)] ${
                        imgClassName ?? ''
                    }`}
                />
            </div>
        </div>
    );
}
