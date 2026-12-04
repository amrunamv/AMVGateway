export interface Provider {
    id: number;
    name: string;
    slug: string;
    base_url: string;
    default_model: string;
    priority: number;
    is_active: boolean;
    auth_type?: string;
    auth_status?: string;
    oauth_client_id?: string | null;
    token_expires_at?: number | null;
}

export interface GatewayKey {
    id: number;
    name: string;
    key_prefix: string;
    daily_token_limit: number;
    tokens_used_today: number;
    rpm_limit?: number;
    allowed_providers?: string | null;
    allowed_models?: string | null;
    is_active: boolean;
}

export interface Plugin {
    id: number;
    name: string;
    slug: string;
    version: string;
    source: string;
    hook: string;
    description: string;
    config_json: string;
    is_active: boolean;
}

export interface Skill {
    id: number;
    name: string;
    slug: string;
    description: string;
    source_url: string | null;
    instructions: string;
    default_model: string | null;
    is_active: boolean;
}

export interface RequestLog {
    id: number;
    provider_slug: string;
    model: string;
    prompt_tokens: number;
    completion_tokens: number;
    total_tokens: number;
    cost_usd_micros?: number;
    latency_ms: number;
    status_code: number;
    cached: boolean;
    error_message: string | null;
}

export interface ActiveThinking {
    provider_slug: string;
    model: string;
    elapsed_ms: number;
}

export interface Stats {
    totalRequests: number;
    cacheHits: number;
    totalTokens: number;
    totalCostUsd?: number;
    activeProviders: number;
    activePlugins: number;
    activeSkills: number;
}

export type TabKey = 'overview' | 'providers' | 'keys' | 'plugins' | 'skills' | 'logs';

export function getCookie(name: string): string {
    const match = document.cookie.match(new RegExp(`(?:^|; )${name}=([^;]*)`));
    return match ? decodeURIComponent(match[1]) : '';
}

