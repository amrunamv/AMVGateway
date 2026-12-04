import { Head, Link } from '@inertiajs/react';
import { FormEvent, useState } from 'react';

function getCookie(name: string): string {
    const match = document.cookie.match(new RegExp(`(?:^|; )${name}=([^;]*)`));
    return match ? decodeURIComponent(match[1]) : '';
}

interface RegisterProps {
    googleEnabled?: boolean;
}

export default function Register({ googleEnabled = false }: RegisterProps) {
    const [name, setName] = useState('');
    const [email, setEmail] = useState('');
    const [password, setPassword] = useState('');
    const [loading, setLoading] = useState(false);
    const [error, setError] = useState<string | null>(null);

    async function handleSubmit(e: FormEvent) {
        e.preventDefault();
        setLoading(true);
        setError(null);

        try {
            const res = await fetch('/console/register', {
                method: 'POST',
                headers: {
                    'Content-Type': 'application/json',
                    Accept: 'application/json',
                    'X-XSRF-TOKEN': getCookie('XSRF-TOKEN'),
                },
                body: JSON.stringify({ name, email, password }),
            });

            if (!res.ok) {
                const data = await res.json().catch(() => ({}));
                setError(data.message || 'Registrasi gagal. Periksa data yang Anda masukkan.');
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
            <Head title="Daftar Akun — AMVGateway Console" />

            <div className="w-full max-w-sm rounded-2xl border border-indigo-100 bg-white p-6 shadow-sm">
                <div className="mb-5 flex flex-col items-center text-center">
                    <img
                        src="/images/amv-logo.webp?v=4"
                        alt="AMVGateway Logo"
                        className="mb-3 h-14 w-14 object-contain"
                    />
                    <h1 className="text-lg font-extrabold tracking-tight text-slate-950">Daftar Akun AMVGateway</h1>
                    <p className="mt-1 text-xs text-slate-600">
                        Setiap akun memiliki ruang kerja, provider BYOK, dan API key yang terisolasi 100%.
                    </p>
                </div>

                {googleEnabled && (
                    <div className="mb-4">
                        <a
                            href="/console/auth/google"
                            className="flex w-full items-center justify-center gap-2.5 rounded-lg border border-slate-300 bg-white px-4 py-2.5 text-xs font-bold text-slate-800 shadow-xs transition hover:bg-slate-50"
                        >
                            <svg className="h-4 w-4" viewBox="0 0 24 24" aria-hidden="true">
                                <path
                                    fill="#4285F4"
                                    d="M23.745 12.27c0-.79-.07-1.54-.19-2.27H12v4.51h6.6c-.29 1.52-1.14 2.82-2.4 3.68v3.05h3.88c2.27-2.09 3.665-5.17 3.665-8.97z"
                                />
                                <path
                                    fill="#34A853"
                                    d="M12 24c3.3 0 6.08-1.09 8.11-2.96l-3.88-3.05c-1.08.72-2.45 1.16-4.23 1.16-3.25 0-6.01-2.19-7-5.15H1.01v3.14C3.05 21.2 7.21 24 12 24z"
                                />
                                <path
                                    fill="#FBBC05"
                                    d="M5 14c-.25-.72-.38-1.49-.38-2.29s.13-1.57.38-2.29V6.28H1.01C.37 7.56 0 9.01 0 11.71s.37 4.15 1.01 5.43L5 14z"
                                />
                                <path
                                    fill="#EA4335"
                                    d="M12 4.75c1.79 0 3.41.62 4.68 1.82l3.51-3.51C18.07 1.19 15.3 0 12 0 7.21 0 3.05 2.8 1.01 6.86L5 9.42c.99-2.96 3.75-5.15 7-5.15z"
                                />
                            </svg>
                            Daftar dengan Google
                        </a>

                        <div className="my-4 flex items-center gap-2 text-[11px] font-semibold text-slate-400">
                            <span className="h-px flex-1 bg-slate-200" />
                            <span>atau daftar manual</span>
                            <span className="h-px flex-1 bg-slate-200" />
                        </div>
                    </div>
                )}

                {error && (
                    <div className="mb-4 rounded-lg border border-red-200 bg-red-50 px-3 py-2 text-xs font-semibold text-red-800">
                        {error}
                    </div>
                )}

                <form onSubmit={handleSubmit} className="space-y-3">
                    <div>
                        <label htmlFor="name" className="mb-1 block text-xs font-semibold text-slate-700">
                            Nama Lengkap
                        </label>
                        <input
                            id="name"
                            type="text"
                            required
                            minLength={2}
                            autoFocus
                            value={name}
                            onChange={(e) => setName(e.target.value)}
                            placeholder="Amrun Khakim"
                            className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm text-slate-900 focus:border-slate-900 focus:outline-none"
                        />
                    </div>

                    <div>
                        <label htmlFor="email" className="mb-1 block text-xs font-semibold text-slate-700">
                            Email
                        </label>
                        <input
                            id="email"
                            type="email"
                            required
                            value={email}
                            onChange={(e) => setEmail(e.target.value)}
                            placeholder="nama@email.com"
                            className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm text-slate-900 focus:border-slate-900 focus:outline-none"
                        />
                    </div>

                    <div>
                        <label htmlFor="password" className="mb-1 block text-xs font-semibold text-slate-700">
                            Password (min. 8 karakter)
                        </label>
                        <input
                            id="password"
                            type="password"
                            required
                            minLength={8}
                            value={password}
                            onChange={(e) => setPassword(e.target.value)}
                            placeholder="••••••••••••"
                            className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm text-slate-900 focus:border-slate-900 focus:outline-none"
                        />
                    </div>

                    <button
                        type="submit"
                        disabled={loading}
                        className="w-full cursor-pointer rounded-lg bg-gradient-to-r from-indigo-600 via-violet-600 to-pink-600 px-4 py-2.5 text-xs font-semibold text-white shadow-sm transition hover:opacity-95 disabled:opacity-50"
                    >
                        {loading ? 'Mendaftarkan...' : 'Buat Akun Gratis'}
                    </button>
                </form>

                <div className="mt-4 text-center text-xs text-slate-600">
                    Sudah punya akun?{' '}
                    <Link href="/console/login" className="font-bold text-indigo-700 hover:underline">
                        Masuk
                    </Link>
                </div>

                <div className="mt-4 border-t border-slate-100 pt-4 text-center text-xs text-slate-500">
                    <Link href="/" className="font-semibold text-slate-700 hover:text-slate-950">
                        ← Kembali ke Halaman Utama
                    </Link>
                </div>
            </div>
        </div>
    );
}
