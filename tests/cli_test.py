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
        self.assertIn("3.1.0", proc.stdout)

    def test_dangerous_command_guard(self):
        self.assertIsNotNone(self.cli._is_dangerous_command("rm -rf /"))
        self.assertIsNotNone(self.cli._is_dangerous_command("sudo mkfs.ext4 /dev/sda1"))
        self.assertIsNone(self.cli._is_dangerous_command("cargo test --release"))

    def test_find_files_and_undo_turn_snapshot(self):
        with tempfile.TemporaryDirectory() as tmp:
            old_dir = self.cli.ACTIVE_DIR
            self.cli.ACTIVE_DIR = tmp
            try:
                os.makedirs(os.path.join(tmp, "src"), exist_ok=True)
                with open(os.path.join(tmp, "src", "app.rs"), "w", encoding="utf-8") as fh:
                    fh.write("fn main() {}\n")
                out, _ = self.cli.execute_tool("find_files", {"pattern": "*.rs"}, "agent", True)
                self.assertIn("app.rs", out)
                self.cli.CURRENT_TURN_ID = 42
                self.cli.UNDO_STACK.clear()
                self.cli.push_undo_snapshot({"path": "a.txt", "existed": False, "content": ""})
                self.assertEqual(self.cli.UNDO_STACK[-1]["turn_id"], 42)
            finally:
                self.cli.ACTIVE_DIR = old_dir

    def test_background_jobs_lifecycle(self):
        with tempfile.TemporaryDirectory() as tmp:
            old_dir = self.cli.ACTIVE_DIR
            self.cli.ACTIVE_DIR = tmp
            try:
                out, _ = self.cli.execute_tool(
                    "run_command",
                    {"command": "python3 -c 'import time; print(\"bg-ok\", flush=True); time.sleep(0.2)'", "background": True},
                    "agent",
                    True,
                )
                self.assertIn("job-", out)
                job_id = out.split("id=")[1].split()[0]
                import time
                time.sleep(0.4)
                status_out, _ = self.cli.execute_tool("manage_jobs", {"action": "status", "job_id": job_id}, "agent", True)
                self.assertIn("bg-ok", status_out)
                kill_out, _ = self.cli.execute_tool("manage_jobs", {"action": "kill", "job_id": job_id}, "agent", True)
                self.assertIn(job_id, kill_out)
            finally:
                self.cli.ACTIVE_DIR = old_dir

    def test_expand_at_mentions_and_generate_amv_md(self):
        with tempfile.TemporaryDirectory() as tmp:
            old_dir = self.cli.ACTIVE_DIR
            self.cli.ACTIVE_DIR = tmp
            try:
                with open(os.path.join(tmp, "Cargo.toml"), "w", encoding="utf-8") as fh:
                    fh.write('[package]\nname = "demo"\n')
                expanded = self.cli.expand_at_mentions("cek @Cargo.toml dan email user@example.com", tmp)
                self.assertIn('<attached_file path="Cargo.toml">', expanded)
                self.assertIn('name = "demo"', expanded)
                self.assertNotIn("user@example.com", expanded.split("<attached_file")[1])

                md = self.cli.generate_amv_md(tmp)
                self.assertIn("Rust", md)
                self.assertIn("cargo test", md)
            finally:
                self.cli.ACTIVE_DIR = old_dir

    def test_delegate_task_depth_guard(self):
        old_depth = self.cli._SUBAGENT_DEPTH
        self.cli._SUBAGENT_DEPTH = 2
        try:
            out, _ = self.cli.execute_tool("delegate_task", {"prompt": "check"}, "agent", True)
            self.assertIn("maksimal 2", out)
        finally:
            self.cli._SUBAGENT_DEPTH = old_depth

    def test_git_checkpoint_and_restore(self):
        with tempfile.TemporaryDirectory() as tmp:
            subprocess.run(["git", "init"], cwd=tmp, check=True, capture_output=True)
            subprocess.run(["git", "config", "user.email", "test@example.com"], cwd=tmp, check=True)
            subprocess.run(["git", "config", "user.name", "Test"], cwd=tmp, check=True)
            fpath = os.path.join(tmp, "note.txt")
            with open(fpath, "w", encoding="utf-8") as fh:
                fh.write("v1\n")
            subprocess.run(["git", "add", "note.txt"], cwd=tmp, check=True)
            subprocess.run(["git", "commit", "-m", "init"], cwd=tmp, check=True, capture_output=True)

            with open(fpath, "w", encoding="utf-8") as fh:
                fh.write("v2-dirty\n")
            cp = self.cli.create_checkpoint(tmp, "before-edit")
            cps = self.cli.list_checkpoints(tmp)
            self.assertEqual(cps[0]["id"], cp["id"])

            with open(fpath, "w", encoding="utf-8") as fh:
                fh.write("v3-broken\n")
            self.cli.restore_checkpoint(tmp, cp["id"])
            with open(fpath, "r", encoding="utf-8") as fh:
                self.assertEqual(fh.read(), "v2-dirty\n")

    def test_permissions_rules_and_multimodal_and_diagnostics(self):
        with tempfile.TemporaryDirectory() as tmp:
            old_dir = self.cli.ACTIVE_DIR
            self.cli.ACTIVE_DIR = tmp
            try:
                self.cli.save_permissions(tmp, {"allow": ["echo *"], "ask": ["git push *"], "deny": ["rm -rf *"]})
                self.assertEqual(self.cli.check_permission_rule("run_command", {"command": "echo hi"}, tmp), "allow")
                self.assertEqual(self.cli.check_permission_rule("run_command", {"command": "git push origin"}, tmp), "ask")
                self.assertEqual(self.cli.check_permission_rule("run_command", {"command": "rm -rf foo"}, tmp), "deny")

                img_path = os.path.join(tmp, "shot.png")
                with open(img_path, "wb") as fh:
                    fh.write(b"\x89PNG\r\n\x1a\n")
                mm = self.cli.expand_at_mentions("cek @shot.png", tmp)
                self.assertIsInstance(mm, list)
                self.assertEqual(mm[1]["type"], "image_url")
                self.assertTrue(mm[1]["image_url"]["url"].startswith("data:image/png;base64,"))

                bad_py = os.path.join(tmp, "bad.py")
                with open(bad_py, "w", encoding="utf-8") as fh:
                    fh.write("def broken(:\n    pass\n")
                diag = self.cli.run_diagnostics("bad.py", tmp, fast_only=True)
                self.assertIn("Diagnostics error", diag)

                hl = self.cli.highlight_code_line('def hello(): return "world"')
                self.assertIn("hello", hl)
            finally:
                self.cli.ACTIVE_DIR = old_dir

    def test_lsp_manager_framing_and_status(self):
        encoded = self.cli.LSPManager.encode_msg({"jsonrpc": "2.0", "id": 1, "method": "initialize"})
        self.assertTrue(encoded.startswith(b"Content-Length: "))
        self.assertIn(b"\r\n\r\n", encoded)
        self.assertIsInstance(self.cli.LSP_MANAGER.status(), list)
        self.assertTrue(callable(self.cli.run_tui_mode))
        clipped = self.cli._tui_clip_ansi("\033[36mHelloWorld\033[0m", 5)
        self.assertIn("Hello", clipped)
        self.assertNotIn("World", clipped)
        friendly = self.cli._format_friendly_error(RuntimeError('HTTP 429: {"error":{"message":"Quota exceeded"}}'))
        self.assertIn("429", friendly)
        self.assertNotIn("{", friendly)

    def test_trace_symbol_graph_and_repo_map_and_plan(self):
        with tempfile.TemporaryDirectory() as tmp:
            old_dir = self.cli.ACTIVE_DIR
            self.cli.ACTIVE_DIR = tmp
            try:
                os.makedirs(os.path.join(tmp, "src"), exist_ok=True)
                with open(os.path.join(tmp, "src", "lib.rs"), "w", encoding="utf-8") as fh:
                    fh.write("pub fn helper_fn() -> i32 { 1 }\nfn caller() { let _ = helper_fn(); }\n")
                out, _ = self.cli.execute_tool("trace_symbol", {"symbol": "helper_fn"}, "plan", True)
                self.assertIn("Definitions:", out)
                self.assertIn("References / Callers:", out)
                rmap = self.cli.build_repo_map(tmp)
                self.assertIn("helper_fn", rmap)
                pout, _ = self.cli.execute_tool(
                    "update_plan",
                    {"steps": [{"title": "Step 1", "status": "done"}]},
                    "agent",
                    True,
                )
                self.assertIn("1 langkah", pout)
            finally:
                self.cli.ACTIVE_DIR = old_dir

    def test_rtk_token_saver_compresses_diff_and_logs(self):
        diff_lines = ["diff --git a/app.py b/app.py", "@@ -1,200 +1,200 @@"]
        diff_lines.extend([f" context line {i}" for i in range(180)])
        diff_lines.append("+important added line")
        compressed = self.cli.compress_tool_output_rtk("\n".join(diff_lines), max_lines=40)
        self.assertIn("+important added line", compressed)
        self.assertLess(len(compressed), len("\n".join(diff_lines)))

    def test_parallel_delegate_depth_guard(self):
        old_depth = self.cli._SUBAGENT_DEPTH
        self.cli._SUBAGENT_DEPTH = 2
        try:
            out, _ = self.cli.execute_tool("delegate_parallel", {"tasks": [{"prompt": "scan"}]}, "plan", True)
            self.assertIn("kedalaman", out)
        finally:
            self.cli._SUBAGENT_DEPTH = old_depth

    def test_auto_compact_and_plan_steps_persistence(self):
        hist = [{"role": "user", "content": f"task {i} " + ("x" * 20)} for i in range(15)]
        changed = self.cli.auto_compact_history(hist, max_chars=200)
        self.assertTrue(changed)
        self.assertEqual(len(hist), 9)
        self.assertIn("Auto-Compact", hist[2]["content"])
        self.cli.execute_tool("update_plan", {"steps": [{"title": "Build", "status": "done"}]}, "agent", True)
        self.assertTrue(len(self.cli.PLAN_STEPS) >= 1)
        self.assertEqual(self.cli.PLAN_STEPS[0]["title"], "Build")

    def test_diagnostics_json_and_python_files(self):
        with tempfile.TemporaryDirectory() as tmp:
            old_dir = self.cli.ACTIVE_DIR
            self.cli.ACTIVE_DIR = tmp
            try:
                with open(os.path.join(tmp, "bad.json"), "w", encoding="utf-8") as fh:
                    fh.write("{invalid")
                out_json = self.cli.run_diagnostics("bad.json", tmp, fast_only=False)
                self.assertIn("Diagnostics error", out_json)

                with open(os.path.join(tmp, "good.py"), "w", encoding="utf-8") as fh:
                    fh.write("x = 1 + 2\n")
                out_py = self.cli.run_diagnostics("good.py", tmp, fast_only=False)
                self.assertIn("0 error", out_py)
            finally:
                self.cli.ACTIVE_DIR = old_dir

    def test_benchmark_parser_and_default_test_cmd(self):
        models, prompt = self.cli._parse_benchmark_arg("gpt-4o-mini, deepseek-chat | Jelaskan Rust", "gemini-flash-latest")
        self.assertEqual(models, ["gpt-4o-mini", "deepseek-chat"])
        self.assertEqual(prompt, "Jelaskan Rust")
        with tempfile.TemporaryDirectory() as tmp:
            with open(os.path.join(tmp, "Cargo.toml"), "w", encoding="utf-8") as fh:
                fh.write("[package]\nname='x'\n")
            self.assertEqual(self.cli.detect_default_test_cmd(tmp), "cargo test")

    def test_custom_commands_and_worktree_management(self):
        with tempfile.TemporaryDirectory() as tmp:
            cmd_dir = os.path.join(tmp, ".amv", "commands")
            os.makedirs(cmd_dir, exist_ok=True)
            with open(os.path.join(cmd_dir, "audit-sec.md"), "w", encoding="utf-8") as fh:
                fh.write("Audit security for $ARGUMENTS strictly.")
            resolved = self.cli.resolve_custom_command("/audit-sec", "src/auth.rs", tmp)
            self.assertEqual(resolved, "Audit security for src/auth.rs strictly.")

            subprocess.run(["git", "init"], cwd=tmp, capture_output=True, check=True)
            subprocess.run(["git", "config", "user.email", "test@example.com"], cwd=tmp, capture_output=True, check=True)
            subprocess.run(["git", "config", "user.name", "Tester"], cwd=tmp, capture_output=True, check=True)
            with open(os.path.join(tmp, "README.md"), "w", encoding="utf-8") as fh:
                fh.write("hello\n")
            subprocess.run(["git", "add", "README.md"], cwd=tmp, capture_output=True, check=True)
            subprocess.run(["git", "commit", "-m", "init"], cwd=tmp, capture_output=True, check=True)

            ok_c, wt_path = self.cli.manage_worktree("create", "feat-x", tmp)
            self.assertTrue(ok_c)
            self.assertTrue(os.path.isdir(wt_path))
            ok_r, _ = self.cli.manage_worktree("remove", "feat-x", tmp)
            self.assertTrue(ok_r)

    def test_write_file_blocks_unrequested_markdown_slop(self):
        with tempfile.TemporaryDirectory() as tmp:
            old_dir = self.cli.ACTIVE_DIR
            old_prompt = self.cli._LAST_USER_PROMPT
            self.cli.ACTIVE_DIR = tmp
            self.cli._LAST_USER_PROMPT = "kembangkan project saya"
            try:
                out, _ = self.cli.execute_tool("write_file", {"path": "PLAN.md", "content": "# Fake Plan"}, "agent", True)
                self.assertIn("Ditolak", out)
                self.assertFalse(os.path.exists(os.path.join(tmp, "PLAN.md")))
            finally:
                self.cli.ACTIVE_DIR = old_dir
                self.cli._LAST_USER_PROMPT = old_prompt

    def test_edit_file_runs_post_edit_diagnostics(self):
        with tempfile.TemporaryDirectory() as tmp:
            old_dir = self.cli.ACTIVE_DIR
            self.cli.ACTIVE_DIR = tmp
            try:
                p = os.path.join(tmp, "mod.py")
                with open(p, "w", encoding="utf-8") as fh:
                    fh.write("x = 1\n")
                self.cli.execute_tool("read_file", {"path": "mod.py"}, "agent", True)
                out, _ = self.cli.execute_tool(
                    "edit_file",
                    {"path": "mod.py", "target": "x = 1", "replacement": "def broken(:"},
                    "agent",
                    True,
                )
                self.assertIn("Diagnostics error", out)
            finally:
                self.cli.ACTIVE_DIR = old_dir

    def test_antigravity_parity_tools_subagent_schedule_workflow_browser(self):
        with tempfile.TemporaryDirectory() as tmp:
            old_dir = self.cli.ACTIVE_DIR
            self.cli.ACTIVE_DIR = tmp
            try:
                out_def, _ = self.cli.execute_tool(
                    "define_subagent",
                    {"name": "sec-auditor", "description": "Security auditor", "system_prompt": "Check SQLi/SSRF."},
                    "agent",
                    True,
                )
                self.assertIn("terdaftar", out_def)
                out_list, _ = self.cli.execute_tool("manage_subagents", {"action": "list"}, "agent", True)
                self.assertIn("sec-auditor", out_list)

                out_sch, _ = self.cli.execute_tool(
                    "schedule_task",
                    {"action": "create", "prompt": "ping check", "delay_seconds": 60},
                    "agent",
                    True,
                )
                self.assertIn("sched-", out_sch)
                tid = out_sch.split("id=")[1].split()[0]
                out_can, _ = self.cli.execute_tool("schedule_task", {"action": "cancel", "task_id": tid}, "agent", True)
                self.assertIn("dibatalkan", out_can)

                out_wf, _ = self.cli.execute_tool(
                    "run_workflow",
                    {"description": "compute", "script": "print('wf-ok', 2+2)"},
                    "agent",
                    True,
                )
                self.assertIn("wf-ok 4", out_wf)

                out_br, _ = self.cli.execute_tool(
                    "browser_action",
                    {"action": "open", "url": "http://127.0.0.1:8090/"},
                    "agent",
                    True,
                )
                self.assertIn("ditolak", out_br)

                bin_p = os.path.join(tmp, "blob.bin")
                with open(bin_p, "wb") as bf:
                    bf.write(b"\x89PNG\r\n\x1a\n\x00\x00\x00\rIHDR")
                out_bin, _ = self.cli.execute_tool("read_file", {"path": "blob.bin"}, "plan", True)
                self.assertIn("File biner", out_bin)
            finally:
                self.cli.ACTIVE_DIR = old_dir

    def test_claude_code_parity_add_dir_and_no_duplicates(self):
        import collections
        tools = [t["function"]["name"] for t in (self.cli.READ_TOOLS + self.cli.WRITE_TOOLS)]
        self.assertEqual([k for k, v in collections.Counter(tools).items() if v > 1], [])
        self.assertEqual([k for k, v in collections.Counter(self.cli.SLASH_COMMANDS).items() if v > 1], [])
        with tempfile.TemporaryDirectory() as ws, tempfile.TemporaryDirectory() as extra:
            old_dir = self.cli.ACTIVE_DIR
            old_extra = list(self.cli.EXTRA_ALLOWED_DIRS)
            self.cli.ACTIVE_DIR = ws
            self.cli.EXTRA_ALLOWED_DIRS[:] = [extra]
            try:
                ef = os.path.join(extra, "shared.txt")
                with open(ef, "w", encoding="utf-8") as fh:
                    fh.write("hello-extra")
                self.assertEqual(self.cli.safe_workspace_path(ef), os.path.realpath(ef))
            finally:
                self.cli.ACTIVE_DIR = old_dir
                self.cli.EXTRA_ALLOWED_DIRS[:] = old_extra

    def test_hybrid_engine_mode_resolution(self):
        old_mode = self.cli.ENGINE_MODE
        old_key = self.cli.API_KEY
        try:
            self.cli.ENGINE_MODE = "gateway"
            self.cli.API_KEY = "amv_test"
            url, key, is_loc = self.cli.resolve_engine_target()
            self.assertFalse(is_loc)
            self.assertEqual(key, "amv_test")

            self.cli.ENGINE_MODE = "hybrid"
            self.cli.API_KEY = ""
            url2, key2, is_loc2 = self.cli.resolve_engine_target()
            self.assertTrue(is_loc2)
            self.assertEqual(url2, self.cli.LOCAL_LLM_URL)
        finally:
            self.cli.ENGINE_MODE = old_mode
            self.cli.API_KEY = old_key


if __name__ == "__main__":
    unittest.main()
