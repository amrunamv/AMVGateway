import { Head, Link } from '@inertiajs/react';
import { useState } from 'react';

interface Props {
    laravelVersion: string;
}

const PROVIDERS = [
    { name: 'OpenAI / ChatGPT', slug: 'openai', icon: '/images/providers/openai.svg', url: 'https://api.openai.com/v1' },
    { name: 'Google Gemini', slug: 'gemini', icon: '/images/providers/gemini.svg', url: 'https://generativelanguage.googleapis.com/v1beta/openai' },
    { name: 'Anthropic Claude', slug: 'claude', icon: '/images/providers/claude.svg', url: 'https://api.anthropic.com/v1' },
    { name: 'DeepSeek', slug: 'deepseek', icon: '/images/providers/deepseek.svg', url: 'https://api.deepseek.com/v1' },
    { name: 'Groq', slug: 'groq', icon: '/images/providers/groq.svg', url: 'https://api.groq.com/openai/v1' },
    { name: 'Ollama', slug: 'ollama', icon: '/images/providers/ollama.svg', url: 'http://127.0.0.1:11434/v1' },
    { name: 'Mistral AI', slug: 'mistral', icon: '/images/providers/mistral.svg', url: 'https://api.mistral.ai/v1' },
    { name: 'xAI Grok', slug: 'grok', icon: '/images/providers/grok.svg', url: 'https://api.x.ai/v1' },
    { name: 'Qwen', slug: 'qwen', icon: '/images/providers/qwen.svg', url: 'https://dashscope-intl.aliyuncs.com/compatible-mode/v1' },
    { name: 'Muse AI', slug: 'muse', icon: '/images/providers/muse.svg', url: 'Custom / OpenAI-compatible' },
    { name: 'OpenRouter', slug: 'openrouter', icon: '/images/providers/openrouter.svg', url: 'https://openrouter.ai/api/v1' },
    { name: 'Perplexity', slug: 'perplexity', icon: '/images/providers/perplexity.svg', url: 'https://api.perplexity.ai' },
    { name: 'Cohere', slug: 'cohere', icon: '/images/providers/cohere.svg', url: 'https://api.cohere.ai/compatibility/v1' },
    { name: 'HuggingFace', slug: 'huggingface', icon: '/images/providers/huggingface.svg', url: 'https://router.huggingface.co/v1' },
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
};

