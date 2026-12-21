import json
import unittest
from pathlib import Path
from lab.patterns import PATTERNS, parallel, handoff, tool_calling, route, sequential, retry_fallback, agents_as_tools, mcp_simulation

class PatternTests(unittest.TestCase):
    def test_contract(self):
        for pattern in PATTERNS:
            trace=pattern()
            nodes={n["id"] for n in trace["nodes"]}
            self.assertEqual(len(nodes),len(trace["nodes"]))
            ids=set()
            for e in trace["events"]:
                self.assertIn(e["source"],nodes)
                self.assertIn(e["target"],nodes)
                self.assertNotIn(e["id"],ids)
                ids.add(e["id"])
                self.assertTrue(0<=e["start_ms"]<e["end_ms"]<=trace["duration_ms"])
            self.assertEqual(trace["mode"],"synthetic")

    def test_join(self):
        events=parallel()["events"]
        delegates=[e for e in events if e["kind"]=="delegate"]
        self.assertEqual(delegates[0]["start_ms"],delegates[1]["start_ms"])
        self.assertEqual(events[-1]["start_ms"],max(e["end_ms"] for e in events if e["kind"]=="result"))

    def test_owner(self):
        trace=handoff()
        self.assertEqual(trace["result"]["owner"],"billing")
        self.assertEqual(trace["events"][-1]["source"],"billing")

    def test_stock(self):
        self.assertEqual(tool_calling()["result"],{"stock":42})

    def test_router(self):
        for issue, destination in (("invoice","billing"),("broken","support")):
            t=route(issue)
            self.assertEqual(t["result"]["assigned_to"],destination)
            self.assertEqual([e["target"] for e in t["events"] if e["kind"]=="route"],[destination])

    def test_sequence_and_specialist_owner(self):
        t=sequential()
        self.assertIn("30 EUR",t["result"]["summary"])
        for a,b in zip(t["events"],t["events"][1:]):
            self.assertEqual(a["end_ms"],b["start_ms"])
        self.assertEqual(agents_as_tools()["events"][-1]["source"],"manager")

    def test_retry_limit(self):
        t=retry_fallback()
        errors=[e for e in t["events"] if e["status"]=="error"]
        self.assertEqual(len(errors),2)
        self.assertEqual(t["result"]["source"],"cache")
        self.assertFalse(t["result"]["fresh"])

    def test_mcp_discovery_precedes_call(self):
        t=mcp_simulation()
        kinds=[e["kind"] for e in t["events"]]
        self.assertLess(kinds.index("tools/list.result"),kinds.index("tools/call"))

    def test_fixture(self):
        path=Path(__file__).resolve().parents[1]/"docs/data/patterns.json"
        self.assertEqual(json.loads(path.read_text(encoding="utf-8")),[p() for p in PATTERNS])

if __name__=="__main__":
    unittest.main()
