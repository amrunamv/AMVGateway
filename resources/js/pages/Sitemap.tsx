import { Head, Link } from '@inertiajs/react';

const SITEMAP_GROUPS = [
    {
        title: 'Halaman Utama & Navigasi',
        items: [
            {
                label: 'Beranda AMVGateway',
                href: '/',
                desc: 'Landing page utama, installer AMV CLI, daftar provider, quickstart, dan FAQ.',
            },
            {
                label: 'Dokumentasi Teknis',
                href: '/docs',
                desc: 'Panduan lengkap REST API, OpenAI SDK, AMV CLI v2.6.0, OAuth, Plugin, dan Skill.',
            },
            {
                label: 'Gateway Console',
                href: '/console',
                desc: 'Dashboard manajemen provider, API key amv_..., topology tree, dan log penggunaan.',
            },
            {
                label: 'Peta Situs (HTML)',
                href: '/sitemap',
                desc: 'Daftar lengkap halaman, section landing page, dan endpoint publik AMVGateway.',
            },
            {
                label: 'Kebijakan Privasi',
                href: '/privacy',
                desc: 'Pengelolaan kredensial BYOK, hash SHA-256 Gateway Key, log penggunaan, dan verifikasi QRIS.',
            },
            {
                label: 'Syarat & Ketentuan',
                href: '/terms',
                desc: 'Ketentuan lisensi MIT, layanan Hosted Cloud BYOK Pro, dan pembayaran QRIS AMVSD.',
            },
            {
                label: 'Penafian (Disclaimer)',
                href: '/disclaimer',
                desc: 'Batasan tanggung jawab keluaran AI pihak ketiga dan ketentuan AS IS.',
            },
        ],
    },
    {
        title: 'Bagian Landing Page',
        items: [
            {
                label: 'AMV Coding Agent CLI v2.6.0',
                href: '/#cli-agent',
                desc: 'Mode AGENT/PLAN/CHAT, Codebase Memory, Artifact Store, Web Search, Skill Installer, Hooks, dan Fork.',
            },
            {
                label: 'Install Server (Self-Hosted)',
                href: '/#install-server',
                desc: 'Installer 1-baris untuk Linux/macOS, Windows PowerShell, dan manual Git Clone.',
            },
            {
                label: '42+ Provider AI Terhubung',
                href: '/#providers',
                desc: 'OpenAI, Gemini, Claude, DeepSeek, Groq, Ollama, Mistral, Grok, Qwen, Muse, OpenRouter, Perplexity, Cohere, HuggingFace, Together, Fireworks, Cerebras, NVIDIA NIM, SambaNova, Moonshot, Z.AI, DeepInfra, SiliconFlow, Novita, LM Studio, vLLM, dll.',
            },
            {
                label: 'OpenAI SDK Quickstart',
                href: '/#quickstart',
                desc: 'Contoh integrasi langsung via cURL, Python, dan Node.js.',
            },
            {
                label: 'Arsitektur & Keamanan',
                href: '/#architecture',
                desc: 'Rust Tokio + Axum, SHA-256 key hashing, kuota harian, dan plugin guardrail.',
            },
            {
                label: 'Pertanyaan Umum (FAQ)',
                href: '/#faq',
                desc: 'Jawaban seputar auto-fallback, caching, AMV CLI, dan keamanan.',
            },
        ],
    },
    {
        title: 'Endpoint, Installer & Resource Publik',
        items: [
            {
                label: 'Sitemap XML (SEO)',
                href: '/sitemap.xml',
                desc: 'Indeks XML resmi untuk mesin pencari (Google, Bing, AI crawlers).',
            },
            {
                label: 'LLMs.txt (AI Crawler Summary)',
                href: '/llms.txt',
                desc: 'Ringkasan terstruktur AMVGateway untuk agen dan mesin pencari AI.',
            },
            { label: 'Robots.txt', href: '/robots.txt', desc: 'Kebijakan indexing publik dan referensi sitemap.xml.' },
            {
                label: 'Installer AMV CLI (Linux/macOS)',
                href: '/install-cli.sh',
                desc: 'Skrip instalasi otomatis `amv` CLI untuk Unix.',
            },
            {
                label: 'Installer AMV CLI (Windows)',
                href: '/install-cli.ps1',
                desc: 'Skrip instalasi otomatis `amv` CLI untuk PowerShell.',
            },
            {
                label: 'Installer Server (Linux/macOS)',
                href: '/install.sh',
                desc: 'Skrip instalasi server self-hosted AMVGateway.',
            },
        ],
    },
];

