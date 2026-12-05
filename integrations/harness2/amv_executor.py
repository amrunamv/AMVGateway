"""Official AmvCliExecutor adapter for google-research/harness2."""

from __future__ import annotations

import json
import os
import subprocess
from dataclasses import dataclass, field
from typing import Any, Callable


@dataclass
class AmvExecutionResult:
    ok: bool
    content: str
    model: str
    provider: str
    trace: dict[str, Any] = field(default_factory=dict)
    events: list[dict[str, Any]] = field(default_factory=list)
    exit_code: int = 0
    stderr: str = ""


def sync_harness_to_workspace(workspace: str, components: dict[str, Any]) -> list[str]:
    """Map Harness2 components into AMV CLI workspace files."""
    written: list[str] = []
    amv_dir = os.path.join(workspace, ".amv")
    os.makedirs(amv_dir, exist_ok=True)

    rules_sections = []
    for key, title in (
        ("system_prompt", "System Prompt"),
        ("guardrails", "Guardrails"),
        ("tool_guidance", "Tool Guidance"),
        ("memory", "Memory"),
    ):
        val = str(components.get(key) or "").strip()
        if val:
            rules_sections.append(f"## {title}\n\n{val}")

    if rules_sections:
        agents_md = os.path.join(workspace, "AGENTS.md")
        with open(agents_md, "w", encoding="utf-8") as fh:
            fh.write("# Harness2 Managed Instructions\n\n" + "\n\n".join(rules_sections) + "\n")
        written.append(agents_md)

    skills = components.get("skills")
    if isinstance(skills, dict):
        skills_dir = os.path.join(amv_dir, "skills")
        for skill_name, skill_md in skills.items():
            sdir = os.path.join(skills_dir, str(skill_name))
            os.makedirs(sdir, exist_ok=True)
            sfile = os.path.join(sdir, "SKILL.md")
            with open(sfile, "w", encoding="utf-8") as fh:
                fh.write(str(skill_md))
            written.append(sfile)

    policy = components.get("policy")
    if isinstance(policy, dict):
        pfile = os.path.join(amv_dir, "policy.json")
        with open(pfile, "w", encoding="utf-8") as fh:
            json.dump(policy, fh, indent=2, ensure_ascii=False)
        written.append(pfile)

    return written


class AmvStdioClient:
    """Persistent JSON-RPC 2.0 client for `amv serve --stdio`."""

    def __init__(self, workspace: str, amv_bin: str = "amv", model: str = "auto", provider: str = ""):
        cmd = [amv_bin, "-C", workspace, "--auto", "serve", "--stdio"]
        if model and model != "auto":
            cmd.extend(["-m", model])
        if provider:
            cmd.extend(["-p", provider])
        self._proc = subprocess.Popen(
            cmd,
            stdin=subprocess.PIPE,
            stdout=subprocess.PIPE,
            stderr=subprocess.PIPE,
            text=True,
            bufsize=1,
        )
        self._next_id = 1
        self.request("initialize", {})

    def request(self, method: str, params: dict[str, Any] | None = None) -> dict[str, Any]:
        if self._proc.stdin is None or self._proc.stdout is None:
            raise RuntimeError("AMV stdio process is not open.")
        req_id = self._next_id
        self._next_id += 1
        payload = {"jsonrpc": "2.0", "id": req_id, "method": method, "params": params or {}}
        self._proc.stdin.write(json.dumps(payload, ensure_ascii=False) + "\n")
        self._proc.stdin.flush()
        while True:
            line = self._proc.stdout.readline()
            if not line:
                raise RuntimeError("AMV stdio server closed unexpectedly.")
            line = line.strip()
            if not line:
                continue
            return json.loads(line)

    def run_turn(
        self,
        prompt: str,
        max_turns: int | None = None,
        max_tokens: int | None = None,
        timeout_sec: float | None = None,
    ) -> AmvExecutionResult:
        args: dict[str, Any] = {"prompt": prompt}
        if max_turns is not None:
            args["max_turns"] = max_turns
        if max_tokens is not None:
            args["max_tokens"] = max_tokens
        if timeout_sec is not None:
            args["timeout_sec"] = timeout_sec
        resp = self.request("tools/call", {"name": "run_agent_turn", "arguments": args})
        text = resp.get("result", {}).get("content", [{}])[0].get("text", "{}")
        data = json.loads(text)
        return AmvExecutionResult(
            ok=bool(data.get("ok")),
            content=str(data.get("content") or ""),
            model=str(data.get("model") or "auto"),
            provider=str(data.get("provider") or "auto"),
            trace=data.get("trace") or {},
        )

    def close(self) -> None:
        try:
            self.request("shutdown", {})
        except Exception:
            pass
        if self._proc.poll() is None:
            self._proc.terminate()


class AmvCliExecutor:
    """Headless executor for Harness2 using `amv --json-events`."""

    def __init__(
        self,
        amv_bin: str = "amv",
        model: str = "auto",
        provider: str = "",
        max_turns: int = 25,
        max_tokens: int | None = None,
        timeout_sec: float = 300.0,
        allowed_tools: list[str] | None = None,
    ):
        self.amv_bin = amv_bin
        self.model = model
        self.provider = provider
        self.max_turns = max_turns
        self.max_tokens = max_tokens
        self.timeout_sec = timeout_sec
        self.allowed_tools = allowed_tools

    def run_task(
        self,
        workspace: str,
        prompt: str,
        harness_components: dict[str, Any] | None = None,
        on_event: Callable[[dict[str, Any]], None] | None = None,
    ) -> AmvExecutionResult:
        if harness_components:
            sync_harness_to_workspace(workspace, harness_components)

        cmd = [
            self.amv_bin,
            "-C", workspace,
            "--mode", "agent",
            "--auto",
            "--json-events",
            "--max-turns", str(self.max_turns),
            "--timeout", str(self.timeout_sec),
        ]
        if self.model and self.model != "auto":
            cmd.extend(["-m", self.model])
        if self.provider:
            cmd.extend(["-p", self.provider])
        if self.max_tokens is not None:
            cmd.extend(["--max-tokens", str(self.max_tokens)])
        if self.allowed_tools:
            cmd.extend(["--allowed-tools", ",".join(self.allowed_tools)])
        cmd.append(prompt)

        proc = subprocess.Popen(
            cmd,
            stdout=subprocess.PIPE,
            stderr=subprocess.PIPE,
            text=True,
            bufsize=1,
        )
        events: list[dict[str, Any]] = []
        done_payload: dict[str, Any] = {}
        assert proc.stdout is not None
        for raw in proc.stdout:
            line = raw.strip()
            if not line:
                continue
            try:
                ev = json.loads(line)
            except Exception:
                continue
            events.append(ev)
            if on_event is not None:
                on_event(ev)
            if ev.get("event") in ("done", "error"):
                done_payload = ev
        stderr_txt = proc.stderr.read() if proc.stderr else ""
        rc = proc.wait(timeout=max(5.0, self.timeout_sec + 10.0))
        return AmvExecutionResult(
            ok=bool(done_payload.get("ok", rc == 0)),
            content=str(done_payload.get("content") or done_payload.get("error") or ""),
            model=str(done_payload.get("model") or self.model),
            provider=str(done_payload.get("provider") or self.provider or "auto"),
            trace=done_payload.get("trace") or {},
            events=events,
            exit_code=rc,
            stderr=stderr_txt,
        )
