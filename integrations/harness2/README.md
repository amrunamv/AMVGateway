# AMV CLI Executor for Google Research Harness²

Adapter resmi untuk menghubungkan **`google-research/harness2`** dengan **AMV CLI** (`amv`) dan **AMVGateway**.

## 1. Mode Headless (`AmvCliExecutor`)
Menjalankan `amv --mode agent --auto --json-events` dengan guardrail `--max-turns`, `--max-tokens`, `--timeout`, dan `--allowed-tools`, serta memetakan komponen harness (`system_prompt`, `guardrails`, `tool_guidance`, `skills`, `policy`) ke `AGENTS.md`, `.amv/skills/`, dan `.amv/policy.json`.

```python
from amv_executor import AmvCliExecutor

executor = AmvCliExecutor(
    model="gemini-2.5-flash",
    provider="gemini",
    max_turns=20,
    max_tokens=40000,
    timeout_sec=180,
)
result = executor.run_task(
    workspace="/path/to/repo",
    prompt="Perbaiki unit test yang gagal dan verifikasi dengan pytest.",
    harness_components={
        "system_prompt": "Utamakan read_file sebelum edit_file.",
        "guardrails": "Jangan ubah file konfigurasi produksi.",
    },
)
print(result.ok, result.trace.get("stopped_reason"), result.trace.get("files_modified"))
```

## 2. Mode Persisten (`AmvStdioClient`)
Menggunakan `amv serve --stdio` (JSON-RPC 2.0) untuk menghindari *cold-start* saat menjalankan banyak *probe* Harness² secara berurutan.
