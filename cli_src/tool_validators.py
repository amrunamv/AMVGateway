"""Code edit and multi_edit validation helpers for AMV CLI."""

from __future__ import annotations

import os
import re


def validate_multi_edit_args(args: dict) -> str | None:
    raw_path = str(args.get("path") or "").strip()
    edits = args.get("edits")
    if (
        not raw_path
        or not isinstance(edits, list)
        or not edits
        or not all(isinstance(e, dict) and isinstance(e.get("target"), str) and e.get("target") and isinstance(e.get("replacement"), str) for e in edits)
    ):
        return 'Error: Format multi_edit tidak valid. Kirim JSON: {"path": "path/file", "edits": [{"target": "...", "replacement": "..."}]}'
    return None


def validate_code_edit(
    fp: str,
    old_text: str,
    new_text: str,
    target: str | None = None,
    replacement: str | None = None,
) -> str | None:
    if target is not None and replacement is not None:
        t_strip = target.strip()
        if "\n" not in t_strip and len(replacement.splitlines()) > 5 and t_strip.endswith(("(", "{", "=>")):
            return (
                "Ditolak edit_file: 'target' hanya 1 baris pembuka blok sementara 'replacement' multi-baris. "
                "Sertakan seluruh blok fungsi/kode yang diganti agar tidak meninggalkan duplikasi."
            )
        if "\n" not in t_strip and t_strip.endswith("(") and ")" in replacement and ")" not in t_strip:
            return (
                "Ditolak edit_file: 'target' berakhir dengan '(' (pembuka parameter) sementara 'replacement' mengandung ')'. "
                "Sertakan seluruh daftar parameter sampai ')' agar tidak meninggalkan parameter ganda."
            )
    ext = os.path.splitext(fp)[1].lower()
    if ext in (".ts", ".tsx", ".mts", ".mjs"):
        uses_esm = bool(re.search(r"^\s*import\s+.+\s+from\s+['\"]", new_text, re.M))
        added_require = bool(re.search(r"\brequire\s*\(", new_text)) and not bool(re.search(r"\brequire\s*\(", old_text))
        if uses_esm and added_require:
            return (
                "Ditolak: File ini adalah modul ESM TypeScript (memakai import ... from). "
                "Dilarang menyisipkan require(...); gunakan ESM import."
            )
    return None
