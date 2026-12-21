"""Local A2A 0.3-inspired JSON-RPC subset; real HTTP, no SDK or external service.

Agent Card discovery, message/send (synchronous) and tasks/get only.
Not a full A2A implementation or production server.
"""
import argparse
from dataclasses import asdict
from http.client import HTTPConnection
from http.server import BaseHTTPRequestHandler, ThreadingHTTPServer
import json
from pathlib import Path
import threading
import uuid
from .patterns import Trace, node
from .stock import lookup_stock
from .telemetry import Recorder, parse_traceparent

PROTOCOL="0.3.0"
CARD_PATH="/.well-known/agent-card.json"
MAX_BODY=16384

class RpcError(Exception):
    def __init__(self,code,message):
        super().__init__(message)
        self.code=code

class StockService:
    def __init__(self,recorder):
        self.recorder=recorder
        self.tasks={}
        self.lock=threading.Lock()

    def card(self,port):
        return {"protocolVersion":PROTOCOL,"name":"Inventory Agent","description":"Synthetic stock lookup",
                "url":f"http://127.0.0.1:{port}/rpc","preferredTransport":"JSONRPC",
                "version":"1.0","capabilities":{"streaming":False,"pushNotifications":False,"stateTransitionHistory":False},
                "defaultInputModes":["application/json"],"defaultOutputModes":["application/json"],
                "skills":[{"id":"stock","name":"Inventory lookup","description":"Look up ABC or XYZ",
                    "tags":["inventory"],"examples":["ABC"],"inputModes":["application/json"],"outputModes":["application/json"]}]}

    def rpc(self,method,params,parent):
        if not isinstance(params,dict):
            raise RpcError(-32602,"Invalid params")
        if method=="message/send":
            msg=params.get("message",{})
            if (not isinstance(msg,dict) or msg.get("kind")!="message" or msg.get("role")!="user"
                or not isinstance(msg.get("messageId"),str) or "taskId" in msg or "contextId" in msg):
                raise RpcError(-32602,"Expected a new user Message")
            parts=msg.get("parts")
            if not isinstance(parts,list) or len(parts)!=1 or not isinstance(parts[0],dict) or parts[0].get("kind")!="data":
                raise RpcError(-32602,"Expected one DataPart")
            data=parts[0].get("data")
            if not isinstance(data,dict) or not isinstance(data.get("product_id"),str):
                raise RpcError(-32602,"Expected product_id")
            try:
                with self.recorder.span("inventory-agent","inventory.lookup",parent=parent):
                    stock=asdict(lookup_stock(data["product_id"]))
            except ValueError:
                raise RpcError(-32602,"Unknown synthetic product")
            task={"kind":"task","id":str(uuid.uuid4()),"contextId":str(uuid.uuid4()),
                  "status":{"state":"completed"},"artifacts":[{"artifactId":str(uuid.uuid4()),
                  "name":"inventory","parts":[{"kind":"data","data":stock}]}]}
            with self.lock:
                if len(self.tasks)>=100:
                    raise RpcError(-32603,"Demo task limit reached")
                self.tasks[task["id"]]=task
            return task
        if method=="tasks/get":
            task_id=params.get("id")
            if not isinstance(task_id,str):
                raise RpcError(-32602,"Expected task id")
            with self.lock:
                task=self.tasks.get(task_id)
            if task is None:
                raise RpcError(-32001,"Task not found")
            return task
        raise RpcError(-32601,"Method not found")

class Handler(BaseHTTPRequestHandler):
    def log_message(self,*args):
        pass # no request body or access logs

    def respond(self,status,payload):
        encoded=json.dumps(payload).encode()
        self.send_response(status)
        self.send_header("Content-Type","application/json")
        self.send_header("Content-Length",str(len(encoded)))
        self.send_header("Cache-Control","no-store")
        self.end_headers()
        self.wfile.write(encoded)

    def do_GET(self):
        if self.path!=CARD_PATH:
            return self.respond(404,{"error":"Not found"})
        with self.server.service.recorder.span("inventory-agent","agent-card.get",kind=2,
                parent=parse_traceparent(self.headers.get("traceparent"))):
            self.respond(200,self.server.service.card(self.server.server_port))

    def do_POST(self):
        if self.path!="/rpc":
            return self.respond(404,{"error":"Not found"})
        response={"jsonrpc":"2.0","id":None}
        with self.server.service.recorder.span("inventory-agent","a2a.rpc",kind=2,
                parent=parse_traceparent(self.headers.get("traceparent"))) as span:
            try:
                length=int(self.headers.get("Content-Length","0"))
                if not 0<length<=MAX_BODY or self.headers.get_content_type()!="application/json":
                    raise RpcError(-32600,"Invalid request")
                try: request=json.loads(self.rfile.read(length))
                except (ValueError,UnicodeError): raise RpcError(-32700,"Parse error")
                if not isinstance(request,dict) or request.get("jsonrpc")!="2.0":
                    raise RpcError(-32600,"Invalid request")
                if not isinstance(request.get("id"),str) and type(request.get("id")) is not int:
                    raise RpcError(-32600,"Expected request id")
                response["id"]=request["id"]
                if not isinstance(request.get("method"),str):
                    raise RpcError(-32600,"Invalid method")
                response["result"]=self.server.service.rpc(request["method"],request.get("params",{}),(span.trace_id,span.span_id))
            except RpcError as exc:
                span.error=True
                response["error"]={"code":exc.code,"message":str(exc)}
            # Handle invalid Content-Length as a bounded protocol error.
            except ValueError:
                span.error=True
                response["error"]={"code":-32600,"message":"Invalid request"}
            self.respond(200,response)

