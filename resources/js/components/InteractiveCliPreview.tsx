import { FormEvent, useEffect, useRef, useState } from 'react';

import { Lang, TRANSLATIONS } from '../i18n/landing';

interface TerminalEntry {
    id: number;
    kind: 'user' | 'assistant' | 'system';
    text: string;
    meta?: string;
}

export default function InteractiveCliPreview({ lang }: { lang: Lang }) {
    const t = TRANSLATIONS[lang].cliPreview;
    const [model, setModel] = useState('gemini-2.5-flash');
    const [provider, setProvider] = useState('auto-fallback');
    const [skill, setSkill] = useState('none');
    const [input, setInput] = useState('');
    const [thinking, setThinking] = useState(false);
    const [entries, setEntries] = useState<TerminalEntry[]>([
        {
            id: 1,
            kind: 'assistant',
            text: t.initialGreeting,
            meta: '[gemini · gemini-2.5-flash · 185 ms · 24 tok · cache:MISS]',
        },
    ]);

    const PRESET_PROMPTS = [
        { label: t.presetAsk, cmd: t.presetCmd },
        { label: '/model', cmd: '/model gemini-2.5-flash' },
        { label: '/provider', cmd: '/provider gemini' },
        { label: '/mcp', cmd: '/mcp' },
        { label: '/skill', cmd: '/skill rust-reviewer' },
        { label: '/help', cmd: '/help' },
    ];

    const scrollRef = useRef<HTMLDivElement>(null);

    useEffect(() => {
        if (scrollRef.current) {
            scrollRef.current.scrollTop = scrollRef.current.scrollHeight;
        }
    }, [entries, thinking]);

    function runCommand(rawCmd: string) {
        const trimmed = rawCmd.trim();
        if (!trimmed || thinking) return;

        const userEntry: TerminalEntry = {
            id: Date.now(),
            kind: 'user',
            text: trimmed,
        };
        setEntries((prev) => [...prev, userEntry]);
        setInput('');

        if (trimmed.startsWith('/')) {
            const [cmd, arg = ''] = trimmed.split(/\s+/, 2);
            const lower = cmd.toLowerCase();

            if (lower === '/clear') {
                setEntries([]);
                return;
            }
            if (lower === '/help') {
                setEntries((prev) => [
                    ...prev,
                    {
                        id: Date.now() + 1,
                        kind: 'system',
                        text: [
                            'Perintah CLI:',
                            '  /model <nama>         Ganti model (sekarang: ' + model + ')',
                            `  /provider <slug|auto> Ganti provider (sekarang: ${provider})`,
                            `  /skill <slug|none>    Pasang skill (sekarang: ${skill})`,
                            '  /lsp · /jobs · /tui   LSP, background jobs, & full-screen TUI',
                            '  /usage · /checkpoint  Kuota key & Git checkpoint',
                            '  /clear                Reset percakapan',
                            '  /session              Tampilkan info session',
                        ].join('\n'),
                    },
                ]);
                return;
            }
            if (lower === '/model') {
                const next = arg || model;
                setModel(next);
                setEntries((prev) => [
                    ...prev,
                    { id: Date.now() + 1, kind: 'system', text: `✓ Model diubah ke: ${next}` },
                ]);
                return;
            }
            if (lower === '/provider') {
                const next = !arg || arg === 'auto' ? 'auto-fallback' : arg;
                setProvider(next);
                setEntries((prev) => [
                    ...prev,
                    { id: Date.now() + 1, kind: 'system', text: `✓ Provider diubah ke: ${next}` },
                ]);
                return;
            }
            if (lower === '/skill') {
                const next = !arg || arg === 'none' ? 'none' : arg;
                setSkill(next);
                setEntries((prev) => [
                    ...prev,
                    { id: Date.now() + 1, kind: 'system', text: `✓ Skill diubah ke: ${next}` },
                ]);
                return;
            }
            if (lower === '/mcp') {
                setEntries((prev) => [
                    ...prev,
                    {
                        id: Date.now() + 1,
                        kind: 'system',
                        text: [
                            'MCP Servers (2) · 9 tools aktif:',
                            '  - postgres-local (4 tools: query, schema, explain, tables)',
                            '  - github-mcp (5 tools: get_issue, list_prs, search_code, create_pr, get_file)',
                        ].join('\n'),
                    },
                ]);
                return;
            }
            if (lower === '/session') {
                setEntries((prev) => [
                    ...prev,
                    {
                        id: Date.now() + 1,
                        kind: 'system',
                        text: `Session ses-229bae59 ● Connected | Model: ${model} | Provider: ${provider} | Skill: ${skill}`,
                    },
                ]);
                return;
            }
            setEntries((prev) => [
                ...prev,
                { id: Date.now() + 1, kind: 'system', text: 'Perintah tidak dikenal. Ketik /help.' },
            ]);
            return;
        }

        setThinking(true);
        setTimeout(() => {
            const activeProv = provider === 'auto-fallback' ? 'gemini' : provider;
            const reply = trimmed.toLowerCase().includes('rust')
                ? `fn is_prime(n: u64) -> bool {\n    if n < 2 { return false; }\n    (2..=((n as f64).sqrt() as u64)).all(|d| n % d != 0)\n}`
                : `Siap! Request "${trimmed}" diproses melalui AMVGateway (${activeProv} · ${model})${
                      skill !== 'none' ? ` dengan skill "${skill}"` : ''
                  }.`;

            setEntries((prev) => [
                ...prev,
                {
                    id: Date.now() + 2,
                    kind: 'assistant',
                    text: reply,
                    meta: `[${activeProv} · ${model} · 192 ms · 42 tok · cache:MISS]`,
                },
            ]);
            setThinking(false);
        }, 650);
    }

    function handleSubmit(e: FormEvent) {
        e.preventDefault();
        runCommand(input);
    }

    return (
        <section className="min-w-0 space-y-4">
            <div className="flex flex-wrap items-end justify-between gap-4">
                <div className="min-w-0">
                    <h2 className="text-xl font-bold text-slate-950 sm:text-2xl">{t.title}</h2>
                    <p className="mt-1 text-sm text-slate-600">{t.subtitle}</p>
                </div>
                <div className="flex flex-wrap gap-2">
                    {PRESET_PROMPTS.map((p) => (
                        <button
                            key={p.label}
                            type="button"
                            onClick={() => runCommand(p.cmd)}
                            className="min-h-[44px] cursor-pointer rounded-md border border-slate-300 bg-white px-3 py-2 text-xs font-semibold text-slate-800 transition-all duration-150 ease-out hover:border-blue-700 hover:bg-blue-50 hover:text-blue-800 active:scale-[0.98] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-blue-700 sm:min-h-[36px] sm:py-1.5"
                        >
                            {p.label}
                        </button>
                    ))}
                </div>
            </div>

            <div className="overflow-hidden rounded-xl border border-slate-800 bg-[#0B1120] text-slate-100">
                <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-800 bg-slate-900/90 px-3 py-2.5 sm:px-4">
                    <div className="flex min-w-0 items-center gap-2">
                        <span className="h-2.5 w-2.5 shrink-0 rounded-full bg-rose-500/80 sm:h-3 sm:w-3" />
                        <span className="h-2.5 w-2.5 shrink-0 rounded-full bg-amber-400/80 sm:h-3 sm:w-3" />
                        <span className="h-2.5 w-2.5 shrink-0 rounded-full bg-emerald-500/80 sm:h-3 sm:w-3" />
                        <span className="ml-1 truncate text-xs font-semibold text-slate-300 sm:ml-2">
                            amv | AMVGateway CLI
                        </span>
                    </div>
                    <span className="shrink-0 text-[11px] font-semibold text-emerald-400">● Connected</span>
                </div>

                <div className="border-b border-slate-800/80 px-3 py-3 font-mono sm:px-5 sm:py-4">
                    <pre className="hidden overflow-x-auto text-[10px] leading-tight text-blue-400 sm:block sm:text-xs">
                        {`    ▄▄▄       ███▄ ▄███▓ ██▒   █▓   AMVGateway CLI
   ▒████▄    ▓██▒▀█▀ ██▒▓██░   █▒   One AI Gateway for Every Model
   ▒██  ▀█▄  ▓██    ▓██░ ▓██  █▒░   Model: ${model} | Provider: ${provider} | Skill: ${skill}`}
                    </pre>
                    <div className="space-y-0.5 text-[11px] text-blue-300 sm:hidden">
                        <p className="font-bold text-blue-400">AMVGateway CLI</p>
                        <p className="truncate text-slate-400">
                            {model} · {provider} · {skill}
                        </p>
                    </div>
                </div>

                <div
                    ref={scrollRef}
                    className="max-h-72 space-y-3 overflow-y-auto px-3 py-3 font-mono text-xs sm:px-5 sm:py-4"
                >
                    {entries.map((entry) => (
                        <div key={entry.id}>
                            {entry.kind === 'user' && (
                                <p className="text-slate-100">
                                    <span className="font-bold text-blue-400">you › </span>
                                    {entry.text}
                                </p>
                            )}
                            {entry.kind === 'system' && (
                                <pre className="whitespace-pre-wrap break-words text-emerald-400">{entry.text}</pre>
                            )}
                            {entry.kind === 'assistant' && (
                                <div className="space-y-1">
                                    <pre className="whitespace-pre-wrap break-words text-slate-200">
                                        <span className="font-bold text-amber-400">amv › </span>
                                        {entry.text}
                                    </pre>
                                    {entry.meta && (
                                        <p className="break-words text-[11px] text-slate-400">{entry.meta}</p>
                                    )}
                                </div>
                            )}
                        </div>
                    ))}
                    {thinking && <p className="animate-pulse text-sky-400">⠋ {t.thinking}</p>}
                </div>

                <form
                    onSubmit={handleSubmit}
                    className="flex items-center gap-2 border-t border-slate-800 bg-slate-900/60 px-3 py-2.5 font-mono text-xs sm:px-5 sm:py-3"
                >
                    <span className="shrink-0 font-bold text-blue-400">you ›</span>
                    <input
                        value={input}
                        onChange={(e) => setInput(e.target.value)}
                        placeholder={t.placeholder}
                        aria-label={t.placeholder}
                        className="min-h-[44px] min-w-0 flex-1 rounded bg-transparent px-1 text-base text-slate-100 placeholder-slate-400 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-blue-500 sm:min-h-[36px] sm:text-xs"
                    />
                    <button
                        type="submit"
                        disabled={thinking}
                        className="min-h-[44px] shrink-0 cursor-pointer rounded-md bg-blue-700 px-4 py-2 font-sans text-xs font-semibold text-white transition-all duration-150 ease-out hover:bg-blue-800 active:scale-[0.98] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-blue-400 disabled:opacity-50 sm:min-h-[36px] sm:py-1.5"
                    >
                        {t.send}
                    </button>
                </form>
            </div>
        </section>
    );
}
