import json
from pathlib import Path
import unittest
from lab.a2a_local import CARD_PATH, run, start_server, request
from lab.telemetry import Recorder, parse_traceparent

class A2ATests(unittest.TestCase):
    def test_real_http_and_trace_context(self):
        trace,otlp=run("XYZ")
        self.assertEqual(trace["result"],{"product_id":"XYZ","stock":7})
        self.assertEqual(trace["mode"],"local-a2a")
        spans=trace["telemetry"]["spans"]
        self.assertEqual(len({s["trace_id"] for s in spans}),1)
        by_id={s["id"]:s for s in spans}
        roots=[s for s in spans if s["parent_id"] is None]
        self.assertEqual(len(roots),1)
        for s in spans:
            if s["parent_id"]:
                self.assertIn(s["parent_id"],by_id)
            self.assertLess(s["start_ms"],s["end_ms"])
        # Each server request points to the client span from the actual header.
        for s in spans:
            if s["service"]=="inventory-agent" and s["name"]!="inventory.lookup":
                self.assertEqual(by_id[s["parent_id"]]["service"],"supervisor")
        resources=otlp["resourceSpans"]
        self.assertEqual(len(resources),2)
        exported=[s for resource in resources for scope in resource["scopeSpans"] for s in scope["spans"]]
        self.assertEqual({s["spanId"] for s in exported},set(by_id))
        self.assertTrue(all(int(s["endTimeUnixNano"])>int(s["startTimeUnixNano"]) for s in exported))

    def test_error_responses(self):
        recorder=Recorder()
        server,thread=start_server(recorder)
        try:
            with recorder.span("test","test") as root:
                parent=(root.trace_id,root.span_id)
                self.assertEqual(request(server,recorder,parent,CARD_PATH)["protocolVersion"],"0.3.0")
                result=request(server,recorder,parent,"/rpc",{"jsonrpc":"2.0","id":9,"method":"tasks/get","params":{"id":"missing"}})
                self.assertEqual(result["id"],9)
                self.assertEqual(result["error"]["code"],-32001)
                result=request(server,recorder,parent,"/rpc",{"jsonrpc":"2.0","id":10,"method":"unknown","params":{}})
                self.assertEqual(result["error"]["code"],-32601)
        finally:
            server.shutdown();server.server_close();thread.join(timeout=3)
        self.assertEqual(sum(s.error for s in recorder.spans()),4) # client/server spans for two failures
        self.assertEqual(len(recorder.spans()),7) # root + three client/server pairs

    def test_traceparent_validation(self):
        self.assertIsNone(parse_traceparent("00-"+"0"*32+"-"+"1"*16+"-01"))
        self.assertIsNone(parse_traceparent("malformed"))
        self.assertEqual(parse_traceparent("00-"+"1"*32+"-"+"2"*16+"-01"),("1"*32,"2"*16))

    def test_bundled_record(self):
        trace=json.loads((Path(__file__).resolve().parents[1]/"docs/data/a2a-local.json").read_text())
        self.assertEqual(trace["result"],{"product_id":"ABC","stock":42})
        self.assertEqual(trace["telemetry"]["timing"],"measured")