export const PROVIDER_PRESETS = [
    { name: 'Muse AI', slug: 'muse', baseUrl: 'https://api.meta.ai/v1', model: 'muse-spark-1.3' },
    { name: 'OpenAI', slug: 'openai', baseUrl: 'https://api.openai.com/v1', model: 'gpt-4o-mini' },
    {
        name: 'Google Gemini',
        slug: 'gemini',
        baseUrl: 'https://generativelanguage.googleapis.com/v1beta/openai',
        model: 'gemini-flash-latest',
    },
    {
        name: 'Anthropic Claude',
        slug: 'claude',
        baseUrl: 'https://api.anthropic.com/v1',
        model: 'claude-3-5-sonnet-latest',
    },
    { name: 'DeepSeek', slug: 'deepseek', baseUrl: 'https://api.deepseek.com/v1', model: 'deepseek-chat' },
    { name: 'Groq', slug: 'groq', baseUrl: 'https://api.groq.com/openai/v1', model: 'llama-3.3-70b-versatile' },
    { name: 'OpenRouter', slug: 'openrouter', baseUrl: 'https://openrouter.ai/api/v1', model: 'openai/gpt-4o-mini' },
    { name: 'Ollama Local', slug: 'ollama', baseUrl: 'http://127.0.0.1:11434/v1', model: 'llama3.2' },
    {
        name: 'Qwen',
        slug: 'qwen',
        baseUrl: 'https://dashscope-intl.aliyuncs.com/compatible-mode/v1',
        model: 'qwen-plus',
    },
    { name: 'Mistral AI', slug: 'mistral', baseUrl: 'https://api.mistral.ai/v1', model: 'mistral-small-latest' },
    { name: 'xAI Grok', slug: 'grok', baseUrl: 'https://api.x.ai/v1', model: 'grok-2-latest' },
    { name: 'Cohere', slug: 'cohere', baseUrl: 'https://api.cohere.ai/compatibility/v1', model: 'command-a-03-2025' },
    {
        name: 'Hugging Face',
        slug: 'huggingface',
        baseUrl: 'https://router.huggingface.co/v1',
        model: 'meta-llama/Llama-3.3-70B-Instruct',
    },
    { name: 'Perplexity', slug: 'perplexity', baseUrl: 'https://api.perplexity.ai', model: 'sonar' },
    {
        name: 'Together AI',
        slug: 'together',
        baseUrl: 'https://api.together.xyz/v1',
        model: 'meta-llama/Llama-3.3-70B-Instruct-Turbo',
    },
    {
        name: 'Fireworks AI',
        slug: 'fireworks',
        baseUrl: 'https://api.fireworks.ai/inference/v1',
        model: 'accounts/fireworks/models/llama-v3p3-70b-instruct',
    },
    { name: 'Cerebras', slug: 'cerebras', baseUrl: 'https://api.cerebras.ai/v1', model: 'llama-3.3-70b' },
    {
        name: 'NVIDIA NIM',
        slug: 'nvidia',
        baseUrl: 'https://integrate.api.nvidia.com/v1',
        model: 'meta/llama-3.3-70b-instruct',
    },
    { name: 'SambaNova', slug: 'sambanova', baseUrl: 'https://api.sambanova.ai/v1', model: 'Meta-Llama-3.3-70B-Instruct' },
    { name: 'Moonshot (Kimi)', slug: 'moonshot', baseUrl: 'https://api.moonshot.cn/v1', model: 'moonshot-v1-8k' },
    { name: 'Z.AI (GLM)', slug: 'zai', baseUrl: 'https://api.z.ai/api/paas/v4', model: 'glm-4.5' },
    { name: 'Zhipu BigModel', slug: 'zhipu', baseUrl: 'https://open.bigmodel.cn/api/paas/v4', model: 'glm-4-plus' },
    { name: 'MiniMax', slug: 'minimax', baseUrl: 'https://api.minimax.io/v1', model: 'MiniMax-Text-01' },
    { name: 'SiliconFlow', slug: 'siliconflow', baseUrl: 'https://api.siliconflow.cn/v1', model: 'Qwen/Qwen2.5-72B-Instruct' },
    {
        name: 'DeepInfra',
        slug: 'deepinfra',
        baseUrl: 'https://api.deepinfra.com/v1/openai',
        model: 'meta-llama/Llama-3.3-70B-Instruct',
    },
    { name: 'Novita AI', slug: 'novita', baseUrl: 'https://api.novita.ai/v3/openai', model: 'deepseek/deepseek_v3' },
    {
        name: 'Nebius AI Studio',
        slug: 'nebius',
        baseUrl: 'https://api.studio.nebius.com/v1',
        model: 'meta-llama/Llama-3.3-70B-Instruct',
    },
    { name: 'Hyperbolic', slug: 'hyperbolic', baseUrl: 'https://api.hyperbolic.xyz/v1', model: 'deepseek-ai/DeepSeek-V3' },
    { name: 'Chutes AI', slug: 'chutes', baseUrl: 'https://llm.chutes.ai/v1', model: 'deepseek-ai/DeepSeek-V3-0324' },
    {
        name: 'Featherless AI',
        slug: 'featherless',
        baseUrl: 'https://api.featherless.ai/v1',
        model: 'meta-llama/Llama-3.3-70B-Instruct',
    },
    {
        name: 'Kluster AI',
        slug: 'kluster',
        baseUrl: 'https://api.kluster.ai/v1',
        model: 'klusterai/Meta-Llama-3.3-70B-Instruct-Turbo',
    },
    { name: 'Lambda Inference', slug: 'lambda', baseUrl: 'https://api.lambdalabs.com/v1', model: 'llama3.3-70b-instruct-fp8' },
    { name: 'Lepton AI', slug: 'lepton', baseUrl: 'https://llama3-3-70b.lepton.run/api/v1', model: 'llama3.3-70b' },
    { name: 'AI21 Jamba', slug: 'ai21', baseUrl: 'https://api.ai21.com/studio/v1', model: 'jamba-large-1.6' },
    { name: 'Reka AI', slug: 'reka', baseUrl: 'https://api.reka.ai/v1', model: 'reka-flash' },
    { name: 'StepFun', slug: 'stepfun', baseUrl: 'https://api.stepfun.com/v1', model: 'step-2-16k' },
    { name: '01.AI (Yi)', slug: 'yi', baseUrl: 'https://api.lingyiwanwu.com/v1', model: 'yi-lightning' },
    { name: 'Baichuan AI', slug: 'baichuan', baseUrl: 'https://api.baichuan-ai.com/v1', model: 'Baichuan4' },
    {
        name: 'ByteDance Doubao',
        slug: 'doubao',
        baseUrl: 'https://ark.cn-beijing.volces.com/api/v3',
        model: 'doubao-1-5-pro-32k',
    },
    { name: 'GitHub Models', slug: 'github-models', baseUrl: 'https://models.inference.ai.azure.com', model: 'gpt-4o' },
    { name: 'LM Studio (Local)', slug: 'lmstudio', baseUrl: 'http://127.0.0.1:1234/v1', model: 'local-model' },
    { name: 'vLLM / TGI (Local)', slug: 'vllm', baseUrl: 'http://127.0.0.1:8000/v1', model: 'default' },
];

