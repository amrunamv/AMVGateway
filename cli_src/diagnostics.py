"""Modular diagnostics, subproject detection, globbing, and edit validation helpers."""

from __future__ import annotations

import fnmatch
import os
import re


def detect_subproject_root(target: str, workspace_root: str) -> str:
    ws_abs = os.path.abspath(workspace_root)
    cur = os.path.abspath(target if os.path.isdir(target) else os.path.dirname(target))
    markers = ("tsconfig.json", "package.json", "Cargo.toml", "pubspec.yaml", "go.mod", "pyproject.toml")
    while True:
        if any(os.path.isfile(os.path.join(cur, m)) for m in markers):
            return cur
        if cur == ws_abs or len(cur) < len(ws_abs):
            break
        parent = os.path.dirname(cur)
        if parent == cur:
            break
        cur = parent
    return ws_abs


def glob_match(rel_path: str, pattern: str) -> bool:
    norm_path = rel_path.replace(os.sep, "/").lstrip("./")
    norm_pat = pattern.replace("\\", "/").strip().lstrip("./")
    if not norm_pat:
        return True
    if "/" not in norm_pat and "**" not in norm_pat:
        return fnmatch.fnmatch(os.path.basename(norm_path), norm_pat)
    esc = ""
    i = 0
    while i < len(norm_pat):
        if norm_pat[i : i + 3] == "**/":
            esc += "(?:.+/)?"
            i += 3
        elif norm_pat[i : i + 2] == "**":
            esc += ".*"
            i += 2
        elif norm_pat[i] == "*":
            esc += "[^/]*"
            i += 1
        elif norm_pat[i] == "?":
            esc += "[^/]"
            i += 1
        else:
            esc += re.escape(norm_pat[i])
            i += 1
    if re.compile(f"^{esc}$").match(norm_path):
        return True
    if not norm_pat.startswith("**/") and re.compile(f"^(?:.+/)?{esc}$").match(norm_path):
        return True
    return False
