import importlib.util
import json
import unittest
from pathlib import Path

class McpTests(unittest.IsolatedAsyncioTestCase):
    @unittest.skipUnless(importlib.util.find_spec("mcp"),"optional MCP SDK not installed")
    async def test_real_stdio_session(self):
        from lab.mcp_client import run
        trace=await run("XYZ")
        self.assertEqual(trace["result"],{"product_id":"XYZ","stock":7})
        self.assertEqual(trace["mode"],"local-mcp")
        kinds=[e["kind"] for e in trace["events"]]
        for kind in ("initialize.result","tools/list.result","resources/read.result","prompts/get.result","tools/call.result"):
            self.assertIn(kind,kinds)

    def test_bundled_record(self):
        fixture=Path(__file__).resolve().parents[1]/"docs/data/mcp-local.json"
        trace=json.loads(fixture.read_text())
        self.assertEqual(trace["mode"],"local-mcp")
        self.assertEqual(trace["result"],{"product_id":"ABC","stock":42})
        self.assertEqual(trace["provenance"]["timing"],"virtual")
