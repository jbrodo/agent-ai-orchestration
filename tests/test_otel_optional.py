import importlib.util
import unittest

class OTelSdkTests(unittest.TestCase):
    @unittest.skipUnless(importlib.util.find_spec("opentelemetry"),"optional OpenTelemetry SDK not installed")
    def test_api_context_propagation(self):
        try:
            import opentelemetry.sdk.trace
        except ModuleNotFoundError:
            self.skipTest("optional OpenTelemetry SDK not installed")
        from lab.otel_sdk import run
        spans=run()["spans"]
        self.assertEqual(len(spans),2)
        primary=next(s for s in spans if s["service"]=="supervisor")
        remote=next(s for s in spans if s["service"]=="inventory-agent")
        self.assertEqual(primary["trace_id"],remote["trace_id"])
        self.assertEqual(primary["span_id"],remote["parent_id"])
