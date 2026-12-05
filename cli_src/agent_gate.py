"""Quality gate and auto-recovery helpers for AMV CLI agent turns."""

from __future__ import annotations


def is_failed_command_output(result_str: str) -> bool:
    s = (result_str or "").strip()
    if not s.startswith("exit="):
        return False
    return not (s == "exit=0" or s.startswith("exit=0\n"))


def resolve_mode_model(model: str, mode: str, cfg: dict) -> str:
    if model != "auto":
        return model
    if mode in ("agent", "plan") and cfg.get("agent_model"):
        return str(cfg["agent_model"])
    if mode == "chat" and cfg.get("chat_model"):
        return str(cfg["chat_model"])
    return model
