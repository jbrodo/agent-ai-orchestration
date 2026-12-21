"""Generate the public Framework Arena fixture from executed local adapters.

A Python socket guard denies Internet sockets and DNS during generation; this
is a test guard, not a process sandbox. No fixture is written unless all eight
runs pass the shared contract. Adapter source is embedded verbatim for study.
"""
import argparse
from contextlib import contextmanager
import json
from pathlib import Path
import socket
from unittest.mock import patch
from .compare import ADAPTERS, run_adapter
from .stock import lookup_stock

PRODUCTS=("ABC","XYZ")
ROOT=Path(__file__).resolve().parents[1]

@contextmanager
def offline_guard():
    attempted=[]
    original_connect=socket.socket.connect
    original_connect_ex=socket.socket.connect_ex
    original_sendto=socket.socket.sendto
    def guard(original):
        def checked(sock,*args,**kwargs):
            if sock.family in (socket.AF_INET,socket.AF_INET6):
                attempted.append("socket")
                raise OSError("Arena network blocked")
            return original(sock,*args,**kwargs)
        return checked
    def dns(*args,**kwargs):
        attempted.append("dns")
        raise OSError("Arena DNS blocked")
    with patch.object(socket.socket,"connect",guard(original_connect)), \
         patch.object(socket.socket,"connect_ex",guard(original_connect_ex)), \
         patch.object(socket.socket,"sendto",guard(original_sendto)), \
         patch.object(socket,"getaddrinfo",dns), \
         patch.object(socket,"gethostbyname",dns), \
         patch.object(socket,"gethostbyname_ex",dns):
        yield
    if attempted:
        raise RuntimeError("Arena attempted network access; fixture not published")

def build_arena():
    runtimes=[]
    with offline_guard():
        for key,(_,distribution,label,module) in ADAPTERS.items():
            traces={product:run_adapter(key,product) for product in PRODUCTS}
            version=traces[PRODUCTS[0]]["provenance"]["version"]
            if any(t["mode"]!="framework-mock" or t["provenance"]["version"]!=version
                   for t in traces.values()):
                raise RuntimeError("Unverified runtime")
            path=f"lab/adapters/{module}.py"
            runtimes.append({"id":key,"name":label,"distribution":distribution,
                             "version":version,"source_path":path,
                             "source":(ROOT/path).read_text(encoding="utf-8"),"traces":traces})
    return {"schema_version":1,"kind":"framework-arena","capture":"executed local scripted SDKs",
            "timing":"virtual","products":[{"id":p,"stock":lookup_stock(p).stock} for p in PRODUCTS],
            "runtimes":runtimes}

def main():
    parser=argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--output",type=Path,default=Path("build/framework-arena.json"))
    args=parser.parse_args()
    fixture=build_arena()
    args.output.parent.mkdir(exist_ok=True,parents=True)
    args.output.write_text(json.dumps(fixture,ensure_ascii=False,indent=2)+"\n",encoding="utf-8")
    print(f"{args.output}: {len(fixture['runtimes'])*len(PRODUCTS)} verified runs")

if __name__=="__main__":
    main()
