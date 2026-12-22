import importlib.util
import json
from pathlib import Path
import unittest
import socket
from lab.observability_arena import build_arena,receiver,local_only,PACKAGES

ROOT=Path(__file__).resolve().parents[1]
def optional_available():
    try:
        return all(importlib.util.find_spec(s) is not None for s in (
            "logfire","langfuse","langsmith","opentelemetry.sdk.trace",
            "opentelemetry.exporter.otlp.proto.http.trace_exporter"))
    except ModuleNotFoundError:
        return False

OPTIONAL=optional_available()

class ObservabilityArenaTests(unittest.TestCase):
    def assert_fixture(self,d):
        self.assertEqual(len(d["runtimes"]),4)
        for runtime in d["runtimes"]:
            for case,status in (("success","ok"),("error","error")):
                c=runtime["cases"][case];root,child=c["spans"]
                self.assertEqual(root["trace_id"],child["trace_id"])
                self.assertEqual(root["id"],child["parent_id"])
                self.assertEqual(root["status"],status)
                self.assertEqual(child["status"],status)
                self.assertEqual(set(root),{"name","trace_id","id","parent_id","start_ns","end_ns","status"})
                self.assertTrue(int(root["start_ns"])<=int(child["start_ns"])<int(child["end_ns"])<=int(root["end_ns"]))
    def test_guard_detects_external_resolution(self):
        with self.assertRaises(RuntimeError):
            with local_only():
                with self.assertRaises(OSError):
                    socket.getaddrinfo("example.invalid",443)
    def test_published_fixture(self):
        self.assert_fixture(json.loads((ROOT/"docs/data/observability-arena.json").read_text()))
    @unittest.skipUnless(OPTIONAL,"optional observability SDKs unavailable")
    def test_eight_live_traces(self):
        self.assert_fixture(build_arena())
    @unittest.skipUnless(OPTIONAL,"optional observability SDKs unavailable")
    def test_opt_in_collector_client_loopback(self):
        from lab.otel_collector_example import send
        with receiver() as (url,records):
            self.assertEqual(send(int(url.rsplit(":",1)[1])),{"stock":42})
            self.assertEqual(len(records),1)
            self.assertEqual(sum(len(s.spans) for r in records[0][1].resource_spans for s in r.scope_spans),2)
