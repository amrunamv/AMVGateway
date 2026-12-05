import { Head, Link } from '@inertiajs/react';
import { useState } from 'react';

const PROVIDER_ENDPOINTS = [
    {
        name: 'OpenAI (ChatGPT)',
        slug: 'openai',
        icon: '/images/providers/openai.svg',
        baseUrl: 'https://api.openai.com/v1',
        model: 'gpt-4o-mini',
    },
    {
        name: 'Google Gemini',
        slug: 'gemini',
        icon: '/images/providers/gemini.svg',
        baseUrl: 'https://generativelanguage.googleapis.com/v1beta/openai',
        model: 'gemini-2.5-flash',
    },
    {
        name: 'Anthropic Claude',
        slug: 'claude',
        icon: '/images/providers/claude.svg',
        baseUrl: 'https://api.anthropic.com/v1',
        model: 'claude-sonnet-4-20250514',
    },
    {
        name: 'DeepSeek',
        slug: 'deepseek',
        icon: '/images/providers/deepseek.svg',
        baseUrl: 'https://api.deepseek.com/v1',
        model: 'deepseek-chat',
    },
    {
        name: 'Groq',
        slug: 'groq',
        icon: '/images/providers/groq.svg',
        baseUrl: 'https://api.groq.com/openai/v1',
        model: 'llama-3.3-70b-versatile',
    },
    {
        name: 'Ollama (Lokal)',
        slug: 'ollama',
        icon: '/images/providers/ollama.svg',
        baseUrl: 'http://127.0.0.1:11434/v1',
        model: 'qwen2.5-coder',
    },
    {
        name: 'Mistral AI',
        slug: 'mistral',
        icon: '/images/providers/mistral.svg',
        baseUrl: 'https://api.mistral.ai/v1',
        model: 'mistral-small-latest',
    },
    {
        name: 'xAI Grok',
        slug: 'grok',
        icon: '/images/providers/grok.svg',
        baseUrl: 'https://api.x.ai/v1',
        model: 'grok-3-mini',
    },
    {
        name: 'Qwen',
        slug: 'qwen',
        icon: '/images/providers/qwen.svg',
        baseUrl: 'https://dashscope-intl.aliyuncs.com/compatible-mode/v1',
        model: 'qwen-plus',
    },
    {
        name: 'Muse AI',
        slug: 'muse',
        icon: '/images/providers/muse.svg',
        baseUrl: 'https://api.meta.ai/v1',
        model: 'muse-spark-1.3',
    },
];

const NAV_ITEMS = [
    { id: 'amv-cli', label: '1. Instalasi AMV CLI' },
    { id: 'install-server', label: '2. Instalasi Server' },
    { id: 'providers', label: '3. Provider & Auth' },
    { id: 'keys', label: '4. Gateway API Keys' },
    { id: 'chat-api', label: '5. Chat API & Skills' },
    { id: 'fallback-cache', label: '6. Fallback, Cache & Plugin' },
];

const FOCUS_RING = 'focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-blue-700';

