"""Four real SDK integrations, using only synthetic stock and local sinks.

The HTTP receiver is a test double, not a Collector or a vendor backend.
Published traces use a strict allowlist, not raw SDK payloads.
"""
import argparse
from contextlib import contextmanager
from datetime import datetime, timezone
from http.server import BaseHTTPRequestHandler, ThreadingHTTPServer
import importlib.metadata
import json
import os
from pathlib import Path
import socket
import threading
from unittest.mock import patch
from uuid import uuid4
from .stock import lookup_stock

NAMES=("agent.run","inventory.lookup")
CASES={"success":"ABC","error":"MISSING"}
PACKAGES={"otel":"opentelemetry-sdk","logfire":"logfire","langfuse":"langfuse","langsmith":"langsmith"}

@contextmanager
def local_only():
    """Python-level network guard; no external socket connection or DNS."""
    denied=[]
    def address_ok(address):
        return isinstance(address,tuple) and address[0]=="127.0.0.1"
    def guard(original):
        def checked(sock,address,*args,**kwargs):
            if sock.family in (socket.AF_INET,socket.AF_INET6) and not address_ok(address):
                denied.append("socket")
                raise OSError("Only IPv4 loopback permitted")
            return original(sock,address,*args,**kwargs)
        return checked
    original_dns=socket.getaddrinfo
    def dns(host,*args,**kwargs):
        if host not in ("127.0.0.1",None):
            denied.append("dns")
            raise OSError("External DNS blocked")
        return original_dns(host,*args,**kwargs)
    def host_guard(original):
        def checked(host,*args,**kwargs):
            if host!="127.0.0.1":
                denied.append("dns")
                raise OSError("External DNS blocked")
            return original(host,*args,**kwargs)
        return checked
    with patch.dict(os.environ):
        for key in list(os.environ):
            if key.startswith(("OTEL_","LOGFIRE_","LANGFUSE_","LANGSMITH_","LANGCHAIN_")) or key.lower() in ("http_proxy","https_proxy","all_proxy","no_proxy"):
                os.environ.pop(key)
        os.environ.update(NO_PROXY="127.0.0.1",no_proxy="127.0.0.1",LANGSMITH_TRACING="false",
                          LANGCHAIN_TRACING_V2="false",OTEL_SDK_DISABLED="false")
        with patch.object(socket.socket,"connect",guard(socket.socket.connect)), \
             patch.object(socket.socket,"connect_ex",guard(socket.socket.connect_ex)), \
             patch.object(socket,"getaddrinfo",dns), \
             patch.object(socket,"gethostbyname",host_guard(socket.gethostbyname)), \
             patch.object(socket,"gethostbyname_ex",host_guard(socket.gethostbyname_ex)):
            yield
    if denied:
        raise RuntimeError("External network attempted; refusing fixture")

@contextmanager
def receiver():
    records=[]
    class Handler(BaseHTTPRequestHandler):
        def log_message(self,*args): pass
        def handle_request(self):
            size=int(self.headers.get("Content-Length","0"))
            if size>2_000_000 or size<0:
                self.send_error(413);return
            body=self.rfile.read(size)
            if self.path=="/v1/traces" and self.command=="POST":
                from opentelemetry.proto.collector.trace.v1.trace_service_pb2 import ExportTraceServiceRequest, ExportTraceServiceResponse
                if self.headers.get("Content-Encoding")=="gzip":
                    import gzip
                    body=gzip.decompress(body)
                request=ExportTraceServiceRequest.FromString(body)
                records.append(("otlp",request))
                payload=ExportTraceServiceResponse().SerializeToString()
                content_type="application/x-protobuf"
            elif self.path.startswith("/runs") and self.command in ("POST","PATCH"):
                data=json.loads(body)
                if self.command=="PATCH":
                    data["id"]=self.path.rsplit("/",1)[-1]
                records.append((self.command,data))
                payload=b"{}";content_type="application/json"
            elif self.path=="/info" and self.command=="GET":
                payload=b'{"version":"0.0.0"}';content_type="application/json"
            else:
                self.send_error(404);return
            self.send_response(200);self.send_header("Content-Type",content_type)
            self.send_header("Content-Length",str(len(payload)));self.end_headers();self.wfile.write(payload)
        do_POST=do_PATCH=do_GET=handle_request
    server=ThreadingHTTPServer(("127.0.0.1",0),Handler)
    thread=threading.Thread(target=server.serve_forever,daemon=True);thread.start()
    try:
        yield f"http://127.0.0.1:{server.server_port}",records
    finally:
        server.shutdown();server.server_close();thread.join()

