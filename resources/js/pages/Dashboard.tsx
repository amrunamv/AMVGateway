import { Head, Link, router } from '@inertiajs/react';
import { FormEvent, useState } from 'react';

interface Provider {
    id: number;
    name: string;
    slug: string;
    base_url: string;
    default_model: string;
    priority: number;
    is_active: boolean;
}

interface GatewayKey {
    id: number;
    name: string;
    key_prefix: string;
    daily_token_limit: number;
    tokens_used_today: number;
    is_active: boolean;
}

interface RequestLog {
    id: number;
    provider_slug: string;
    model: string;
    prompt_tokens: number;
    completion_tokens: number;
    total_tokens: number;
    latency_ms: number;
    status_code: number;
    cached: boolean;
    error_message: string | null;
}

interface Stats {
    totalRequests: number;
    cacheHits: number;
    totalTokens: number;
    activeProviders: number;
}

interface Props {
    providers: Provider[];
    gatewayKeys: GatewayKey[];
    recentLogs: RequestLog[];
    stats: Stats;
}

export default function Dashboard({ providers, gatewayKeys, recentLogs, stats }: Props) {
    const [providerName, setProviderName] = useState('');
    const [providerSlug, setProviderSlug] = useState('');
    const [baseUrl, setBaseUrl] = useState('https://api.openai.com/v1');
    const [apiKey, setApiKey] = useState('');
    const [defaultModel, setDefaultModel] = useState('gpt-4o-mini');
    const [priority, setPriority] = useState(100);

    const [keyName, setKeyName] = useState('');
    const [dailyLimit, setDailyLimit] = useState(100000);
    const [createdToken, setCreatedToken] = useState<string | null>(null);
    const [errorMsg, setErrorMsg] = useState<string | null>(null);

    async function handleAddProvider(e: FormEvent) {
        e.preventDefault();
        setErrorMsg(null);
        const res = await fetch('/api/providers', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json', Accept: 'application/json' },
            body: JSON.stringify({
                name: providerName,
                slug: providerSlug,
                base_url: baseUrl,
                api_key: apiKey || null,
                default_model: defaultModel,
                priority: Number(priority),
                is_active: true,
            }),
        });
        if (!res.ok) {
            const data = await res.json().catch(() => ({}));
            setErrorMsg(data.message || 'Gagal menambah provider.');
            return;
        }
        setProviderName('');
        setProviderSlug('');
        setApiKey('');
        router.reload();
    }

    async function toggleProvider(provider: Provider) {
        await fetch(`/api/providers/${provider.id}`, {
            method: 'PATCH',
            headers: { 'Content-Type': 'application/json', Accept: 'application/json' },
            body: JSON.stringify({ is_active: !provider.is_active }),
        });
        router.reload();
    }

    async function deleteProvider(id: number) {
        await fetch(`/api/providers/${id}`, { method: 'DELETE' });
        router.reload();
    }

    async function handleCreateKey(e: FormEvent) {
        e.preventDefault();
        setErrorMsg(null);
        const res = await fetch('/api/keys', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json', Accept: 'application/json' },
            body: JSON.stringify({
                name: keyName,
                daily_token_limit: Number(dailyLimit),
            }),
        });
        if (!res.ok) {
            const data = await res.json().catch(() => ({}));
            setErrorMsg(data.message || 'Gagal membuat API key.');
            return;
        }
        const data = await res.json();
        setCreatedToken(data.plain_token);
        setKeyName('');
        router.reload();
    }

    async function deleteKey(id: number) {
        await fetch(`/api/keys/${id}`, { method: 'DELETE' });
        router.reload();
    }

    return (
        <div className="min-h-screen bg-slate-50 text-slate-900">
            <Head title="AMVGateway — AI Gateway Console" />

            <header className="border-b border-slate-200 bg-white">
                <div className="mx-auto flex max-w-6xl flex-wrap items-center justify-between gap-4 px-6 py-4">
                    <div>
                        <h1 className="text-xl font-bold tracking-tight text-slate-900">
                            AMVGateway Console
                        </h1>
                        <p className="text-xs font-medium text-slate-600">
                            Unified AI Gateway · Auto-Fallback · Response Cache · Token Quota
                        </p>
                    </div>
                    <div className="flex flex-wrap items-center gap-4">
                        <nav className="flex items-center gap-4 text-xs font-semibold text-slate-700">
                            <Link href="/" className="hover:text-slate-950">
                                Home
                            </Link>
                            <Link href="/docs" className="hover:text-slate-950">
                                Docs
                            </Link>
                        </nav>
                        <code className="rounded-md border border-slate-200 bg-slate-100 px-3 py-1.5 text-xs font-semibold text-slate-800">
                            POST /api/v1/chat/completions
                        </code>
                    </div>
                </div>
            </header>

            <main className="mx-auto max-w-6xl space-y-6 px-6 py-6">
                {errorMsg && (
                    <div className="rounded-lg border border-red-200 bg-red-50 px-4 py-3 text-sm font-medium text-red-800">
                        {errorMsg}
                    </div>
                )}

                {createdToken && (
                    <div className="rounded-lg border border-emerald-200 bg-emerald-50 px-4 py-3">
                        <p className="text-xs font-semibold uppercase tracking-wide text-emerald-800">
                            Gateway API Key Baru (simpan sekarang, tidak ditampilkan lagi)
                        </p>
                        <code className="mt-1 block break-all text-sm font-bold text-emerald-950">
                            {createdToken}
                        </code>
                    </div>
                )}

                <section className="grid grid-cols-2 gap-4 sm:grid-cols-4">
                    <StatCard label="Total Requests" value={stats.totalRequests.toLocaleString()} />
                    <StatCard label="Total Tokens" value={stats.totalTokens.toLocaleString()} />
                    <StatCard label="Cache Hits" value={stats.cacheHits.toLocaleString()} />
                    <StatCard label="Active Providers" value={String(stats.activeProviders)} />
                </section>

                <div className="grid gap-6 lg:grid-cols-2">
                    <section className="rounded-xl border border-slate-200 bg-white p-5">
                        <h2 className="text-base font-bold text-slate-900">Upstream Providers</h2>
                        <p className="mb-4 text-xs text-slate-600">
                            Diurutkan berdasarkan prioritas terkecil untuk auto-fallback.
                        </p>

                        <div className="mb-5 space-y-2">
                            {providers.length === 0 ? (
                                <p className="rounded-lg border border-dashed border-slate-200 p-4 text-center text-xs text-slate-500">
                                    Belum ada provider terdaftar.
                                </p>
                            ) : (
                                providers.map((p) => (
                                    <div
                                        key={p.id}
                                        className="flex items-center justify-between gap-3 rounded-lg border border-slate-200 px-3 py-2.5"
                                    >
                                        <div className="min-w-0 flex-1">
                                            <div className="flex items-center gap-2">
                                                <img
                                                    src={`/images/providers/${p.slug}.svg`}
                                                    alt=""
                                                    onError={(e) => {
                                                        e.currentTarget.style.display = 'none';
                                                    }}
                                                    className="h-4 w-4 shrink-0 object-contain"
                                                />
                                                <span className="truncate text-sm font-semibold text-slate-900">
                                                    {p.name}
                                                </span>
                                                <span className="rounded bg-slate-100 px-1.5 py-0.5 text-[11px] font-semibold text-slate-700">
                                                    #{p.priority} · {p.slug}
                                                </span>
                                            </div>
                                            <p className="truncate text-xs text-slate-600">
                                                {p.default_model} · {p.base_url}
                                            </p>
                                        </div>
                                        <div className="flex items-center gap-2">
                                            <button
                                                type="button"
                                                onClick={() => toggleProvider(p)}
                                                className={`rounded-md px-2.5 py-1 text-xs font-semibold ${
                                                    p.is_active
                                                        ? 'bg-emerald-100 text-emerald-800'
                                                        : 'bg-slate-100 text-slate-600'
                                                }`}
                                            >
                                                {p.is_active ? 'Aktif' : 'Nonaktif'}
                                            </button>
                                            <button
                                                type="button"
                                                onClick={() => deleteProvider(p.id)}
                                                className="rounded-md border border-slate-200 px-2 py-1 text-xs font-semibold text-red-700 hover:bg-red-50"
                                            >
                                                Hapus
                                            </button>
                                        </div>
                                    </div>
                                ))
                            )}
                        </div>

                        <form onSubmit={handleAddProvider} className="grid grid-cols-2 gap-2.5 border-t border-slate-100 pt-4">
                            <input
                                required
                                placeholder="Nama (e.g. OpenAI)"
                                value={providerName}
                                onChange={(e) => setProviderName(e.target.value)}
                                className="rounded-md border border-slate-300 px-3 py-1.5 text-xs"
                            />
                            <input
                                required
                                placeholder="Slug (e.g. openai)"
                                value={providerSlug}
                                onChange={(e) => setProviderSlug(e.target.value)}
                                className="rounded-md border border-slate-300 px-3 py-1.5 text-xs"
                            />
                            <input
                                required
                                placeholder="Base URL"
                                value={baseUrl}
                                onChange={(e) => setBaseUrl(e.target.value)}
                                className="col-span-2 rounded-md border border-slate-300 px-3 py-1.5 text-xs"
                            />
                            <input
                                required
                                placeholder="Default Model"
                                value={defaultModel}
                                onChange={(e) => setDefaultModel(e.target.value)}
                                className="rounded-md border border-slate-300 px-3 py-1.5 text-xs"
                            />
                            <input
                                type="number"
                                min={1}
                                placeholder="Priority"
                                value={priority}
                                onChange={(e) => setPriority(Number(e.target.value))}
                                className="rounded-md border border-slate-300 px-3 py-1.5 text-xs"
                            />
                            <input
                                type="password"
                                placeholder="Upstream API Key (opsional untuk Ollama)"
                                value={apiKey}
                                onChange={(e) => setApiKey(e.target.value)}
                                className="col-span-2 rounded-md border border-slate-300 px-3 py-1.5 text-xs"
                            />
                            <button
                                type="submit"
                                className="col-span-2 rounded-md bg-slate-900 px-3 py-2 text-xs font-semibold text-white hover:bg-slate-800"
                            >
                                Tambah Provider
                            </button>
                        </form>
                    </section>

                    <section className="rounded-xl border border-slate-200 bg-white p-5">
                        <h2 className="text-base font-bold text-slate-900">Gateway API Keys</h2>
                        <p className="mb-4 text-xs text-slate-600">
                            Token klien untuk mengakses endpoint AMVGateway dengan kuota harian.
                        </p>

                        <div className="mb-5 space-y-2">
                            {gatewayKeys.length === 0 ? (
                                <p className="rounded-lg border border-dashed border-slate-200 p-4 text-center text-xs text-slate-500">
                                    Belum ada Gateway API Key.
                                </p>
                            ) : (
                                gatewayKeys.map((k) => (
                                    <div
                                        key={k.id}
                                        className="flex items-center justify-between gap-3 rounded-lg border border-slate-200 px-3 py-2.5"
                                    >
                                        <div className="min-w-0 flex-1">
                                            <div className="flex items-center gap-2">
                                                <span className="truncate text-sm font-semibold text-slate-900">
                                                    {k.name}
                                                </span>
                                                <code className="rounded bg-slate-100 px-1.5 py-0.5 text-[11px] text-slate-700">
                                                    {k.key_prefix}...
                                                </code>
                                            </div>
                                            <p className="text-xs tabular-nums text-slate-600">
                                                Kuota: {k.tokens_used_today.toLocaleString()} /{' '}
                                                {k.daily_token_limit.toLocaleString()} token
                                            </p>
                                        </div>
                                        <button
                                            type="button"
                                            onClick={() => deleteKey(k.id)}
                                            className="rounded-md border border-slate-200 px-2 py-1 text-xs font-semibold text-red-700 hover:bg-red-50"
                                        >
                                            Cabut
                                        </button>
                                    </div>
                                ))
                            )}
                        </div>

                        <form onSubmit={handleCreateKey} className="grid grid-cols-2 gap-2.5 border-t border-slate-100 pt-4">
                            <input
                                required
                                placeholder="Nama Aplikasi (e.g. Mobile App)"
                                value={keyName}
                                onChange={(e) => setKeyName(e.target.value)}
                                className="rounded-md border border-slate-300 px-3 py-1.5 text-xs"
                            />
                            <input
                                required
                                type="number"
                                min={100}
                                placeholder="Limit Token/Hari"
                                value={dailyLimit}
                                onChange={(e) => setDailyLimit(Number(e.target.value))}
                                className="rounded-md border border-slate-300 px-3 py-1.5 text-xs"
                            />
                            <button
                                type="submit"
                                className="col-span-2 rounded-md bg-slate-900 px-3 py-2 text-xs font-semibold text-white hover:bg-slate-800"
                            >
                                Buat Gateway Key
                            </button>
                        </form>
                    </section>
                </div>

                <section className="rounded-xl border border-slate-200 bg-white p-5">
                    <h2 className="mb-3 text-base font-bold text-slate-900">Recent Request Logs</h2>
                    <div className="overflow-x-auto">
                        <table className="w-full text-left text-xs">
                            <thead>
                                <tr className="border-b border-slate-200 text-slate-600">
                                    <th className="py-2 pr-3 font-semibold">Provider</th>
                                    <th className="py-2 pr-3 font-semibold">Model</th>
                                    <th className="py-2 pr-3 font-semibold">Tokens</th>
                                    <th className="py-2 pr-3 font-semibold">Latency</th>
                                    <th className="py-2 pr-3 font-semibold">Cache</th>
                                    <th className="py-2 font-semibold">Status</th>
                                </tr>
                            </thead>
                            <tbody className="divide-y divide-slate-100">
                                {recentLogs.length === 0 ? (
                                    <tr>
                                        <td colSpan={6} className="py-6 text-center text-slate-500">
                                            Belum ada request tercatat.
                                        </td>
                                    </tr>
                                ) : (
                                    recentLogs.map((log) => (
                                        <tr key={log.id}>
                                            <td className="py-2 pr-3 font-semibold text-slate-900">
                                                {log.provider_slug}
                                            </td>
                                            <td className="py-2 pr-3 text-slate-700">{log.model}</td>
                                            <td className="py-2 pr-3 tabular-nums text-slate-700">
                                                {log.total_tokens.toLocaleString()}
                                            </td>
                                            <td className="py-2 pr-3 tabular-nums text-slate-700">
                                                {log.latency_ms} ms
                                            </td>
                                            <td className="py-2 pr-3">
                                                <span
                                                    className={`rounded px-1.5 py-0.5 text-[11px] font-semibold ${
                                                        log.cached
                                                            ? 'bg-sky-100 text-sky-800'
                                                            : 'bg-slate-100 text-slate-600'
                                                    }`}
                                                >
                                                    {log.cached ? 'HIT' : 'MISS'}
                                                </span>
                                            </td>
                                            <td className="py-2 font-semibold tabular-nums">
                                                {log.status_code}
                                            </td>
                                        </tr>
                                    ))
                                )}
                            </tbody>
                        </table>
                    </div>
                </section>
            </main>
        </div>
    );
}

function StatCard({ label, value }: { label: string; value: string }) {
    return (
        <div className="rounded-xl border border-slate-200 bg-white p-4">
            <p className="text-xs font-semibold text-slate-600">{label}</p>
            <p className="mt-1 text-2xl font-bold tabular-nums text-slate-900">{value}</p>
        </div>
    );
}