export default function Docs() {
    return (
        <div className="min-h-screen overflow-x-hidden bg-[#FAF9F7] text-[#0F172A]">
            <Head title="Dokumentasi Teknis: AMVGateway (ai.amvsd.id)">
                <meta
                    name="description"
                    content="Panduan lengkap instalasi AMV CLI, self-hosted server AMVGateway, konfigurasi 42+ provider AI, Gateway API Keys, dan endpoint /api/v1/chat/completions."
                />
            </Head>

            <header className="sticky top-0 z-20 border-b border-slate-200 bg-[#FAF9F7]/95 backdrop-blur-sm">
                <div className="mx-auto flex max-w-6xl items-center justify-between gap-2 px-4 py-2.5 sm:gap-4 sm:px-6 sm:py-3">
                    <Link href="/" className={`flex shrink-0 items-center rounded ${FOCUS_RING}`}>
                        <img
                            src="/images/amv-gateway-logo.webp?v=4"
                            alt="AMVGateway Docs"
                            width={826}
                            height={293}
                            decoding="async"
                            className="h-6 w-[68px] object-contain sm:h-9 sm:w-[101px]"
                        />
                    </Link>

                    <nav
                        aria-label="Dokumentasi"
                        className="flex items-center gap-2 text-xs font-semibold text-slate-700 sm:gap-4"
                    >
                        <Link
                            href="/"
                            className={`inline-flex min-h-[40px] items-center rounded px-2 py-1.5 hover:text-slate-950 sm:min-h-[36px] ${FOCUS_RING}`}
                        >
                            Beranda
                        </Link>
                        <Link
                            href="/console"
                            className={`inline-flex min-h-[40px] items-center rounded-md border border-slate-300 bg-white px-2.5 py-1.5 text-slate-900 transition-colors hover:border-blue-700 hover:text-blue-700 sm:min-h-[36px] sm:px-3 ${FOCUS_RING}`}
                        >
                            Console
                        </Link>
                        <a
                            href="https://github.com/amrunamv/AMVGateway.git"
                            target="_blank"
                            rel="noreferrer"
                            className={`hidden rounded px-2 py-1.5 hover:text-slate-950 sm:inline-block ${FOCUS_RING}`}
                        >
                            GitHub
                        </a>
                    </nav>
                </div>
            </header>

            <div className="mx-auto grid max-w-6xl gap-6 px-4 py-6 sm:gap-8 sm:px-6 sm:py-10 lg:grid-cols-[240px_1fr]">
                <aside className="min-w-0 lg:sticky lg:top-20 lg:self-start">
                    <p className="mb-2.5 text-xs font-bold text-slate-700">Panduan Lengkap</p>
                    <nav
                        aria-label="Daftar Isi"
                        className="flex gap-2 overflow-x-auto pb-2 lg:flex-col lg:gap-1 lg:overflow-visible lg:pb-0"
                    >
                        {NAV_ITEMS.map((item) => (
                            <a
                                key={item.id}
                                href={`#${item.id}`}
                                className={`inline-flex min-h-[40px] shrink-0 items-center rounded-md border border-slate-200 bg-white px-3 py-1.5 text-xs font-semibold text-slate-800 transition-colors hover:border-blue-700 hover:bg-blue-50/50 hover:text-blue-800 lg:min-h-[36px] lg:border-transparent lg:bg-transparent lg:px-2.5 ${FOCUS_RING}`}
                            >
                                {item.label}
                            </a>
                        ))}
                    </nav>
                </aside>

                <main className="min-w-0 space-y-6 sm:space-y-8">
                    <section
                        id="amv-cli"
                        className="scroll-mt-20 rounded-xl border border-slate-200 bg-white p-5 sm:p-6"
                    >
                        <h1 className="text-2xl font-bold tracking-tight text-slate-950 sm:text-3xl">
                            1. Instalasi &amp; Penggunaan AMV CLI
                        </h1>
                        <p className="mt-2 max-w-[65ch] text-sm leading-relaxed text-slate-700">
                            <strong className="text-slate-950">AMV CLI</strong> (<code>amv</code>) adalah terminal
                            interaktif dengan multi-turn chat, spinner real-time, perintah slash, dan berjalan di{' '}
                            <strong className="text-slate-950">Linux, macOS, dan Windows</strong>.
                        </p>

                        <CodeBlock
                            label="Linux / macOS (Terminal)"
                            code="curl -fsSL https://ai.amvsd.id/install-cli.sh | sh"
                            tone="emerald"
                        />

                        <CodeBlock
                            label="Windows (PowerShell)"
                            code="irm https://ai.amvsd.id/install-cli.ps1 | iex"
                            tone="sky"
                        />

                        <CodeBlock
                            label="Menjalankan & Setup Awal"
                            code={`# Mode interaktif (tampil logo AMV, wizard setup awal, & Active Session)
amv

# Mode cepat (one-shot)
amv "Buatkan query SQL agregasi penjualan"`}
                        />

                        <div className="mt-6 overflow-x-auto rounded-lg border border-slate-200">
                            <table className="w-full min-w-[420px] text-left text-xs">
                                <thead className="bg-[#FAF9F7]">
                                    <tr className="border-b border-slate-200 text-slate-800">
                                        <th className="px-3.5 py-2.5 font-bold">Perintah Slash</th>
                                        <th className="px-3.5 py-2.5 font-bold">Fungsi</th>
                                    </tr>
                                </thead>
                                <tbody className="divide-y divide-slate-200 text-slate-700">
                                    <tr>
                                        <td className="px-3.5 py-2.5 font-mono font-semibold text-blue-700">/setup</td>
                                        <td className="px-3.5 py-2.5">
                                            Menjalankan ulang wizard Gateway URL, API Key, Model, dan Provider.
                                        </td>
                                    </tr>
                                    <tr>
                                        <td className="px-3.5 py-2.5 font-mono font-semibold text-blue-700">
                                            /session
                                        </td>
                                        <td className="px-3.5 py-2.5">
                                            Menampilkan informasi Active Session dan status koneksi.
                                        </td>
                                    </tr>
                                    <tr>
                                        <td className="px-3.5 py-2.5 font-mono font-semibold text-blue-700">
                                            /model &lt;nama&gt;
                                        </td>
                                        <td className="px-3.5 py-2.5">
                                            Mengganti model aktif (misal <code>gemini-2.5-flash</code>).
                                        </td>
                                    </tr>
                                    <tr>
                                        <td className="px-3.5 py-2.5 font-mono font-semibold text-blue-700">
                                            /provider &lt;slug|auto&gt;
                                        </td>
                                        <td className="px-3.5 py-2.5">
                                            Mengunci provider tertentu atau kembali ke <code>auto-fallback</code>.
                                        </td>
                                    </tr>
                                    <tr>
                                        <td className="px-3.5 py-2.5 font-mono font-semibold text-blue-700">
                                            /skill &lt;slug|none&gt;
                                        </td>
                                        <td className="px-3.5 py-2.5">
                                            Memasang skill aktif dari Console ke sesi CLI.
                                        </td>
                                    </tr>
                                    <tr>
                                        <td className="px-3.5 py-2.5 font-mono font-semibold text-blue-700">
                                            /key &lt;amv_...&gt;
                                        </td>
                                        <td className="px-3.5 py-2.5">
                                            Mengganti dan menyimpan API Key di <code>~/.config/amv/config.json</code>.
                                        </td>
                                    </tr>
                                    <tr>
                                        <td className="px-3.5 py-2.5 font-mono font-semibold text-blue-700">
                                            /clear &amp; /exit
                                        </td>
                                        <td className="px-3.5 py-2.5">
                                            Membersihkan riwayat percakapan atau keluar dari sesi CLI.
                                        </td>
                                    </tr>
                                </tbody>
                            </table>
                        </div>
                    </section>

                    <section
                        id="install-server"
                        className="scroll-mt-20 rounded-xl border border-slate-200 bg-white p-5 sm:p-6"
                    >
                        <h2 className="text-xl font-bold text-slate-950">
                            2. Instalasi Server AMVGateway (Self-Hosted)
                        </h2>
                        <p className="mt-2 max-w-[65ch] text-sm leading-relaxed text-slate-700">
                            Jalankan server AMVGateway Anda sendiri menggunakan script installer resmi atau clone dari
                            GitHub.
                        </p>

                        <CodeBlock
                            label="Linux / macOS"
                            code="curl -fsSL https://ai.amvsd.id/install.sh | sh"
                            tone="emerald"
                        />

                        <CodeBlock
                            label="Windows (PowerShell)"
                            code="irm https://ai.amvsd.id/install.ps1 | iex"
                            tone="sky"
                        />

                        <CodeBlock
                            label="Manual via GitHub"
                            code={`git clone https://github.com/amrunamv/AMVGateway.git
cd AMVGateway
cp .env.example .env
npm install && npm run build
cargo build
./target/debug/AMVGateway migrate --no-interaction
./target/debug/AMVGateway serve --port 8090`}
                        />
                    </section>

                    <section
                        id="providers"
                        className="scroll-mt-20 rounded-xl border border-slate-200 bg-white p-5 sm:p-6"
                    >
                        <h2 className="text-xl font-bold text-slate-950">3. Konfigurasi Provider &amp; Metode Auth</h2>
                        <p className="mt-2 max-w-[65ch] text-sm leading-relaxed text-slate-700">
                            Tambahkan provider melalui{' '}
                            <Link
                                href="/console"
                                className={`font-semibold text-blue-700 underline underline-offset-4 hover:text-blue-900 ${FOCUS_RING}`}
                            >
                                Console
                            </Link>
                            . Mendukung <code>API Key (Bearer)</code>, <code>OAuth 2.0</code> (redirect URI:{' '}
                            <code className="break-all">https://ai.amvsd.id/console/oauth/callback</code>),{' '}
                            <code>x-api-key</code>, dan <code>Tanpa Auth</code> (Ollama). Angka <code>priority</code>{' '}
                            terkecil dijalankan terlebih dahulu.
                        </p>

                        <div className="mt-5 overflow-x-auto rounded-lg border border-slate-200">
                            <table className="w-full min-w-[540px] text-left text-xs">
                                <thead className="bg-[#FAF9F7]">
                                    <tr className="border-b border-slate-200 text-slate-800">
                                        <th className="px-3.5 py-2.5 font-bold">Provider</th>
                                        <th className="px-3.5 py-2.5 font-bold">Slug</th>
                                        <th className="px-3.5 py-2.5 font-bold">Base URL</th>
                                        <th className="px-3.5 py-2.5 font-bold">Default Model</th>
                                    </tr>
                                </thead>
                                <tbody className="divide-y divide-slate-200">
                                    {PROVIDER_ENDPOINTS.map((p) => (
                                        <tr key={p.slug} className="hover:bg-slate-50/70">
                                            <td className="px-3.5 py-2.5">
                                                <div className="flex items-center gap-2 font-semibold text-slate-900">
                                                    <img
                                                        src={p.icon}
                                                        alt={p.name}
                                                        width={16}
                                                        height={16}
                                                        className="h-4 w-4 shrink-0 object-contain"
                                                    />
                                                    <span>{p.name}</span>
                                                </div>
                                            </td>
                                            <td className="px-3.5 py-2.5">
                                                <code className="rounded bg-slate-100 px-1.5 py-0.5 font-mono font-semibold text-slate-900">
                                                    {p.slug}
                                                </code>
                                            </td>
                                            <td className="px-3.5 py-2.5 font-mono text-[11px] text-slate-700">
                                                {p.baseUrl}
                                            </td>
                                            <td className="px-3.5 py-2.5 font-mono text-[11px] text-slate-800">
                                                {p.model}
                                            </td>
                                        </tr>
                                    ))}
                                </tbody>
                            </table>
                        </div>
                    </section>

                    <section id="keys" className="scroll-mt-20 rounded-xl border border-slate-200 bg-white p-5 sm:p-6">
                        <h2 className="text-xl font-bold text-slate-950">4. Gateway API Keys &amp; Kuota</h2>
                        <p className="mt-2 max-w-[65ch] text-sm leading-relaxed text-slate-700">
                            Buat API key klien di tab <strong className="text-slate-950">Gateway Keys</strong> pada
                            Console. Setiap key berawalan <code>amv_</code>, disimpan sebagai hash SHA-256, dan memiliki
                            batas kuota token harian serta kontrol RBAC per model/provider.
                        </p>
                    </section>

                    <section
                        id="chat-api"
                        className="scroll-mt-20 rounded-xl border border-slate-200 bg-white p-5 sm:p-6"
                    >
                        <h2 className="text-xl font-bold text-slate-950">5. Chat Completions API &amp; Skills</h2>
                        <p className="mt-2 max-w-[65ch] text-sm leading-relaxed text-slate-700">
                            Kirim payload standar OpenAI ke <code>POST /api/v1/chat/completions</code>. Gunakan
                            parameter opsional <code>"provider"</code>, <code>"skill"</code>, atau{' '}
                            <code>"stream": true</code>.
                        </p>

                        <CodeBlock
                            label="cURL Request"
                            code={`curl -X POST https://ai.amvsd.id/api/v1/chat/completions \\
  -H "Authorization: Bearer amv_your_gateway_key" \\
  -H "Content-Type: application/json" \\
  -d '{
    "provider": "gemini",
    "model": "gemini-2.5-flash",
    "skill": "rust-reviewer",
    "messages": [{ "role": "user", "content": "Halo!" }],
    "stream": false
  }'`}
                        />
                    </section>

                    <section
                        id="fallback-cache"
                        className="scroll-mt-20 rounded-xl border border-slate-200 bg-white p-5 sm:p-6"
                    >
                        <h2 className="text-xl font-bold text-slate-950">
                            6. Auto-Fallback, Response Caching &amp; Plugins
                        </h2>
                        <ul className="mt-3 list-disc space-y-2.5 pl-5 text-sm leading-relaxed text-slate-700">
                            <li>
                                <strong className="text-slate-950">Auto-Fallback Lintas Provider:</strong> Jika provider
                                utama mengembalikan <code>402</code>, <code>429</code>, atau <code>5xx</code>,
                                AMVGateway otomatis berpindah ke provider aktif berikutnya menggunakan{' '}
                                <code>default_model</code> provider cadangan.
                            </li>
                            <li>
                                <strong className="text-slate-950">Response Cache:</strong> Request non-streaming yang
                                identik disimpan sesuai TTL. Cek header <code>x-amv-cache</code> (<code>HIT</code> /{' '}
                                <code>MISS</code>) dan <code>x-amv-provider</code>.
                            </li>
                            <li>
                                <strong className="text-slate-950">Plugins &amp; Skills:</strong> Install plugin
                                guardrail/cache/webhook/rtk-token-saver atau impor <code>SKILL.md</code> langsung dari
                                Console.
                            </li>
                        </ul>
                    </section>
                </main>
            </div>

            <footer className="border-t border-slate-200 bg-white py-8">
                <div className="mx-auto flex max-w-6xl flex-wrap items-center justify-between gap-4 px-4 text-xs text-slate-700 sm:px-6">
                    <span>
                        <strong className="text-slate-950">AMVGateway</strong> oleh PT AMV Studio Development
                    </span>
                    <div className="flex flex-wrap items-center gap-4 font-semibold">
                        <Link href="/" className={`hover:text-slate-950 ${FOCUS_RING}`}>
                            Beranda
                        </Link>
                        <Link href="/console" className={`hover:text-slate-950 ${FOCUS_RING}`}>
                            Console
                        </Link>
                        <Link href="/sitemap" className={`hover:text-slate-950 ${FOCUS_RING}`}>
                            Sitemap
                        </Link>
                        <a href="/openapi.json" className={`hover:text-slate-950 ${FOCUS_RING}`}>
                            OpenAPI 3.1
                        </a>
                    </div>
                </div>
            </footer>
        </div>
    );
}

function CodeBlock({
    label,
    code,
    tone = 'slate',
}: {
    label: string;
    code: string;
    tone?: 'emerald' | 'sky' | 'slate';
}) {
    const [copied, setCopied] = useState(false);

    function handleCopy() {
        void navigator.clipboard?.writeText(code);
        setCopied(true);
        setTimeout(() => setCopied(false), 1600);
    }

    const textColor = tone === 'emerald' ? 'text-emerald-300' : tone === 'sky' ? 'text-sky-300' : 'text-slate-100';

    return (
        <div className="mt-5">
            <div className="mb-2 flex items-center justify-between gap-2">
                <h3 className="text-xs font-bold text-slate-700">{label}</h3>
                <button
                    type="button"
                    onClick={handleCopy}
                    className={`min-h-[36px] cursor-pointer rounded-md border px-2.5 py-1 text-xs font-semibold transition-all duration-150 active:scale-[0.98] sm:min-h-[30px] ${FOCUS_RING} ${
                        copied
                            ? 'border-emerald-600 bg-emerald-50 text-emerald-800'
                            : 'border-slate-300 bg-white text-slate-800 hover:bg-slate-100'
                    }`}
                >
                    {copied ? 'Tersalin!' : 'Salin'}
                </button>
            </div>
            <pre className={`overflow-x-auto rounded-lg bg-[#0B1120] p-4 text-xs leading-relaxed ${textColor}`}>
                <code>{code}</code>
            </pre>
        </div>
    );
}
