"""Small teaching recorder using W3C-style traceparent and OTLP JSON.

No OpenTelemetry SDK, no network exporter, no prompt or credential capture.
This is a deliberately bounded subset, not an OpenTelemetry implementation.
"""
from contextlib import contextmanager
from dataclasses import dataclass, field
import re
import secrets
import threading
import time

_PARENT = re.compile(r"00-([0-9a-f]{32})-([0-9a-f]{16})-([0-9a-f]{2})\Z")

def _id(size):
    while True:
        value=secrets.token_hex(size)
        if int(value,16):
            return value

def parse_traceparent(value):
    match=_PARENT.fullmatch(value or "")
    if not match or not int(match[1],16) or not int(match[2],16):
        return None
    return match[1],match[2]

@dataclass
class Span:
    trace_id: str
    span_id: str
    parent_id: str | None
    service: str
    name: str
    kind: int
    start_ns: int
    end_ns: int=0
    error: bool=False
    attributes: dict=field(default_factory=dict)

    @property
    def traceparent(self):
        return f"00-{self.trace_id}-{self.span_id}-01"

class Recorder:
    def __init__(self):
        self._spans=[]
        self._lock=threading.Lock()

    @contextmanager
    def span(self,service,name,*,kind=1,parent=None,attributes=None):
        trace_id,parent_id=parent if parent else (_id(16),None)
        start=time.time_ns()
        clock=time.perf_counter_ns()
        span=Span(trace_id,_id(8),parent_id,service,name,kind,start,attributes=dict(attributes or {}))
        try:
            yield span
        except BaseException:
            span.error=True
            raise
        finally:
            span.end_ns=start+max(1,time.perf_counter_ns()-clock)
            with self._lock:
                self._spans.append(span)

    def spans(self):
        with self._lock:
            return sorted(self._spans,key=lambda s:s.start_ns)

    def otlp(self):
        # OTLP JSON's identifier fields use lowercase hex. 64-bit time/integer
        # fields are encoded as strings. No endpoint or exporter is configured.
        def attr(key,value):
            if isinstance(value,bool): encoded={"boolValue":value}
            elif isinstance(value,int): encoded={"intValue":str(value)}
            elif isinstance(value,float): encoded={"doubleValue":value}
            else: encoded={"stringValue":str(value)}
            return {"key":key,"value":encoded}
        services={}
        for s in self.spans():
            payload={"traceId":s.trace_id,"spanId":s.span_id,"name":s.name,"kind":s.kind,
                    "startTimeUnixNano":str(s.start_ns),"endTimeUnixNano":str(s.end_ns),
                    "attributes":[attr(k,v) for k,v in s.attributes.items()],
                    "status":{"code":2 if s.error else 0}}
            if s.parent_id: payload["parentSpanId"]=s.parent_id
            services.setdefault(s.service,[]).append(payload)
        return {"resourceSpans":[{"resource":{"attributes":[attr("service.name",service)]},
                "scopeSpans":[{"scope":{"name":"agentic-patterns-lab","version":"1"},"spans":spans}]}
                for service,spans in services.items()]}

    def waterfall(self):
        spans=self.spans()
        if not spans:
            return {"timing":"measured","duration_ms":0,"spans":[]}
        origin=min(s.start_ns for s in spans)
        finish=max(s.end_ns for s in spans)
        return {"timing":"measured","duration_ms":(finish-origin)/1e6,
            "spans":[{"trace_id":s.trace_id,"id":s.span_id,"parent_id":s.parent_id,
                "service":s.service,"name":s.name,"status":"error" if s.error else "ok",
                "start_ms":(s.start_ns-origin)/1e6,"end_ms":(s.end_ns-origin)/1e6} for s in spans]}
