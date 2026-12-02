import { Head, Link } from '@inertiajs/react';
import { FormEvent, useState } from 'react';

function getCookie(name: string): string {
    const match = document.cookie.match(new RegExp(`(?:^|; )${name}=([^;]*)`));
    return match ? decodeURIComponent(match[1]) : '';
}

export default function Login() {
    const [password, setPassword] = useState('');
    const [loading, setLoading] = useState(false);
    const [error, setError] = useState<string | null>(null);

    async function handleSubmit(e: FormEvent) {
        e.preventDefault();
        setLoading(true);
        setError(null);

        try {
            const res = await fetch('/console/login', {
                method: 'POST',
                headers: {
                    'Content-Type': 'application/json',
                    Accept: 'application/json',
                    'X-XSRF-TOKEN': getCookie('XSRF-TOKEN'),
                },
                body: JSON.stringify({ password }),
            });

            if (!res.ok) {
                const data = await res.json().catch(() => ({}));
                setError(data.message || 'Password salah.');
                setLoading(false);
                return;
            }

            window.location.href = '/console';
        } catch (err) {
            setError(`Gagal menghubungi server: ${String(err)}`);
            setLoading(false);
        }
    }

    return (
        <div className="flex min-h-screen flex-col items-center justify-center bg-gradient-to-b from-indigo-50/70 via-slate-50 to-white px-4 text-slate-900">
            <Head title="Login — AMVGateway Console" />

            <div className="w-full max-w-sm rounded-2xl border border-indigo-100 bg-white p-6 shadow-sm">
                <div className="mb-6 flex flex-col items-center text-center">
                    <img
                        src="/images/amv-logo.webp?v=4"
                        alt="AMVGateway Logo"
                        className="mb-3 h-14 w-14 object-contain"
                    />
                    <h1 className="text-lg font-extrabold tracking-tight text-slate-950">
                        <span className="bg-gradient-to-r from-indigo-600 to-pink-600 bg-clip-text text-transparent">
                            AMV
                        </span>
                        Gateway Console
                    </h1>
                    <p className="mt-1 text-xs text-slate-600">
                        Masukkan password admin untuk mengelola provider, API key, plugin, dan skill.
                    </p>
                </div>

                {error && (
                    <div className="mb-4 rounded-lg border border-red-200 bg-red-50 px-3 py-2 text-xs font-semibold text-red-800">
                        {error}
                    </div>
                )}

                <form onSubmit={handleSubmit} className="space-y-3">
                    <div>
                        <label
                            htmlFor="password"
                            className="mb-1 block text-xs font-semibold text-slate-700"
                        >
                            Dashboard Password
                        </label>
                        <input
                            id="password"
                            type="password"
                            required
                            autoFocus
                            value={password}
                            onChange={(e) => setPassword(e.target.value)}
                            placeholder="••••••••••••"
                            className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm text-slate-900 focus:border-slate-900 focus:outline-none"
                        />
                    </div>

                    <button
                        type="submit"
                        disabled={loading}
                        className="w-full rounded-lg bg-gradient-to-r from-indigo-600 via-violet-600 to-pink-600 px-4 py-2.5 text-xs font-semibold text-white shadow-sm transition hover:opacity-95 disabled:opacity-50"
                    >
                        {loading ? 'Memverifikasi...' : 'Masuk ke Console'}
                    </button>
                </form>

                <div className="mt-5 border-t border-slate-100 pt-4 text-center text-xs text-slate-500">
                    <Link href="/" className="font-semibold text-slate-700 hover:text-slate-950">
                        ← Kembali ke Halaman Utama
                    </Link>
                </div>
            </div>
        </div>
    );
}