export default function Home({ laravelVersion }: Props) {
    const [installTab, setInstallTab] = useState<'curl' | 'git'>('curl');
    const [codeTab, setCodeTab] = useState<'cURL' | 'Python' | 'Node.js'>('cURL');
    const [copied, setCopied] = useState(false);

    const installCmd =
        installTab === 'curl'
            ? 'curl -fsSL https://ai.amvsd.id/install.sh | sh'
            : 'git clone https://github.com/amrunamv/AMVGateway.git && cd AMVGateway && cp .env.example .env && npm install && npm run build && laravel migrate && npm run dev';

    function copyInstall() {
        navigator.clipboard?.writeText(installCmd);
        setCopied(true);
        setTimeout(() => setCopied(false), 1800);
    }

    return (
        <div className="min-h-screen bg-slate-50 text-slate-900">
            <Head title="AMVGateway — Unified Open-Source AI Gateway (ai.amvsd.id)" />

            <header className="sticky top-0 z-20 border-b border-slate-200 bg-white/95 backdrop-blur">
                <div className="mx-auto flex max-w-6xl items-center justify-between gap-4 px-6 py-3.5">
                    <Link href="/" className="flex items-center gap-2.5">
                        <span className="flex h-8 w-8 items-center justify-center rounded-lg bg-slate-900 text-xs font-extrabold text-white">
                            AMV
                        </span>
                        <span className="text-base font-bold tracking-tight text-slate-900">
                            AMVGateway
                        </span>
                    </Link>

                    <nav className="flex items-center gap-5 text-xs font-semibold text-slate-700">
                        <Link href="/docs" className="hover:text-slate-950">
                            Docs
                        </Link>
                        <Link href="/console" className="hover:text-slate-950">
                            Console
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
                            className="rounded-md border border-slate-200 bg-slate-100 px-2.5 py-1 text-slate-900 hover:bg-slate-200"
                        >
                            amvsd.id
                        </a>
                    </nav>
                </div>
            </header>

            <main className="mx-auto max-w-6xl space-y-16 px-6 py-12">
                <section className="mx-auto max-w-3xl text-center">
                    <span className="inline-flex items-center gap-2 rounded-full border border-slate-200 bg-white px-3 py-1 text-xs font-semibold text-slate-700">
                        Open Source · Laravel for Rust v{laravelVersion} · ai.amvsd.id
                    </span>
                    <h1 className="mt-5 text-4xl font-extrabold tracking-tight text-slate-950 sm:text-5xl">
                        One AI Gateway for Every Model
                    </h1>
                    <p className="mt-4 text-base leading-relaxed text-slate-600">
                        Self-hosted OpenAI-compatible AI router with priority auto-fallback, native
                        SSE streaming, response caching, and per-key token quotas. Built for speed
                        and low memory by{' '}
                        <a
                            href="https://amvsd.id"
                            target="_blank"
                            rel="noreferrer"
                            className="font-semibold text-slate-900 underline decoration-slate-300 underline-offset-4 hover:decoration-slate-900"
                        >
                            Amrun Khakim
                        </a>
                        .
                    </p>

                    <div className="mt-8 rounded-xl border border-slate-200 bg-white p-4 text-left">
                        <div className="mb-3 flex items-center justify-between gap-2">
                            <div className="flex gap-2">
                                <button
                                    type="button"
                                    onClick={() => setInstallTab('curl')}
                                    className={`rounded-md px-3 py-1 text-xs font-semibold ${
                                        installTab === 'curl'
                                            ? 'bg-slate-900 text-white'
                                            : 'bg-slate-100 text-slate-700 hover:bg-slate-200'
                                    }`}
                                >
                                    Quick Install (ai.amvsd.id)
                                </button>
                                <button
                                    type="button"
                                    onClick={() => setInstallTab('git')}
                                    className={`rounded-md px-3 py-1 text-xs font-semibold ${
                                        installTab === 'git'
                                            ? 'bg-slate-900 text-white'
                                            : 'bg-slate-100 text-slate-700 hover:bg-slate-200'
                                    }`}
                                >
                                    Manual Git Clone
                                </button>
                            </div>
                            <button
                                type="button"
                                onClick={copyInstall}
                                className="rounded-md border border-slate-200 px-2.5 py-1 text-xs font-semibold text-slate-700 hover:bg-slate-100"
                            >
                                {copied ? 'Copied!' : 'Copy'}
                            </button>
                        </div>
                        <pre className="overflow-x-auto rounded-lg bg-slate-950 px-4 py-3 text-xs font-medium text-emerald-300">
                            <code>{installCmd}</code>
                        </pre>
                    </div>

                    <div className="mt-6 flex flex-wrap items-center justify-center gap-3">
                        <Link
                            href="/docs"
                            className="rounded-lg bg-slate-900 px-5 py-2.5 text-sm font-semibold text-white hover:bg-slate-800"
                        >
                            Read Documentation
                        </Link>
                        <Link
                            href="/console"
                            className="rounded-lg border border-slate-300 bg-white px-5 py-2.5 text-sm font-semibold text-slate-900 hover:bg-slate-100"
                        >
                            Open Gateway Console
                        </Link>
                    </div>
                </section>

                <section>
                    <div className="mb-6 text-center">
                        <h2 className="text-2xl font-bold text-slate-950">
                            Supported AI Providers
                        </h2>
                        <p className="mt-1 text-sm text-slate-600">
                            Route seamlessly across cloud & local models with official provider icons.
                        </p>
                    </div>

                    <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-7">
                        {PROVIDERS.map((p) => (
                            <div
                                key={p.slug}
                                className="flex flex-col items-center rounded-xl border border-slate-200 bg-white p-4 text-center"
                            >
                                <img
                                    src={p.icon}
                                    alt={p.name}
                                    className="h-8 w-8 object-contain"
                                />
                                <span className="mt-2.5 text-xs font-bold text-slate-900">
                                    {p.name}
                                </span>
                                <code className="mt-0.5 text-[11px] text-slate-500">{p.slug}</code>
                            </div>
                        ))}
                    </div>
                </section>

                <section className="grid gap-6 lg:grid-cols-2">
                    <div className="rounded-xl border border-slate-200 bg-white p-6">
                        <h2 className="text-lg font-bold text-slate-950">
                            Drop-in OpenAI SDK Compatible
                        </h2>
                        <p className="mt-1 text-xs text-slate-600">
                            Point any OpenAI client to{' '}
                            <code className="font-semibold text-slate-900">
                                https://ai.amvsd.id/api/v1
                            </code>{' '}
                            and switch models without changing your app code.
                        </p>

                        <div className="mt-4 flex gap-2">
                            {(['cURL', 'Python', 'Node.js'] as const).map((tab) => (
                                <button
                                    key={tab}
                                    type="button"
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

                        <pre className="mt-3 overflow-x-auto rounded-lg bg-slate-950 p-4 text-xs leading-relaxed text-slate-100">
                            <code>{SNIPPETS[codeTab]}</code>
                        </pre>
                    </div>

                    <div className="grid gap-4 sm:grid-cols-2">
                        <FeatureCard
                            title="Priority Auto-Fallback"
                            desc="If your primary provider returns 429 or 5xx, AMVGateway automatically fails over to the next active provider."
                        />
                        <FeatureCard
                            title="Response Caching"
                            desc="Identical non-streaming prompts return cached responses in milliseconds with x-amv-cache: HIT."
                        />
                        <FeatureCard
                            title="Token Quota Control"
                            desc="Issue SHA-256 hashed amv_... keys with per-key daily token limits and async queue usage tracking."
                        />
                        <FeatureCard
                            title="Native Rust SSE Streaming"
                            desc="Built on Tokio and Axum EventStream for high-concurrency streaming with minimal RAM footprint."
                        />
                    </div>
                </section>
            </main>

            <footer className="border-t border-slate-200 bg-white py-6">
                <div className="mx-auto flex max-w-6xl flex-wrap items-center justify-between gap-4 px-6 text-xs text-slate-600">
                    <span>
                        AMVGateway (MIT License) · Developed by{' '}
                        <strong className="text-slate-900">Amrun Khakim</strong>
                    </span>
                    <div className="flex items-center gap-4 font-semibold">
                        <a href="https://amvsd.id" target="_blank" rel="noreferrer" className="hover:text-slate-900">
                            amvsd.id
                        </a>
                        <a href="https://ai.amvsd.id" target="_blank" rel="noreferrer" className="hover:text-slate-900">
                            ai.amvsd.id
                        </a>
                        <a
                            href="https://github.com/amrunamv/AMVGateway.git"
                            target="_blank"
                            rel="noreferrer"
                            className="hover:text-slate-900"
                        >
                            GitHub
                        </a>
                    </div>
                </div>
            </footer>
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
