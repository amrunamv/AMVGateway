import { Head, Link } from '@inertiajs/react';

const PROVIDER_ENDPOINTS = [
    { name: 'OpenAI (ChatGPT)', slug: 'openai', icon: '/images/providers/openai.svg', baseUrl: 'https://api.openai.com/v1', model: 'gpt-4o-mini' },
    { name: 'Google Gemini', slug: 'gemini', icon: '/images/providers/gemini.svg', baseUrl: 'https://generativelanguage.googleapis.com/v1beta/openai', model: 'gemini-2.5-flash' },
    { name: 'Anthropic Claude', slug: 'claude', icon: '/images/providers/claude.svg', baseUrl: 'https://api.anthropic.com/v1', model: 'claude-sonnet-4-20250514' },
    { name: 'DeepSeek', slug: 'deepseek', icon: '/images/providers/deepseek.svg', baseUrl: 'https://api.deepseek.com/v1', model: 'deepseek-chat' },
    { name: 'Groq', slug: 'groq', icon: '/images/providers/groq.svg', baseUrl: 'https://api.groq.com/openai/v1', model: 'llama-3.3-70b-versatile' },
    { name: 'Ollama (Local)', slug: 'ollama', icon: '/images/providers/ollama.svg', baseUrl: 'http://127.0.0.1:11434/v1', model: 'qwen2.5-coder' },
    { name: 'Mistral AI', slug: 'mistral', icon: '/images/providers/mistral.svg', baseUrl: 'https://api.mistral.ai/v1', model: 'mistral-small-latest' },
    { name: 'xAI Grok', slug: 'grok', icon: '/images/providers/grok.svg', baseUrl: 'https://api.x.ai/v1', model: 'grok-3-mini' },
    { name: 'Qwen', slug: 'qwen', icon: '/images/providers/qwen.svg', baseUrl: 'https://dashscope-intl.aliyuncs.com/compatible-mode/v1', model: 'qwen-plus' },
    { name: 'Muse AI', slug: 'muse', icon: '/images/providers/muse.svg', baseUrl: 'https://your-muse-endpoint/v1', model: 'muse-default' },
];

