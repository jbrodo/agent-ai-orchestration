"""Opt-in export to an explicitly local OTLP HTTP receiver; synthetic data only."""
import argparse
import requests
from .observability_arena import provider, exercise, local_only

def send(port=4318):
    if not isinstance(port,int) or not 1<=port<=65535:
        raise ValueError("Invalid local port")
    from opentelemetry.exporter.otlp.proto.http.trace_exporter import OTLPSpanExporter
    from opentelemetry.sdk.trace.export import SimpleSpanProcessor, SpanExportResult
    from opentelemetry.sdk.trace.export.in_memory_span_exporter import InMemorySpanExporter
    with local_only():
        p=provider("arena-collector-demo");mem=InMemorySpanExporter()
        p.add_span_processor(SimpleSpanProcessor(mem))
        session=requests.Session();session.trust_env=False
        exporter=OTLPSpanExporter(endpoint=f"http://127.0.0.1:{port}/v1/traces",session=session,timeout=3)
        try:
            result=exercise("ABC",p.get_tracer("agentic-patterns-lab").start_as_current_span)
            spans=mem.get_finished_spans()
            if len(spans)!=2 or exporter.export(spans)!=SpanExportResult.SUCCESS:
                raise RuntimeError("Local OTLP export failed")
            return result
        finally:
            exporter.shutdown();p.shutdown();session.close()

if __name__=="__main__":
    parser=argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--port",type=int,default=4318)
    args=parser.parse_args()
    print("Local receiver accepted export:",send(args.port))
