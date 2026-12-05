"""JSON-RPC 2.0 / MCP stdio framing helpers for AMV CLI."""

from __future__ import annotations

import json


def read_rpc_message(inp) -> tuple[dict | None, bool, bool]:
    """Read one JSONL or Content-Length framed message. Returns (req_or_none, lsp_framed, eof)."""
    while True:
        raw_line = inp.readline()
        if not raw_line:
            return None, False, True
        line = raw_line.strip()
        if not line:
            continue
        lsp_framed = False
        if line.lower().startswith("content-length:"):
            lsp_framed = True
            clen = int(line.split(":", 1)[1].strip())
            while True:
                hdr = inp.readline()
                if not hdr or hdr.strip() == "":
                    break
            payload_str = inp.read(clen)
            if not payload_str:
                return None, True, True
            line = payload_str.strip()
        return json.loads(line), lsp_framed, False
