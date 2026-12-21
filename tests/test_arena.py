import importlib.util
import json
from pathlib import Path
import socket
import unittest
from lab.arena import build_arena, offline_guard, ROOT
from lab.compare import ADAPTERS

class ArenaTests(unittest.TestCase):
    def test_guard_detects_attempt_even_when_caught(self):
        with self.assertRaises(RuntimeError):
            with offline_guard():
                with self.assertRaises(OSError):
                    socket.getaddrinfo("example.invalid",443)

    def test_published_fixture_sources_and_results(self):
        fixture=json.loads((ROOT/"docs/data/framework-arena.json").read_text())
        self.assertEqual(len(fixture["runtimes"]),4)
        for runtime in fixture["runtimes"]:
            self.assertEqual(runtime["source"],(ROOT/runtime["source_path"]).read_text())
            for key,stock in [("ABC",42),("XYZ",7)]:
                trace=runtime["traces"][key]
                self.assertEqual(trace["mode"],"framework-mock")
                self.assertEqual(trace["result"],{"product_id":key,"stock":stock})

    @unittest.skipUnless(all(importlib.util.find_spec(row[0]) for row in ADAPTERS.values()),"optional SDKs missing")
    def test_execute_eight_actual_runs_offline(self):
        fixture=build_arena()
        self.assertEqual(len(fixture["runtimes"]),4)
        for runtime in fixture["runtimes"]:
            self.assertEqual(set(runtime["traces"]),{"ABC","XYZ"})
