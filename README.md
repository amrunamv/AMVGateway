# AMVGateway

**Unified Open-Source AI Gateway built with Laravel for Rust.**  
One OpenAI-compatible endpoint (`/api/v1/chat/completions`) for **OpenAI (ChatGPT), Google Gemini, Anthropic Claude, DeepSeek, Groq, Ollama, Mistral, Grok, Qwen, Muse AI**, and any OpenAI-compatible upstream.

- **Website & Docs:** [https://ai.amvsd.id](https://ai.amvsd.id)
- **Repository:** [https://github.com/amrunamv/AMVGateway.git](https://github.com/amrunamv/AMVGateway.git)
- **Developer:** **Amrun Khakim** ([https://amvsd.id](https://amvsd.id))
- **License:** MIT

---

## Why AMVGateway?

| Feature | Description |
| :--- | :--- |
| **Unified OpenAI-Compatible API** | Drop-in replacement for `/v1/chat/completions`. Works with `curl`, OpenAI Python/Node SDK, LangChain, Cursor, or custom apps. |
| **Auto-Fallback & Priority Routing** | Automatically fails over to the next active provider by priority on `429`, `5xx`, or connection errors. |
| **Native SSE Streaming** | Powered by Tokio & Axum (`EventStream`) for low-memory, high-concurrency token streaming. |
| **Response Caching** | Built-in Laravel cache layer (`x-amv-cache: HIT / MISS`) reduces redundant LLM costs and latency. |
| **Gateway API Keys & Token Quotas** | Issue SHA-256 hashed `amv_...` client keys with per-key daily token limits. |
| **Async Queue Request Logging** | Dispatches `LogGatewayRequest` jobs to record tokens, latency, status, and cache hits without blocking responses. |
| **Built-in Web Console & Docs** | Interactive Inertia + React + Tailwind dashboard at `/console` and documentation portal at `/docs`. |

---

## Supported Providers

AMVGateway bundles official SVG icons in `public/images/providers/` and routes to any OpenAI-compatible endpoint:

- **OpenAI (ChatGPT)** — `https://api.openai.com/v1`
- **Google Gemini** — `https://generativelanguage.googleapis.com/v1beta/openai`
- **Anthropic Claude** — `https://api.anthropic.com/v1`
- **DeepSeek** — `https://api.deepseek.com/v1`
- **Groq** — `https://api.groq.com/openai/v1`
- **Ollama (Local)** — `http://127.0.0.1:11434/v1`
- **Mistral AI** — `https://api.mistral.ai/v1`
- **xAI Grok** — `https://api.x.ai/v1`
- **Qwen (Alibaba)** — `https://dashscope-intl.aliyuncs.com/compatible-mode/v1`
- **Muse AI** — Custom / compatible upstream URL
- **OpenRouter / Perplexity / Cohere / HuggingFace**

---

## Quick Install

### Option 1: One-Line Installer (`ai.amvsd.id`)

```bash
curl -fsSL https://ai.amvsd.id/install.sh | sh
```

### Option 2: Manual Install from GitHub

#### Prerequisites
- **Rust** (`1.99+`) via [rustup.rs](https://rustup.rs)
- **Node.js** (`22+`) & **npm**
- **Laravel CLI** (`curl -fsSL https://laravel.com/install.sh | sh`)

#### Setup

```bash
git clone https://github.com/amrunamv/AMVGateway.git
cd AMVGateway

cp .env.example .env
npm install
npm run build

# Run SQLite migrations
laravel migrate

# Start development server (Rust server + Queue worker + Vite)
npm run dev
```

Visit:
- **Landing & Quickstart:** `http://localhost:8000/` (Production: `https://ai.amvsd.id/`)
- **Documentation:** `http://localhost:8000/docs` (Production: `https://ai.amvsd.id/docs`)
- **Gateway Console:** `http://localhost:8000/console` (Production: `https://ai.amvsd.id/console`)

---

## API Usage

### 1. Chat Completions (`POST /api/v1/chat/completions`)

```bash
curl -X POST https://ai.amvsd.id/api/v1/chat/completions \
  -H "Authorization: Bearer amv_your_gateway_key" \
  -H "Content-Type: application/json" \
  -d '{
    "model": "gpt-4o-mini",
    "messages": [
      { "role": "user", "content": "Explain Rust ownership in 2 sentences." }
    ],
    "stream": false
  }'
```

Force a specific provider by adding `"provider": "gemini"` (matches the provider `slug`), or omit it to use priority-based auto-fallback.

### 2. Python OpenAI SDK

```python
from openai import OpenAI

client = OpenAI(
    base_url="https://ai.amvsd.id/api/v1",
    api_key="amv_your_gateway_key",
)

response = client.chat.completions.create(
    model="gpt-4o-mini",
    messages=[{"role": "user", "content": "Hello AMVGateway!"}],
)
print(response.choices[0].message.content)
```

### 3. Node.js / TypeScript OpenAI SDK

```ts
import OpenAI from "openai";

const client = new OpenAI({
  baseURL: "https://ai.amvsd.id/api/v1",
  apiKey: "amv_your_gateway_key",
});

const completion = await client.chat.completions.create({
  model: "gemini-2.5-flash",
  messages: [{ role: "user", content: "Hello from Node.js!" }],
});
console.log(completion.choices[0].message.content);
```

---

## Management REST API

| Method | Endpoint | Description |
| :--- | :--- | :--- |
| `GET` | `/api/providers` | List configured upstream providers |
| `POST` | `/api/providers` | Add a new upstream provider |
| `PATCH` | `/api/providers/{id}` | Enable/disable a provider |
| `DELETE` | `/api/providers/{id}` | Remove a provider |
| `GET` | `/api/keys` | List issued gateway keys |
| `POST` | `/api/keys` | Generate a new `amv_...` gateway key |
| `DELETE` | `/api/keys/{id}` | Revoke a gateway key |

---

## Testing & Quality Checks

```bash
cargo clippy --all-targets -- -D warnings
cargo test
npm run types:check
npm run build
```

---

## Developer

Created and maintained by **Amrun Khakim** — [https://amvsd.id](https://amvsd.id)  
Source code: [https://github.com/amrunamv/AMVGateway.git](https://github.com/amrunamv/AMVGateway.git)