def provider(service):
    from opentelemetry.sdk.resources import Resource
    from opentelemetry.sdk.trace import TracerProvider
    from opentelemetry.sdk.trace.sampling import ALWAYS_ON
    return TracerProvider(resource=Resource({"service.name":service}),sampler=ALWAYS_ON,shutdown_on_exit=False)

def safe_span(name,trace_id,span_id,parent,start,end,status):
    if name not in NAMES or end<=start or not trace_id or not span_id:
        raise ValueError("Unexpected span")
    return {"name":name,"trace_id":trace_id,"id":span_id,"parent_id":parent,
            "start_ns":str(start),"end_ns":str(end),"status":status}

def sdk_spans(spans):
    from opentelemetry.trace import StatusCode
    return [safe_span(s.name,f"{s.context.trace_id:032x}",f"{s.context.span_id:016x}",
                      f"{s.parent.span_id:016x}" if s.parent else None,s.start_time,s.end_time,
                      "error" if s.status.status_code==StatusCode.ERROR else "ok")
            for s in spans if s.name in NAMES]

def otlp_spans(records):
    return [safe_span(s.name,s.trace_id.hex(),s.span_id.hex(),s.parent_span_id.hex() or None,
                      s.start_time_unix_nano,s.end_time_unix_nano,"error" if s.status.code==2 else "ok")
            for kind,r in records if kind=="otlp" for rs in r.resource_spans
            for ss in rs.scope_spans for s in ss.spans if s.name in NAMES]

def exercise(product,span):
    """The identical synthetic lookup is run inside each SDK's span API."""
    try:
        with span("agent.run"):
            with span("inventory.lookup"):
                result=lookup_stock(product).stock
        return {"stock":result}
    except ValueError:
        return {"error":"unknown_product"}

def check_case(spans,outcome):
    spans=sorted(spans,key=lambda s:int(s["start_ns"]))
    if len(spans)!=2 or [s["name"] for s in spans]!=list(NAMES):
        raise RuntimeError("Expected root and child")
    root,child=spans
    if root["parent_id"] is not None or child["parent_id"]!=root["id"] or child["trace_id"]!=root["trace_id"]:
        raise RuntimeError("Broken parent-child relationship")
    if any(s["status"]!=outcome for s in spans):
        raise RuntimeError(f"Incorrect status for {outcome}: {[s['status'] for s in spans]}")
    if not int(root["start_ns"])<=int(child["start_ns"])<int(child["end_ns"])<=int(root["end_ns"]):
        raise RuntimeError("Invalid nested time")
    return spans

def otel_capture(url,records):
    import requests
    from opentelemetry.exporter.otlp.proto.http.trace_exporter import OTLPSpanExporter
    from opentelemetry.sdk.trace.export import SimpleSpanProcessor
    p=provider("arena-otel")
    session=requests.Session();session.trust_env=False
    p.add_span_processor(SimpleSpanProcessor(OTLPSpanExporter(endpoint=url+"/v1/traces",session=session,timeout=3)))
    tracer=p.get_tracer("agentic-patterns-lab")
    try:
        out={}
        for case,product in CASES.items():
            first=len(records)
            result=exercise(product,tracer.start_as_current_span)
            out[case]={"result":result,"spans":check_case(otlp_spans(records[first:]),"ok" if case=="success" else "error")}
        return out
    finally:
        p.shutdown();session.close()

def logfire_capture():
    import logfire
    from opentelemetry.sdk.trace.export import SimpleSpanProcessor
    from opentelemetry.sdk.trace.export.in_memory_span_exporter import InMemorySpanExporter
    exporter=InMemorySpanExporter()
    lf=logfire.configure(local=True,send_to_logfire=False,console=False,metrics=False,
        inspect_arguments=False,service_name="arena-logfire",
        sampling=logfire.SamplingOptions(head=1.0),additional_span_processors=[SimpleSpanProcessor(exporter)],
        advanced=logfire.AdvancedOptions(pending_spans=False,resource_detectors=(),emit_configuration_span=False))
    try:
        out={}
        for case,product in CASES.items():
            exporter.clear();result=exercise(product,lf.span);lf.force_flush()
            out[case]={"result":result,"spans":check_case(sdk_spans(exporter.get_finished_spans()),"ok" if case=="success" else "error")}
        return out
    finally:
        lf.shutdown()

