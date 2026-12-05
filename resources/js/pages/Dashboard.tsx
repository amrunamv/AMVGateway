import { Head, Link, router } from '@inertiajs/react';
import { FormEvent, useEffect, useMemo, useState } from 'react';

import {
    ActiveThinking,
    GatewayKey,
    PLUGIN_CATALOG,
    PROVIDER_PRESETS,
    Plugin,
    Provider,
    RequestLog,
    Skill,
    Stats,
    TabKey,
    getCookie,
} from '../types/gateway';

interface CurrentUser {
    id: number;
    name: string;
    email: string;
    avatarUrl?: string | null;
    role: string;
    plan: string;
    planExpiresAt?: string | null;
    isAdmin: boolean;
}

interface AdminUserRow {
    id: number;
    name: string;
    email: string;
    role: string;
    plan: string;
    plan_expires_at?: string | null;
}

interface CliRunItem {
    id: number;
    runId: string;
    model: string;
    provider: string;
    mode: string;
    ok: boolean;
    turns: number;
    tokens: number;
    durationMs: number;
    stoppedReason: string;
    toolCallsCount: number;
    filesModified: string[];
    createdAt: string;
}

interface Props {
    providers: Provider[];
    gatewayKeys: GatewayKey[];
    plugins: Plugin[];
    skills: Skill[];
    recentLogs: RequestLog[];
    cliRuns?: CliRunItem[];
    consoleToken: string;
    currentUser?: CurrentUser | null;
    providerHealth?: Record<string, { circuitOpen: boolean; avgLatencyMs: number | null }>;
    providerKeyCounts?: Record<string, number>;
    stats: Stats;
}

