import { Head, Link } from '@inertiajs/react';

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

export default function Docs() {
    return (
        <div className="min-h-screen bg-gradient-to-b from-indigo-50/40 via-slate-50 to-white text-slate-900">
            <Head title="Dokumentasi — AMVGateway (ai.amvsd.id)" />

            <header className="sticky top-0 z-20 border-b border-indigo-100 bg-white/95 backdrop-blur">
                <div className="mx-auto flex max-w-6xl items-center justify-between gap-4 px-6 py-3.5">
                    <Link href="/" className="flex items-center">
                        <img
                            src="/images/amv-gateway-logo.webp?v=4"
                            alt="AMVGateway Docs"
                            className="h-9 w-auto object-contain"
                        />
                    </Link>

                    <nav className="flex items-center gap-5 text-xs font-semibold text-slate-700">
                        <Link href="/" className="hover:text-slate-950">
                            Beranda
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

            <div className="mx-auto grid max-w-6xl gap-8 px-6 py-10 lg:grid-cols-[230px_1fr]">
                <aside className="space-y-1.5 text-xs font-semibold text-slate-600 lg:sticky lg:top-20 lg:self-start">
                    <p className="mb-2 text-[11px] font-bold uppercase tracking-wider text-slate-400">
                        Panduan Lengkap
                    </p>
                    <a
                        href="#amv-cli"
                        className="block rounded-md px-2.5 py-1.5 hover:bg-indigo-50 hover:text-indigo-700"
                    >
                        1. Instalasi AMV CLI
                    </a>
                    <a
                        href="#install-server"
                        className="block rounded-md px-2.5 py-1.5 hover:bg-indigo-50 hover:text-indigo-700"
                    >
                        2. Instalasi Server
                    </a>
                    <a
                        href="#providers"
                        className="block rounded-md px-2.5 py-1.5 hover:bg-indigo-50 hover:text-indigo-700"
                    >
                        3. Provider &amp; Auth
                    </a>
                    <a href="#keys" className="block rounded-md px-2.5 py-1.5 hover:bg-indigo-50 hover:text-indigo-700">
                        4. Gateway API Keys
                    </a>
                    <a
                        href="#chat-api"
                        className="block rounded-md px-2.5 py-1.5 hover:bg-indigo-50 hover:text-indigo-700"
                    >
                        5. Chat API &amp; Skills
                    </a>
                    <a
                        href="#fallback-cache"
                        className="block rounded-md px-2.5 py-1.5 hover:bg-indigo-50 hover:text-indigo-700"
                    >
                        6. Fallback, Cache &amp; Plugin
                    </a>
                </aside>

                <main className="space-y-8">
                    <section id="amv-cli" className="rounded-xl border border-slate-200 bg-white p-6">
                        <h1 className="text-2xl font-extrabold text-slate-950">
                            1. Instalasi &amp; Penggunaan AMV CLI
                        </h1>
                        <p className="mt-2 text-sm text-slate-600">
                            <strong>AMV CLI</strong> (<code>amv</code>) adalah terminal interaktif bergaya OpenCode /
                            Gemini CLI yang mendukung multi-turn chat, spinner real-time, perintah slash, dan berjalan
                            di <strong>Linux, macOS, dan Windows</strong> (membutuhkan Python 3).
                        </p>

                        <h3 className="mt-5 text-xs font-bold uppercase tracking-wide text-slate-500">
                            Linux / macOS (Terminal)
                        </h3>
                        <pre className="mt-2 overflow-x-auto rounded-lg bg-slate-950 p-4 text-xs text-emerald-300">
                            <code>curl -fsSL https://ai.amvsd.id/install-cli.sh | sh</code>
                        </pre>

                        <h3 className="mt-5 text-xs font-bold uppercase tracking-wide text-slate-500">
                            Windows (PowerShell)
                        </h3>
                        <pre className="mt-2 overflow-x-auto rounded-lg bg-slate-950 p-4 text-xs text-sky-300">
                            <code>irm https://ai.amvsd.id/install-cli.ps1 | iex</code>
                        </pre>

                        <h3 className="mt-5 text-xs font-bold uppercase tracking-wide text-slate-500">
                            Menjalankan &amp; Setup Awal
                        </h3>
                        <pre className="mt-2 overflow-x-auto rounded-lg bg-slate-950 p-4 text-xs text-slate-100">
                            <code>{`# Mode interaktif (tampil logo AMV, wizard setup awal, & Active Session)
amv

# Mode cepat (one-shot)
amv "Buatkan query SQL agregasi penjualan"`}</code>
                        </pre>

                        <div className="mt-4 overflow-x-auto">
                            <table className="w-full text-left text-xs">
                                <thead>
                                    <tr className="border-b border-slate-200 text-slate-600">
                                        <th className="py-2 pr-3 font-semibold">Perintah Slash</th>
                                        <th className="py-2 font-semibold">Fungsi</th>
                                    </tr>
                                </thead>
                                <tbody className="divide-y divide-slate-100 text-slate-700">
                                    <tr>
                                        <td className="py-2 pr-3 font-mono font-semibold text-indigo-700">/setup</td>
                                        <td className="py-2">
                                            Menjalankan ulang wizard Gateway URL, API Key, Model, dan Provider.
                                        </td>
                                    </tr>
                                    <tr>
                                        <td className="py-2 pr-3 font-mono font-semibold text-indigo-700">/session</td>
                                        <td className="py-2">
                                            Menampilkan informasi Active Session dan status koneksi.
                                        </td>
                                    </tr>
                                    <tr>
                                        <td className="py-2 pr-3 font-mono font-semibold text-indigo-700">
                                            /model &lt;nama&gt;
                                        </td>
                                        <td className="py-2">
                                            Mengganti model aktif (misal <code>gemini-2.5-flash</code>).
                                        </td>
                                    </tr>
                                    <tr>
                                        <td className="py-2 pr-3 font-mono font-semibold text-indigo-700">
                                            /provider &lt;slug|auto&gt;
                                        </td>
                                        <td className="py-2">
                                            Mengunci provider tertentu atau kembali ke <code>auto-fallback</code>.
                                        </td>
                                    </tr>
                                    <tr>
                                        <td className="py-2 pr-3 font-mono font-semibold text-indigo-700">
                                            /skill &lt;slug|none&gt;
                                        </td>
                                        <td className="py-2">Memasang skill aktif dari Console ke sesi CLI.</td>
                                    </tr>
                                    <tr>
                                        <td className="py-2 pr-3 font-mono font-semibold text-indigo-700">
                                            /key &lt;amv_...&gt;
                                        </td>
                                        <td className="py-2">
                                            Mengganti dan menyimpan API Key di <code>~/.config/amv/config.json</code>.
                                        </td>
                                    </tr>
                                    <tr>
                                        <td className="py-2 pr-3 font-mono font-semibold text-indigo-700">
                                            /clear &amp; /exit
                                        </td>
                                        <td className="py-2">
                                            Membersihkan riwayat percakapan atau keluar dari sesi CLI.
                                        </td>
                                    </tr>
                                </tbody>
                            </table>
                        </div>
                    </section>

                    <section id="install-server" className="rounded-xl border border-slate-200 bg-white p-6">
                        <h2 className="text-xl font-bold text-slate-950">
                            2. Instalasi Server AMVGateway (Self-Hosted)
                        </h2>
                        <p className="mt-2 text-sm text-slate-600">
                            Jalankan server AMVGateway Anda sendiri menggunakan script installer resmi atau clone dari
                            GitHub.
                        </p>

                        <h3 className="mt-5 text-xs font-bold uppercase tracking-wide text-slate-500">Linux / macOS</h3>
                        <pre className="mt-2 overflow-x-auto rounded-lg bg-slate-950 p-4 text-xs text-emerald-300">
                            <code>curl -fsSL https://ai.amvsd.id/install.sh | sh</code>
                        </pre>

                        <h3 className="mt-5 text-xs font-bold uppercase tracking-wide text-slate-500">
                            Windows (PowerShell)
                        </h3>
                        <pre className="mt-2 overflow-x-auto rounded-lg bg-slate-950 p-4 text-xs text-sky-300">
                            <code>irm https://ai.amvsd.id/install.ps1 | iex</code>
                        </pre>

                        <h3 className="mt-5 text-xs font-bold uppercase tracking-wide text-slate-500">
                            Manual via GitHub
                        </h3>
                        <pre className="mt-2 overflow-x-auto rounded-lg bg-slate-950 p-4 text-xs text-slate-100">
                            <code>{`git clone https://github.com/amrunamv/AMVGateway.git
cd AMVGateway
cp .env.example .env
npm install && npm run build
cargo build
./target/debug/AMVGateway migrate --no-interaction
./target/debug/AMVGateway serve --port 8090`}</code>
                        </pre>
                    </section>

                    <section id="providers" className="rounded-xl border border-slate-200 bg-white p-6">
                        <h2 className="text-xl font-bold text-slate-950">3. Konfigurasi Provider &amp; Metode Auth</h2>
                        <p className="mt-1 text-sm text-slate-600">
                            Tambahkan provider melalui{' '}
                            <Link href="/console" className="font-semibold underline">
                                Console
                            </Link>
                            . Mendukung <code>API Key (Bearer)</code>, <code>OAuth 2.0</code> (redirect URI:{' '}
                            <code>https://ai.amvsd.id/console/oauth/callback</code>), <code>x-api-key</code>, dan{' '}
                            <code>Tanpa Auth</code> (Ollama). Angka <code>priority</code> terkecil dijalankan terlebih
                            dahulu.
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
                        <h2 className="text-xl font-bold text-slate-950">4. Gateway API Keys &amp; Kuota</h2>
                        <p className="mt-2 text-sm text-slate-600">
                            Buat API key klien di tab <strong>Gateway Keys</strong> pada Console. Setiap key berawalan{' '}
                            <code>amv_</code>, disimpan sebagai hash SHA-256, dan memiliki batas kuota token harian.
                        </p>
                    </section>

                    <section id="chat-api" className="rounded-xl border border-slate-200 bg-white p-6">
                        <h2 className="text-xl font-bold text-slate-950">5. Chat Completions API &amp; Skills</h2>
                        <p className="mt-2 text-sm text-slate-600">
                            Kirim payload standar OpenAI ke <code>POST /api/v1/chat/completions</code>. Gunakan
                            parameter opsional <code>"provider"</code>, <code>"skill"</code>, atau{' '}
                            <code>"stream": true</code>.
                        </p>
                        <pre className="mt-3 overflow-x-auto rounded-lg bg-slate-950 p-4 text-xs text-slate-100">
                            <code>{`curl -X POST https://ai.amvsd.id/api/v1/chat/completions \\
  -H "Authorization: Bearer amv_your_gateway_key" \\
  -H "Content-Type: application/json" \\
  -d '{
    "provider": "gemini",
    "model": "gemini-2.5-flash",
    "skill": "rust-reviewer",
    "messages": [{ "role": "user", "content": "Halo!" }],
    "stream": false
  }'`}</code>
                        </pre>
                    </section>

                    <section id="fallback-cache" className="rounded-xl border border-slate-200 bg-white p-6">
                        <h2 className="text-xl font-bold text-slate-950">
                            6. Auto-Fallback, Response Caching &amp; Plugins
                        </h2>
                        <ul className="mt-3 list-disc space-y-2 pl-5 text-sm text-slate-700">
                            <li>
                                <strong>Auto-Fallback Lintas Provider:</strong> Jika provider utama mengembalikan{' '}
                                <code>402</code>, <code>429</code>, atau <code>5xx</code>, AMVGateway otomatis berpindah
                                ke provider aktif berikutnya menggunakan <code>default_model</code> provider cadangan.
                            </li>
                            <li>
                                <strong>Response Cache:</strong> Request non-streaming yang identik disimpan selama 5
                                menit. Cek header <code>x-amv-cache</code> (<code>HIT</code> / <code>MISS</code>) dan{' '}
                                <code>x-amv-provider</code>.
                            </li>
                            <li>
                                <strong>Plugins &amp; Skills:</strong> Install plugin guardrail/cache/webhook atau impor{' '}
                                <code>SKILL.md</code> langsung dari Console.
                            </li>
                        </ul>
                    </section>
                </main>
            </div>
        </div>
    );
}