class LabHTTPServer(ThreadingHTTPServer):
    # Wait for the worker threads when closing: a response can reach the
    # client before the handler's span context has finalized.
    daemon_threads=False
    block_on_close=True

    def get_request(self):
        conn,address=super().get_request()
        conn.settimeout(3)
        return conn,address

def start_server(recorder):
    server=LabHTTPServer(("127.0.0.1",0),Handler)
    server.service=StockService(recorder)
    thread=threading.Thread(target=server.serve_forever,kwargs={"poll_interval":0.05},daemon=True)
    thread.start()
    return server,thread

def request(server,recorder,parent,path,body=None):
    """Client deliberately targets only the loopback server it just created."""
    with recorder.span("supervisor","http "+path,kind=3,parent=parent,
            attributes={"lab.protocol":"a2a" if body else "agent-card"}) as span:
        conn=HTTPConnection("127.0.0.1",server.server_port,timeout=3)
        try:
            headers={"traceparent":span.traceparent}
            if body is not None:
                headers["Content-Type"]="application/json"
            conn.request("GET" if body is None else "POST",path,body=json.dumps(body) if body else None,headers=headers)
            response=conn.getresponse()
            result=json.loads(response.read(MAX_BODY))
            if response.status!=200: raise RuntimeError(f"HTTP {response.status}")
            if "error" in result: span.error=True
            return result
        finally:
            conn.close()

def run(product_id="ABC"):
    expected=asdict(lookup_stock(product_id))
    recorder=Recorder()
    server,thread=start_server(recorder)
    trace=Trace("a2a-local","A2A locale · HTTP","Un supervisor scopre e invoca un agente inventario su HTTP locale.",
        "A2A comunica obiettivi e restituisce Task e Artifact. Qui si usa un sottoinsieme didattico v0.3 con TCP reale e telemetria correlata.",
        [node("user","Utente","human",100,170),node("supervisor","Supervisor","agent",350,170),
        node("inventory","Inventory Agent","agent",600,170)])
    end=trace.send("user","supervisor","request",{"product_id":product_id},0)
    try:
        with recorder.span("supervisor","agent.run") as root:
            parent=(root.trace_id,root.span_id)
            end=trace.send("supervisor","inventory","agent-card.get",{},end)
            card=request(server,recorder,parent,CARD_PATH)
            if card["url"]!=f"http://127.0.0.1:{server.server_port}/rpc":
                raise RuntimeError("Unexpected Agent Card endpoint")
            end=trace.send("inventory","supervisor","agent-card.result",{"protocolVersion":card["protocolVersion"],"skill":card["skills"][0]["id"]},end)
            message={"kind":"message","messageId":str(uuid.uuid4()),"role":"user","parts":[{"kind":"data","data":{"product_id":product_id}}]}
            end=trace.send("supervisor","inventory","message/send",{"product_id":product_id},end)
            task=request(server,recorder,parent,"/rpc",{"jsonrpc":"2.0","id":1,"method":"message/send","params":{"message":message}})["result"]
            end=trace.send("inventory","supervisor","task.result",{"state":task["status"]["state"],"artifact_count":len(task["artifacts"])},end)
            end=trace.send("supervisor","inventory","tasks/get",{"task_ref":"synthetic-task"},end)
            retrieved=request(server,recorder,parent,"/rpc",{"jsonrpc":"2.0","id":2,"method":"tasks/get","params":{"id":task["id"]}})["result"]
            if retrieved!=task or retrieved["status"]["state"]!="completed":
                raise RuntimeError("Task was not retrieved consistently")
            stock=retrieved["artifacts"][0]["parts"][0]["data"]
            if stock!=expected: raise RuntimeError("Unexpected Artifact")
            end=trace.send("inventory","supervisor","artifact.result",stock,end)
            trace.result=stock
            trace.send("supervisor","user","response",stock,end)
    finally:
        server.shutdown()
        server.server_close()
        thread.join(timeout=3)
    exported=trace.export()
    exported.update(mode="local-a2a",provenance={"protocol":"A2A-inspired subset 0.3.0","transport":"HTTP loopback",
        "timing":"virtual replay; measured spans","capture":"application-level","sdk":"none"},
        telemetry=recorder.waterfall())
    return exported,recorder.otlp()

def main():
    parser=argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--product",default="ABC")
    parser.add_argument("--output",type=Path,default=Path("build/a2a-local.json"))
    parser.add_argument("--otlp",type=Path,default=Path("build/a2a-otlp.json"))
    args=parser.parse_args()
    trace,otlp=run(args.product)
    for path,data in ((args.output,trace),(args.otlp,otlp)):
        path.parent.mkdir(parents=True,exist_ok=True)
        path.write_text(json.dumps(data,ensure_ascii=False,indent=2)+"\n",encoding="utf-8")
        print(path)

if __name__=="__main__":
    main()
