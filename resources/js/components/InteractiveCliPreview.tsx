import { FormEvent, useEffect, useRef, useState } from 'react';

interface TerminalEntry {
    id: number;
    kind: 'user' | 'assistant' | 'system';
    text: string;
    meta?: string;
}

const PRESET_PROMPTS = [
    { label: 'Tanya AI', cmd: 'Buatkan fungsi Rust cek bilangan prima' },
    { label: '/model', cmd: '/model gemini-2.5-flash' },
    { label: '/provider', cmd: '/provider gemini' },
    { label: '/skill', cmd: '/skill rust-reviewer' },
    { label: '/help', cmd: '/help' },
];

export default function InteractiveCliPreview() {
    const [model, setModel] = useState('gemini-2.5-flash');
    const [provider, setProvider] = useState('auto-fallback');
    const [skill, setSkill] = useState('none');
    const [input, setInput] = useState('');
    const [thinking, setThinking] = useState(false);
    const [entries, setEntries] = useState<TerminalEntry[]>([
        {
            id: 1,
            kind: 'assistant',
            text: 'Halo! Saya AMVGateway CLI. Ketik pertanyaan atau perintah slash (/help, /model, /provider, /skill) di bawah untuk mencoba.',
            meta: '[gemini · gemini-2.5-flash · 185 ms · 24 tok · cache:MISS]',
        },
    ]);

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
                            `  /model <nama>         Ganti model (sekarang: ${model})`,
                            `  /provider <slug|auto> Ganti provider (sekarang: ${provider})`,
                            `  /skill <slug|none>    Pasang skill (sekarang: ${skill})`,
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
        <section className="space-y-4">
            <div className="flex flex-wrap items-end justify-between gap-4">
                <div>
                    <h2 className="text-2xl font-bold text-slate-950">Coba Interaktif AMV CLI</h2>
                    <p className="mt-1 text-sm text-slate-600">
                        Simulasi langsung pengalaman terminal <code>amv</code> seperti OpenCode / Gemini CLI.
                    </p>
                </div>
                <div className="flex flex-wrap gap-2">
                    {PRESET_PROMPTS.map((p) => (
                        <button
                            key={p.label}
                            type="button"
                            onClick={() => runCommand(p.cmd)}
                            className="rounded-md border border-indigo-200 bg-white px-2.5 py-1 text-xs font-semibold text-indigo-700 hover:bg-indigo-50"
                        >
                            {p.label}
                        </button>
                    ))}
                </div>
            </div>

            <div className="overflow-hidden rounded-2xl border border-slate-800 bg-slate-950 text-slate-100 shadow-lg">
                <div className="flex items-center justify-between border-b border-slate-800 bg-slate-900/90 px-4 py-2.5">
                    <div className="flex items-center gap-2">
                        <span className="h-3 w-3 rounded-full bg-rose-500/80" />
                        <span className="h-3 w-3 rounded-full bg-amber-400/80" />
                        <span className="h-3 w-3 rounded-full bg-emerald-500/80" />
                        <span className="ml-2 text-xs font-semibold text-slate-300">
                            amv — AMVGateway CLI (https://ai.amvsd.id)
                        </span>
                    </div>
                    <span className="text-[11px] font-semibold text-emerald-400">● Connected</span>
                </div>

                <div className="border-b border-slate-800/80 px-5 py-4 font-mono text-xs">
                    <pre className="overflow-x-auto leading-tight text-indigo-400">
{`    ▄▄▄       ███▄ ▄███▓ ██▒   █▓   AMVGateway CLI
   ▒████▄    ▓██▒▀█▀ ██▒▓██░   █▒   One AI Gateway for Every Model
   ▒██  ▀█▄  ▓██    ▓██░ ▓██  █▒░   Model: ${model} | Provider: ${provider} | Skill: ${skill}`}
                    </pre>
                </div>

                <div ref={scrollRef} className="max-h-72 space-y-3 overflow-y-auto px-5 py-4 font-mono text-xs">
                    {entries.map((entry) => (
                        <div key={entry.id}>
                            {entry.kind === 'user' && (
                                <p className="text-slate-100">
                                    <span className="font-bold text-indigo-400">you › </span>
                                    {entry.text}
                                </p>
                            )}
                            {entry.kind === 'system' && (
                                <pre className="whitespace-pre-wrap text-emerald-400">{entry.text}</pre>
                            )}
                            {entry.kind === 'assistant' && (
                                <div className="space-y-1">
                                    <pre className="whitespace-pre-wrap text-slate-200">
                                        <span className="font-bold text-pink-400">amv › </span>
                                        {entry.text}
                                    </pre>
                                    {entry.meta && <p className="text-[11px] text-slate-500">{entry.meta}</p>}
                                </div>
                            )}
                        </div>
                    ))}
                    {thinking && (
                        <p className="animate-pulse text-cyan-400">⠋ AMVGateway sedang berpikir...</p>
                    )}
                </div>

                <form
                    onSubmit={handleSubmit}
                    className="flex items-center gap-2 border-t border-slate-800 bg-slate-900/60 px-5 py-3 font-mono text-xs"
                >
                    <span className="shrink-0 font-bold text-indigo-400">you ›</span>
                    <input
                        value={input}
                        onChange={(e) => setInput(e.target.value)}
                        placeholder="Ketik pertanyaan atau /help, /model, /provider, /skill, /clear..."
                        className="min-w-0 flex-1 bg-transparent text-slate-100 placeholder-slate-500 focus:outline-none"
                    />
                    <button
                        type="submit"
                        disabled={thinking}
                        className="shrink-0 rounded-md bg-gradient-to-r from-indigo-600 to-pink-600 px-3 py-1 font-sans text-xs font-semibold text-white hover:opacity-95 disabled:opacity-50"
                    >
                        Kirim
                    </button>
                </form>
            </div>
        </section>
    );
}
