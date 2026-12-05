"""File-level and Git-backed checkpoint utilities for AMV CLI."""

from __future__ import annotations

import json
import os
import shutil
import subprocess
import time
import uuid


SKIP_SNAPSHOT_DIRS = {".git", "node_modules", "target", "__pycache__", ".venv", "dist", "build", ".amv", ".dart_tool"}


def create_file_snapshot_checkpoint(root: str, cdir: str, label: str = "") -> dict:
    os.makedirs(cdir, exist_ok=True)
    cid = f"cp-{int(time.time())}-{uuid.uuid4().hex[:6]}"
    snap_dir = os.path.join(cdir, cid, "files")
    os.makedirs(snap_dir, exist_ok=True)
    saved_files: list[str] = []
    for cur, dirs, files in os.walk(root):
        dirs[:] = sorted(d for d in dirs if d not in SKIP_SNAPSHOT_DIRS)
        for fn in sorted(files):
            fp = os.path.join(cur, fn)
            try:
                if os.path.getsize(fp) > 512 * 1024:
                    continue
                rel = os.path.relpath(fp, root)
                dst = os.path.join(snap_dir, rel)
                os.makedirs(os.path.dirname(dst), exist_ok=True)
                shutil.copy2(fp, dst)
                saved_files.append(rel)
                if len(saved_files) >= 500:
                    break
            except Exception:
                pass
        if len(saved_files) >= 500:
            break
    meta = {
        "id": cid,
        "kind": "file_snapshot",
        "label": label or "file snapshot checkpoint",
        "created_at": time.strftime("%Y-%m-%d %H:%M:%S"),
        "file_count": len(saved_files),
        "files": saved_files,
    }
    with open(os.path.join(cdir, f"{cid}.json"), "w", encoding="utf-8") as fh:
        json.dump(meta, fh, ensure_ascii=False, indent=2)
    return meta