export default function Dashboard({
    providers,
    gatewayKeys,
    plugins,
    skills,
    recentLogs: initialLogs,
    cliRuns: initialCliRuns = [],
    consoleToken,
    currentUser = null,
    providerHealth = {},
    providerKeyCounts = {},
    stats: initialStats,
}: Props) {
    const [activeTab, setActiveTab] = useState<TabKey>('overview');
    const [sidebarOpen, setSidebarOpen] = useState(false);
    const [livePolling, setLivePolling] = useState(true);
    const [liveLogs, setLiveLogs] = useState<RequestLog[]>(initialLogs);
    const [liveCliRuns, setLiveCliRuns] = useState<CliRunItem[]>(initialCliRuns);
    const [cliRunFilter, setCliRunFilter] = useState<'all' | 'completed' | 'max_turns' | 'max_tokens' | 'timeout'>('all');
    const [selectedCliRun, setSelectedCliRun] = useState<CliRunItem | null>(null);
    const [liveStats, setLiveStats] = useState<Stats>(initialStats);
    const [adminUsersOpen, setAdminUsersOpen] = useState(false);
    const [adminUsers, setAdminUsers] = useState<AdminUserRow[]>([]);
    const [adminBusyId, setAdminBusyId] = useState<number | null>(null);

    async function loadAdminUsers() {
        setAdminUsersOpen(true);
        const res = await fetch('/api/admin/users', {
            headers: { Accept: 'application/json', 'X-Console-Token': consoleToken },
        });
        if (res.ok) {
            const body = await res.json();
            setAdminUsers(body.data || []);
        }
    }

    async function updateUserPlan(userId: number, plan: 'byok_pro' | 'free') {
        setAdminBusyId(userId);
        try {
            const res = await fetch(`/api/admin/users/${userId}/plan`, {
                method: 'POST',
                headers: {
                    'Content-Type': 'application/json',
                    Accept: 'application/json',
                    'X-Console-Token': consoleToken,
                    'X-XSRF-TOKEN': getCookie('XSRF-TOKEN'),
                },
                body: JSON.stringify({ plan, days: 30 }),
            });
            if (res.ok) {
                const body = await res.json();
                setAdminUsers((prev) => prev.map((u) => (u.id === userId ? body.data : u)));
            }
        } finally {
            setAdminBusyId(null);
        }
    }
    const [activeThinking, setActiveThinking] = useState<ActiveThinking | null>(null);

    const [errorMsg, setErrorMsg] = useState<string | null>(null);
    const [successMsg, setSuccessMsg] = useState<string | null>(null);
    const [createdToken, setCreatedToken] = useState<string | null>(null);

    // Provider state
    const [providerName, setProviderName] = useState('');
    const [providerSlug, setProviderSlug] = useState('');
    const [baseUrl, setBaseUrl] = useState('https://api.openai.com/v1');
    const [apiKey, setApiKey] = useState('');
    const [defaultModel, setDefaultModel] = useState('gpt-4o-mini');
    const [priority, setPriority] = useState(100);
    const [authType, setAuthType] = useState<'api_key' | 'oauth' | 'x_api_key' | 'none'>('api_key');
    const [refreshToken, setRefreshToken] = useState('');
    const [oauthClientId, setOauthClientId] = useState('');
    const [oauthClientSecret, setOauthClientSecret] = useState('');
    const [oauthLoading, setOauthLoading] = useState(false);
    const [oauthError, setOauthError] = useState<string | null>(null);
    const [testingProviderId, setTestingProviderId] = useState<number | null>(null);
    const [editingProviderId, setEditingProviderId] = useState<number | null>(null);

    // Gateway Key state
    const [keyName, setKeyName] = useState('');
    const [dailyLimit, setDailyLimit] = useState(100000);
    const [rpmLimit, setRpmLimit] = useState(60);
    const [allowedProviders, setAllowedProviders] = useState('');
    const [allowedModels, setAllowedModels] = useState('');
    const [editingKeyId, setEditingKeyId] = useState<number | null>(null);

    // Combo Builder state
    const [comboName, setComboName] = useState('combo:coding');
    const [comboSteps, setComboSteps] = useState<Array<{ provider: string; model: string }>>([
        { provider: providers[0]?.slug || 'openai', model: providers[0]?.default_model || 'gpt-4o-mini' },
    ]);

    // Plugin state
    const [pluginName, setPluginName] = useState('');
    const [pluginSlug, setPluginSlug] = useState('');
    const [pluginVersion, setPluginVersion] = useState('1.0.0');
    const [pluginSource, setPluginSource] = useState('custom');
    const [pluginHook, setPluginHook] = useState('pre_request');
    const [pluginDesc, setPluginDesc] = useState('');
    const [pluginConfig, setPluginConfig] = useState('{}');
    const [editingPluginId, setEditingPluginId] = useState<number | null>(null);
    const [editingPluginConfig, setEditingPluginConfig] = useState('{}');

    // Skill state
    const [skillMode, setSkillMode] = useState<'url' | 'manual'>('url');
    const [skillSourceUrl, setSkillSourceUrl] = useState('');
    const [skillName, setSkillName] = useState('');
    const [skillSlug, setSkillSlug] = useState('');
    const [skillDesc, setSkillDesc] = useState('');
    const [skillModel, setSkillModel] = useState('');
    const [skillInstructions, setSkillInstructions] = useState('');

    // Playground state
    const [pgKey, setPgKey] = useState('');
    const [pgProvider, setPgProvider] = useState('');
    const [pgSkill, setPgSkill] = useState('');
    const [pgModel, setPgModel] = useState('');
    const [pgPrompt, setPgPrompt] = useState('Halo AMVGateway! Perkenalkan dirimu secara singkat.');
    const [pgLoading, setPgLoading] = useState(false);
    const [pgResult, setPgResult] = useState<{
        status: number;
        provider: string;
        cache: string;
        latencyMs: number;
        body: string;
    } | null>(null);

    // Log filter state
    const [logQuery, setLogQuery] = useState('');
    const [logCacheFilter, setLogCacheFilter] = useState<'all' | 'hit' | 'miss'>('all');

    // Preset & Consumer OAuth state
    const [presetQuery, setPresetQuery] = useState('');
    const [showAllPresets, setShowAllPresets] = useState(false);
    const [oauthActivePreset, setOauthActivePreset] = useState<string | null>(null);
    const [oauthState, setOauthState] = useState<string | null>(null);
    const [oauthAuthorizeUrl, setOauthAuthorizeUrl] = useState<string | null>(null);
    const [oauthCodeInput, setOauthCodeInput] = useState('');
    const [oauthUserCode, setOauthUserCode] = useState<string | null>(null);
    const [oauthVerificationUri, setOauthVerificationUri] = useState<string | null>(null);

    useEffect(() => {
        setLiveLogs(initialLogs);
    }, [initialLogs]);

    useEffect(() => {
        setLiveStats(initialStats);
    }, [initialStats]);

    useEffect(() => {
        if (!livePolling) return;
        let cancelled = false;

        const poll = async () => {
            try {
                const res = await fetch('/api/console/telemetry', {
                    headers: { Accept: 'application/json', 'X-Console-Token': consoleToken },
                });
                if (!res.ok || cancelled) return;
                const data = await res.json();
                if (cancelled) return;
                setActiveThinking(data.activeThinking || null);
                if (Array.isArray(data.recentLogs)) setLiveLogs(data.recentLogs);
                if (Array.isArray(data.cliRuns)) setLiveCliRuns(data.cliRuns);
                if (data.stats) {
                    setLiveStats((prev) => ({
                        ...prev,
                        totalRequests: data.stats.totalRequests ?? prev.totalRequests,
                        cacheHits: data.stats.cacheHits ?? prev.cacheHits,
                        totalTokens: data.stats.totalTokens ?? prev.totalTokens,
                        totalCostUsd: data.stats.totalCostUsd ?? prev.totalCostUsd,
                    }));
                }
            } catch {
                // ignore transient network errors during polling
            }
        };

        const timer = setInterval(poll, 1800);
        return () => {
            cancelled = true;
            clearInterval(timer);
        };
    }, [livePolling, consoleToken]);

    const installedPluginSlugs = useMemo(() => new Set(plugins.map((p) => p.slug)), [plugins]);

    const sortedProviders = useMemo(
        () => [...providers].sort((a, b) => a.priority - b.priority || a.id - b.id),
        [providers],
    );

    const effectiveThinking: ActiveThinking | null = useMemo(() => {
        if (activeThinking) return activeThinking;
        if (pgLoading) {
            const target =
                sortedProviders.find((p) => p.is_active && (!pgProvider || p.slug === pgProvider)) ||
                sortedProviders[0];
            if (target) {
                return {
                    provider_slug: target.slug,
                    model: pgModel || target.default_model,
                    elapsed_ms: 0,
                };
            }
        }
        return null;
    }, [activeThinking, pgLoading, pgProvider, pgModel, sortedProviders]);

    const filteredLogs = useMemo(() => {
        const q = logQuery.trim().toLowerCase();
        return liveLogs.filter((log) => {
            if (logCacheFilter === 'hit' && !log.cached) return false;
            if (logCacheFilter === 'miss' && log.cached) return false;
            if (!q) return true;
            return (
                log.provider_slug.toLowerCase().includes(q) ||
                log.model.toLowerCase().includes(q) ||
                String(log.status_code).includes(q)
            );
        });
    }, [liveLogs, logQuery, logCacheFilter]);

    function apiHeaders(withJson = true): Record<string, string> {
        const headers: Record<string, string> = {
            Accept: 'application/json',
            'X-Console-Token': consoleToken,
        };
        if (withJson) headers['Content-Type'] = 'application/json';
        return headers;
    }

    function notifySuccess(msg: string) {
        setErrorMsg(null);
        setSuccessMsg(msg);
    }

    function notifyError(msg: string) {
        setSuccessMsg(null);
        setErrorMsg(msg);
        window.scrollTo({ top: 0, behavior: 'smooth' });
    }

    async function handleAddProvider(e: FormEvent) {
        e.preventDefault();
        if (editingProviderId !== null) {
            const res = await fetch(`/api/providers/${editingProviderId}`, {
                method: 'PATCH',
                headers: apiHeaders(),
                body: JSON.stringify({
                    name: providerName,
                    base_url: baseUrl,
                    default_model: defaultModel,
                    priority: Number(priority),
                    api_key: apiKey.trim() || undefined,
                }),
            });
            if (!res.ok) {
                const data = await res.json().catch(() => ({}));
                notifyError(data.message || 'Gagal memperbarui provider.');
                return;
            }
            setEditingProviderId(null);
            setProviderName('');
            setProviderSlug('');
            setApiKey('');
            notifySuccess('Provider berhasil diperbarui.');
            router.reload();
            return;
        }
        const res = await fetch('/api/providers', {
            method: 'POST',
            headers: apiHeaders(),
            body: JSON.stringify({
                name: providerName,
                slug: providerSlug,
                base_url: baseUrl,
                api_key: apiKey || null,
                default_model: defaultModel,
                priority: Number(priority),
                is_active: true,
                auth_type: authType,
                refresh_token: refreshToken || null,
                oauth_client_id: oauthClientId || null,
                oauth_client_secret: oauthClientSecret || null,
            }),
        });
        if (!res.ok) {
            const data = await res.json().catch(() => ({}));
            notifyError(data.message || 'Gagal menambah provider.');
            return;
        }
        setProviderName('');
        setProviderSlug('');
        setApiKey('');
        setRefreshToken('');
        notifySuccess('Provider berhasil ditambahkan.');
        router.reload();
    }

    async function handleStartOpenRouterOAuth() {
        setOauthError(null);
        setOauthLoading(true);
        try {
            const res = await fetch('/api/providers/oauth/start', {
                method: 'POST',
                headers: apiHeaders(),
                body: JSON.stringify({ preset: 'openrouter' }),
            });
            const data = await res.json().catch(() => ({}));
            if (!res.ok || !data.authorize_url) {
                const msg = data.message || 'Gagal memulai OAuth OpenRouter.';
                setOauthError(msg);
                notifyError(msg);
                return;
            }
            window.location.href = data.authorize_url;
        } finally {
            setOauthLoading(false);
        }
    }

    async function handleStartConsumerOAuth(preset: 'codex' | 'claude' | 'copilot') {
        setOauthError(null);
        setOauthLoading(true);
        setOauthActivePreset(preset);
        setOauthAuthorizeUrl(null);
        setOauthUserCode(null);
        setOauthVerificationUri(null);
        setOauthCodeInput('');
        try {
            const res = await fetch('/api/providers/oauth/start', {
                method: 'POST',
                headers: apiHeaders(),
                body: JSON.stringify({ preset }),
            });
            const data = await res.json().catch(() => ({}));
            if (!res.ok) {
                const msg = data.message || `Gagal memulai OAuth ${preset}.`;
                setOauthError(msg);
                notifyError(msg);
                return;
            }
            setOauthState(data.state || null);
            if (data.mode === 'device_code') {
                setOauthUserCode(data.user_code || null);
                setOauthVerificationUri(data.verification_uri || 'https://github.com/login/device');
                if (data.verification_uri) window.open(data.verification_uri, '_blank', 'noopener,noreferrer');
            } else if (data.authorize_url) {
                setOauthAuthorizeUrl(data.authorize_url);
                window.open(data.authorize_url, '_blank', 'noopener,noreferrer');
            }
        } finally {
            setOauthLoading(false);
        }
    }

    async function handleExchangeConsumerOAuth() {
        if (!oauthState) return;
        setOauthError(null);
        setOauthLoading(true);
        try {
            const res = await fetch('/api/providers/oauth/exchange', {
                method: 'POST',
                headers: apiHeaders(),
                body: JSON.stringify({
                    state: oauthState,
                    code: oauthCodeInput.trim() || undefined,
                    preset: oauthActivePreset || undefined,
                }),
            });
            const data = await res.json().catch(() => ({}));
            if (!res.ok) {
                const msg = data.message || 'Gagal menukar token OAuth.';
                setOauthError(msg);
                notifyError(msg);
                return;
            }
            setOauthActivePreset(null);
            setOauthState(null);
            setOauthAuthorizeUrl(null);
            setOauthUserCode(null);
            setOauthVerificationUri(null);
            setOauthCodeInput('');
            notifySuccess(`Provider OAuth (${data.name || 'Connected'}) berhasil dihubungkan.`);
            router.reload();
        } finally {
            setOauthLoading(false);
        }
    }

    async function handleStartOAuth() {
        setOauthError(null);
        const nameToUse = providerName.trim() || 'Google Gemini';
        const slugToUse = providerSlug.trim() || 'gemini';
        const rawBase = baseUrl.trim();
        const baseToUse =
            slugToUse === 'gemini' && (!rawBase || rawBase === 'https://api.openai.com/v1')
                ? 'https://generativelanguage.googleapis.com/v1beta/openai'
                : rawBase || 'https://generativelanguage.googleapis.com/v1beta/openai';
        const rawModel = defaultModel.trim();
        const modelToUse =
            slugToUse === 'gemini' && (!rawModel || rawModel === 'gpt-4o-mini')
                ? 'gemini-2.5-flash'
                : rawModel || 'gemini-2.5-flash';

        setOauthLoading(true);
        try {
            const res = await fetch('/api/providers/oauth/start', {
                method: 'POST',
                headers: apiHeaders(),
                body: JSON.stringify({
                    preset: 'gemini',
                    name: nameToUse,
                    slug: slugToUse,
                    base_url: baseToUse,
                    default_model: modelToUse,
                    priority: Number(priority),
                    oauth_client_id: oauthClientId.trim() || undefined,
                    oauth_client_secret: oauthClientSecret.trim() || undefined,
                }),
            });
            const data = await res.json().catch(() => ({}));
            if (!res.ok || !data.authorize_url) {
                const msg = data.message || 'Gagal memulai alur OAuth.';
                setOauthError(msg);
                notifyError(msg);
                return;
            }
            window.location.href = data.authorize_url;
        } finally {
            setOauthLoading(false);
        }
    }

    async function testProviderConnection(provider: Provider) {
        setTestingProviderId(provider.id);
        try {
            const res = await fetch(`/api/providers/${provider.id}/test`, {
                method: 'POST',
                headers: apiHeaders(),
            });
            const data = await res.json().catch(() => ({}));
            if (res.ok && data.ok) {
                notifySuccess(`${provider.name}: ${data.message}`);
            } else {
                notifyError(`${provider.name}: ${data.message || 'Koneksi gagal.'}`);
            }
            router.reload();
        } finally {
            setTestingProviderId(null);
        }
    }

    async function toggleProvider(provider: Provider) {
        await fetch(`/api/providers/${provider.id}`, {
            method: 'PATCH',
            headers: apiHeaders(),
            body: JSON.stringify({ is_active: !provider.is_active }),
        });
        router.reload();
    }

    async function deleteProvider(id: number) {
        await fetch(`/api/providers/${id}`, { method: 'DELETE', headers: apiHeaders(false) });
        notifySuccess('Provider dihapus.');
        router.reload();
    }

    function startEditProvider(p: Provider) {
        setEditingProviderId(p.id);
        setProviderName(p.name);
        setProviderSlug(p.slug);
        setBaseUrl(p.base_url);
        setDefaultModel(p.default_model);
        setPriority(p.priority);
        setApiKey('');
    }

    const modelRouterPlugin = useMemo(
        () => plugins.find((pl) => pl.slug === 'model-router') || null,
        [plugins],
    );

    const parsedRouterConfig = useMemo(() => {
        if (!modelRouterPlugin) {
            return { strategy: 'priority', aliases: {}, combos: {} as Record<string, string[]> };
        }
        try {
            const parsed = JSON.parse(modelRouterPlugin.config_json || '{}');
            return {
                strategy: parsed.strategy || 'priority',
                aliases: parsed.aliases || {},
                combos: (parsed.combos || {}) as Record<string, string[]>,
            };
        } catch {
            return { strategy: 'priority', aliases: {}, combos: {} as Record<string, string[]> };
        }
    }, [modelRouterPlugin]);

    async function persistCombos(nextCombos: Record<string, string[]>) {
        const nextConfig = JSON.stringify(
            {
                ...parsedRouterConfig,
                combos: nextCombos,
            },
            null,
            2,
        );
        if (modelRouterPlugin) {
            const res = await fetch(`/api/plugins/${modelRouterPlugin.id}`, {
                method: 'PATCH',
                headers: apiHeaders(),
                body: JSON.stringify({ is_active: true, config_json: nextConfig }),
            });
            if (!res.ok) {
                notifyError('Gagal menyimpan Combo ke plugin Model Router.');
                return false;
            }
        } else {
            const res = await fetch('/api/plugins', {
                method: 'POST',
                headers: apiHeaders(),
                body: JSON.stringify({
                    name: 'Model Router',
                    slug: 'model-router',
                    version: '1.0.0',
                    source: 'catalog',
                    hook: 'pre_request',
                    description: 'Routing cerdas (priority / lowest_latency), alias model, dan Combo Chains multi-provider.',
                    config_json: nextConfig,
                    is_active: true,
                }),
            });
            if (!res.ok) {
                notifyError('Gagal mengaktifkan plugin Model Router.');
                return false;
            }
        }
        return true;
    }

    async function handleSaveCombo(e: FormEvent) {
        e.preventDefault();
        const rawName = comboName.trim();
        if (!rawName) return;
        const normalized = rawName.includes(':') ? rawName : `combo:${rawName}`;
        const chain = comboSteps
            .filter((s) => s.provider.trim() && s.model.trim())
            .map((s) => `${s.provider.trim()}:${s.model.trim()}`);
        if (chain.length === 0) {
            notifyError('Tambahkan minimal 1 langkah provider:model untuk Combo.');
            return;
        }
        const ok = await persistCombos({ ...parsedRouterConfig.combos, [normalized]: chain });
        if (ok) {
            notifySuccess(`Combo "${normalized}" berhasil disimpan (${chain.length} langkah).`);
            router.reload();
        }
    }

    async function handleDeleteCombo(name: string) {
        const next = { ...parsedRouterConfig.combos };
        delete next[name];
        const ok = await persistCombos(next);
        if (ok) {
            notifySuccess(`Combo "${name}" dihapus.`);
            router.reload();
        }
    }

    function startEditKey(k: GatewayKey) {
        setEditingKeyId(k.id);
        setKeyName(k.name);
        setDailyLimit(k.daily_token_limit);
        setRpmLimit(k.rpm_limit ?? 60);
        setAllowedProviders(k.allowed_providers ?? '');
        setAllowedModels(k.allowed_models ?? '');
    }

    async function handleCreateKey(e: FormEvent) {
        e.preventDefault();
        if (editingKeyId !== null) {
            const res = await fetch(`/api/keys/${editingKeyId}`, {
                method: 'PATCH',
                headers: apiHeaders(),
                body: JSON.stringify({
                    name: keyName,
                    daily_token_limit: Number(dailyLimit),
                    rpm_limit: Number(rpmLimit),
                    allowed_providers: allowedProviders.trim(),
                    allowed_models: allowedModels.trim(),
                }),
            });
            if (!res.ok) {
                const data = await res.json().catch(() => ({}));
                notifyError(data.message || 'Gagal memperbarui API key.');
                return;
            }
            setEditingKeyId(null);
            setKeyName('');
            setAllowedProviders('');
            setAllowedModels('');
            notifySuccess('Gateway API Key berhasil diperbarui.');
            router.reload();
            return;
        }
        const res = await fetch('/api/keys', {
            method: 'POST',
            headers: apiHeaders(),
            body: JSON.stringify({
                name: keyName,
                daily_token_limit: Number(dailyLimit),
                rpm_limit: Number(rpmLimit),
                allowed_providers: allowedProviders.trim() || undefined,
                allowed_models: allowedModels.trim() || undefined,
            }),
        });
        if (!res.ok) {
            const data = await res.json().catch(() => ({}));
            notifyError(data.message || 'Gagal membuat API key.');
            return;
        }
        const data = await res.json();
        setCreatedToken(data.plain_token);
        setPgKey(data.plain_token);
        setKeyName('');
        setAllowedProviders('');
        setAllowedModels('');
        notifySuccess('Gateway API Key berhasil dibuat.');
        router.reload();
    }

    async function deleteKey(id: number) {
        await fetch(`/api/keys/${id}`, { method: 'DELETE', headers: apiHeaders(false) });
        notifySuccess('Gateway API Key dicabut.');
        router.reload();
    }

    async function installCatalogPlugin(item: (typeof PLUGIN_CATALOG)[number]) {
        const res = await fetch('/api/plugins', {
            method: 'POST',
            headers: apiHeaders(),
            body: JSON.stringify({ ...item, is_active: true }),
        });
        if (!res.ok) {
            const data = await res.json().catch(() => ({}));
            notifyError(data.message || 'Gagal menginstall plugin.');
            return;
        }
        notifySuccess(`Plugin "${item.name}" berhasil diinstall.`);
        router.reload();
    }

    async function handleInstallCustomPlugin(e: FormEvent) {
        e.preventDefault();
        const res = await fetch('/api/plugins', {
            method: 'POST',
            headers: apiHeaders(),
            body: JSON.stringify({
                name: pluginName,
                slug: pluginSlug,
                version: pluginVersion,
                source: pluginSource,
                hook: pluginHook,
                description: pluginDesc,
                config_json: pluginConfig,
                is_active: true,
            }),
        });
        if (!res.ok) {
            const data = await res.json().catch(() => ({}));
            notifyError(data.message || 'Gagal menginstall custom plugin.');
            return;
        }
        setPluginName('');
        setPluginSlug('');
        setPluginDesc('');
        setPluginConfig('{}');
        notifySuccess('Custom plugin berhasil diinstall.');
        router.reload();
    }

    async function togglePlugin(plugin: Plugin) {
        await fetch(`/api/plugins/${plugin.id}`, {
            method: 'PATCH',
            headers: apiHeaders(),
            body: JSON.stringify({ is_active: !plugin.is_active }),
        });
        router.reload();
    }

    async function savePluginConfig(id: number) {
        const res = await fetch(`/api/plugins/${id}`, {
            method: 'PATCH',
            headers: apiHeaders(),
            body: JSON.stringify({ config_json: editingPluginConfig }),
        });
        if (!res.ok) {
            const data = await res.json().catch(() => ({}));
            notifyError(data.message || 'Gagal menyimpan konfigurasi plugin.');
            return;
        }
        setEditingPluginId(null);
        notifySuccess('Konfigurasi plugin disimpan.');
        router.reload();
    }

    async function uninstallPlugin(id: number) {
        await fetch(`/api/plugins/${id}`, { method: 'DELETE', headers: apiHeaders(false) });
        notifySuccess('Plugin berhasil di-uninstall.');
        router.reload();
    }

    async function handleInstallSkill(e: FormEvent) {
        e.preventDefault();
        const payload =
            skillMode === 'url'
                ? {
                      source_url: skillSourceUrl,
                      name: skillName || undefined,
                      slug: skillSlug || undefined,
                      default_model: skillModel || undefined,
                      is_active: true,
                  }
                : {
                      name: skillName,
                      slug: skillSlug || undefined,
                      description: skillDesc || undefined,
                      default_model: skillModel || undefined,
                      instructions: skillInstructions,
                      is_active: true,
                  };

        const res = await fetch('/api/skills', {
            method: 'POST',
            headers: apiHeaders(),
            body: JSON.stringify(payload),
        });
        if (!res.ok) {
            const data = await res.json().catch(() => ({}));
            notifyError(data.message || 'Gagal menginstall skill.');
            return;
        }
        setSkillSourceUrl('');
        setSkillName('');
        setSkillSlug('');
        setSkillDesc('');
        setSkillModel('');
        setSkillInstructions('');
        notifySuccess('Skill berhasil diinstall dan siap digunakan.');
        router.reload();
    }

    async function toggleSkill(skill: Skill) {
        await fetch(`/api/skills/${skill.id}`, {
            method: 'PATCH',
            headers: apiHeaders(),
            body: JSON.stringify({ is_active: !skill.is_active }),
        });
        router.reload();
    }

    async function deleteSkill(id: number) {
        await fetch(`/api/skills/${id}`, { method: 'DELETE', headers: apiHeaders(false) });
        notifySuccess('Skill dihapus.');
        router.reload();
    }

    async function handlePlaygroundSubmit(e: FormEvent) {
        e.preventDefault();
        if (!pgKey.trim()) {
            notifyError('Masukkan Gateway API Key (amv-...) untuk menguji playground.');
            return;
        }
        setPgLoading(true);
        setErrorMsg(null);
        const started = performance.now();
        try {
            const res = await fetch('/api/v1/chat/completions', {
                method: 'POST',
                headers: {
                    'Content-Type': 'application/json',
                    Authorization: `Bearer ${pgKey.trim()}`,
                },
                body: JSON.stringify({
                    provider: pgProvider || undefined,
                    skill: pgSkill || undefined,
                    model: pgModel || undefined,
                    messages: [{ role: 'user', content: pgPrompt }],
                }),
            });
            const latencyMs = Math.round(performance.now() - started);
            const text = await res.text();
            let formatted = text;
            try {
                formatted = JSON.stringify(JSON.parse(text), null, 2);
            } catch {
                // keep raw text
            }
            setPgResult({
                status: res.status,
                provider: res.headers.get('x-amv-provider') || '-',
                cache: res.headers.get('x-amv-cache') || '-',
                latencyMs,
                body: formatted,
            });
            router.reload({ only: ['recentLogs', 'stats', 'gatewayKeys'] });
        } catch (err) {
            notifyError(`Gagal menghubungi gateway: ${String(err)}`);
        } finally {
            setPgLoading(false);
        }
    }

    async function handleLogout() {
        await fetch('/console/logout', {
            method: 'POST',
            headers: { 'X-XSRF-TOKEN': getCookie('XSRF-TOKEN') },
        });
        window.location.href = '/console/login';
    }

    const navItems: { key: TabKey; label: string; count?: number; icon: string }[] = [
        {
            key: 'overview',
            label: 'Overview & Topology',
            icon: 'M3 13h8V3H3v10zm0 8h8v-6H3v6zm10 0h8V11h-8v10zm0-18v6h8V3h-8z',
        },
        {
            key: 'providers',
            label: 'AI Providers',
            count: providers.length,
            icon: 'M12 2L2 7l10 5 10-5-10-5zM2 17l10 5 10-5M2 12l10 5 10-5',
        },
        {
            key: 'keys',
            label: 'Gateway Keys',
            count: gatewayKeys.length,
            icon: 'M21 2l-2 2m-7.61 7.61a5.5 5.5 0 1 1-7.778 7.778 5.5 5.5 0 0 1 7.777-7.777zm0 0L15.5 7.5m0 0l3 3L22 7l-3-3m-3.5 3.5L19 4',
        },
        {
            key: 'plugins',
            label: 'Plugins',
            count: plugins.length,
            icon: 'M12 2v4m0 12v4M4.93 4.93l2.83 2.83m8.48 8.48l2.83 2.83M2 12h4m12 0h4M4.93 19.07l2.83-2.83m8.48-8.48l2.83-2.83',
        },
        {
            key: 'skills',
            label: 'Skills',
            count: skills.length,
            icon: 'M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z M14 2v6h6 M16 13H8 M16 17H8 M10 9H8',
        },
        { key: 'logs', label: 'Request Logs', count: liveLogs.length, icon: 'M3 5h18M3 12h18M3 19h18' },
    ];

    const activeTitle = navItems.find((n) => n.key === activeTab)?.label ?? 'Console';

    return (
        <div className="flex min-h-screen bg-slate-50 text-slate-900">
            <Head title="AMVGateway — AI Gateway Console" />

            {sidebarOpen && (
                <div
                    onClick={() => setSidebarOpen(false)}
                    className="fixed inset-0 z-30 bg-slate-900/40 backdrop-blur-xs lg:hidden"
                />
            )}

            <aside
                className={`fixed inset-y-0 left-0 z-40 flex w-64 flex-col border-r border-slate-200 bg-white transition-transform duration-200 lg:static lg:translate-x-0 ${
                    sidebarOpen ? 'translate-x-0' : '-translate-x-full'
                }`}
            >
                <div className="flex items-center justify-between border-b border-indigo-100 px-5 py-4">
                    <Link href="/" className="flex items-center gap-3">
                        <img src="/images/amv-logo.webp?v=4" alt="AMVGateway Logo" className="h-9 w-9 object-contain" />
                        <div>
                            <p className="text-sm font-extrabold tracking-tight text-slate-950">
                                <span className="bg-gradient-to-r from-indigo-600 to-pink-600 bg-clip-text text-transparent">
                                    AMV
                                </span>
                                Gateway
                            </p>
                            <p className="text-[11px] font-medium text-slate-500">ai.amvsd.id</p>
                        </div>
                    </Link>
                    <button
                        type="button"
                        onClick={() => setSidebarOpen(false)}
                        className="rounded-md p-1 text-slate-500 hover:bg-slate-100 lg:hidden"
                    >
                        ✕
                    </button>
                </div>

                <nav className="flex-1 space-y-1 overflow-y-auto px-3 py-4">
                    <p className="px-3 pb-1 text-[11px] font-bold uppercase tracking-wider text-slate-400">
                        Control Plane
                    </p>
                    {navItems.map((item) => {
                        const active = activeTab === item.key;
                        return (
                            <button
                                key={item.key}
                                type="button"
                                onClick={() => {
                                    setActiveTab(item.key);
                                    setSidebarOpen(false);
                                }}
                                className={`flex w-full items-center justify-between rounded-lg px-3 py-2.5 text-left text-xs font-semibold transition ${
                                    active
                                        ? 'bg-gradient-to-r from-indigo-600 via-violet-600 to-pink-600 text-white shadow-xs'
                                        : 'text-slate-700 hover:bg-indigo-50/70 hover:text-slate-950'
                                }`}
                            >
                                <span className="flex items-center gap-2.5">
                                    <svg
                                        className={`h-4 w-4 shrink-0 ${active ? 'text-white' : 'text-indigo-500'}`}
                                        viewBox="0 0 24 24"
                                        fill="none"
                                        stroke="currentColor"
                                        strokeWidth="2"
                                        strokeLinecap="round"
                                        strokeLinejoin="round"
                                    >
                                        <path d={item.icon} />
                                    </svg>
                                    <span>{item.label}</span>
                                </span>
                                {typeof item.count === 'number' && (
                                    <span
                                        className={`rounded-md px-1.5 py-0.5 text-[11px] tabular-nums ${
                                            active ? 'bg-slate-800 text-slate-200' : 'bg-slate-100 text-slate-600'
                                        }`}
                                    >
                                        {item.count}
                                    </span>
                                )}
                            </button>
                        );
                    })}
                </nav>

                <div className="space-y-3 border-t border-slate-200 p-4">
                    {currentUser && (
                        <div className="rounded-lg border border-slate-200 bg-white p-2.5">
                            <div className="flex items-center justify-between gap-2">
                                <div className="min-w-0">
                                    <p className="truncate text-xs font-bold text-slate-900">{currentUser.name}</p>
                                    <p className="truncate text-[11px] text-slate-500">{currentUser.email}</p>
                                </div>
                                <span
                                    className={`shrink-0 rounded-full px-2 py-0.5 text-[10px] font-bold ${
                                        currentUser.plan === 'byok_pro'
                                            ? 'bg-indigo-100 text-indigo-700'
                                            : 'bg-slate-100 text-slate-700'
                                    }`}
                                >
                                    {currentUser.plan === 'byok_pro' ? 'BYOK Pro' : 'Free'}
                                </span>
                            </div>
                            {currentUser.plan !== 'byok_pro' && !currentUser.isAdmin && (
                                <Link
                                    href="/#pricing"
                                    className="mt-2 block rounded-md bg-indigo-50 px-2 py-1 text-center text-[11px] font-bold text-indigo-700 hover:bg-indigo-100"
                                >
                                    Upgrade Hosted BYOK (QRIS)
                                </Link>
                            )}
                            {currentUser.isAdmin && (
                                <button
                                    type="button"
                                    onClick={() => void loadAdminUsers()}
                                    className="mt-2 w-full cursor-pointer rounded-md border border-indigo-200 bg-indigo-50 px-2 py-1 text-[11px] font-bold text-indigo-700 hover:bg-indigo-100"
                                >
                                    Admin: Aktivasi QRIS User
                                </button>
                            )}
                        </div>
                    )}
                    <div className="flex items-center justify-between rounded-lg border border-slate-200 bg-slate-50 px-3 py-2">
                        <div className="flex items-center gap-2">
                            <span
                                className={`h-2 w-2 rounded-full ${
                                    effectiveThinking
                                        ? 'animate-ping bg-sky-500'
                                        : livePolling
                                          ? 'bg-emerald-500'
                                          : 'bg-slate-400'
                                }`}
                            />
                            <span className="text-[11px] font-semibold text-slate-700">
                                {effectiveThinking ? 'AI Thinking...' : livePolling ? 'Realtime ON' : 'Paused'}
                            </span>
                        </div>
                        <button
                            type="button"
                            onClick={() => setLivePolling((v) => !v)}
                            className="text-[11px] font-bold text-slate-600 underline hover:text-slate-900"
                        >
                            {livePolling ? 'Pause' : 'Resume'}
                        </button>
                    </div>

                    <button
                        type="button"
                        onClick={handleLogout}
                        className="flex w-full items-center justify-center gap-2 rounded-lg border border-slate-200 bg-white px-3 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-100 hover:text-slate-950"
                    >
                        Logout Console
                    </button>
                </div>
            </aside>

            <div className="flex min-w-0 flex-1 flex-col">
                <header className="sticky top-0 z-20 flex flex-wrap items-center justify-between gap-4 border-b border-slate-200 bg-white/95 px-6 py-3.5 backdrop-blur">
                    <div className="flex items-center gap-3">
                        <button
                            type="button"
                            onClick={() => setSidebarOpen(true)}
                            className="rounded-md border border-slate-200 px-2.5 py-1.5 text-xs font-semibold text-slate-700 hover:bg-slate-100 lg:hidden"
                        >
                            Menu
                        </button>
                        <div>
                            <h1 className="text-base font-bold tracking-tight text-slate-900">{activeTitle}</h1>
                            <p className="text-[11px] font-medium text-slate-500">
                                Unified AI Router · Auto-Fallback · Realtime Telemetry
                            </p>
                        </div>
                    </div>

                    <div className="flex flex-wrap items-center gap-4">
                        <nav className="hidden items-center gap-4 text-xs font-semibold text-slate-700 sm:flex">
                            <Link href="/" className="hover:text-slate-950">
                                Home
                            </Link>
                            <Link href="/docs" className="hover:text-slate-950">
                                Docs
                            </Link>
                            <a
                                href="https://amvsd.id"
                                target="_blank"
                                rel="noreferrer"
                                className="hover:text-slate-950"
                            >
                                amvsd.id
                            </a>
                        </nav>
                        <code className="rounded-md border border-slate-200 bg-slate-100 px-3 py-1.5 text-xs font-semibold text-slate-800">
                            POST /api/v1/chat/completions
                        </code>
                    </div>
                </header>

                <main className="mx-auto w-full max-w-6xl flex-1 space-y-6 p-6">
                    {errorMsg && (
                        <div className="flex items-center justify-between rounded-lg border border-red-200 bg-red-50 px-4 py-3 text-xs font-semibold text-red-800">
                            <span>{errorMsg}</span>
                            <button type="button" onClick={() => setErrorMsg(null)} className="underline">
                                Tutup
                            </button>
                        </div>
                    )}

                    {successMsg && (
                        <div className="flex items-center justify-between rounded-lg border border-emerald-200 bg-emerald-50 px-4 py-3 text-xs font-semibold text-emerald-800">
                            <span>{successMsg}</span>
                            <button type="button" onClick={() => setSuccessMsg(null)} className="underline">
                                Tutup
                            </button>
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

                    <section className="grid grid-cols-2 gap-3 sm:grid-cols-4 lg:grid-cols-7">
                        <StatCard label="Total Requests" value={liveStats.totalRequests.toLocaleString()} />
                        <StatCard label="Total Tokens" value={liveStats.totalTokens.toLocaleString()} />
                        <StatCard label="Est. Cost" value={`$${(liveStats.totalCostUsd ?? 0).toFixed(4)}`} />
                        <StatCard label="Cache Hits" value={liveStats.cacheHits.toLocaleString()} />
                        <StatCard label="Active Providers" value={String(liveStats.activeProviders)} />
                        <StatCard label="Active Plugins" value={String(liveStats.activePlugins)} />
                        <StatCard label="Active Skills" value={String(liveStats.activeSkills)} />
                    </section>

                    {activeTab === 'overview' && (
                        <div className="space-y-6">
                            <section className="rounded-2xl border border-slate-200 bg-white p-5">
                                <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
                                    <div>
                                        <h2 className="text-base font-bold text-slate-900">
                                            AI Connectivity &amp; Routing Tree
                                        </h2>
                                        <p className="text-xs text-slate-600">
                                            Topologi 4-tahap real-time: Ingress Clients → Guardrail &amp; RTK Pipeline →
                                            AMVGateway Rust Router → Upstream AI Providers.
                                        </p>
                                    </div>
                                    <div className="flex flex-wrap items-center gap-2">
                                        <span className="rounded-full border border-slate-200 bg-slate-50 px-2.5 py-1 text-[11px] font-semibold tabular-nums text-slate-700">
                                            {sortedProviders.filter((p) => p.is_active).length}/{sortedProviders.length} Providers Online
                                        </span>
                                        {effectiveThinking ? (
                                            <span className="inline-flex items-center gap-2 rounded-full border border-sky-200 bg-sky-50 px-3 py-1 text-xs font-bold text-sky-800">
                                                <span className="h-2 w-2 animate-ping rounded-full bg-sky-500" />
                                                Routing: {effectiveThinking.provider_slug} ({effectiveThinking.model})
                                            </span>
                                        ) : (
                                            <span className="inline-flex items-center gap-2 rounded-full border border-emerald-200 bg-emerald-50 px-3 py-1 text-xs font-semibold text-emerald-800">
                                                <span className="h-2 w-2 animate-pulse rounded-full bg-emerald-500" />
                                                Router Active · Auto-Fallback Siaga
                                            </span>
                                        )}
                                    </div>
                                </div>

                                {(() => {
                                    const visibleProviders = sortedProviders.slice(0, 6);
                                    const extraCount = Math.max(0, sortedProviders.length - visibleProviders.length);
                                    const rtkActive = plugins.some((pl) => pl.slug === 'rtk-token-saver' && pl.is_active);
                                    const guardActive = plugins.some(
                                        (pl) => (pl.slug === 'system-guard' || pl.slug === 'pii-redactor') && pl.is_active,
                                    );
                                    const cacheActive = plugins.some((pl) => pl.slug === 'response-cache' && pl.is_active);
                                    const comboCount = Object.keys(parsedRouterConfig.combos || {}).length;
                                    return (
                                        <div className="amv-grid-bg relative overflow-hidden rounded-xl border border-slate-800 bg-slate-950 p-5 text-slate-100">
                                            <div className="pointer-events-none absolute inset-0 bg-[radial-gradient(circle_at_50%_50%,rgba(56,189,248,0.12),transparent_60%)]" />
                                            <div className="relative grid items-center gap-4 lg:grid-cols-12">
                                                {/* Stage 1: Ingress Channels & Gateway Keys */}
                                                <div className="space-y-2.5 lg:col-span-3">
                                                    <div className="rounded-xl border border-slate-800 bg-slate-900/90 p-3.5 backdrop-blur">
                                                        <div className="flex items-center justify-between">
                                                            <span className="text-[11px] font-bold uppercase tracking-wider text-sky-400">
                                                                1. Ingress Clients
                                                            </span>
                                                            <span className="rounded bg-slate-800 px-1.5 py-0.5 text-[11px] font-semibold tabular-nums text-slate-300">
                                                                {gatewayKeys.length} Keys
                                                            </span>
                                                        </div>
                                                        <div className="mt-2 flex flex-wrap gap-1">
                                                            {['/v1/chat', '/v1/responses', '/v1/messages', 'amv CLI'].map((ep) => (
                                                                <span
                                                                    key={ep}
                                                                    className="rounded border border-sky-500/20 bg-sky-500/10 px-1.5 py-0.5 font-mono text-[10px] text-sky-300"
                                                                >
                                                                    {ep}
                                                                </span>
                                                            ))}
                                                        </div>
                                                        <div className="mt-2.5 space-y-1">
                                                            {gatewayKeys.slice(0, 3).map((k) => (
                                                                <div
                                                                    key={k.id}
                                                                    className="flex items-center justify-between rounded border border-slate-800 bg-slate-950/70 px-2 py-1 text-[11px]"
                                                                >
                                                                    <span className="truncate font-medium text-slate-200">{k.name}</span>
                                                                    <span
                                                                        className={`shrink-0 rounded px-1.5 py-0.5 text-[10px] font-semibold ${
                                                                            k.daily_token_limit <= 0
                                                                                ? 'bg-emerald-500/15 text-emerald-300'
                                                                                : 'bg-slate-800 text-slate-300'
                                                                        }`}
                                                                    >
                                                                        {k.daily_token_limit <= 0 ? 'Unlimited' : `${k.rpm_limit ?? 60} RPM`}
                                                                    </span>
                                                                </div>
                                                            ))}
                                                            {gatewayKeys.length === 0 && (
                                                                <span className="text-[11px] text-slate-500">Belum ada key aktif</span>
                                                            )}
                                                        </div>
                                                    </div>
                                                </div>

                                                {/* Connector 1 -> 2 */}
                                                <div className="hidden items-center justify-center lg:col-span-1 lg:flex">
                                                    <svg className="h-14 w-full" viewBox="0 0 80 56" fill="none">
                                                        <path
                                                            id="amv-path-in-1"
                                                            d="M0 28 C25 28, 55 28, 80 28"
                                                            stroke={effectiveThinking ? '#38bdf8' : '#334155'}
                                                            strokeWidth="2.5"
                                                            className={effectiveThinking ? 'amv-flow-active' : 'amv-flow-idle'}
                                                        />
                                                        <circle r="3" fill={effectiveThinking ? '#38bdf8' : '#64748b'}>
                                                            <animateMotion dur={effectiveThinking ? '0.9s' : '2.6s'} repeatCount="indefinite">
                                                                <mpath href="#amv-path-in-1" />
                                                            </animateMotion>
                                                        </circle>
                                                    </svg>
                                                </div>

                                                {/* Stage 2: Guardrail, RTK & Router Hub */}
                                                <div className="lg:col-span-4">
                                                    <div
                                                        className={`relative rounded-2xl border p-4 transition-all duration-300 ${
                                                            effectiveThinking
                                                                ? 'border-sky-400 bg-slate-900/95 shadow-xl shadow-sky-500/20'
                                                                : 'border-slate-700/90 bg-slate-900/90'
                                                        }`}
                                                    >
                                                        <div className="flex items-center gap-3">
                                                            <div className="relative flex h-12 w-12 shrink-0 items-center justify-center">
                                                                <span
                                                                    className={`amv-orbit-ring absolute inset-0 rounded-full border-2 border-dashed ${
                                                                        effectiveThinking ? 'border-sky-400' : 'border-indigo-500/50'
                                                                    }`}
                                                                />
                                                                <img
                                                                    src="/images/amv-logo.webp?v=4"
                                                                    alt="AMVGateway"
                                                                    className="h-9 w-9 rounded-full bg-white p-0.5 object-contain"
                                                                />
                                                            </div>
                                                            <div className="min-w-0">
                                                                <p className="text-sm font-bold text-white">AMVGateway Rust Core</p>
                                                                <p className="truncate text-[11px] text-sky-400">
                                                                    {effectiveThinking
                                                                        ? `Routing -> ${effectiveThinking.provider_slug}`
                                                                        : 'Tokio + Axum · 402/429/5xx Auto-Fallback'}
                                                                </p>
                                                            </div>
                                                        </div>

                                                        <div className="mt-3 grid grid-cols-2 gap-1.5 text-[11px]">
                                                            <div className="flex items-center justify-between rounded-lg border border-slate-800 bg-slate-950/70 px-2.5 py-1.5">
                                                                <span className="text-slate-400">RBAC &amp; Quota</span>
                                                                <span className="font-bold text-emerald-400">ON</span>
                                                            </div>
                                                            <div className="flex items-center justify-between rounded-lg border border-slate-800 bg-slate-950/70 px-2.5 py-1.5">
                                                                <span className="text-slate-400">RTK Saver</span>
                                                                <span className={rtkActive ? 'font-bold text-emerald-400' : 'font-semibold text-slate-500'}>
                                                                    {rtkActive ? 'ON' : 'OFF'}
                                                                </span>
                                                            </div>
                                                            <div className="flex items-center justify-between rounded-lg border border-slate-800 bg-slate-950/70 px-2.5 py-1.5">
                                                                <span className="text-slate-400">Guardrail</span>
                                                                <span className={guardActive ? 'font-bold text-emerald-400' : 'font-semibold text-slate-500'}>
                                                                    {guardActive ? 'ON' : 'OFF'}
                                                                </span>
                                                            </div>
                                                            <div className="flex items-center justify-between rounded-lg border border-slate-800 bg-slate-950/70 px-2.5 py-1.5">
                                                                <span className="text-slate-400">Cache / Combo</span>
                                                                <span className="font-bold tabular-nums text-sky-300">
                                                                    {cacheActive ? 'HIT' : 'STD'} · {comboCount}
                                                                </span>
                                                            </div>
                                                        </div>
                                                    </div>
                                                </div>

                                                {/* Connector 2 -> 3: Dynamic Multi-Branch Bezier Tree */}
                                                <div className="hidden items-center justify-center lg:col-span-1 lg:flex">
                                                    <svg
                                                        className="h-56 w-full"
                                                        viewBox="0 0 90 220"
                                                        preserveAspectRatio="none"
                                                        fill="none"
                                                    >
                                                        {(visibleProviders.length > 0 ? visibleProviders : [{ id: 0, slug: 'idle', is_active: true }]).map(
                                                            (p, idx, arr) => {
                                                                const count = arr.length;
                                                                const targetY =
                                                                    count === 1 ? 110 : 22 + (idx * 176) / Math.max(1, count - 1);
                                                                const d = `M0 110 C42 110, 48 ${targetY}, 90 ${targetY}`;
                                                                const isThinkingBranch = effectiveThinking?.provider_slug === p.slug;
                                                                const pathId = `amv-branch-${p.id}-${idx}`;
                                                                return (
                                                                    <g key={pathId}>
                                                                        <path
                                                                            id={pathId}
                                                                            d={d}
                                                                            stroke={
                                                                                isThinkingBranch
                                                                                    ? '#38bdf8'
                                                                                    : p.is_active
                                                                                      ? '#475569'
                                                                                      : '#1e293b'
                                                                            }
                                                                            strokeWidth={isThinkingBranch ? '2.5' : '1.75'}
                                                                            className={
                                                                                isThinkingBranch
                                                                                    ? 'amv-flow-active'
                                                                                    : p.is_active
                                                                                      ? 'amv-flow-idle'
                                                                                      : ''
                                                                            }
                                                                        />
                                                                        {p.is_active && (
                                                                            <circle
                                                                                r={isThinkingBranch ? '3.5' : '2'}
                                                                                fill={isThinkingBranch ? '#38bdf8' : '#818cf8'}
                                                                            >
                                                                                <animateMotion
                                                                                    dur={isThinkingBranch ? '0.85s' : `${2.2 + idx * 0.35}s`}
                                                                                    repeatCount="indefinite"
                                                                                >
                                                                                    <mpath href={`#${pathId}`} />
                                                                                </animateMotion>
                                                                            </circle>
                                                                        )}
                                                                    </g>
                                                                );
                                                            },
                                                        )}
                                                    </svg>
                                                </div>

                                                {/* Stage 4: Upstream AI Providers Tree */}
                                                <div className="space-y-2 lg:col-span-3">
                                                    {sortedProviders.length === 0 ? (
                                                        <div className="rounded-xl border border-dashed border-slate-700 p-4 text-center text-xs text-slate-400">
                                                            Belum ada AI Provider terhubung. Tambahkan di menu AI Providers.
                                                        </div>
                                                    ) : (
                                                        <>
                                                            {visibleProviders.map((p, idx) => {
                                                                const isThinking = effectiveThinking?.provider_slug === p.slug;
                                                                return (
                                                                    <div
                                                                        key={p.id}
                                                                        className={`flex items-center justify-between gap-2 rounded-xl border px-3 py-2 transition-all duration-200 ${
                                                                            isThinking
                                                                                ? 'scale-[1.01] border-sky-400 bg-sky-950/60 shadow-md shadow-sky-500/20'
                                                                                : p.is_active
                                                                                  ? 'border-slate-700/80 bg-slate-900/90 hover:border-slate-600'
                                                                                  : 'border-slate-800 bg-slate-900/40 opacity-50'
                                                                        }`}
                                                                    >
                                                                        <div className="flex min-w-0 items-center gap-2">
                                                                            <img
                                                                                src={`/images/providers/${p.slug}.svg`}
                                                                                alt=""
                                                                                onError={(e) => {
                                                                                    e.currentTarget.style.display = 'none';
                                                                                }}
                                                                                className="h-5 w-5 shrink-0 rounded bg-white/90 p-0.5 object-contain"
                                                                            />
                                                                            <div className="min-w-0">
                                                                                <div className="flex items-center gap-1.5">
                                                                                    <span className="truncate text-xs font-bold text-white">
                                                                                        {p.name}
                                                                                    </span>
                                                                                    <span className="rounded bg-slate-800 px-1.5 py-0.5 text-[10px] font-semibold text-slate-300">
                                                                                        {idx === 0 ? 'P1' : `P${p.priority}`}
                                                                                    </span>
                                                                                </div>
                                                                                <p className="truncate text-[10px] text-slate-400">
                                                                                    {isThinking ? effectiveThinking.model : p.default_model}
                                                                                </p>
                                                                            </div>
                                                                        </div>

                                                                        {isThinking ? (
                                                                            <span className="inline-flex shrink-0 items-center gap-1 rounded-full bg-sky-500/20 px-2 py-0.5 text-[10px] font-bold text-sky-300">
                                                                                <span className="h-1.5 w-1.5 animate-ping rounded-full bg-sky-400" />
                                                                                Active
                                                                            </span>
                                                                        ) : (
                                                                            <span
                                                                                className={`shrink-0 rounded-full px-2 py-0.5 text-[10px] font-semibold ${
                                                                                    p.is_active
                                                                                        ? 'bg-emerald-500/15 text-emerald-300'
                                                                                        : 'bg-slate-800 text-slate-400'
                                                                                }`}
                                                                            >
                                                                                {p.auth_type === 'oauth'
                                                                                    ? 'OAuth'
                                                                                    : p.is_active
                                                                                      ? 'Ready'
                                                                                      : 'Off'}
                                                                            </span>
                                                                        )}
                                                                    </div>
                                                                );
                                                            })}
                                                            {extraCount > 0 && (
                                                                <p className="text-right text-[11px] font-semibold text-slate-400">
                                                                    +{extraCount} provider lainnya aktif di routing pool
                                                                </p>
                                                            )}
                                                        </>
                                                    )}
                                                </div>
                                            </div>
                                        </div>
                                    );
                                })()}
                            </section>

                            <div className="grid gap-6 lg:grid-cols-5">
                                <section className="rounded-xl border border-slate-200 bg-white p-5 lg:col-span-3">
                                    <h2 className="text-base font-bold text-slate-900">Live API Playground</h2>
                                    <p className="mb-4 text-xs text-slate-600">
                                        Uji endpoint <code>/api/v1/chat/completions</code> dan lihat animasi AI Thinking
                                        secara langsung di pohon konektivitas di atas.
                                    </p>

                                    <form onSubmit={handlePlaygroundSubmit} className="space-y-3">
                                        <div className="grid gap-2.5 sm:grid-cols-2">
                                            <input
                                                type="password"
                                                placeholder="Gateway API Key (amv-...)"
                                                value={pgKey}
                                                onChange={(e) => setPgKey(e.target.value)}
                                                className="rounded-md border border-slate-300 px-3 py-1.5 text-xs"
                                            />
                                            <input
                                                placeholder="Model override (opsional)"
                                                value={pgModel}
                                                onChange={(e) => setPgModel(e.target.value)}
                                                className="rounded-md border border-slate-300 px-3 py-1.5 text-xs"
                                            />
                                            <select
                                                value={pgProvider}
                                                onChange={(e) => setPgProvider(e.target.value)}
                                                className="rounded-md border border-slate-300 bg-white px-3 py-1.5 text-xs"
                                            >
                                                <option value="">Provider: Auto-Fallback (Priority)</option>
                                                {sortedProviders
                                                    .filter((p) => p.is_active)
                                                    .map((p) => (
                                                        <option key={p.id} value={p.slug}>
                                                            {p.name} ({p.slug})
                                                        </option>
                                                    ))}
                                            </select>
                                            <select
                                                value={pgSkill}
                                                onChange={(e) => setPgSkill(e.target.value)}
                                                className="rounded-md border border-slate-300 bg-white px-3 py-1.5 text-xs"
                                            >
                                                <option value="">Skill: Tanpa Skill</option>
                                                {skills
                                                    .filter((s) => s.is_active)
                                                    .map((s) => (
                                                        <option key={s.id} value={s.slug}>
                                                            {s.name} ({s.slug})
                                                        </option>
                                                    ))}
                                            </select>
                                        </div>
                                        <textarea
                                            required
                                            rows={3}
                                            value={pgPrompt}
                                            onChange={(e) => setPgPrompt(e.target.value)}
                                            placeholder="Tulis prompt untuk diuji..."
                                            className="w-full rounded-md border border-slate-300 px-3 py-2 text-xs"
                                        />
                                        <button
                                            type="submit"
                                            disabled={pgLoading}
                                            className="rounded-md bg-slate-900 px-4 py-2 text-xs font-semibold text-white hover:bg-slate-800 disabled:opacity-50"
                                        >
                                            {pgLoading ? 'AI Sedang Berpikir...' : 'Kirim Request'}
                                        </button>
                                    </form>

                                    {pgResult && (
                                        <div className="mt-4 rounded-lg border border-slate-200 bg-slate-950 p-3 text-slate-100">
                                            <div className="mb-2 flex flex-wrap gap-3 text-[11px] font-semibold text-slate-300">
                                                <span>HTTP {pgResult.status}</span>
                                                <span>Provider: {pgResult.provider}</span>
                                                <span>Cache: {pgResult.cache}</span>
                                                <span>Latency: {pgResult.latencyMs} ms</span>
                                            </div>
                                            <pre className="max-h-64 overflow-auto text-xs leading-relaxed">
                                                <code>{pgResult.body}</code>
                                            </pre>
                                        </div>
                                    )}
                                </section>

                                <section className="rounded-xl border border-slate-200 bg-white p-5 lg:col-span-2">
                                    <div className="mb-3 flex items-center justify-between">
                                        <h2 className="text-base font-bold text-slate-900">Aktivitas Terbaru</h2>
                                        <button
                                            type="button"
                                            onClick={() => setActiveTab('logs')}
                                            className="text-xs font-semibold text-slate-700 underline"
                                        >
                                            Semua Log
                                        </button>
                                    </div>
                                    <div className="space-y-2">
                                        {liveLogs.length === 0 ? (
                                            <p className="rounded-lg border border-dashed border-slate-200 p-4 text-center text-xs text-slate-500">
                                                Belum ada request tercatat.
                                            </p>
                                        ) : (
                                            liveLogs.slice(0, 6).map((log) => (
                                                <div
                                                    key={log.id}
                                                    className="flex items-center justify-between gap-2 rounded-lg border border-slate-200 px-3 py-2 text-xs"
                                                >
                                                    <div className="min-w-0">
                                                        <p className="truncate font-semibold text-slate-900">
                                                            {log.provider_slug} · {log.model}
                                                        </p>
                                                        <p className="tabular-nums text-[11px] text-slate-600">
                                                            {log.total_tokens.toLocaleString()} tok · {log.latency_ms}{' '}
                                                            ms
                                                        </p>
                                                    </div>
                                                    <span
                                                        className={`shrink-0 rounded px-1.5 py-0.5 text-[11px] font-semibold ${
                                                            log.status_code >= 400
                                                                ? 'bg-red-100 text-red-800'
                                                                : 'bg-emerald-100 text-emerald-800'
                                                        }`}
                                                    >
                                                        {log.status_code}
                                                    </span>
                                                </div>
                                            ))
                                        )}
                                    </div>
                                </section>
                                <section className="rounded-xl border border-slate-200 bg-white p-4">
                                    <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
                                        <h2 className="text-base font-bold text-slate-900">CLI Agent Runs</h2>
                                        <div className="flex flex-wrap items-center gap-1">
                                            {(['all', 'completed', 'max_turns', 'max_tokens', 'timeout'] as const).map((st) => (
                                                <button
                                                    key={st}
                                                    type="button"
                                                    onClick={() => setCliRunFilter(st)}
                                                    className={`rounded px-2 py-0.5 text-[11px] font-semibold ${
                                                        cliRunFilter === st
                                                            ? 'bg-slate-900 text-white'
                                                            : 'bg-slate-100 text-slate-700 hover:bg-slate-200'
                                                    }`}
                                                >
                                                    {st}
                                                </button>
                                            ))}
                                        </div>
                                    </div>
                                    <div className="space-y-2">
                                        {(() => {
                                            const filteredRuns =
                                                cliRunFilter === 'all'
                                                    ? liveCliRuns
                                                    : liveCliRuns.filter((r) => r.stoppedReason === cliRunFilter);
                                            if (filteredRuns.length === 0) {
                                                return (
                                                    <p className="rounded-lg border border-dashed border-slate-200 p-4 text-center text-xs text-slate-500">
                                                        Belum ada eksekusi AMV CLI untuk filter ini.
                                                    </p>
                                                );
                                            }
                                            return filteredRuns.slice(0, 6).map((run) => (
                                                <button
                                                    key={run.id}
                                                    type="button"
                                                    onClick={() => setSelectedCliRun(run)}
                                                    className="flex w-full items-center justify-between gap-2 rounded-lg border border-slate-200 px-3 py-2 text-left text-xs transition hover:border-slate-300 hover:bg-slate-50"
                                                >
                                                    <div className="min-w-0">
                                                        <p className="truncate font-semibold text-slate-900">
                                                            {run.runId} · {run.model}
                                                        </p>
                                                        <p className="tabular-nums text-[11px] text-slate-600">
                                                            {run.turns} turns · {run.toolCallsCount} tools ·{' '}
                                                            {run.tokens.toLocaleString()} tok · {run.durationMs} ms
                                                        </p>
                                                    </div>
                                                    <span
                                                        className={`shrink-0 rounded px-1.5 py-0.5 text-[11px] font-semibold ${
                                                            run.ok
                                                                ? 'bg-emerald-100 text-emerald-800'
                                                                : 'bg-red-100 text-red-800'
                                                        }`}
                                                    >
                                                        {run.stoppedReason}
                                                    </span>
                                                </button>
                                            ));
                                        })()}
                                    </div>
                                    {selectedCliRun && (
                                        <div className="mt-3 rounded-lg border border-slate-200 bg-slate-50 p-3 text-xs">
                                            <div className="mb-2 flex items-center justify-between gap-2">
                                                <span className="font-bold text-slate-900">
                                                    Detail: {selectedCliRun.runId}
                                                </span>
                                                <button
                                                    type="button"
                                                    onClick={() => setSelectedCliRun(null)}
                                                    className="rounded border border-slate-200 bg-white px-2 py-0.5 text-[11px] font-semibold text-slate-700 hover:bg-slate-100"
                                                >
                                                    Tutup
                                                </button>
                                            </div>
                                            <p className="text-[11px] text-slate-700">
                                                Provider: <span className="font-semibold">{selectedCliRun.provider}</span> · Mode:{' '}
                                                <span className="font-semibold">{selectedCliRun.mode}</span> · Status:{' '}
                                                <span className="font-semibold">{selectedCliRun.stoppedReason}</span>
                                            </p>
                                            <p className="mt-1 text-[11px] font-semibold text-slate-800">
                                                Files Modified ({selectedCliRun.filesModified?.length || 0}):
                                            </p>
                                            {selectedCliRun.filesModified && selectedCliRun.filesModified.length > 0 ? (
                                                <ul className="mt-1 list-disc space-y-0.5 pl-4 text-[11px] text-slate-700">
                                                    {selectedCliRun.filesModified.map((f) => (
                                                        <li key={f} className="truncate font-mono">
                                                            {f}
                                                        </li>
                                                    ))}
                                                </ul>
                                            ) : (
                                                <p className="mt-1 text-[11px] text-slate-500">Tidak ada file yang diubah.</p>
                                            )}
                                        </div>
                                    )}
                                </section>
                            </div>
                        </div>
                    )}

                    {activeTab === 'providers' && (
                        <section className="rounded-xl border border-slate-200 bg-white p-5">
                            <h2 className="text-base font-bold text-slate-900">Upstream Providers</h2>
                            <p className="mb-4 text-xs text-slate-600">
                                Diurutkan berdasarkan prioritas terkecil untuk auto-fallback. Klik preset untuk isi
                                otomatis.
                            </p>

                            <div className="mb-2 flex flex-wrap items-center justify-between gap-2">
                                <input
                                    type="search"
                                    value={presetQuery}
                                    onChange={(e) => setPresetQuery(e.target.value)}
                                    placeholder={`Cari dari ${PROVIDER_PRESETS.length} preset provider (e.g. deepinfra, zai, cerebras)...`}
                                    className="min-w-0 flex-1 rounded-md border border-slate-300 px-3 py-1.5 text-xs"
                                />
                                {!presetQuery.trim() && (
                                    <button
                                        type="button"
                                        onClick={() => setShowAllPresets((prev) => !prev)}
                                        className="rounded-md border border-slate-200 bg-slate-50 px-2.5 py-1.5 text-xs font-semibold text-slate-700 hover:bg-slate-100"
                                    >
                                        {showAllPresets
                                            ? 'Ringkas (14 Utama)'
                                            : `Lihat Semua (${PROVIDER_PRESETS.length})`}
                                    </button>
                                )}
                            </div>

                            <div className="mb-4 flex flex-wrap gap-2">
                                {PROVIDER_PRESETS.filter((preset) => {
                                    const q = presetQuery.trim().toLowerCase();
                                    if (!q) return true;
                                    return (
                                        preset.name.toLowerCase().includes(q) ||
                                        preset.slug.toLowerCase().includes(q) ||
                                        preset.model.toLowerCase().includes(q)
                                    );
                                })
                                    .slice(0, presetQuery.trim() || showAllPresets ? PROVIDER_PRESETS.length : 14)
                                    .map((preset) => (
                                    <button
                                        key={preset.slug}
                                        type="button"
                                        onClick={() => {
                                            setProviderName(preset.name);
                                            setProviderSlug(preset.slug);
                                            setBaseUrl(preset.baseUrl);
                                            setDefaultModel(preset.model);
                                            if (preset.slug === 'ollama' || preset.slug === 'lmstudio' || preset.slug === 'vllm') {
                                                setAuthType('none');
                                            } else if (preset.slug === 'claude') {
                                                setAuthType('x_api_key');
                                            } else {
                                                setAuthType('api_key');
                                            }
                                        }}
                                        className="inline-flex items-center gap-1.5 rounded-md border border-slate-200 bg-slate-50 px-2.5 py-1 text-xs font-semibold text-slate-800 hover:bg-slate-100"
                                    >
                                        <img
                                            src={`/images/providers/${preset.slug}.svg`}
                                            alt=""
                                            className="h-3.5 w-3.5 object-contain"
                                            onError={(e) => {
                                                e.currentTarget.style.display = 'none';
                                            }}
                                        />
                                        {preset.name}
                                    </button>
                                ))}
                            </div>

                            <div className="mb-5 space-y-2">
                                {sortedProviders.length === 0 ? (
                                    <p className="rounded-lg border border-dashed border-slate-200 p-4 text-center text-xs text-slate-500">
                                        Belum ada provider terdaftar.
                                    </p>
                                ) : (
                                    sortedProviders.map((p) => (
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
                                                    <span className="rounded bg-indigo-50 px-1.5 py-0.5 text-[11px] font-semibold text-indigo-700">
                                                        {p.auth_type === 'oauth'
                                                            ? 'OAuth 2.0'
                                                            : p.auth_type === 'x_api_key'
                                                              ? 'x-api-key'
                                                              : p.auth_type === 'none'
                                                                ? 'No Auth'
                                                                : 'API Key'}
                                                    </span>
                                                    {(providerKeyCounts[String(p.id)] ?? 0) > 1 && (
                                                        <span className="rounded bg-violet-50 px-1.5 py-0.5 text-[11px] font-semibold text-violet-700">
                                                            {providerKeyCounts[String(p.id)]} Keys
                                                        </span>
                                                    )}
                                                    {providerHealth[p.slug]?.circuitOpen ? (
                                                        <span className="rounded bg-amber-50 px-1.5 py-0.5 text-[11px] font-semibold text-amber-800">
                                                            Cooldown 30s
                                                        </span>
                                                    ) : providerHealth[p.slug]?.avgLatencyMs != null ? (
                                                        <span className="rounded bg-emerald-50 px-1.5 py-0.5 text-[11px] font-semibold text-emerald-700">
                                                            {providerHealth[p.slug].avgLatencyMs}ms
                                                        </span>
                                                    ) : null}
                                                    {p.auth_status && (
                                                        <span
                                                            className={`rounded px-1.5 py-0.5 text-[11px] font-semibold ${
                                                                p.auth_status === 'connected'
                                                                    ? 'bg-emerald-50 text-emerald-700'
                                                                    : p.auth_status === 'error'
                                                                      ? 'bg-red-50 text-red-700'
                                                                      : 'bg-slate-100 text-slate-600'
                                                            }`}
                                                        >
                                                            {p.auth_status}
                                                        </span>
                                                    )}
                                                </div>
                                                <p className="truncate text-xs text-slate-600">
                                                    {p.default_model} · {p.base_url}
                                                </p>
                                            </div>
                                            <div className="flex flex-wrap items-center gap-2">
                                                <button
                                                    type="button"
                                                    disabled={testingProviderId === p.id}
                                                    onClick={() => testProviderConnection(p)}
                                                    className="rounded-md border border-indigo-200 bg-indigo-50 px-2.5 py-1 text-xs font-semibold text-indigo-700 hover:bg-indigo-100 disabled:opacity-50"
                                                >
                                                    {testingProviderId === p.id ? 'Testing...' : 'Test Koneksi'}
                                                </button>
                                                <button
                                                    type="button"
                                                    onClick={() => startEditProvider(p)}
                                                    className="rounded-md border border-slate-200 px-2.5 py-1 text-xs font-semibold text-slate-700 hover:bg-slate-50"
                                                >
                                                    Edit
                                                </button>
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

                            <form
                                onSubmit={handleAddProvider}
                                className="grid grid-cols-2 gap-2.5 border-t border-slate-100 pt-4"
                            >
                                <div className="col-span-2 flex flex-wrap items-center gap-2">
                                    <span className="text-xs font-semibold text-slate-700">Metode Auth:</span>
                                    {(
                                        [
                                            { id: 'api_key', label: 'API Key (Bearer)' },
                                            { id: 'oauth', label: 'OAuth 2.0 (Google Gemini / Custom)' },
                                            { id: 'x_api_key', label: 'x-api-key (Anthropic)' },
                                            { id: 'none', label: 'Tanpa Auth (Ollama)' },
                                        ] as const
                                    ).map((m) => (
                                        <button
                                            key={m.id}
                                            type="button"
                                            onClick={() => setAuthType(m.id)}
                                            className={`rounded-md px-2.5 py-1 text-xs font-semibold ${
                                                authType === m.id
                                                    ? 'bg-indigo-600 text-white'
                                                    : 'border border-slate-200 bg-slate-50 text-slate-700 hover:bg-slate-100'
                                            }`}
                                        >
                                            {m.label}
                                        </button>
                                    ))}
                                </div>

                                <input
                                    required
                                    placeholder="Nama (e.g. Google Gemini)"
                                    value={providerName}
                                    onChange={(e) => setProviderName(e.target.value)}
                                    className="rounded-md border border-slate-300 px-3 py-1.5 text-xs"
                                />
                                <input
                                    required
                                    placeholder="Slug (e.g. gemini)"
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

                                {authType === 'oauth' ? (
                                    <div className="col-span-2 space-y-2.5 rounded-lg border border-indigo-100 bg-indigo-50/40 p-3">
                                        <p className="text-[11px] font-semibold text-indigo-900">
                                            OAuth 2.0 Redirect URI:{' '}
                                            <code>https://ai.amvsd.id/console/oauth/callback</code>
                                        </p>
                                        <div className="grid grid-cols-2 gap-2">
                                            <input
                                                placeholder="OAuth Client ID (untuk 1-klik Google OAuth)"
                                                value={oauthClientId}
                                                onChange={(e) => setOauthClientId(e.target.value)}
                                                className="rounded-md border border-slate-300 bg-white px-3 py-1.5 text-xs"
                                            />
                                            <input
                                                type="password"
                                                placeholder="OAuth Client Secret"
                                                value={oauthClientSecret}
                                                onChange={(e) => setOauthClientSecret(e.target.value)}
                                                className="rounded-md border border-slate-300 bg-white px-3 py-1.5 text-xs"
                                            />
                                        </div>
                                        <div className="grid grid-cols-2 gap-2">
                                            <button
                                                type="button"
                                                disabled={oauthLoading}
                                                onClick={handleStartOpenRouterOAuth}
                                                className="cursor-pointer rounded-md border border-indigo-200 bg-white px-2.5 py-2 text-xs font-semibold text-indigo-700 hover:bg-indigo-50 disabled:opacity-50"
                                            >
                                                1-Klik OpenRouter (PKCE)
                                            </button>
                                            <button
                                                type="button"
                                                disabled={oauthLoading}
                                                onClick={() => handleStartConsumerOAuth('codex')}
                                                className="cursor-pointer rounded-md border border-emerald-200 bg-white px-2.5 py-2 text-xs font-semibold text-emerald-700 hover:bg-emerald-50 disabled:opacity-50"
                                            >
                                                Login ChatGPT / Codex
                                            </button>
                                            <button
                                                type="button"
                                                disabled={oauthLoading}
                                                onClick={() => handleStartConsumerOAuth('claude')}
                                                className="cursor-pointer rounded-md border border-amber-200 bg-white px-2.5 py-2 text-xs font-semibold text-amber-800 hover:bg-amber-50 disabled:opacity-50"
                                            >
                                                Login Claude Pro / Max
                                            </button>
                                            <button
                                                type="button"
                                                disabled={oauthLoading}
                                                onClick={() => handleStartConsumerOAuth('copilot')}
                                                className="cursor-pointer rounded-md border border-slate-300 bg-white px-2.5 py-2 text-xs font-semibold text-slate-800 hover:bg-slate-50 disabled:opacity-50"
                                            >
                                                Login GitHub Copilot
                                            </button>
                                        </div>
                                        {oauthState && oauthActivePreset && (
                                            <div className="space-y-2 rounded-md border border-indigo-200 bg-indigo-50/60 p-2.5 text-xs">
                                                {oauthUserCode && oauthVerificationUri ? (
                                                    <p className="text-slate-800">
                                                        Buka{' '}
                                                        <a
                                                            href={oauthVerificationUri}
                                                            target="_blank"
                                                            rel="noopener noreferrer"
                                                            className="font-semibold text-indigo-700 underline"
                                                        >
                                                            {oauthVerificationUri}
                                                        </a>{' '}
                                                        dan masukkan kode:{' '}
                                                        <code className="rounded bg-white px-1.5 py-0.5 font-bold text-slate-900">
                                                            {oauthUserCode}
                                                        </code>
                                                    </p>
                                                ) : (
                                                    <>
                                                        <p className="text-slate-700">
                                                            Login di tab baru (atau{' '}
                                                            <a
                                                                href={oauthAuthorizeUrl || '#'}
                                                                target="_blank"
                                                                rel="noopener noreferrer"
                                                                className="font-semibold text-indigo-700 underline"
                                                            >
                                                                buka halaman login {oauthActivePreset}
                                                            </a>
                                                            ), lalu tempel URL redirect atau <code className="font-mono">code</code> di bawah:
                                                        </p>
                                                        <input
                                                            value={oauthCodeInput}
                                                            onChange={(e) => setOauthCodeInput(e.target.value)}
                                                            placeholder="Tempel authorization code atau redirect URL..."
                                                            className="w-full rounded-md border border-slate-300 bg-white px-2.5 py-1.5 text-xs"
                                                        />
                                                    </>
                                                )}
                                                <button
                                                    type="button"
                                                    disabled={oauthLoading}
                                                    onClick={handleExchangeConsumerOAuth}
                                                    className="w-full rounded-md bg-indigo-600 px-3 py-1.5 text-xs font-semibold text-white hover:bg-indigo-700 disabled:opacity-50"
                                                >
                                                    Selesaikan &amp; Simpan Token OAuth
                                                </button>
                                            </div>
                                        )}
                                        <button
                                            type="button"
                                            disabled={oauthLoading}
                                            onClick={handleStartOAuth}
                                            className="w-full cursor-pointer rounded-md bg-gradient-to-r from-indigo-600 via-violet-600 to-pink-600 px-3 py-2 text-xs font-semibold text-white hover:opacity-95 disabled:opacity-50"
                                        >
                                            {oauthLoading
                                                ? 'Mengarahkan ke OAuth...'
                                                : 'Hubungkan via Google / OAuth 2.0'}
                                        </button>
                                        {oauthError && (
                                            <p className="rounded-md border border-red-200 bg-red-50 px-2.5 py-1.5 text-[11px] font-semibold text-red-700">
                                                {oauthError}
                                            </p>
                                        )}
                                        <p className="text-center text-[11px] text-slate-500">
                                            — atau tempel OAuth Access Token &amp; Refresh Token secara manual di bawah
                                            —
                                        </p>
                                        <input
                                            type="password"
                                            placeholder="OAuth Access Token (opsional jika pakai flow OAuth di atas)"
                                            value={apiKey}
                                            onChange={(e) => setApiKey(e.target.value)}
                                            className="w-full rounded-md border border-slate-300 bg-white px-3 py-1.5 text-xs"
                                        />
                                        <input
                                            type="password"
                                            placeholder="OAuth Refresh Token (opsional)"
                                            value={refreshToken}
                                            onChange={(e) => setRefreshToken(e.target.value)}
                                            className="w-full rounded-md border border-slate-300 bg-white px-3 py-1.5 text-xs"
                                        />
                                    </div>
                                ) : authType !== 'none' ? (
                                    <textarea
                                        rows={3}
                                        placeholder={
                                            authType === 'x_api_key'
                                                ? 'Masukkan 1 atau lebih Anthropic x-api-key (pisahkan dengan baris baru atau koma)'
                                                : 'Masukkan 1 atau lebih Upstream API Key / Bearer Token (pisahkan dengan baris baru atau koma untuk auto-rotasi)'
                                        }
                                        value={apiKey}
                                        onChange={(e) => setApiKey(e.target.value)}
                                        className="col-span-2 rounded-md border border-slate-300 px-3 py-1.5 font-mono text-xs"
                                    />
                                ) : null}

                                <button
                                    type="submit"
                                    className="col-span-2 rounded-md bg-slate-900 px-3 py-2 text-xs font-semibold text-white hover:bg-slate-800"
                                >
                                    {editingProviderId !== null ? 'Update Provider' : 'Simpan Provider'}
                                </button>
                                {editingProviderId !== null && (
                                    <button
                                        type="button"
                                        onClick={() => {
                                            setEditingProviderId(null);
                                            setProviderName('');
                                            setProviderSlug('');
                                            setApiKey('');
                                        }}
                                        className="col-span-2 rounded-md border border-slate-200 px-3 py-1.5 text-xs font-semibold text-slate-700 hover:bg-slate-50"
                                    >
                                        Batal Edit Provider
                                    </button>
                                )}
                            </form>
                        </section>
                    )}

                    {activeTab === 'providers' && (
                        <section className="mt-6 rounded-xl border border-slate-200 bg-white p-5">
                            <h2 className="text-base font-bold text-slate-900">Combo Chains Builder</h2>
                            <p className="mb-4 text-xs text-slate-600">
                                Buat model virtual (mis. <code className="rounded bg-slate-100 px-1 py-0.5">combo:coding</code>) yang otomatis mencoba urutan Provider &amp; Model secara berantai.
                            </p>

                            <div className="mb-5 space-y-2">
                                {Object.keys(parsedRouterConfig.combos).length === 0 ? (
                                    <p className="rounded-lg border border-dashed border-slate-200 p-4 text-center text-xs text-slate-500">
                                        Belum ada Combo Chain. Buat di formulir bawah ini.
                                    </p>
                                ) : (
                                    Object.entries(parsedRouterConfig.combos).map(([cname, steps]) => (
                                        <div
                                            key={cname}
                                            className="flex flex-wrap items-center justify-between gap-2 rounded-lg border border-slate-200 px-3 py-2.5"
                                        >
                                            <div className="min-w-0 flex-1">
                                                <code className="rounded bg-indigo-50 px-2 py-0.5 text-xs font-bold text-indigo-800">
                                                    {cname}
                                                </code>
                                                <p className="mt-1 truncate text-xs text-slate-600">
                                                    {steps.map((st, idx) => `${idx + 1}. ${st}`).join('  →  ')}
                                                </p>
                                            </div>
                                            <div className="flex items-center gap-1.5">
                                                <button
                                                    type="button"
                                                    onClick={() => {
                                                        setComboName(cname);
                                                        setComboSteps(
                                                            steps.map((st) => {
                                                                const [p, m] = st.split(':', 2);
                                                                return { provider: p || '', model: m || '' };
                                                            }),
                                                        );
                                                    }}
                                                    className="rounded-md border border-slate-200 px-2 py-1 text-xs font-semibold text-slate-700 hover:bg-slate-50"
                                                >
                                                    Edit
                                                </button>
                                                <button
                                                    type="button"
                                                    onClick={() => handleDeleteCombo(cname)}
                                                    className="rounded-md border border-slate-200 px-2 py-1 text-xs font-semibold text-red-700 hover:bg-red-50"
                                                >
                                                    Hapus
                                                </button>
                                            </div>
                                        </div>
                                    ))
                                )}
                            </div>

                            <form onSubmit={handleSaveCombo} className="space-y-3 border-t border-slate-100 pt-4">
                                <div>
                                    <label className="mb-1 block text-xs font-semibold text-slate-700">
                                        Nama Combo (dikirim sebagai <code className="rounded bg-slate-100 px-1">model</code> di API/CLI)
                                    </label>
                                    <input
                                        required
                                        placeholder="combo:coding"
                                        value={comboName}
                                        onChange={(e) => setComboName(e.target.value)}
                                        className="w-full rounded-md border border-slate-300 px-3 py-1.5 text-xs"
                                    />
                                </div>

                                <div className="space-y-2">
                                    <div className="flex items-center justify-between">
                                        <span className="text-xs font-semibold text-slate-700">Urutan Fallback Combo</span>
                                        <button
                                            type="button"
                                            onClick={() =>
                                                setComboSteps((prev) => [
                                                    ...prev,
                                                    {
                                                        provider: providers[0]?.slug || 'openai',
                                                        model: providers[0]?.default_model || 'gpt-4o-mini',
                                                    },
                                                ])
                                            }
                                            className="rounded-md border border-indigo-200 bg-indigo-50 px-2.5 py-1 text-xs font-semibold text-indigo-700 hover:bg-indigo-100"
                                        >
                                            + Tambah Langkah
                                        </button>
                                    </div>
                                    {comboSteps.map((step, idx) => (
                                        <div key={idx} className="flex flex-wrap items-center gap-2">
                                            <span className="w-5 text-xs font-bold text-slate-500">{idx + 1}.</span>
                                            <select
                                                value={step.provider}
                                                onChange={(e) => {
                                                    const slug = e.target.value;
                                                    const matched = providers.find((p) => p.slug === slug);
                                                    setComboSteps((prev) =>
                                                        prev.map((item, i) =>
                                                            i === idx
                                                                ? {
                                                                      provider: slug,
                                                                      model: matched?.default_model || item.model,
                                                                  }
                                                                : item,
                                                        ),
                                                    );
                                                }}
                                                className="rounded-md border border-slate-300 px-2.5 py-1.5 text-xs"
                                            >
                                                {providers.map((p) => (
                                                    <option key={p.id} value={p.slug}>
                                                        {p.name} ({p.slug})
                                                    </option>
                                                ))}
                                                {providers.length === 0 && <option value="openai">openai</option>}
                                            </select>
                                            <input
                                                required
                                                placeholder="Model (e.g. gpt-4o)"
                                                value={step.model}
                                                onChange={(e) =>
                                                    setComboSteps((prev) =>
                                                        prev.map((item, i) =>
                                                            i === idx ? { ...item, model: e.target.value } : item,
                                                        ),
                                                    )
                                                }
                                                className="min-w-0 flex-1 rounded-md border border-slate-300 px-3 py-1.5 text-xs"
                                            />
                                            {comboSteps.length > 1 && (
                                                <button
                                                    type="button"
                                                    onClick={() =>
                                                        setComboSteps((prev) => prev.filter((_, i) => i !== idx))
                                                    }
                                                    className="rounded-md border border-slate-200 px-2 py-1 text-xs font-semibold text-red-700 hover:bg-red-50"
                                                >
                                                    Hapus
                                                </button>
                                            )}
                                        </div>
                                    ))}
                                </div>

                                <button
                                    type="submit"
                                    className="w-full rounded-md bg-slate-900 px-3 py-2 text-xs font-semibold text-white hover:bg-slate-800"
                                >
                                    Simpan Combo Chain
                                </button>
                            </form>
                        </section>
                    )}

                    {activeTab === 'keys' && (
                        <section className="rounded-xl border border-slate-200 bg-white p-5">
                            <h2 className="text-base font-bold text-slate-900">Gateway API Keys</h2>
                            <p className="mb-4 text-xs text-slate-600">
                                Token klien untuk mengakses endpoint AMVGateway dengan kuota harian.
                            </p>

                            <div className="mb-5 space-y-2.5">
                                {gatewayKeys.length === 0 ? (
                                    <p className="rounded-lg border border-dashed border-slate-200 p-4 text-center text-xs text-slate-500">
                                        Belum ada Gateway API Key.
                                    </p>
                                ) : (
                                    gatewayKeys.map((k) => {
                                        const isUnlimited = k.daily_token_limit <= 0;
                                        const pct = isUnlimited
                                            ? 0
                                            : Math.min(100, Math.round((k.tokens_used_today / k.daily_token_limit) * 100));
                                        return (
                                            <div key={k.id} className="rounded-lg border border-slate-200 px-3 py-2.5">
                                                <div className="flex items-center justify-between gap-3">
                                                    <div className="min-w-0 flex-1">
                                                        <div className="flex items-center gap-2">
                                                            <span className="truncate text-sm font-semibold text-slate-900">
                                                                {k.name}
                                                            </span>
                                                            <code className="rounded bg-slate-100 px-1.5 py-0.5 text-[11px] text-slate-700">
                                                                {k.key_prefix}...
                                                            </code>
                                                            {isUnlimited && (
                                                                <span className="rounded-full bg-emerald-50 px-2 py-0.5 text-[11px] font-semibold text-emerald-700">
                                                                    Unlimited
                                                                </span>
                                                            )}
                                                        </div>
                                                        <p className="text-xs tabular-nums text-slate-600">
                                                            Kuota: {k.tokens_used_today.toLocaleString()} /{' '}
                                                            {isUnlimited
                                                                ? 'Unlimited'
                                                                : `${k.daily_token_limit.toLocaleString()} token (${pct}%)`}
                                                            {' · '}RPM: {k.rpm_limit === 0 ? 'Unlimited' : (k.rpm_limit ?? 60)}
                                                            {k.allowed_providers ? ` · Providers: ${k.allowed_providers}` : ''}
                                                            {k.allowed_models ? ` · Models: ${k.allowed_models}` : ''}
                                                        </p>
                                                    </div>
                                                    <div className="flex items-center gap-1.5">
                                                        <button
                                                            type="button"
                                                            onClick={() => startEditKey(k)}
                                                            className="rounded-md border border-slate-200 px-2 py-1 text-xs font-semibold text-slate-700 hover:bg-slate-50"
                                                        >
                                                            Edit
                                                        </button>
                                                        <button
                                                            type="button"
                                                            onClick={() => deleteKey(k.id)}
                                                            className="rounded-md border border-slate-200 px-2 py-1 text-xs font-semibold text-red-700 hover:bg-red-50"
                                                        >
                                                            Cabut
                                                        </button>
                                                    </div>
                                                </div>
                                                <div className="mt-2 h-1.5 w-full overflow-hidden rounded-full bg-slate-100">
                                                    <div className="h-full bg-slate-900" style={{ width: `${pct}%` }} />
                                                </div>
                                            </div>
                                        );
                                    })
                                )}
                            </div>

                            <form
                                onSubmit={handleCreateKey}
                                className="grid grid-cols-2 gap-2.5 border-t border-slate-100 pt-4"
                            >
                                <input
                                    required
                                    placeholder="Nama Aplikasi (e.g. Mobile App)"
                                    value={keyName}
                                    onChange={(e) => setKeyName(e.target.value)}
                                    className="rounded-md border border-slate-300 px-3 py-1.5 text-xs"
                                />
                                <div className="flex items-center gap-1.5">
                                    <input
                                        required
                                        type="number"
                                        min={0}
                                        placeholder="Limit Token/Hari (0 = unlimited)"
                                        value={dailyLimit}
                                        onChange={(e) => setDailyLimit(Number(e.target.value))}
                                        className="min-w-0 flex-1 rounded-md border border-slate-300 px-3 py-1.5 text-xs"
                                    />
                                    <button
                                        type="button"
                                        onClick={() => setDailyLimit(0)}
                                        className={`shrink-0 rounded-md border px-2 py-1.5 text-[11px] font-semibold ${
                                            dailyLimit === 0
                                                ? 'border-emerald-300 bg-emerald-50 text-emerald-700'
                                                : 'border-slate-200 bg-slate-50 text-slate-700 hover:bg-slate-100'
                                        }`}
                                    >
                                        Unlimited
                                    </button>
                                </div>
                                <input
                                    type="number"
                                    min={0}
                                    placeholder="Batas RPM (0 = unlimited)"
                                    value={rpmLimit}
                                    onChange={(e) => setRpmLimit(Number(e.target.value))}
                                    className="rounded-md border border-slate-300 px-3 py-1.5 text-xs"
                                />
                                <input
                                    placeholder="Allowed Providers (opsional, e.g. openai,gemini)"
                                    value={allowedProviders}
                                    onChange={(e) => setAllowedProviders(e.target.value)}
                                    className="rounded-md border border-slate-300 px-3 py-1.5 text-xs"
                                />
                                <input
                                    placeholder="Allowed Models (opsional, e.g. gpt-4o-*)"
                                    value={allowedModels}
                                    onChange={(e) => setAllowedModels(e.target.value)}
                                    className="col-span-2 rounded-md border border-slate-300 px-3 py-1.5 text-xs"
                                />
                                <button
                                    type="submit"
                                    className="col-span-2 rounded-md bg-slate-900 px-3 py-2 text-xs font-semibold text-white hover:bg-slate-800"
                                >
                                    {editingKeyId !== null ? 'Update Gateway Key' : 'Buat Gateway Key'}
                                </button>
                                {editingKeyId !== null && (
                                    <button
                                        type="button"
                                        onClick={() => {
                                            setEditingKeyId(null);
                                            setKeyName('');
                                            setAllowedProviders('');
                                            setAllowedModels('');
                                        }}
                                        className="col-span-2 rounded-md border border-slate-200 px-3 py-1.5 text-xs font-semibold text-slate-700 hover:bg-slate-50"
                                    >
                                        Batal Edit Key
                                    </button>
                                )}
                            </form>
                        </section>
                    )}

                    {activeTab === 'providers' && (
                        <section className="mt-6 rounded-xl border border-slate-200 bg-white p-5">
                            <h2 className="text-base font-bold text-slate-900">Combo Chains Builder</h2>
                            <p className="mb-4 text-xs text-slate-600">
                                Buat model virtual (mis. <code className="rounded bg-slate-100 px-1 py-0.5">combo:coding</code>) yang otomatis mencoba urutan Provider &amp; Model secara berantai.
                            </p>

                            <div className="mb-5 space-y-2">
                                {Object.keys(parsedRouterConfig.combos).length === 0 ? (
                                    <p className="rounded-lg border border-dashed border-slate-200 p-4 text-center text-xs text-slate-500">
                                        Belum ada Combo Chain. Buat di formulir bawah ini.
                                    </p>
                                ) : (
                                    Object.entries(parsedRouterConfig.combos).map(([cname, steps]) => (
                                        <div
                                            key={cname}
                                            className="flex flex-wrap items-center justify-between gap-2 rounded-lg border border-slate-200 px-3 py-2.5"
                                        >
                                            <div className="min-w-0 flex-1">
                                                <code className="rounded bg-indigo-50 px-2 py-0.5 text-xs font-bold text-indigo-800">
                                                    {cname}
                                                </code>
                                                <p className="mt-1 truncate text-xs text-slate-600">
                                                    {steps.map((st, idx) => `${idx + 1}. ${st}`).join('  →  ')}
                                                </p>
                                            </div>
                                            <div className="flex items-center gap-1.5">
                                                <button
                                                    type="button"
                                                    onClick={() => {
                                                        setComboName(cname);
                                                        setComboSteps(
                                                            steps.map((st) => {
                                                                const [p, m] = st.split(':', 2);
                                                                return { provider: p || '', model: m || '' };
                                                            }),
                                                        );
                                                    }}
                                                    className="rounded-md border border-slate-200 px-2 py-1 text-xs font-semibold text-slate-700 hover:bg-slate-50"
                                                >
                                                    Edit
                                                </button>
                                                <button
                                                    type="button"
                                                    onClick={() => handleDeleteCombo(cname)}
                                                    className="rounded-md border border-slate-200 px-2 py-1 text-xs font-semibold text-red-700 hover:bg-red-50"
                                                >
                                                    Hapus
                                                </button>
                                            </div>
                                        </div>
                                    ))
                                )}
                            </div>

                            <form onSubmit={handleSaveCombo} className="space-y-3 border-t border-slate-100 pt-4">
                                <div>
                                    <label className="mb-1 block text-xs font-semibold text-slate-700">
                                        Nama Combo (dikirim sebagai <code className="rounded bg-slate-100 px-1">model</code> di API/CLI)
                                    </label>
                                    <input
                                        required
                                        placeholder="combo:coding"
                                        value={comboName}
                                        onChange={(e) => setComboName(e.target.value)}
                                        className="w-full rounded-md border border-slate-300 px-3 py-1.5 text-xs"
                                    />
                                </div>

                                <div className="space-y-2">
                                    <div className="flex items-center justify-between">
                                        <span className="text-xs font-semibold text-slate-700">Urutan Fallback Combo</span>
                                        <button
                                            type="button"
                                            onClick={() =>
                                                setComboSteps((prev) => [
                                                    ...prev,
                                                    {
                                                        provider: providers[0]?.slug || 'openai',
                                                        model: providers[0]?.default_model || 'gpt-4o-mini',
                                                    },
                                                ])
                                            }
                                            className="rounded-md border border-indigo-200 bg-indigo-50 px-2.5 py-1 text-xs font-semibold text-indigo-700 hover:bg-indigo-100"
                                        >
                                            + Tambah Langkah
                                        </button>
                                    </div>
                                    {comboSteps.map((step, idx) => (
                                        <div key={idx} className="flex flex-wrap items-center gap-2">
                                            <span className="w-5 text-xs font-bold text-slate-500">{idx + 1}.</span>
                                            <select
                                                value={step.provider}
                                                onChange={(e) => {
                                                    const slug = e.target.value;
                                                    const matched = providers.find((p) => p.slug === slug);
                                                    setComboSteps((prev) =>
                                                        prev.map((item, i) =>
                                                            i === idx
                                                                ? {
                                                                      provider: slug,
                                                                      model: matched?.default_model || item.model,
                                                                  }
                                                                : item,
                                                        ),
                                                    );
                                                }}
                                                className="rounded-md border border-slate-300 px-2.5 py-1.5 text-xs"
                                            >
                                                {providers.map((p) => (
                                                    <option key={p.id} value={p.slug}>
                                                        {p.name} ({p.slug})
                                                    </option>
                                                ))}
                                                {providers.length === 0 && <option value="openai">openai</option>}
                                            </select>
                                            <input
                                                required
                                                placeholder="Model (e.g. gpt-4o)"
                                                value={step.model}
                                                onChange={(e) =>
                                                    setComboSteps((prev) =>
                                                        prev.map((item, i) =>
                                                            i === idx ? { ...item, model: e.target.value } : item,
                                                        ),
                                                    )
                                                }
                                                className="min-w-0 flex-1 rounded-md border border-slate-300 px-3 py-1.5 text-xs"
                                            />
                                            {comboSteps.length > 1 && (
                                                <button
                                                    type="button"
                                                    onClick={() =>
                                                        setComboSteps((prev) => prev.filter((_, i) => i !== idx))
                                                    }
                                                    className="rounded-md border border-slate-200 px-2 py-1 text-xs font-semibold text-red-700 hover:bg-red-50"
                                                >
                                                    Hapus
                                                </button>
                                            )}
                                        </div>
                                    ))}
                                </div>

                                <button
                                    type="submit"
                                    className="w-full rounded-md bg-slate-900 px-3 py-2 text-xs font-semibold text-white hover:bg-slate-800"
                                >
                                    Simpan Combo Chain
                                </button>
                            </form>
                        </section>
                    )}

                    {activeTab === 'plugins' && (
                        <div className="space-y-6">
                            <section className="rounded-xl border border-slate-200 bg-white p-5">
                                <h2 className="text-base font-bold text-slate-900">Katalog Plugin Gateway</h2>
                                <p className="mb-4 text-xs text-slate-600">
                                    Install plugin siap pakai dalam satu klik untuk guardrail, redaksi PII, cache, atau
                                    webhook.
                                </p>
                                <div className="grid gap-3 sm:grid-cols-2">
                                    {PLUGIN_CATALOG.map((item) => {
                                        const installed = installedPluginSlugs.has(item.slug);
                                        return (
                                            <div
                                                key={item.slug}
                                                className="flex flex-col justify-between rounded-lg border border-slate-200 p-4"
                                            >
                                                <div>
                                                    <div className="flex items-center justify-between gap-2">
                                                        <h3 className="text-sm font-bold text-slate-900">
                                                            {item.name}
                                                        </h3>
                                                        <span className="rounded bg-slate-100 px-1.5 py-0.5 text-[11px] font-semibold text-slate-700">
                                                            {item.hook}
                                                        </span>
                                                    </div>
                                                    <p className="mt-1 text-xs leading-relaxed text-slate-600">
                                                        {item.description}
                                                    </p>
                                                </div>
                                                <div className="mt-3">
                                                    <button
                                                        type="button"
                                                        disabled={installed}
                                                        onClick={() => installCatalogPlugin(item)}
                                                        className="rounded-md bg-slate-900 px-3 py-1.5 text-xs font-semibold text-white hover:bg-slate-800 disabled:bg-slate-200 disabled:text-slate-600"
                                                    >
                                                        {installed ? 'Sudah Terinstall' : 'Install Plugin'}
                                                    </button>
                                                </div>
                                            </div>
                                        );
                                    })}
                                </div>
                            </section>

                            <div className="grid gap-6 lg:grid-cols-2">
                                <section className="rounded-xl border border-slate-200 bg-white p-5">
                                    <h2 className="mb-3 text-base font-bold text-slate-900">Plugin Terinstall</h2>
                                    <div className="space-y-2.5">
                                        {plugins.length === 0 ? (
                                            <p className="rounded-lg border border-dashed border-slate-200 p-4 text-center text-xs text-slate-500">
                                                Belum ada plugin terinstall.
                                            </p>
                                        ) : (
                                            plugins.map((pl) => (
                                                <div key={pl.id} className="rounded-lg border border-slate-200 p-3">
                                                    <div className="flex items-center justify-between gap-2">
                                                        <div className="min-w-0">
                                                            <div className="flex items-center gap-2">
                                                                <span className="truncate text-sm font-semibold text-slate-900">
                                                                    {pl.name}
                                                                </span>
                                                                <span className="rounded bg-slate-100 px-1.5 py-0.5 text-[11px] font-semibold text-slate-700">
                                                                    v{pl.version} · {pl.hook}
                                                                </span>
                                                            </div>
                                                            <p className="text-xs text-slate-600">{pl.description}</p>
                                                        </div>
                                                        <div className="flex shrink-0 items-center gap-1.5">
                                                            <button
                                                                type="button"
                                                                onClick={() => togglePlugin(pl)}
                                                                className={`rounded-md px-2.5 py-1 text-xs font-semibold ${
                                                                    pl.is_active
                                                                        ? 'bg-emerald-100 text-emerald-800'
                                                                        : 'bg-slate-100 text-slate-600'
                                                                }`}
                                                            >
                                                                {pl.is_active ? 'Aktif' : 'Nonaktif'}
                                                            </button>
                                                            <button
                                                                type="button"
                                                                onClick={() => {
                                                                    setEditingPluginId(
                                                                        editingPluginId === pl.id ? null : pl.id,
                                                                    );
                                                                    setEditingPluginConfig(pl.config_json);
                                                                }}
                                                                className="rounded-md border border-slate-200 px-2 py-1 text-xs font-semibold text-slate-700 hover:bg-slate-50"
                                                            >
                                                                Config
                                                            </button>
                                                            <button
                                                                type="button"
                                                                onClick={() => uninstallPlugin(pl.id)}
                                                                className="rounded-md border border-slate-200 px-2 py-1 text-xs font-semibold text-red-700 hover:bg-red-50"
                                                            >
                                                                Uninstall
                                                            </button>
                                                        </div>
                                                    </div>

                                                    {editingPluginId === pl.id && (
                                                        <div className="mt-3 space-y-2 border-t border-slate-100 pt-3">
                                                            <textarea
                                                                rows={4}
                                                                value={editingPluginConfig}
                                                                onChange={(e) => setEditingPluginConfig(e.target.value)}
                                                                className="w-full rounded-md border border-slate-300 p-2 font-mono text-xs"
                                                            />
                                                            <button
                                                                type="button"
                                                                onClick={() => savePluginConfig(pl.id)}
                                                                className="rounded-md bg-slate-900 px-3 py-1.5 text-xs font-semibold text-white hover:bg-slate-800"
                                                            >
                                                                Simpan Config
                                                            </button>
                                                        </div>
                                                    )}
                                                </div>
                                            ))
                                        )}
                                    </div>
                                </section>

                                <section className="rounded-xl border border-slate-200 bg-white p-5">
                                    <h2 className="mb-3 text-base font-bold text-slate-900">Install Custom Plugin</h2>
                                    <form onSubmit={handleInstallCustomPlugin} className="grid grid-cols-2 gap-2.5">
                                        <input
                                            required
                                            placeholder="Nama Plugin"
                                            value={pluginName}
                                            onChange={(e) => setPluginName(e.target.value)}
                                            className="rounded-md border border-slate-300 px-3 py-1.5 text-xs"
                                        />
                                        <input
                                            required
                                            placeholder="Slug (e.g. token-audit)"
                                            value={pluginSlug}
                                            onChange={(e) => setPluginSlug(e.target.value)}
                                            className="rounded-md border border-slate-300 px-3 py-1.5 text-xs"
                                        />
                                        <input
                                            placeholder="Versi (e.g. 1.0.0)"
                                            value={pluginVersion}
                                            onChange={(e) => setPluginVersion(e.target.value)}
                                            className="rounded-md border border-slate-300 px-3 py-1.5 text-xs"
                                        />
                                        <select
                                            value={pluginHook}
                                            onChange={(e) => setPluginHook(e.target.value)}
                                            className="rounded-md border border-slate-300 bg-white px-3 py-1.5 text-xs"
                                        >
                                            <option value="pre_request">Hook: pre_request</option>
                                            <option value="post_response">Hook: post_response</option>
                                            <option value="cache">Hook: cache</option>
                                            <option value="webhook">Hook: webhook</option>
                                        </select>
                                        <input
                                            placeholder="Source (e.g. github:user/repo)"
                                            value={pluginSource}
                                            onChange={(e) => setPluginSource(e.target.value)}
                                            className="col-span-2 rounded-md border border-slate-300 px-3 py-1.5 text-xs"
                                        />
                                        <input
                                            required
                                            placeholder="Deskripsi singkat"
                                            value={pluginDesc}
                                            onChange={(e) => setPluginDesc(e.target.value)}
                                            className="col-span-2 rounded-md border border-slate-300 px-3 py-1.5 text-xs"
                                        />
                                        <textarea
                                            rows={3}
                                            placeholder='Config JSON (e.g. {"enabled": true})'
                                            value={pluginConfig}
                                            onChange={(e) => setPluginConfig(e.target.value)}
                                            className="col-span-2 rounded-md border border-slate-300 p-2 font-mono text-xs"
                                        />
                                        <button
                                            type="submit"
                                            className="col-span-2 rounded-md bg-slate-900 px-3 py-2 text-xs font-semibold text-white hover:bg-slate-800"
                                        >
                                            Install Custom Plugin
                                        </button>
                                    </form>
                                </section>
                            </div>
                        </div>
                    )}

                    {activeTab === 'skills' && (
                        <div className="grid gap-6 lg:grid-cols-2">
                            <section className="rounded-xl border border-slate-200 bg-white p-5">
                                <h2 className="text-base font-bold text-slate-900">Installed Skills</h2>
                                <p className="mb-4 text-xs text-slate-600">
                                    Gunakan skill di API dengan parameter <code>{'"skill": "<slug>"'}</code> pada{' '}
                                    <code>/api/v1/chat/completions</code>.
                                </p>

                                <div className="space-y-2.5">
                                    {skills.length === 0 ? (
                                        <p className="rounded-lg border border-dashed border-slate-200 p-4 text-center text-xs text-slate-500">
                                            Belum ada skill terinstall.
                                        </p>
                                    ) : (
                                        skills.map((s) => (
                                            <div key={s.id} className="rounded-lg border border-slate-200 p-3">
                                                <div className="flex items-start justify-between gap-2">
                                                    <div className="min-w-0">
                                                        <div className="flex flex-wrap items-center gap-2">
                                                            <span className="text-sm font-semibold text-slate-900">
                                                                {s.name}
                                                            </span>
                                                            <code className="rounded bg-slate-100 px-1.5 py-0.5 text-[11px] text-slate-700">
                                                                {s.slug}
                                                            </code>
                                                            {s.default_model && (
                                                                <span className="rounded bg-sky-50 px-1.5 py-0.5 text-[11px] font-semibold text-sky-800">
                                                                    {s.default_model}
                                                                </span>
                                                            )}
                                                        </div>
                                                        <p className="mt-1 text-xs text-slate-600">{s.description}</p>
                                                        <p className="mt-1.5 line-clamp-2 rounded bg-slate-50 p-2 font-mono text-[11px] text-slate-700">
                                                            {s.instructions}
                                                        </p>
                                                    </div>
                                                    <div className="flex shrink-0 items-center gap-1.5">
                                                        <button
                                                            type="button"
                                                            onClick={() => toggleSkill(s)}
                                                            className={`rounded-md px-2.5 py-1 text-xs font-semibold ${
                                                                s.is_active
                                                                    ? 'bg-emerald-100 text-emerald-800'
                                                                    : 'bg-slate-100 text-slate-600'
                                                            }`}
                                                        >
                                                            {s.is_active ? 'Aktif' : 'Nonaktif'}
                                                        </button>
                                                        <button
                                                            type="button"
                                                            onClick={() => deleteSkill(s.id)}
                                                            className="rounded-md border border-slate-200 px-2 py-1 text-xs font-semibold text-red-700 hover:bg-red-50"
                                                        >
                                                            Hapus
                                                        </button>
                                                    </div>
                                                </div>
                                            </div>
                                        ))
                                    )}
                                </div>
                            </section>

                            <section className="rounded-xl border border-slate-200 bg-white p-5">
                                <div className="mb-4 flex items-center justify-between">
                                    <h2 className="text-base font-bold text-slate-900">Install Skill Baru</h2>
                                    <div className="inline-flex rounded-md border border-slate-200 bg-slate-100 p-0.5 text-xs font-semibold">
                                        <button
                                            type="button"
                                            onClick={() => setSkillMode('url')}
                                            className={`rounded px-2.5 py-1 ${
                                                skillMode === 'url'
                                                    ? 'bg-white text-slate-900 shadow-xs'
                                                    : 'text-slate-600'
                                            }`}
                                        >
                                            Dari URL SKILL.md
                                        </button>
                                        <button
                                            type="button"
                                            onClick={() => setSkillMode('manual')}
                                            className={`rounded px-2.5 py-1 ${
                                                skillMode === 'manual'
                                                    ? 'bg-white text-slate-900 shadow-xs'
                                                    : 'text-slate-600'
                                            }`}
                                        >
                                            Buat Manual
                                        </button>
                                    </div>
                                </div>

                                <form onSubmit={handleInstallSkill} className="space-y-2.5">
                                    {skillMode === 'url' ? (
                                        <>
                                            <input
                                                required
                                                type="url"
                                                placeholder="Raw URL SKILL.md (e.g. https://raw.githubusercontent.com/.../SKILL.md)"
                                                value={skillSourceUrl}
                                                onChange={(e) => setSkillSourceUrl(e.target.value)}
                                                className="w-full rounded-md border border-slate-300 px-3 py-1.5 text-xs"
                                            />
                                            <div className="grid grid-cols-2 gap-2.5">
                                                <input
                                                    placeholder="Override Nama (opsional)"
                                                    value={skillName}
                                                    onChange={(e) => setSkillName(e.target.value)}
                                                    className="rounded-md border border-slate-300 px-3 py-1.5 text-xs"
                                                />
                                                <input
                                                    placeholder="Override Slug (opsional)"
                                                    value={skillSlug}
                                                    onChange={(e) => setSkillSlug(e.target.value)}
                                                    className="rounded-md border border-slate-300 px-3 py-1.5 text-xs"
                                                />
                                            </div>
                                            <input
                                                placeholder="Default Model (opsional)"
                                                value={skillModel}
                                                onChange={(e) => setSkillModel(e.target.value)}
                                                className="w-full rounded-md border border-slate-300 px-3 py-1.5 text-xs"
                                            />
                                        </>
                                    ) : (
                                        <>
                                            <div className="grid grid-cols-2 gap-2.5">
                                                <input
                                                    required
                                                    placeholder="Nama Skill (e.g. Rust Reviewer)"
                                                    value={skillName}
                                                    onChange={(e) => setSkillName(e.target.value)}
                                                    className="rounded-md border border-slate-300 px-3 py-1.5 text-xs"
                                                />
                                                <input
                                                    placeholder="Slug (e.g. rust-reviewer)"
                                                    value={skillSlug}
                                                    onChange={(e) => setSkillSlug(e.target.value)}
                                                    className="rounded-md border border-slate-300 px-3 py-1.5 text-xs"
                                                />
                                            </div>
                                            <input
                                                placeholder="Deskripsi singkat"
                                                value={skillDesc}
                                                onChange={(e) => setSkillDesc(e.target.value)}
                                                className="w-full rounded-md border border-slate-300 px-3 py-1.5 text-xs"
                                            />
                                            <input
                                                placeholder="Default Model (opsional)"
                                                value={skillModel}
                                                onChange={(e) => setSkillModel(e.target.value)}
                                                className="w-full rounded-md border border-slate-300 px-3 py-1.5 text-xs"
                                            />
                                            <textarea
                                                required
                                                rows={5}
                                                placeholder="Instruksi / System Prompt Skill..."
                                                value={skillInstructions}
                                                onChange={(e) => setSkillInstructions(e.target.value)}
                                                className="w-full rounded-md border border-slate-300 p-2 font-mono text-xs"
                                            />
                                        </>
                                    )}

                                    <button
                                        type="submit"
                                        className="w-full rounded-md bg-slate-900 px-3 py-2 text-xs font-semibold text-white hover:bg-slate-800"
                                    >
                                        {skillMode === 'url' ? 'Fetch & Install Skill' : 'Simpan Skill'}
                                    </button>
                                </form>
                            </section>
                        </div>
                    )}

                    {activeTab === 'logs' && (
                        <section className="rounded-xl border border-slate-200 bg-white p-5">
                            <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
                                <h2 className="text-base font-bold text-slate-900">Request Logs</h2>
                                <div className="flex flex-wrap items-center gap-2">
                                    <input
                                        placeholder="Cari provider, model, status..."
                                        value={logQuery}
                                        onChange={(e) => setLogQuery(e.target.value)}
                                        className="rounded-md border border-slate-300 px-3 py-1.5 text-xs"
                                    />
                                    <select
                                        value={logCacheFilter}
                                        onChange={(e) => setLogCacheFilter(e.target.value as 'all' | 'hit' | 'miss')}
                                        className="rounded-md border border-slate-300 bg-white px-3 py-1.5 text-xs"
                                    >
                                        <option value="all">Cache: Semua</option>
                                        <option value="hit">Cache: HIT</option>
                                        <option value="miss">Cache: MISS</option>
                                    </select>
                                </div>
                            </div>

                            <div className="overflow-x-auto">
                                <table className="w-full text-left text-xs">
                                    <thead>
                                        <tr className="border-b border-slate-200 text-slate-600">
                                            <th className="py-2 pr-3 font-semibold">Provider</th>
                                            <th className="py-2 pr-3 font-semibold">Model</th>
                                            <th className="py-2 pr-3 font-semibold">Tokens</th>
                                            <th className="py-2 pr-3 font-semibold">Latency</th>
                                            <th className="py-2 pr-3 font-semibold">Cache</th>
                                            <th className="py-2 pr-3 font-semibold">Status</th>
                                            <th className="py-2 font-semibold">Error</th>
                                        </tr>
                                    </thead>
                                    <tbody className="divide-y divide-slate-100">
                                        {filteredLogs.length === 0 ? (
                                            <tr>
                                                <td colSpan={7} className="py-6 text-center text-slate-500">
                                                    Tidak ada log yang cocok.
                                                </td>
                                            </tr>
                                        ) : (
                                            filteredLogs.map((log) => (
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
                                                    <td className="py-2 pr-3 font-semibold tabular-nums">
                                                        {log.status_code}
                                                    </td>
                                                    <td className="max-w-xs truncate py-2 text-red-700">
                                                        {log.error_message || '-'}
                                                    </td>
                                                </tr>
                                            ))
                                        )}
                                    </tbody>
                                </table>
                            </div>
                        </section>
                    )}
                </main>
            </div>

            {adminUsersOpen && (
                <div
                    className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/60 p-4"
                    role="dialog"
                    aria-modal="true"
                >
                    <div className="max-h-[85vh] w-full max-w-2xl overflow-y-auto rounded-2xl border border-slate-200 bg-white p-6 shadow-xl">
                        <div className="flex items-center justify-between gap-4">
                            <div>
                                <h2 className="text-base font-bold text-slate-950">
                                    Admin — Aktivasi Paket Hosted BYOK Pro (QRIS)
                                </h2>
                                <p className="mt-0.5 text-xs text-slate-600">
                                    Aktifkan paket 30 hari setelah memverifikasi bukti QRIS di WhatsApp 0813-9178-2567.
                                </p>
                            </div>
                            <button
                                type="button"
                                onClick={() => setAdminUsersOpen(false)}
                                className="cursor-pointer rounded-lg border border-slate-200 px-3 py-1 text-xs font-bold text-slate-700 hover:bg-slate-100"
                            >
                                Tutup
                            </button>
                        </div>

                        <div className="mt-4 overflow-x-auto">
                            <table className="w-full text-left text-xs">
                                <thead>
                                    <tr className="border-b border-slate-200 text-slate-600">
                                        <th className="py-2 pr-3 font-semibold">User</th>
                                        <th className="py-2 pr-3 font-semibold">Paket</th>
                                        <th className="py-2 text-right font-semibold">Aksi</th>
                                    </tr>
                                </thead>
                                <tbody>
                                    {adminUsers.length === 0 ? (
                                        <tr>
                                            <td colSpan={3} className="py-6 text-center text-slate-500">
                                                Belum ada pengguna terdaftar.
                                            </td>
                                        </tr>
                                    ) : (
                                        adminUsers.map((u) => (
                                            <tr key={u.id} className="border-b border-slate-100">
                                                <td className="py-2.5 pr-3">
                                                    <p className="font-bold text-slate-900">{u.name}</p>
                                                    <p className="text-[11px] text-slate-500">{u.email}</p>
                                                </td>
                                                <td className="py-2.5 pr-3">
                                                    <span
                                                        className={`rounded-full px-2 py-0.5 text-[11px] font-bold ${
                                                            u.plan === 'byok_pro'
                                                                ? 'bg-emerald-100 text-emerald-800'
                                                                : 'bg-slate-100 text-slate-700'
                                                        }`}
                                                    >
                                                        {u.plan}
                                                    </span>
                                                </td>
                                                <td className="py-2.5 text-right">
                                                    {u.plan === 'byok_pro' ? (
                                                        <button
                                                            type="button"
                                                            disabled={adminBusyId === u.id}
                                                            onClick={() => void updateUserPlan(u.id, 'free')}
                                                            className="cursor-pointer rounded-md border border-slate-300 px-2.5 py-1 text-[11px] font-bold text-slate-700 hover:bg-slate-50 disabled:opacity-50"
                                                        >
                                                            Set Free
                                                        </button>
                                                    ) : (
                                                        <button
                                                            type="button"
                                                            disabled={adminBusyId === u.id}
                                                            onClick={() => void updateUserPlan(u.id, 'byok_pro')}
                                                            className="cursor-pointer rounded-md bg-indigo-600 px-2.5 py-1 text-[11px] font-bold text-white hover:bg-indigo-700 disabled:opacity-50"
                                                        >
                                                            Aktifkan Pro (30 Hari)
                                                        </button>
                                                    )}
                                                </td>
                                            </tr>
                                        ))
                                    )}
                                </tbody>
                            </table>
                        </div>
                    </div>
                </div>
            )}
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
