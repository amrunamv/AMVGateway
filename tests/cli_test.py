import importlib.machinery
import importlib.util
import io
import json
import os
import subprocess
import sys
import tempfile
import unittest
from unittest import mock

CLI_PATH = os.path.abspath(os.path.join(os.path.dirname(__file__), "..", "public", "amv"))


def load_cli_module():
    loader = importlib.machinery.SourceFileLoader("amv_cli", CLI_PATH)
    spec = importlib.util.spec_from_loader("amv_cli", loader)
    mod = importlib.util.module_from_spec(spec)
    loader.exec_module(mod)
    return mod


class FakeHTTPResponse:
    def __init__(self, body: str, content_type: str = "application/json"):
        self._body = body.encode("utf-8")
        self.headers = {"Content-Type": content_type}

    def read(self):
        return self._body

    def __enter__(self):
        return self

    def __exit__(self, exc_type, exc, tb):
        return False


class AmvCliTests(unittest.TestCase):
    @classmethod
    def setUpClass(cls):
        cls.cli = load_cli_module()

    def test_normalize_base_url(self):
        self.assertEqual(self.cli.normalize_base_url(""), "https://ai.amvsd.id/api/v1")
        self.assertEqual(self.cli.normalize_base_url("ai.amvsd.id/api/v1/"), "https://ai.amvsd.id/api/v1")
        self.assertEqual(self.cli.normalize_base_url("https://ai.amvsd.id/api/v1/"), "https://ai.amvsd.id/api/v1")

    def test_safe_workspace_path_blocks_traversal(self):
        with tempfile.TemporaryDirectory() as tmp:
            old_dir = self.cli.ACTIVE_DIR
            self.cli.ACTIVE_DIR = tmp
            try:
                inside = self.cli.safe_workspace_path("src/main.rs")
                self.assertTrue(inside.startswith(os.path.realpath(tmp)))
                with self.assertRaises(ValueError):
                    self.cli.safe_workspace_path("../../etc/passwd")
            finally:
                self.cli.ACTIVE_DIR = old_dir

    def test_validate_public_http_url_blocks_private_and_non_http(self):
        self.assertIsNotNone(self.cli._validate_public_http_url("file:///etc/passwd"))
        self.assertIsNotNone(self.cli._validate_public_http_url("http://127.0.0.1:8080/test"))
        self.assertIsNotNone(self.cli._validate_public_http_url("http://169.254.169.254/latest"))

    def test_mcp_http_request_json_and_sse(self):
        json_resp = FakeHTTPResponse(json.dumps({"jsonrpc": "2.0", "id": 1, "result": {"tools": [{"name": "ping"}]}}))
        with mock.patch("urllib.request.urlopen", return_value=json_resp):
            res = self.cli._mcp_request({"url": "http://localhost:9000/mcp"}, "tools/list", {})
            self.assertEqual(res["tools"][0]["name"], "ping")

        sse_body = 'event: message\ndata: {"jsonrpc":"2.0","id":1,"result":{"tools":[{"name":"sse_tool"}]}}\n\n'
        sse_resp = FakeHTTPResponse(sse_body, content_type="text/event-stream")
        with mock.patch("urllib.request.urlopen", return_value=sse_resp):
            res = self.cli._mcp_request({"url": "http://localhost:9000/sse", "transport": "sse"}, "tools/list", {})
            self.assertEqual(res["tools"][0]["name"], "sse_tool")

    def test_fetch_gateway_json_uses_bearer_token(self):
        old_key = self.cli.API_KEY
        self.cli.API_KEY = "amv_test_123"
        try:
            resp = FakeHTTPResponse(json.dumps({"remaining_tokens": 4200}))
            with mock.patch("urllib.request.urlopen", return_value=resp) as m_open:
                data = self.cli.fetch_gateway_json("usage")
                self.assertEqual(data["remaining_tokens"], 4200)
                req_obj = m_open.call_args[0][0]
                self.assertEqual(req_obj.headers.get("Authorization"), "Bearer amv_test_123")
        finally:
            self.cli.API_KEY = old_key

    def test_cli_version_flag(self):
        proc = subprocess.run(
            [sys.executable, CLI_PATH, "--version"],
            capture_output=True,
            text=True,
            timeout=10,
        )
        self.assertEqual(proc.returncode, 0)
        self.assertIn("2.7.0", proc.stdout)


if __name__ == "__main__":
    unittest.main()