export const PLUGIN_CATALOG = [
    {
        name: 'System Guard',
        slug: 'system-guard',
        version: '1.0.0',
        source: 'catalog',
        hook: 'pre_request',
        description: 'Menyisipkan system prompt global ke setiap request chat completions yang masuk.',
        config_json: JSON.stringify({ system_prompt: 'Jawab dengan ringkas, akurat, dan profesional.' }, null, 2),
    },
    {
        name: 'PII Redactor',
        slug: 'pii-redactor',
        version: '1.0.0',
        source: 'catalog',
        hook: 'pre_request',
        description: 'Menyaring email dan nomor telepon sensitif sebelum diteruskan ke upstream provider.',
        config_json: JSON.stringify({ redact_email: true, redact_phone: true }, null, 2),
    },
    {
        name: 'Response Cache Policy',
        slug: 'response-cache',
        version: '1.0.0',
        source: 'catalog',
        hook: 'cache',
        description: 'Mengatur kebijakan TTL cache untuk request non-streaming agar hemat token.',
        config_json: JSON.stringify({ ttl_seconds: 300 }, null, 2),
    },
    {
        name: 'Webhook Alert',
        slug: 'webhook-alert',
        version: '1.0.0',
        source: 'catalog',
        hook: 'post_response',
        description: 'Mengirim notifikasi webhook saat terjadi error 5xx atau kuota token hampir habis.',
        config_json: JSON.stringify({ webhook_url: '', on_status: [500, 502, 503] }, null, 2),
    },
    {
        name: 'RTK Token Saver',
        slug: 'rtk-token-saver',
        version: '1.0.0',
        source: 'catalog',
        hook: 'pre_request',
        description: 'Mengompresi output panjang seperti git diff, tree, dan log CLI secara otomatis (hemat 20-40% token input).',
        config_json: JSON.stringify({ max_lines: 140, min_chars: 1800 }, null, 2),
    },
    {
        name: 'Model Router',
        slug: 'model-router',
        version: '1.0.0',
        source: 'catalog',
        hook: 'pre_request',
        description: 'Routing cerdas (priority / lowest_latency), alias model, dan Combo Chains multi-provider.',
        config_json: JSON.stringify(
            {
                strategy: 'priority',
                aliases: { fast: 'gpt-4o-mini' },
                combos: {
                    'combo:coding': ['claude:claude-3-5-sonnet-latest', 'openai:gpt-4o', 'deepseek:deepseek-chat'],
                },
            },
            null,
            2,
        ),
    },
];
