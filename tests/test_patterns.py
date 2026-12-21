import json
import unittest
from pathlib import Path
from lab.patterns import PATTERNS, parallel, handoff, tool_calling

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

    def test_fixture(self):
        path=Path(__file__).resolve().parents[1]/"docs/data/patterns.json"
        self.assertEqual(json.loads(path.read_text(encoding="utf-8")),[p() for p in PATTERNS])

if __name__=="__main__":
    unittest.main()
