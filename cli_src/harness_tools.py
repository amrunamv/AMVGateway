"""Modular harness policy, scoring, and workspace sync helpers for AMV CLI."""

from __future__ import annotations

import json
import os
import urllib.parse


def load_workspace_policy(root: str) -> dict:
    p = os.path.join(root, ".amv", "policy.json")
    if not os.path.isfile(p):
        return {}
    try:
        with open(p, "r", encoding="utf-8") as fh:
            data = json.load(fh)
        return data if isinstance(data, dict) else {}
    except Exception:
        return {}


def check_policy_guard(name: str, args: dict, root: str, cli_allowed_tools: list[str] | None = None) -> str | None:
    policy = load_workspace_policy(root)
    cli_allowed = set(cli_allowed_tools) if cli_allowed_tools else None
    file_allowed = set(policy.get("allowed_tools") or []) if policy.get("allowed_tools") else None
    if cli_allowed is not None and name not in cli_allowed:
        return f"Ditolak oleh --allowed-tools: tool '{name}' tidak diizinkan."
    if file_allowed is not None and name not in file_allowed:
        return f"Ditolak oleh .amv/policy.json (allowed_tools): tool '{name}' tidak diizinkan."
    blocked = set(policy.get("blocked_tools") or [])
    if name in blocked:
        return f"Ditolak oleh .amv/policy.json (blocked_tools): tool '{name}' diblokir."
    if name == "run_command" and policy.get("allowed_commands"):
        cmd = str(args.get("command") or "").strip()
        prefixes = [str(p).strip() for p in policy.get("allowed_commands", []) if str(p).strip()]
        if prefixes and not any(cmd == p or cmd.startswith(p + " ") for p in prefixes):
            return f"Ditolak oleh .amv/policy.json (allowed_commands): perintah '{cmd[:60]}' tidak masuk daftar izin."
    if name == "fetch_url" and policy.get("allowed_domains"):
        raw_url = str(args.get("url") or "").strip()
        host = (urllib.parse.urlparse(raw_url).hostname or "").lower()
        allowed_doms = [str(d).strip().lower() for d in policy.get("allowed_domains", []) if str(d).strip()]
        if allowed_doms and not any(host == d or host.endswith("." + d) for d in allowed_doms):
            return f"Ditolak oleh .amv/policy.json (allowed_domains): domain '{host}' tidak diizinkan."
    return None


def score_eval_report(report: dict) -> tuple:
    tr = report.get("trace") or {}
    return (
        1 if report.get("ok") else 0,
        -int(tr.get("turns", 9999)),
        -int(tr.get("tokens", 9999999)),
        -int(tr.get("duration_ms", 9999999)),
    )