def langfuse_capture():
    from langfuse import Langfuse
    from opentelemetry.sdk.trace.export.in_memory_span_exporter import InMemorySpanExporter
    exporter=InMemorySpanExporter();p=provider("arena-langfuse")
    # Placeholder credentials are not real; custom exporter prevents hosted export.
    lf=Langfuse(public_key="pk-lf-local-lab-"+uuid4().hex,secret_key="sk-lf-local-lab",
                base_url="http://127.0.0.1:1",tracer_provider=p,span_exporter=exporter,
                sample_rate=1.0,tracing_enabled=True)
    @contextmanager
    def span(name):
        with lf.start_as_current_observation(name=name,as_type="agent" if name==NAMES[0] else "tool") as observation:
            try: yield observation
            except ValueError:
                observation.update(level="ERROR",status_message="unknown_product")
                raise
    try:
        out={}
        for case,product in CASES.items():
            exporter.clear();result=exercise(product,span);lf.flush()
            out[case]={"result":result,"spans":check_case(sdk_spans(exporter.get_finished_spans()),"ok" if case=="success" else "error")}
        return out
    finally:
        lf.shutdown();p.shutdown()

def ns(iso):
    date=datetime.fromisoformat(iso.replace("Z","+00:00"))
    delta=date-datetime(1970,1,1,tzinfo=timezone.utc)
    return (delta.days*86400+delta.seconds)*1_000_000_000+delta.microseconds*1000

def langsmith_spans(records):
    started={str(body["id"]):body for method,body in records if method=="POST"}
    finished={str(body["id"]):body for method,body in records if method=="PATCH"}
    spans=[]
    for run_id,r in started.items():
        end=finished[run_id]
        spans.append(safe_span(r["name"],r["trace_id"],run_id,r.get("parent_run_id"),
                  ns(r["start_time"]),ns(end["end_time"]),"error" if end.get("error") else "ok"))
    return spans

def langsmith_capture(url,records):
    import requests
    from langsmith import Client
    session=requests.Session();session.trust_env=False
    client=Client(api_url=url,api_key="local-lab-dummy",session=session,auto_batch_tracing=False,
                  omit_traced_runtime_info=True,tracing_mode="langsmith",tracing_sampling_rate=1.0,
                  info={"version":"0.0.0"})
    try:
        out={}
        for case,product in CASES.items():
            first=len(records);root=None
            @contextmanager
            def span(name):
                nonlocal root
                run_id=uuid4()
                if name==NAMES[0]:root=run_id
                start=datetime.now(timezone.utc)
                client.create_run(name,{},run_type="chain" if name==NAMES[0] else "tool",id=run_id,
                    trace_id=root,parent_run_id=root if name==NAMES[1] else None,start_time=start,project_name="local-lab")
                error=None
                try: yield
                except ValueError:
                    error="unknown_product";raise
                finally:
                    client.update_run(run_id,end_time=datetime.now(timezone.utc),error=error,outputs={})
            result=exercise(product,span)
            out[case]={"result":result,"spans":check_case(langsmith_spans(records[first:]),"ok" if case=="success" else "error")}
        return out
    finally:
        session.close()

def build_arena():
    with local_only(),receiver() as (url,records):
        captures={
            "otel":("OTLP HTTP/protobuf · ricevitore loopback",otel_capture(url,records)),
            "logfire":("OpenTelemetry · exporter in memoria",logfire_capture()),
            "langfuse":("OpenTelemetry · exporter in memoria",langfuse_capture()),
            "langsmith":("Run API JSON · ricevitore loopback",langsmith_capture(url,records))}
    runtimes=[]
    for key,(transport,cases) in captures.items():
        for case,result in cases.items():
            if result["result"]!=({"stock":42} if case=="success" else {"error":"unknown_product"}):
                raise RuntimeError("Unexpected lookup result")
        runtimes.append({"id":key,"version":importlib.metadata.version(PACKAGES[key]),"transport":transport,"cases":cases})
    return {"schema_version":1,"kind":"observability-arena","timing":"measured","capture":"real SDK local sinks; allowlisted fields","runtimes":runtimes}

def main():
    parser=argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--output",type=Path,default=Path("build/observability-arena.json"))
    args=parser.parse_args();fixture=build_arena()
    args.output.parent.mkdir(exist_ok=True,parents=True)
    args.output.write_text(json.dumps(fixture,indent=2,ensure_ascii=False)+"\n",encoding="utf-8")
    print(f"{args.output}: 8 verified traces")
if __name__=="__main__":main()