export default function Docs() {
    return (
        <div className="min-h-screen bg-slate-50 text-slate-900">
            <Head title="Documentation — AMVGateway (ai.amvsd.id)" />

            <header className="sticky top-0 z-20 border-b border-slate-200 bg-white/95 backdrop-blur">
                <div className="mx-auto flex max-w-6xl items-center justify-between gap-4 px-6 py-3.5">
                    <Link href="/" className="flex items-center gap-2.5">
                        <span className="flex h-8 w-8 items-center justify-center rounded-lg bg-slate-900 text-xs font-extrabold text-white">
                            AMV
                        </span>
                        <span className="text-base font-bold tracking-tight text-slate-900">
                            AMVGateway Docs
                        </span>
                    </Link>

                    <nav className="flex items-center gap-5 text-xs font-semibold text-slate-700">
                        <Link href="/" className="hover:text-slate-950">
                            Home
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
                    </nav>
                </div>
            </header>

            <div className="mx-auto grid max-w-6xl gap-8 px-6 py-10 lg:grid-cols-[220px_1fr]">
                <aside className="space-y-2 text-xs font-semibold text-slate-600 lg:sticky lg:top-20 lg:self-start">
                    <p className="mb-2 text-[11px] font-bold uppercase tracking-wider text-slate-400">
                        Getting Started
                    </p>
                    <a href="#install" className="block rounded-md px-2.5 py-1.5 hover:bg-slate-200/60 hover:text-slate-950">
                        1. Installation
                    </a>
                    <a href="#providers" className="block rounded-md px-2.5 py-1.5 hover:bg-slate-200/60 hover:text-slate-950">
                        2. Provider Setup
                    </a>
                    <a href="#keys" className="block rounded-md px-2.5 py-1.5 hover:bg-slate-200/60 hover:text-slate-950">
                        3. Gateway API Keys
                    </a>
                    <a href="#chat-api" className="block rounded-md px-2.5 py-1.5 hover:bg-slate-200/60 hover:text-slate-950">
                        4. Chat Completions API
                    </a>
                    <a href="#fallback-cache" className="block rounded-md px-2.5 py-1.5 hover:bg-slate-200/60 hover:text-slate-950">
                        5. Fallback & Caching
                    </a>
                </aside>

                <main className="space-y-10">
                    <section id="install" className="rounded-xl border border-slate-200 bg-white p-6">
                        <h1 className="text-2xl font-extrabold text-slate-950">
                            1. Installation
                        </h1>
                        <p className="mt-2 text-sm text-slate-600">
                            Install AMVGateway directly via the hosted script at{' '}
                            <code className="font-semibold text-slate-900">ai.amvsd.id</code> or
                            clone from GitHub.
                        </p>

                        <h3 className="mt-5 text-xs font-bold uppercase tracking-wide text-slate-500">
                            One-Line Install
                        </h3>
                        <pre className="mt-2 overflow-x-auto rounded-lg bg-slate-950 p-4 text-xs text-emerald-300">
                            <code>curl -fsSL https://ai.amvsd.id/install.sh | sh</code>
                        </pre>

                        <h3 className="mt-5 text-xs font-bold uppercase tracking-wide text-slate-500">
                            Manual Install from GitHub
                        </h3>
                        <pre className="mt-2 overflow-x-auto rounded-lg bg-slate-950 p-4 text-xs text-slate-100">
                            <code>{`git clone https://github.com/amrunamv/AMVGateway.git
cd AMVGateway
cp .env.example .env
npm install && npm run build
laravel migrate
npm run dev`}</code>
                        </pre>
                    </section>

                    <section id="providers" className="rounded-xl border border-slate-200 bg-white p-6">
                        <h2 className="text-xl font-bold text-slate-950">
                            2. Supported Provider Endpoints
                        </h2>
                        <p className="mt-1 text-sm text-slate-600">
                            Add providers via the <Link href="/console" className="font-semibold underline">Console</Link> or{' '}
                            <code>POST /api/providers</code>. Lower <code>priority</code> numbers are
                            tried first.
                        </p>

                        <div className="mt-4 overflow-x-auto">
                            <table className="w-full text-left text-xs">
                                <thead>
                                    <tr className="border-b border-slate-200 text-slate-600">
                                        <th className="py-2 pr-3 font-semibold">Provider</th>
                                        <th className="py-2 pr-3 font-semibold">Slug</th>
                                        <th className="py-2 pr-3 font-semibold">Base URL</th>
                                        <th className="py-2 font-semibold">Default Model</th>
                                    </tr>
                                </thead>
                                <tbody className="divide-y divide-slate-100">
                                    {PROVIDER_ENDPOINTS.map((p) => (
                                        <tr key={p.slug}>
                                            <td className="py-2.5 pr-3">
                                                <div className="flex items-center gap-2 font-semibold text-slate-900">
                                                    <img src={p.icon} alt={p.name} className="h-4 w-4" />
                                                    <span>{p.name}</span>
                                                </div>
                                            </td>
                                            <td className="py-2.5 pr-3">
                                                <code className="rounded bg-slate-100 px-1.5 py-0.5">{p.slug}</code>
                                            </td>
                                            <td className="py-2.5 pr-3 text-slate-600">{p.baseUrl}</td>
                                            <td className="py-2.5 text-slate-700">{p.model}</td>
                                        </tr>
                                    ))}
                                </tbody>
                            </table>
                        </div>
                    </section>

                    <section id="keys" className="rounded-xl border border-slate-200 bg-white p-6">
                        <h2 className="text-xl font-bold text-slate-950">
                            3. Gateway API Keys & Quotas
                        </h2>
                        <p className="mt-2 text-sm text-slate-600">
                            Create a client key via <code>POST /api/keys</code> or the Console. Keys
                            are prefixed with <code>amv_</code> and stored as SHA-256 hashes.
                        </p>
                        <pre className="mt-3 overflow-x-auto rounded-lg bg-slate-950 p-4 text-xs text-slate-100">
                            <code>{`curl -X POST https://ai.amvsd.id/api/keys \\
  -H "Content-Type: application/json" \\
  -d '{ "name": "My App", "daily_token_limit": 100000 }'`}</code>
                        </pre>
                    </section>

                    <section id="chat-api" className="rounded-xl border border-slate-200 bg-white p-6">
                        <h2 className="text-xl font-bold text-slate-950">
                            4. Chat Completions API
                        </h2>
                        <p className="mt-2 text-sm text-slate-600">
                            Send OpenAI-compatible payloads to{' '}
                            <code>POST /api/v1/chat/completions</code>. Set <code>"stream": true</code>{' '}
                            for Server-Sent Events (SSE) streaming.
                        </p>
                        <pre className="mt-3 overflow-x-auto rounded-lg bg-slate-950 p-4 text-xs text-slate-100">
                            <code>{`curl -X POST https://ai.amvsd.id/api/v1/chat/completions \\
  -H "Authorization: Bearer amv_your_gateway_key" \\
  -H "Content-Type: application/json" \\
  -d '{
    "provider": "gemini",
    "model": "gemini-2.5-flash",
    "messages": [{ "role": "user", "content": "Halo!" }],
    "stream": false
  }'`}</code>
                        </pre>
                    </section>

                    <section id="fallback-cache" className="rounded-xl border border-slate-200 bg-white p-6">
                        <h2 className="text-xl font-bold text-slate-950">
                            5. Auto-Fallback & Response Caching
                        </h2>
                        <ul className="mt-3 list-disc space-y-2 pl-5 text-sm text-slate-700">
                            <li>
                                <strong>Auto-Fallback:</strong> If an upstream returns <code>429</code>,{' '}
                                <code>5xx</code>, or a network error, AMVGateway automatically retries
                                the next active provider in priority order.
                            </li>
                            <li>
                                <strong>Response Cache:</strong> Identical non-streaming requests are
                                cached for 5 minutes. Inspect the <code>x-amv-cache</code> header (
                                <code>HIT</code> or <code>MISS</code>) and <code>x-amv-provider</code>.
                            </li>
                        </ul>
                    </section>
                </main>
            </div>
        </div>
    );
}
