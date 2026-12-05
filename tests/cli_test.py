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
        self.assertIn("3.4.0", proc.stdout)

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

    def test_harness_guardrails_trace_and_events(self):
        old_call_gw = self.cli.call_gateway
        old_dir = self.cli.ACTIVE_DIR
        try:
            with tempfile.TemporaryDirectory() as ws:
                self.cli.ACTIVE_DIR = ws
                events = []
                calls = {"n": 0}

                def fake_ok(msgs, model, provider, skill, tools=None):
                    calls["n"] += 1
                    if calls["n"] == 1:
                        return (
                            {
                                "role": "assistant",
                                "content": None,
                                "tool_calls": [
                                    {"id": "c1", "function": {"name": "list_files", "arguments": "{\"path\": \".\"}"}}
                                ],
                            },
                            "mock-prov",
                            "mock-model",
                            "MISS",
                            15,
                            45,
                        )
                    return ({"role": "assistant", "content": "Done."}, "mock-prov", "mock-model", "MISS", 10, 35)

                self.cli.call_gateway = fake_ok
                trace = {}
                content, prov, model, _, _, tok, _ = self.cli.run_agent_turn(
                    [{"role": "user", "content": "check"}],
                    "auto",
                    "",
                    "",
                    "agent",
                    True,
                    max_turns=5,
                    timeout_sec=30.0,
                    max_tokens=500,
                    trace_out=trace,
                    event_cb=events.append,
                )
                self.assertEqual(content, "Done.")
                self.assertEqual(prov, "mock-prov")
                self.assertEqual(model, "mock-model")
                self.assertEqual(tok, 80)
                self.assertEqual(trace["turns"], 2)
                self.assertEqual(trace["stopped_reason"], "completed")
                self.assertEqual(len(trace["tool_calls"]), 1)
                self.assertEqual(trace["tool_calls"][0]["name"], "list_files")
                ev_types = [e["event"] for e in events]
                self.assertEqual(ev_types, ["step_start", "tool_call", "tool_result", "step_start"])

                def always_tool(msgs, model, provider, skill, tools=None):
                    return (
                        {
                            "role": "assistant",
                            "content": None,
                            "tool_calls": [
                                {"id": "c1", "function": {"name": "list_files", "arguments": "{\"path\": \".\"}"}}
                            ],
                        },
                        "mock-prov",
                        "mock-model",
                        "MISS",
                        5,
                        60,
                    )

                self.cli.call_gateway = always_tool
                t_turns = {}
                c_turns, *_ = self.cli.run_agent_turn(
                    [{"role": "user", "content": "loop"}], "auto", "", "", "agent", True,
                    max_turns=2, trace_out=t_turns,
                )
                self.assertEqual(t_turns["stopped_reason"], "max_turns")
                self.assertEqual(t_turns["turns"], 2)
                self.assertIn("2 iterasi", c_turns)

                t_tok = {}
                c_tok, *_ = self.cli.run_agent_turn(
                    [{"role": "user", "content": "budget"}], "auto", "", "", "agent", True,
                    max_turns=5, max_tokens=50, trace_out=t_tok,
                )
                self.assertEqual(t_tok["stopped_reason"], "max_tokens")
                self.assertIn("50 token", c_tok)
        finally:
            self.cli.call_gateway = old_call_gw
            self.cli.ACTIVE_DIR = old_dir

    def test_ask_user_question_non_interactive_guard(self):
        out, _ = self.cli.execute_tool("ask_user_question", {"question": "Lanjut?"}, "agent", True)
        self.assertIn("[Non-interactive mode]", out)

    def test_policy_json_and_allowed_tools_guard(self):
        old_dir = self.cli.ACTIVE_DIR
        old_cli_allowed = self.cli.CLI_ALLOWED_TOOLS
        try:
            with tempfile.TemporaryDirectory() as ws:
                self.cli.ACTIVE_DIR = ws
                os.makedirs(os.path.join(ws, ".amv"), exist_ok=True)
                with open(os.path.join(ws, ".amv", "policy.json"), "w", encoding="utf-8") as fh:
                    json.dump({
                        "blocked_tools": ["delete_file"],
                        "allowed_commands": ["python3 --version"],
                        "allowed_domains": ["example.com"],
                    }, fh)
                out_blk, _ = self.cli.execute_tool("delete_file", {"path": "a.txt"}, "agent", True)
                self.assertIn("blocked_tools", out_blk)

                out_cmd, _ = self.cli.execute_tool("run_command", {"command": "rm -rf /tmp/x"}, "agent", True)
                self.assertIn("allowed_commands", out_cmd)

                out_dom, _ = self.cli.execute_tool("fetch_url", {"url": "https://evil.org/data"}, "agent", True)
                self.assertIn("allowed_domains", out_dom)

                self.cli.CLI_ALLOWED_TOOLS = ["list_files"]
                out_cli, _ = self.cli.execute_tool("read_file", {"path": "a.txt"}, "agent", True)
                self.assertIn("--allowed-tools", out_cli)
        finally:
            self.cli.ACTIVE_DIR = old_dir
            self.cli.CLI_ALLOWED_TOOLS = old_cli_allowed

    def test_serve_stdio_json_rpc(self):
        import io
        old_dir = self.cli.ACTIVE_DIR
        try:
            with tempfile.TemporaryDirectory() as ws:
                self.cli.ACTIVE_DIR = ws
                with open(os.path.join(ws, "hello.txt"), "w", encoding="utf-8") as fh:
                    fh.write("hi")
                inp = io.StringIO(
                    json.dumps({"jsonrpc": "2.0", "id": 1, "method": "initialize", "params": {}}) + "\n"
                    + json.dumps({"jsonrpc": "2.0", "id": 2, "method": "tools/list", "params": {}}) + "\n"
                    + json.dumps({"jsonrpc": "2.0", "id": 3, "method": "tools/call", "params": {"name": "list_files", "arguments": {"path": "."}}}) + "\n"
                    + json.dumps({"jsonrpc": "2.0", "id": 4, "method": "shutdown", "params": {}}) + "\n"
                )
                outp = io.StringIO()
                rc = self.cli.serve_stdio("auto", "", "", "agent", True, in_stream=inp, out_stream=outp)
                self.assertEqual(rc, 0)
                lines = [json.loads(l) for l in outp.getvalue().strip().splitlines()]
                self.assertEqual(len(lines), 4)
                self.assertEqual(lines[0]["result"]["serverInfo"]["name"], "amv-cli")
                tool_names = [t["name"] for t in lines[1]["result"]["tools"]]
                self.assertIn("run_agent_turn", tool_names)
                self.assertIn("list_files", tool_names)
                self.assertFalse(lines[2]["result"]["isError"])
                self.assertIn("hello.txt", lines[2]["result"]["content"][0]["text"])
        finally:
            self.cli.ACTIVE_DIR = old_dir

    def test_run_eval_spec_saves_report(self):
        old_dir = self.cli.ACTIVE_DIR
        old_call_gw = self.cli.call_gateway
        try:
            with tempfile.TemporaryDirectory() as ws:
                self.cli.ACTIVE_DIR = ws
                spec_fp = os.path.join(ws, "spec.json")
                with open(spec_fp, "w", encoding="utf-8") as fh:
                    json.dump({
                        "name": "smoke-eval",
                        "prompt": "Check workspace",
                        "verify_cmd": "python3 -c \"print('verify-ok')\"",
                        "max_turns": 3,
                    }, fh)
                self.cli.call_gateway = lambda msgs, m, p, s, tools=None: (
                    {"role": "assistant", "content": "Checked."}, "mock-prov", "mock-model", "MISS", 8, 25
                )
                rc, report = self.cli.run_eval_spec(spec_fp, "auto", "", "", "agent")
                self.assertEqual(rc, 0)
                self.assertTrue(report["ok"])
                self.assertTrue(report["verify"]["ok"])
                self.assertTrue(os.path.isfile(report["report_path"]))
        finally:
            self.cli.ACTIVE_DIR = old_dir
            self.cli.call_gateway = old_call_gw

    def test_serve_stdio_content_length_framing(self):
        import io
        body = json.dumps({"jsonrpc": "2.0", "id": 10, "method": "ping", "params": {}})
        framed_in = f"Content-Length: {len(body.encode('utf-8'))}\r\n\r\n{body}"
        inp = io.StringIO(framed_in)
        outp = io.StringIO()
        rc = self.cli.serve_stdio("auto", "", "", "agent", True, in_stream=inp, out_stream=outp)
        self.assertEqual(rc, 0)
        raw_out = outp.getvalue()
        self.assertTrue(raw_out.startswith("Content-Length: "))
        _, resp_body = raw_out.split("\r\n\r\n", 1)
        self.assertEqual(json.loads(resp_body)["id"], 10)

    def test_run_optimize_spec_picks_winner(self):
        old_dir = self.cli.ACTIVE_DIR
        old_call_gw = self.cli.call_gateway
        try:
            with tempfile.TemporaryDirectory() as ws:
                self.cli.ACTIVE_DIR = ws
                spec_fp = os.path.join(ws, "opt.json")
                with open(spec_fp, "w", encoding="utf-8") as fh:
                    json.dump({
                        "name": "opt-test",
                        "prompt": "Check",
                        "candidates": ["# Fast Harness\nAlways answer concisely."],
                        "apply": True,
                    }, fh)

                def fake_gw(msgs, m, p, s, tools=None):
                    amv_fp = os.path.join(ws, "AMV.md")
                    is_fast = os.path.isfile(amv_fp) and "Fast Harness" in open(amv_fp, encoding="utf-8").read()
                    tok = 10 if is_fast else 100
                    return ({"role": "assistant", "content": "OK"}, "mock-prov", "mock-model", "MISS", 5, tok)

                self.cli.call_gateway = fake_gw
                rc, summary = self.cli.run_optimize_spec(spec_fp, "auto", "", "", "agent")
                self.assertEqual(rc, 0)
                self.assertEqual(summary["winner"], "candidate_1")
                self.assertTrue(summary["applied"])
                self.assertTrue(os.path.isfile(os.path.join(ws, "AMV.md")))
        finally:
            self.cli.ACTIVE_DIR = old_dir
            self.cli.call_gateway = old_call_gw

    def test_harness2_sync_workspace(self):
        import sys as _sys
        h2_dir = os.path.join(os.path.dirname(os.path.dirname(os.path.abspath(__file__))), "integrations", "harness2")
        if h2_dir not in _sys.path:
            _sys.path.insert(0, h2_dir)
        from amv_executor import sync_harness_to_workspace
        with tempfile.TemporaryDirectory() as ws:
            written = sync_harness_to_workspace(ws, {
                "system_prompt": "Be concise.",
                "guardrails": "Never delete tests.",
                "skills": {"lint": "# Lint Skill\nRun linter."},
                "policy": {"blocked_tools": ["delete_file"]},
            })
            self.assertEqual(len(written), 3)
            self.assertTrue(os.path.isfile(os.path.join(ws, "AGENTS.md")))
            self.assertTrue(os.path.isfile(os.path.join(ws, ".amv", "skills", "lint", "SKILL.md")))
            self.assertTrue(os.path.isfile(os.path.join(ws, ".amv", "policy.json")))

    def test_stdio_progress_notifications_and_repo_map_injection(self):
        import io
        old_dir = self.cli.ACTIVE_DIR
        old_call_gw = self.cli.call_gateway
        try:
            with tempfile.TemporaryDirectory() as ws:
                self.cli.ACTIVE_DIR = ws
                with open(os.path.join(ws, "app.py"), "w", encoding="utf-8") as fh:
                    fh.write("def greet_world():\n    return 'hi'\n")
                seen_sys = []

                def fake_gw(msgs, m, p, s, tools=None):
                    seen_sys.append(msgs[0]["content"] if msgs and msgs[0].get("role") == "system" else "")
                    return ({"role": "assistant", "content": "OK"}, "mock-prov", "mock-model", "MISS", 5, 15)

                self.cli.call_gateway = fake_gw
                inp = io.StringIO(
                    json.dumps({
                        "jsonrpc": "2.0",
                        "id": 7,
                        "method": "tools/call",
                        "params": {"name": "run_agent_turn", "arguments": {"prompt": "halo"}},
                    }) + "\n"
                )
                outp = io.StringIO()
                rc = self.cli.serve_stdio("auto", "", "", "agent", True, in_stream=inp, out_stream=outp)
                self.assertEqual(rc, 0)
                lines = [json.loads(l) for l in outp.getvalue().strip().splitlines()]
                self.assertTrue(any(l.get("method") == "notifications/progress" for l in lines))
                self.assertEqual(lines[-1]["id"], 7)
                self.assertTrue(seen_sys and "Repo Map (" in seen_sys[0])
        finally:
            self.cli.ACTIVE_DIR = old_dir
            self.cli.call_gateway = old_call_gw

    def test_edit_guards_glob_subproject_and_quality_gate(self):
        old_dir = self.cli.ACTIVE_DIR
        old_call_gw = self.cli.call_gateway
        try:
            with tempfile.TemporaryDirectory() as ws:
                self.cli.ACTIVE_DIR = ws
                sub_mod = os.path.join(ws, "backend", "src", "modules", "feed")
                os.makedirs(sub_mod, exist_ok=True)
                with open(os.path.join(ws, "backend", "tsconfig.json"), "w", encoding="utf-8") as fh:
                    fh.write("{}")
                ts_fp = os.path.join(sub_mod, "feed.service.ts")
                with open(ts_fp, "w", encoding="utf-8") as fh:
                    fh.write("import { x } from './x.js';\nexport class FeedService {\n  static async getFeed(\n    a: string\n  ) { return a; }\n}\n")

                # 1. Subproject root detection
                self.assertEqual(
                    self.cli._detect_subproject_root(ts_fp, ws),
                    os.path.abspath(os.path.join(ws, "backend")),
                )

                # 2. Recursive glob find_files
                ff_out, _ = self.cli.execute_tool("find_files", {"path": "backend", "pattern": "modules/**/*.ts"}, "agent", True)
                self.assertIn("backend/src/modules/feed/feed.service.ts", ff_out)

                # 3. Signature-only edit_file guard & ESM require guard
                self.cli.execute_tool("read_file", {"path": "backend/src/modules/feed/feed.service.ts"}, "agent", True)
                sig_err, _ = self.cli.execute_tool(
                    "edit_file",
                    {
                        "path": "backend/src/modules/feed/feed.service.ts",
                        "target": "static async getFeed(",
                        "replacement": "static async getFeed(\n  b: string\n) {\n  const y = 1;\n  const z = 2;\n  return b;\n}",
                    },
                    "agent",
                    True,
                )
                self.assertIn("Ditolak edit_file", sig_err)

                sig_1line_err, _ = self.cli.execute_tool(
                    "edit_file",
                    {
                        "path": "backend/src/modules/feed/feed.service.ts",
                        "target": "static async getFeed(",
                        "replacement": "static async getFeed(b: string, minRating: number = 0)",
                    },
                    "agent",
                    True,
                )
                self.assertIn("Ditolak edit_file", sig_1line_err)

                esm_err, _ = self.cli.execute_tool(
                    "edit_file",
                    {
                        "path": "backend/src/modules/feed/feed.service.ts",
                        "target": "return a;",
                        "replacement": "const fs = require('fs'); return a;",
                    },
                    "agent",
                    True,
                )
                self.assertIn("Ditolak:", esm_err)

                # 4. Final quality gate catches syntax error on modified .py file and loops once to fix
                py_fp = os.path.join(ws, "calc.py")
                with open(py_fp, "w", encoding="utf-8") as fh:
                    fh.write("x = 1\n")
                self.cli.READ_FILES_CACHE.add(os.path.realpath(py_fp))
                turns = {"n": 0}

                def gate_gw(msgs, m, p, s, tools=None):
                    turns["n"] += 1
                    if turns["n"] == 1:
                        return (
                            {"role": "assistant", "content": None, "tool_calls": [
                                {"id": "c1", "function": {"name": "edit_file", "arguments": json.dumps({"path": "calc.py", "target": "x = 1", "replacement": "def broken(:"})}}
                            ]},
                            "mock", "mock", "MISS", 5, 10,
                        )
                    if turns["n"] == 2:
                        return ({"role": "assistant", "content": "Selesai awal."}, "mock", "mock", "MISS", 5, 10)
                    if turns["n"] == 3:
                        return (
                            {"role": "assistant", "content": None, "tool_calls": [
                                {"id": "c2", "function": {"name": "edit_file", "arguments": json.dumps({"path": "calc.py", "target": "def broken(:", "replacement": "x = 2"})}}
                            ]},
                            "mock", "mock", "MISS", 5, 10,
                        )
                    return ({"role": "assistant", "content": "Sudah diperbaiki."}, "mock", "mock", "MISS", 5, 10)

                self.cli.call_gateway = gate_gw
                tr = {}
                final_c, *_ = self.cli.run_agent_turn(
                    [{"role": "user", "content": "ubah calc.py"}], "auto", "", "", "agent", True,
                    max_turns=6, trace_out=tr,
                )
                self.assertEqual(final_c, "Sudah diperbaiki.")
                self.assertEqual(tr["turns"], 4)

                # 5. undo_edit tool restores previous content cleanly
                self.cli.execute_tool("edit_file", {"path": "calc.py", "target": "x = 2", "replacement": "x = 999"}, "agent", True)
                undo_out, _ = self.cli.execute_tool("undo_edit", {}, "agent", True)
                self.assertIn("Berhasil mengembalikan calc.py", undo_out)
                with open(py_fp, "r", encoding="utf-8") as fh:
                    self.assertEqual(fh.read().strip(), "x = 2")
        finally:
            self.cli.ACTIVE_DIR = old_dir
            self.cli.call_gateway = old_call_gw

    def test_run_diagnostics_esbuild_and_tsc_subproject(self):
        old_dir = self.cli.ACTIVE_DIR
        old_sub_run = self.cli.subprocess.run
        old_which = self.cli.shutil.which
        try:
            with tempfile.TemporaryDirectory() as ws:
                self.cli.ACTIVE_DIR = ws
                be = os.path.join(ws, "backend")
                os.makedirs(os.path.join(be, "node_modules", ".bin"), exist_ok=True)
                with open(os.path.join(be, "tsconfig.json"), "w", encoding="utf-8") as fh:
                    fh.write("{}")
                esb = os.path.join(be, "node_modules", ".bin", "esbuild")
                with open(esb, "w", encoding="utf-8") as fh:
                    fh.write("#!/bin/sh\nexit 0\n")
                test_ts = os.path.join(be, "test_sample.ts")
                with open(test_ts, "w", encoding="utf-8") as fh:
                    fh.write("const x: number = 1;\n")

                recorded = []

                def fake_run(cmd, cwd=None, capture_output=True, text=True, timeout=35):
                    recorded.append((list(cmd), cwd))
                    return type("Proc", (), {"returncode": 0, "stdout": "", "stderr": ""})()

                self.cli.subprocess.run = fake_run
                self.cli.shutil.which = lambda name: "/usr/bin/npx" if name == "npx" else old_which(name)
                diag = self.cli.run_diagnostics("backend/test_sample.ts", ws, fast_only=True)
                self.assertEqual(diag, "")
                self.assertEqual(len(recorded), 2)
                tsc_cmd, tsc_cwd = recorded[0]
                esb_cmd, esb_cwd = recorded[1]
                self.assertEqual(os.path.realpath(tsc_cwd), os.path.realpath(be))
                self.assertEqual(os.path.realpath(esb_cwd), os.path.realpath(be))
                self.assertIn("tsc", tsc_cmd)
                self.assertEqual(os.path.realpath(esb_cmd[0]), os.path.realpath(esb))
                self.assertFalse(any(arg.startswith("--loader=") for arg in esb_cmd))
        finally:
            self.cli.ACTIVE_DIR = old_dir
            self.cli.subprocess.run = old_sub_run
            self.cli.shutil.which = old_which

    def test_non_git_file_snapshot_checkpoint_and_restore(self):
        with tempfile.TemporaryDirectory() as ws:
            fp = os.path.join(ws, "app.py")
            with open(fp, "w", encoding="utf-8") as fh:
                fh.write("version = 1\n")
            cp = self.cli.create_checkpoint(ws, "before-refactor")
            self.assertEqual(cp["kind"], "file_snapshot")
            self.assertIn("app.py", cp["files"])

            with open(fp, "w", encoding="utf-8") as fh:
                fh.write("version = 99\n")
            self.cli.restore_checkpoint(ws, cp["id"])
            with open(fp, "r", encoding="utf-8") as fh:
                self.assertEqual(fh.read().strip(), "version = 1")

    def test_multi_edit_invalid_args_returns_schema_hint(self):
        out, _ = self.cli.execute_tool("multi_edit", {"path": "x.ts multiple bad"}, "agent", True)
        self.assertIn("Format multi_edit tidak valid", out)
        self.assertIn('"edits"', out)

    def test_tui_mode_starts_and_exits_cleanly(self):
        import pty
        import select
        import subprocess
        import time
        with tempfile.TemporaryDirectory() as ws:
            master, slave = pty.openpty()
            proc = subprocess.Popen(
                [sys.executable, CLI_PATH, "-C", ws, "--tui"],
                stdin=slave,
                stdout=slave,
                stderr=slave,
                close_fds=True,
            )
            os.close(slave)
            out = bytearray()
            t0 = time.time()
            sent_exit = False
            try:
                while time.time() - t0 < 6.0:
                    r, _, _ = select.select([master], [], [], 0.15)
                    if master in r:
                        try:
                            chunk = os.read(master, 4096)
                            if not chunk:
                                break
                            out.extend(chunk)
                        except OSError:
                            break
                    if not sent_exit and b"AMV TUI" in out:
                        os.write(master, b"/exit\r")
                        sent_exit = True
                    if proc.poll() is not None:
                        break
                if proc.poll() is None:
                    os.write(master, b"\x03")
                    proc.wait(timeout=3)
            finally:
                os.close(master)
            self.assertEqual(proc.returncode, 0, out.decode("utf-8", errors="replace")[-400:])
            self.assertIn(b"AMV TUI", out)

    def test_grep_search_recursive_glob_matches_nested_ts(self):
        old_dir = self.cli.ACTIVE_DIR
        try:
            with tempfile.TemporaryDirectory() as ws:
                self.cli.ACTIVE_DIR = ws
                sub = os.path.join(ws, "backend", "src", "modules", "feed")
                os.makedirs(sub, exist_ok=True)
                with open(os.path.join(sub, "algo.ts"), "w", encoding="utf-8") as fh:
                    fh.write("export function calculateHyperlocalScore() { return 1.0; }\n")
                out, _ = self.cli.execute_tool(
                    "grep_search",
                    {"path": ".", "glob": "**/*.ts", "pattern": "calculateHyperlocalScore"},
                    "agent",
                    True,
                )
                self.assertIn("backend/src/modules/feed/algo.ts", out)
        finally:
            self.cli.ACTIVE_DIR = old_dir

    def test_serve_stdio_session_id_persists_history(self):
        import io
        old_dir = self.cli.ACTIVE_DIR
        old_call_gw = self.cli.call_gateway
        try:
            with tempfile.TemporaryDirectory() as ws:
                self.cli.ACTIVE_DIR = ws
                seen_msg_counts = []

                def fake_gw(msgs, m, p, s, tools=None):
                    seen_msg_counts.append(len([x for x in msgs if x.get("role") in ("user", "assistant")]))
                    return ({"role": "assistant", "content": f"Reply #{len(seen_msg_counts)}"}, "mock", "mock", "MISS", 5, 10)

                self.cli.call_gateway = fake_gw
                inp = io.StringIO(
                    json.dumps({"jsonrpc": "2.0", "id": 1, "method": "tools/call", "params": {"name": "run_agent_turn", "arguments": {"prompt": "First", "session_id": "s1"}}}) + "\n"
                    + json.dumps({"jsonrpc": "2.0", "id": 2, "method": "tools/call", "params": {"name": "run_agent_turn", "arguments": {"prompt": "Second", "session_id": "s1"}}}) + "\n"
                )
                outp = io.StringIO()
                rc = self.cli.serve_stdio("auto", "", "", "agent", True, in_stream=inp, out_stream=outp)
                self.assertEqual(rc, 0)
                self.assertEqual(seen_msg_counts, [1, 3])
                resps = [json.loads(l) for l in outp.getvalue().strip().splitlines() if json.loads(l).get("id")]
                self.assertEqual(json.loads(resps[-1]["result"]["content"][0]["text"])["session_id"], "s1")
        finally:
            self.cli.ACTIVE_DIR = old_dir
            self.cli.call_gateway = old_call_gw

    def test_repl_slash_commands_smoke(self):
        import pty
        import re
        import select
        import subprocess
        import time
        with tempfile.TemporaryDirectory() as ws:
            with open(os.path.join(ws, "main.py"), "w", encoding="utf-8") as fh:
                fh.write("print('ok')\n")
            master, slave = pty.openpty()
            env = dict(os.environ, AMV_API_KEY="amv_test_dummy")
            proc = subprocess.Popen(
                [sys.executable, CLI_PATH, "-C", ws],
                stdin=slave,
                stdout=slave,
                stderr=slave,
                env=env,
                close_fds=True,
            )
            os.close(slave)
            out = bytearray()
            cmds = ["/help", "/pwd", "/tree 1", "/git", "/memory", "/cost", "/exit"]
            idx = 0
            t0 = time.time()
            last_send = t0
            try:
                while time.time() - t0 < 8.0:
                    r, _, _ = select.select([master], [], [], 0.1)
                    if master in r:
                        try:
                            chunk = os.read(master, 4096)
                            if not chunk:
                                break
                            out.extend(chunk)
                        except OSError:
                            break
                    if idx < len(cmds) and time.time() - last_send > (0.9 if idx == 0 else 0.25):
                        os.write(master, (cmds[idx] + "\r").encode("utf-8"))
                        idx += 1
                        last_send = time.time()
                    if proc.poll() is not None:
                        break
                if proc.poll() is None:
                    os.write(master, b"/exit\r")
                    proc.wait(timeout=3)
            finally:
                os.close(master)
            txt = re.sub(r"\x1b\[[0-9;?]*[a-zA-Z]", "", out.decode("utf-8", errors="replace"))
            self.assertEqual(proc.returncode, 0, txt[-400:])
            self.assertNotIn("Traceback", txt)
            self.assertIn("amv eval", txt)
            self.assertIn("File-Snapshot Checkpoints", txt)

    def test_auto_recovery_gate_on_failed_run_command_and_agent_model(self):
        old_dir = self.cli.ACTIVE_DIR
        old_call_gw = self.cli.call_gateway
        old_cfg = dict(self.cli._cfg)
        try:
            with tempfile.TemporaryDirectory() as ws:
                self.cli.ACTIVE_DIR = ws
                self.cli._cfg["agent_model"] = "preferred-coding-model"
                seen_models = []
                step = {"n": 0}

                def recovery_gw(msgs, m, p, s, tools=None):
                    seen_models.append(m)
                    step["n"] += 1
                    if step["n"] == 1:
                        return (
                            {"role": "assistant", "content": None, "tool_calls": [
                                {"id": "c1", "function": {"name": "run_command", "arguments": json.dumps({"command": "python3 -c 'import sys; sys.exit(1)'"})}}
                            ]},
                            "mock", m, "MISS", 5, 10,
                        )
                    if step["n"] == 2:
                        return ({"role": "assistant", "content": "Mau lanjut?"}, "mock", m, "MISS", 5, 10)
                    if step["n"] == 3:
                        return (
                            {"role": "assistant", "content": None, "tool_calls": [
                                {"id": "c2", "function": {"name": "run_command", "arguments": json.dumps({"command": "python3 -c 'print(123)'"})}}
                            ]},
                            "mock", m, "MISS", 5, 10,
                        )
                    return ({"role": "assistant", "content": "Lulus."}, "mock", m, "MISS", 5, 10)

                self.cli.call_gateway = recovery_gw
                tr = {}
                content, *_ = self.cli.run_agent_turn(
                    [{"role": "user", "content": "test"}], "auto", "", "", "agent", True,
                    max_turns=6, trace_out=tr,
                )
                self.assertEqual(content, "Lulus.")
                self.assertEqual(tr["turns"], 4)
                self.assertTrue(all(m == "preferred-coding-model" for m in seen_models))
        finally:
            self.cli.ACTIVE_DIR = old_dir
            self.cli.call_gateway = old_call_gw
            self.cli._cfg.clear()
            self.cli._cfg.update(old_cfg)

    def test_persistent_subagent_send_message_swarm_and_generate_image(self):
        import base64
        import http.server
        import threading
        import time

        old_dir = self.cli.ACTIVE_DIR
        old_call_gw = self.cli.call_gateway
        old_base = self.cli.BASE_URL
        old_key = self.cli.API_KEY
        old_engine = self.cli.ENGINE_MODE
        try:
            with tempfile.TemporaryDirectory() as tmp:
                self.cli.ACTIVE_DIR = tmp
                self.cli.SUBAGENT_SESSIONS.clear()
                self.cli.SWARM_BOARD["title"] = ""
                self.cli.SWARM_BOARD["workers"].clear()
                self.cli.SWARM_BOARD["messages"].clear()

                def mock_gw(messages, model, provider, skill, tools=None):
                    last_u = next((m["content"] for m in reversed(messages) if m.get("role") == "user"), "")
                    return ({"role": "assistant", "content": f"Echo:{last_u[:40]}"}, "mock", "m1", "MISS", 5, 10)

                self.cli.call_gateway = mock_gw

                # 1. delegate_task returns conversation_id and send_message continues it
                res1, _ = self.cli.execute_tool("delegate_task", {"prompt": "cek auth", "mode": "plan"}, "agent", True)
                self.assertIn("conversation_id=sub-", res1)
                cid = res1.split("conversation_id=")[1].split("]")[0]
                res2, _ = self.cli.execute_tool("send_message", {"recipient": cid, "message": "lanjutkan"}, "agent", True)
                self.assertIn("Echo:lanjutkan", res2)
                st_out, _ = self.cli.execute_tool("manage_subagents", {"action": "status", "conversation_id": cid}, "agent", True)
                self.assertIn("Turns: 4", st_out)
                kill_out, _ = self.cli.execute_tool("manage_subagents", {"action": "kill", "conversation_id": cid}, "agent", True)
                self.assertIn("dihentikan", kill_out)

                # 2. swarm board title, add, post, status, kill
                self.cli.execute_tool("swarm", {"action": "title", "title": "Audit Swarm"}, "agent", True)
                self.cli.execute_tool("swarm", {"action": "add", "name": "worker-a", "brief": "cek test", "mode": "plan"}, "agent", True)
                self.cli.execute_tool("swarm", {"action": "post", "message": "mulai audit"}, "agent", True)
                time.sleep(0.15)
                sw_st, _ = self.cli.execute_tool("swarm", {"action": "status"}, "agent", True)
                self.assertIn("Swarm: Audit Swarm", sw_st)
                self.assertIn("worker-a", sw_st)
                self.cli.execute_tool("swarm", {"action": "kill", "name": "worker-a"}, "agent", True)

                # 3. generate_image via local mock /images/generations
                png_1x1 = base64.b64encode(b"\x89PNG\r\n\x1a\nMOCKPNG").decode()

                class ImgHandler(http.server.BaseHTTPRequestHandler):
                    def log_message(self, *a):
                        pass

                    def do_POST(self):
                        raw = json.dumps({"data": [{"b64_json": png_1x1}]}).encode()
                        self.send_response(200)
                        self.send_header("Content-Type", "application/json")
                        self.send_header("Content-Length", str(len(raw)))
                        self.end_headers()
                        self.wfile.write(raw)

                srv = http.server.HTTPServer(("127.0.0.1", 0), ImgHandler)
                threading.Thread(target=srv.serve_forever, daemon=True).start()
                try:
                    self.cli.BASE_URL = f"http://127.0.0.1:{srv.server_address[1]}/v1"
                    self.cli.API_KEY = "amv_test_img"
                    self.cli.ENGINE_MODE = "gateway"
                    img_res, _ = self.cli.execute_tool(
                        "generate_image",
                        {"prompt": "robot logo", "output_path": "out/logo.png"},
                        "agent",
                        True,
                    )
                    self.assertIn("out/logo.png", img_res)
                    self.assertTrue(os.path.isfile(os.path.join(tmp, "out/logo.png")))
                finally:
                    srv.shutdown()
        finally:
            self.cli.ACTIVE_DIR = old_dir
            self.cli.call_gateway = old_call_gw
            self.cli.BASE_URL = old_base
            self.cli.API_KEY = old_key
            self.cli.ENGINE_MODE = old_engine

    def test_reactive_wakeup_persistence_and_media_read(self):
        old_dir = self.cli.ACTIVE_DIR
        old_call_gw = self.cli.call_gateway
        try:
            with tempfile.TemporaryDirectory() as tmp:
                self.cli.ACTIVE_DIR = tmp
                self.cli.SUBAGENT_SESSIONS.clear()
                self.cli.SWARM_BOARD["workers"].clear()
                self.cli.SWARM_BOARD["messages"].clear()
                self.cli._drain_wakeups()

                # 1. Media file read & native multimodal @pdf / @mp3 attachment
                mp4_path = os.path.join(tmp, "clip.mp4")
                with open(mp4_path, "wb") as fh:
                    fh.write(b"\x00\x00\x00\x18ftypmp42")
                media_res, _ = self.cli.execute_tool("read_file", {"path": "clip.mp4"}, "agent", True)
                self.assertIn("File media .mp4", media_res)

                pdf_path = os.path.join(tmp, "spec.pdf")
                with open(pdf_path, "wb") as fh:
                    fh.write(b"%PDF-1.4\n1 0 obj\n<<>>\nendobj")
                mp3_path = os.path.join(tmp, "voice.mp3")
                with open(mp3_path, "wb") as fh:
                    fh.write(b"ID3\x03\x00\x00\x00")
                mm_parts = self.cli.expand_at_mentions("cek @spec.pdf dan @voice.mp3", tmp)
                self.assertIsInstance(mm_parts, list)
                self.assertEqual(mm_parts[1]["type"], "file")
                self.assertEqual(mm_parts[2]["type"], "input_audio")

                # 2. Orchestration persistence save & reload
                self.cli.SUBAGENT_SESSIONS["sub-persist1"] = {
                    "id": "sub-persist1", "role": "auditor", "mode": "plan",
                    "model": "m1", "provider": "", "workspace": "", "status": "done",
                    "result": "ok", "history": [{"role": "user", "content": "hi"}],
                    "cancel_event": __import__("threading").Event(),
                }
                self.cli._save_orchestration_state(tmp)
                self.cli.SUBAGENT_SESSIONS.clear()
                self.cli._load_orchestration_state(tmp)
                self.assertIn("sub-persist1", self.cli.SUBAGENT_SESSIONS)

                # 3. Reactive wakeup triggers another turn automatically
                self.cli._push_wakeup("worker-1", "swarm_worker", "Audit selesai tanpa error")
                calls = {"n": 0}

                def wakeup_gw(messages, model, provider, skill, tools=None):
                    calls["n"] += 1
                    if calls["n"] == 1:
                        return ({"role": "assistant", "content": "Menunggu hasil."}, "mock", "m1", "MISS", 5, 10)
                    return ({"role": "assistant", "content": "Wakeup diproses: Audit selesai."}, "mock", "m1", "MISS", 5, 10)

                self.cli.call_gateway = wakeup_gw
                out_w, *_ = self.cli.run_agent_turn(
                    [{"role": "user", "content": "cek"}], "m1", "", "", "agent", True, max_turns=4
                )
                self.assertEqual(calls["n"], 2)
                self.assertIn("Wakeup diproses", out_w)
        finally:
            self.cli.ACTIVE_DIR = old_dir
            self.cli.call_gateway = old_call_gw


if __name__ == "__main__":
    unittest.main()