export default function Sitemap() {
    return (
        <div className="min-h-screen bg-slate-50 text-slate-900">
            <Head title="Sitemap — AMVGateway (ai.amvsd.id)" />

            <header className="sticky top-0 z-20 border-b border-slate-200 bg-white/95 backdrop-blur">
                <div className="mx-auto flex max-w-5xl items-center justify-between gap-4 px-4 py-3.5 sm:px-6">
                    <Link href="/" className="flex items-center">
                        <img
                            src="/images/amv-gateway-logo.webp?v=4"
                            alt="AMVGateway"
                            className="h-7 w-auto object-contain sm:h-8"
                        />
                    </Link>
                    <nav className="flex items-center gap-4 text-xs font-semibold text-slate-700">
                        <Link href="/" className="hover:text-slate-950">
                            Beranda
                        </Link>
                        <Link href="/docs" className="hover:text-slate-950">
                            Dokumentasi
                        </Link>
                        <Link href="/console" className="hover:text-slate-950">
                            Console
                        </Link>
                        <a
                            href="/sitemap.xml"
                            className="rounded border border-slate-200 bg-slate-100 px-2.5 py-1 hover:bg-slate-200"
                        >
                            XML
                        </a>
                    </nav>
                </div>
            </header>

            <main className="mx-auto max-w-5xl space-y-8 px-4 py-10 sm:px-6">
                <div>
                    <h1 className="text-3xl font-extrabold tracking-tight text-slate-950">Sitemap AMVGateway</h1>
                    <p className="mt-2 text-sm text-slate-600">
                        Peta navigasi lengkap seluruh halaman, fitur landing page, dokumentasi, dan berkas indeks SEO di{' '}
                        <code className="font-semibold text-slate-900">https://ai.amvsd.id</code>.
                    </p>
                </div>

                <div className="grid gap-6 md:grid-cols-3">
                    {SITEMAP_GROUPS.map((group) => (
                        <section key={group.title} className="rounded-2xl border border-slate-200 bg-white p-5">
                            <h2 className="text-sm font-bold uppercase tracking-wide text-indigo-700">{group.title}</h2>
                            <ul className="mt-4 space-y-4">
                                {group.items.map((item) => (
                                    <li
                                        key={item.href}
                                        className="border-b border-slate-100 pb-3 last:border-b-0 last:pb-0"
                                    >
                                        {item.href.startsWith('/#') ||
                                        item.href.endsWith('.xml') ||
                                        item.href.endsWith('.txt') ||
                                        item.href.endsWith('.sh') ||
                                        item.href.endsWith('.ps1') ? (
                                            <a
                                                href={item.href}
                                                className="text-sm font-bold text-slate-950 hover:text-indigo-600"
                                            >
                                                {item.label}
                                            </a>
                                        ) : (
                                            <Link
                                                href={item.href}
                                                className="text-sm font-bold text-slate-950 hover:text-indigo-600"
                                            >
                                                {item.label}
                                            </Link>
                                        )}
                                        <p className="mt-1 text-xs leading-relaxed text-slate-600">{item.desc}</p>
                                    </li>
                                ))}
                            </ul>
                        </section>
                    ))}
                </div>
            </main>
        </div>
    );
}
