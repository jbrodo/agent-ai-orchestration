"""Optional real OpenTelemetry SDK example; two logical services, no HTTP or remote export.

Demonstrates inject/extract with an in-memory exporter. The SDK is optional.
"""
import json
from pathlib import Path
import argparse

def run():
    from opentelemetry.trace import SpanKind
    from opentelemetry.trace.propagation.tracecontext import TraceContextTextMapPropagator
    from opentelemetry.sdk.resources import Resource
    from opentelemetry.sdk.trace import TracerProvider
    from opentelemetry.sdk.trace.sampling import ALWAYS_ON
    from opentelemetry.sdk.trace.export import SimpleSpanProcessor
    from opentelemetry.sdk.trace.export.in_memory_span_exporter import InMemorySpanExporter

    providers=[]
    exporters=[]
    for name in ("supervisor","inventory-agent"):
        # Explicit resource: avoid automatic detection of host/process metadata.
        provider=TracerProvider(resource=Resource({"service.name":name}), sampler=ALWAYS_ON, shutdown_on_exit=False)
        exporter=InMemorySpanExporter()
        provider.add_span_processor(SimpleSpanProcessor(exporter))
        providers.append(provider)
        exporters.append(exporter)
    client,server=(p.get_tracer("agentic-patterns-lab") for p in providers)
    carrier={}
    propagator=TraceContextTextMapPropagator()
    try:
        # The carrier models HTTP headers in memory. The actual HTTP example
        # is lab.a2a_local, which uses the independent teaching recorder.
        with client.start_as_current_span("delegate",kind=SpanKind.CLIENT):
            propagator.inject(carrier)
            context=propagator.extract(carrier)
            with server.start_as_current_span("inventory.lookup",context=context,kind=SpanKind.SERVER):
                pass
        spans=[s for exporter in exporters for s in exporter.get_finished_spans()]
        return {"source":"opentelemetry-sdk","transport":"in-memory carrier",
            "spans":[{"name":s.name,"service":s.resource.attributes["service.name"],
                "trace_id":f"{s.context.trace_id:032x}","span_id":f"{s.context.span_id:016x}",
                "parent_id":f"{s.parent.span_id:016x}" if s.parent else None,
                "start_time_unix_nano":str(s.start_time),"end_time_unix_nano":str(s.end_time)} for s in spans]}
    finally:
        for provider in providers:
            provider.shutdown()

def main():
    parser=argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--output",type=Path,default=Path("build/otel-sdk-example.json"))
    args=parser.parse_args()
    trace=run()
    args.output.parent.mkdir(exist_ok=True,parents=True)
    args.output.write_text(json.dumps(trace,indent=2)+"\n",encoding="utf-8")
    print(args.output)

if __name__=="__main__":
    main()
