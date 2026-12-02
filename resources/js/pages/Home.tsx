import { Head, Link } from '@inertiajs/react';
import { useState } from 'react';

import InteractiveCliPreview from '../components/InteractiveCliPreview';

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

export default function Home() {
    const [cliTab, setCliTab] = useState<'unix' | 'win'>('unix');
    const [serverTab, setServerTab] = useState<'unix' | 'win' | 'git'>('unix');
    const [codeTab, setCodeTab] = useState<'cURL' | 'Python' | 'Node.js'>('cURL');
    const [copiedCli, setCopiedCli] = useState(false);
    const [copiedServer, setCopiedServer] = useState(false);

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
        navigator.clipboard?.writeText(cliCmd);
        setCopiedCli(true);
        setTimeout(() => setCopiedCli(false), 1800);
    }

    function copyServer() {
        navigator.clipboard?.writeText(serverCmd);
        setCopiedServer(true);
        setTimeout(() => setCopiedServer(false), 1800);
    }

    return (
        <div className="min-h-screen bg-gradient-to-b from-indigo-50/50 via-slate-50 to-white text-slate-900">
            <Head title="AMVGateway — Unified Open-Source AI Gateway (ai.amvsd.id)" />

            <header className="sticky top-0 z-20 border-b border-indigo-100 bg-white/90 backdrop-blur">
                <div className="mx-auto flex max-w-6xl items-center justify-between gap-4 px-6 py-3.5">
                    <Link href="/" className="flex items-center">
                        <img
                            src="/images/amv-gateway-logo.webp?v=4"
                            alt="AMVGateway — One AI Gateway for Every Model"
                            className="h-9 w-auto object-contain"
                        />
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
                <section className="grid items-center gap-10 lg:grid-cols-12">
                    <div className="lg:col-span-7">
                        <h1 className="text-4xl font-extrabold tracking-tight text-slate-950 sm:text-5xl">
                            Satu AI Gateway untuk{' '}
                            <span className="bg-gradient-to-r from-indigo-600 via-violet-600 to-pink-600 bg-clip-text text-transparent">
                                Semua Model
                            </span>
                        </h1>
                        <p className="mt-4 text-base leading-relaxed text-slate-600">
                            Router AI self-hosted yang kompatibel penuh dengan OpenAI, dilengkapi auto-fallback
                            berbasis prioritas, SSE streaming, response caching, dan kuota token per API key.
                            Dikembangkan oleh{' '}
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

                        <div className="mt-8 rounded-xl border border-indigo-100 bg-white p-4 text-left">
                            <div className="mb-2 flex items-center justify-between gap-2">
                                <span className="text-xs font-bold uppercase tracking-wide text-indigo-700">
                                    Install AMV CLI (Untuk Terminal Anda)
                                </span>
                                <button
                                    type="button"
                                    onClick={copyCli}
                                    className="rounded-md border border-slate-200 px-2.5 py-1 text-xs font-semibold text-slate-700 hover:bg-slate-100"
                                >
                                    {copiedCli ? 'Tersalin!' : 'Salin'}
                                </button>
                            </div>
                            <div className="mb-3 flex flex-wrap gap-2">
                                <button
                                    type="button"
                                    onClick={() => setCliTab('unix')}
                                    className={`rounded-md px-3 py-1 text-xs font-semibold ${
                                        cliTab === 'unix'
                                            ? 'bg-gradient-to-r from-indigo-600 to-pink-600 text-white'
                                            : 'bg-slate-100 text-slate-700 hover:bg-slate-200'
                                    }`}
                                >
                                    Linux / macOS
                                </button>
                                <button
                                    type="button"
                                    onClick={() => setCliTab('win')}
                                    className={`rounded-md px-3 py-1 text-xs font-semibold ${
                                        cliTab === 'win'
                                            ? 'bg-gradient-to-r from-indigo-600 to-pink-600 text-white'
                                            : 'bg-slate-100 text-slate-700 hover:bg-slate-200'
                                    }`}
                                >
                                    Windows (PowerShell)
                                </button>
                            </div>
                            <pre className="overflow-x-auto rounded-lg bg-slate-950 px-4 py-3 text-xs font-medium text-emerald-300">
                                <code>{cliCmd}</code>
                            </pre>
                        </div>

                        <div className="mt-6 flex flex-wrap items-center gap-3">
                            <Link
                                href="/console"
                                className="rounded-lg bg-gradient-to-r from-indigo-600 via-violet-600 to-pink-600 px-5 py-2.5 text-sm font-semibold text-white shadow-sm transition hover:opacity-95"
                            >
                                Buka Console Gateway
                            </Link>
                            <Link
                                href="/docs"
                                className="rounded-lg border border-indigo-200 bg-white px-5 py-2.5 text-sm font-semibold text-slate-900 hover:bg-indigo-50/50"
                            >
                                Baca Dokumentasi
                            </Link>
                        </div>
                    </div>

                    <div className="flex justify-center lg:col-span-5">
                        <InteractiveMascot
                            src="/images/karakter-2.webp?v=3"
                            alt="AMVGateway AI Router Mascot"
                            imgClassName="max-h-96 w-auto"
                        />
                    </div>
                </section>

                <InteractiveCliPreview />

                <section className="rounded-2xl border border-slate-200 bg-white p-6">
                    <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
                        <div>
                            <h2 className="text-lg font-bold text-slate-950">
                                Install Server AMVGateway (Self-Hosted)
                            </h2>
                            <p className="text-xs text-slate-600">
                                Khusus jika Anda ingin menghosting server AMVGateway di VPS atau komputer sendiri.
                            </p>
                        </div>
                        <button
                            type="button"
                            onClick={copyServer}
                            className="rounded-md border border-slate-200 px-2.5 py-1 text-xs font-semibold text-slate-700 hover:bg-slate-100"
                        >
                            {copiedServer ? 'Tersalin!' : 'Salin'}
                        </button>
                    </div>
                    <div className="mb-3 flex flex-wrap gap-2">
                        <button
                            type="button"
                            onClick={() => setServerTab('unix')}
                            className={`rounded-md px-3 py-1 text-xs font-semibold ${
                                serverTab === 'unix'
                                    ? 'bg-slate-900 text-white'
                                    : 'bg-slate-100 text-slate-700 hover:bg-slate-200'
                            }`}
                        >
                            Linux / macOS
                        </button>
                        <button
                            type="button"
                            onClick={() => setServerTab('win')}
                            className={`rounded-md px-3 py-1 text-xs font-semibold ${
                                serverTab === 'win'
                                    ? 'bg-slate-900 text-white'
                                    : 'bg-slate-100 text-slate-700 hover:bg-slate-200'
                            }`}
                        >
                            Windows (PowerShell)
                        </button>
                        <button
                            type="button"
                            onClick={() => setServerTab('git')}
                            className={`rounded-md px-3 py-1 text-xs font-semibold ${
                                serverTab === 'git'
                                    ? 'bg-slate-900 text-white'
                                    : 'bg-slate-100 text-slate-700 hover:bg-slate-200'
                            }`}
                        >
                            Manual Git Clone
                        </button>
                    </div>
                    <pre className="overflow-x-auto rounded-lg bg-slate-950 px-4 py-3 text-xs font-medium text-sky-300">
                        <code>{serverCmd}</code>
                    </pre>
                </section>

                <section>
                    <div className="mb-6 text-center">
                        <h2 className="text-2xl font-bold text-slate-950">
                            Provider AI yang Didukung
                        </h2>
                        <p className="mt-1 text-sm text-slate-600">
                            Rutekan permintaan ke berbagai model cloud maupun lokal dari satu endpoint terpadu.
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
                            Kompatibel Langsung dengan OpenAI SDK
                        </h2>
                        <p className="mt-1 text-xs text-slate-600">
                            Arahkan klien OpenAI Anda ke{' '}
                            <code className="font-semibold text-slate-900">
                                https://ai.amvsd.id/api/v1
                            </code>{' '}
                            dan ganti model kapan saja tanpa mengubah kode aplikasi.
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

                    <div className="grid items-center gap-6 lg:grid-cols-12">
                        <div className="grid gap-4 sm:grid-cols-2 lg:col-span-8">
                            <FeatureCard
                                title="Auto-Fallback Prioritas"
                                desc="Jika provider utama mengembalikan error 429 atau 5xx, AMVGateway otomatis berpindah ke provider aktif berikutnya."
                            />
                            <FeatureCard
                                title="Response Caching"
                                desc="Prompt non-streaming yang identik dijawab dari cache dalam hitungan milidetik dengan header x-amv-cache: HIT."
                            />
                            <FeatureCard
                                title="Kontrol Kuota Token"
                                desc="Terbitkan API key amv_... ber-hash SHA-256 dengan batas kuota token harian per aplikasi dan pencatatan asinkron."
                            />
                            <FeatureCard
                                title="Streaming SSE Rust Native"
                                desc="Dibangun di atas Tokio dan Axum EventStream untuk konkurensi tinggi dengan konsumsi RAM minimal."
                            />
                        </div>
                        <div className="flex flex-col items-center p-4 text-center lg:col-span-4">
                            <InteractiveMascot
                                src="/images/karakter-1.webp?v=3"
                                alt="AMVGateway Assistant Mascot"
                                imgClassName="max-h-56 w-auto"
                            />
                            <p className="mt-3 text-sm font-bold text-slate-900">
                                Siap Jalankan Gateway AI Anda?
                            </p>
                            <p className="mt-1 text-xs text-slate-600">
                                Kelola provider, plugin, skill, dan pantau aliran AI secara realtime di Console.
                            </p>
                            <Link
                                href="/console"
                                className="mt-4 rounded-lg bg-gradient-to-r from-indigo-600 via-violet-600 to-pink-600 px-4 py-2 text-xs font-semibold text-white shadow-sm transition hover:opacity-95"
                            >
                                Masuk ke Console
                            </Link>
                        </div>
                    </div>
                </section>

                <section className="rounded-2xl border border-slate-200 bg-white p-6">
                    <div className="mb-6">
                        <h2 className="text-2xl font-bold text-slate-950">Pertanyaan Umum (FAQ)</h2>
                        <p className="mt-1 text-sm text-slate-600">
                            Ringkasan teknis mengenai arsitektur, auto-fallback, caching, dan keamanan AMVGateway.
                        </p>
                    </div>
                    <div className="grid gap-4 sm:grid-cols-2">
                        <FeatureCard
                            title="Apa itu AMVGateway?"
                            desc="Unified AI Gateway & Model Router open-source berbasis Rust yang kompatibel penuh dengan standar OpenAI (/api/v1/chat/completions) untuk menghubungkan OpenAI, Gemini, Claude, DeepSeek, Groq, OpenRouter, dan Ollama."
                        />
                        <FeatureCard
                            title="Bagaimana cara kerja Auto-Fallback?"
                            desc="Setiap upstream provider memiliki angka prioritas. Jika provider utama mengembalikan 429 atau 5xx, AMVGateway otomatis mengalihkan request ke provider aktif berikutnya tanpa memutus aplikasi klien."
                        />
                        <FeatureCard
                            title="Apakah mendukung Caching & Kuota Token?"
                            desc="Ya. Request non-streaming identik langsung disajikan dari cache (x-amv-cache: HIT), dan setiap Gateway API Key (amv_...) memiliki batas kuota token harian yang terukur."
                        />
                        <FeatureCard
                            title="Bagaimana cara memasang Plugin & Skill?"
                            desc="Di Console AMVGateway, Anda dapat menginstall plugin guardrail/cache/webhook dalam satu klik serta mengimpor instruksi SKILL.md dari URL maupun secara manual."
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

function InteractiveMascot({
    src,
    alt,
    imgClassName,
}: {
    src: string;
    alt: string;
    imgClassName?: string;
}) {
    const [tilt, setTilt] = useState({ rx: 0, ry: 0, hovered: false });

    function handleMove(e: React.MouseEvent<HTMLDivElement>) {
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
                className="amv-float relative transition-transform duration-300 ease-out"
                style={{
                    transform: tilt.hovered
                        ? `rotateX(${tilt.rx}deg) rotateY(${tilt.ry}deg) translateY(-10px) scale(1.06)`
                        : undefined,
                }}
            >
                <img
                    src={src}
                    alt={alt}
                    className={`relative z-10 object-contain drop-shadow-[0_18px_28px_rgba(15,23,42,0.16)] transition-all duration-300 group-hover:drop-shadow-[0_24px_36px_rgba(37,99,235,0.28)] ${
                        imgClassName ?? ''
                    }`}
                />
            </div>
        </div>
    );
}
