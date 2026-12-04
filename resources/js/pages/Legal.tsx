import { Head, Link, usePage } from '@inertiajs/react';
import { useEffect, useState } from 'react';

import { Lang } from '../i18n/landing';
import { LEGAL_CONTENT, LEGAL_NAV, LegalDocType } from '../i18n/legal';

export default function Legal({ docType }: { docType: LegalDocType }) {
    const pageProps = usePage<{ lang?: Lang }>().props;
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

    const nav = LEGAL_NAV[lang];
    const doc = LEGAL_CONTENT[lang][docType] ?? LEGAL_CONTENT.id.privacy;
    const langSuffix = lang === 'id' ? '' : `?lang=${lang}`;

    return (
        <div className="min-h-screen bg-slate-50 text-slate-900">
            <Head title={`${doc.title} — AMVGateway (ai.amvsd.id)`} />

            <header className="sticky top-0 z-20 border-b border-slate-200 bg-white/95 backdrop-blur">
                <div className="mx-auto flex max-w-4xl items-center justify-between gap-3 px-4 py-3.5 sm:px-6">
                    <Link href={`/${langSuffix}`} className="flex items-center">
                        <img
                            src="/images/amv-gateway-logo.webp?v=4"
                            alt="AMVGateway"
                            className="h-7 w-auto object-contain sm:h-8"
                        />
                    </Link>

                    <div className="flex items-center gap-3 text-xs font-semibold text-slate-700">
                        <Link href={`/${langSuffix}`} className="hover:text-slate-950">
                            {nav.home}
                        </Link>
                        <Link href={`/docs${langSuffix}`} className="hidden hover:text-slate-950 sm:inline">
                            {nav.docs}
                        </Link>
                        <Link href="/console" className="hidden hover:text-slate-950 sm:inline">
                            {nav.console}
                        </Link>
                        <div className="flex items-center rounded-lg border border-slate-200 bg-slate-100 p-0.5 text-[11px]">
                            {(['id', 'en', 'zh'] as const).map((code) => (
                                <button
                                    key={code}
                                    type="button"
                                    onClick={() => switchLang(code)}
                                    className={`cursor-pointer rounded-md px-2 py-1 font-bold uppercase transition ${
                                        lang === code
                                            ? 'bg-white text-slate-950 shadow-xs'
                                            : 'text-slate-600 hover:text-slate-900'
                                    }`}
                                >
                                    {code}
                                </button>
                            ))}
                        </div>
                    </div>
                </div>
            </header>

            <main className="mx-auto max-w-4xl px-4 py-10 sm:px-6">
                <div className="mb-6 flex flex-wrap gap-2 text-xs font-semibold">
                    <Link
                        href={`/privacy${langSuffix}`}
                        className={`rounded-lg border px-3 py-1.5 ${
                            docType === 'privacy'
                                ? 'border-indigo-600 bg-indigo-50 text-indigo-700'
                                : 'border-slate-200 bg-white text-slate-700 hover:bg-slate-50'
                        }`}
                    >
                        {nav.privacy}
                    </Link>
                    <Link
                        href={`/terms${langSuffix}`}
                        className={`rounded-lg border px-3 py-1.5 ${
                            docType === 'terms'
                                ? 'border-indigo-600 bg-indigo-50 text-indigo-700'
                                : 'border-slate-200 bg-white text-slate-700 hover:bg-slate-50'
                        }`}
                    >
                        {nav.terms}
                    </Link>
                    <Link
                        href={`/disclaimer${langSuffix}`}
                        className={`rounded-lg border px-3 py-1.5 ${
                            docType === 'disclaimer'
                                ? 'border-indigo-600 bg-indigo-50 text-indigo-700'
                                : 'border-slate-200 bg-white text-slate-700 hover:bg-slate-50'
                        }`}
                    >
                        {nav.disclaimer}
                    </Link>
                </div>

                <article className="rounded-2xl border border-slate-200 bg-white p-6 sm:p-8">
                    <p className="text-xs font-bold text-indigo-700">{doc.updatedAt}</p>
                    <h1 className="mt-2 text-2xl font-bold text-slate-950 sm:text-3xl">{doc.title}</h1>
                    <p className="mt-2 text-sm leading-relaxed text-slate-600">{doc.subtitle}</p>

                    <div className="mt-8 space-y-6">
                        {doc.sections.map((sec) => (
                            <section key={sec.heading} className="border-t border-slate-100 pt-5">
                                <h2 className="text-base font-bold text-slate-950">{sec.heading}</h2>
                                <div className="mt-2 space-y-2 text-sm leading-relaxed text-slate-700">
                                    {sec.body.map((paragraph) => (
                                        <p key={paragraph}>{paragraph}</p>
                                    ))}
                                </div>
                            </section>
                        ))}
                    </div>

                    <div className="mt-8 border-t border-slate-200 pt-5 text-xs text-slate-600">
                        <Link href={`/${langSuffix}`} className="font-bold text-indigo-700 hover:underline">
                            &larr; {nav.backHome}
                        </Link>
                    </div>
                </article>
            </main>
        </div>
    );
}
