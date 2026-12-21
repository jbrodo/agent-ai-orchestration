"""Run optional framework implementations with local fake models, no API keys.

Writes normalized traces only after the actual callback and final output pass
the shared contract. Does not fabricate results for missing SDKs.
"""
import argparse
import importlib
import importlib.metadata
import json
import os
from unittest.mock import patch
from pathlib import Path
from .patterns import Trace, node
from .stock import lookup_stock

ADAPTERS={
    "pydantic-ai":("pydantic_ai","pydantic-ai-slim","Pydantic AI","pydantic_adapter"),
    "strands":("strands","strands-agents","Strands Agents","strands_adapter"),
    "langchain":("langchain","langchain","LangChain","langchain_adapter"),
    "langgraph":("langgraph","langgraph","LangGraph","langgraph_adapter"),
}

def run_adapter(name, product_id="ABC", *, executor=None):
    # Scoped configuration so this demo cannot disable telemetry for a
    # subsequent independent SDK demonstration in the same process.
    flags={"OTEL_SDK_DISABLED":"true","LANGSMITH_TRACING":"false",
           "LANGCHAIN_TRACING_V2":"false","LANGCHAIN_TRACING":"false",
           "PYDANTIC_AI_NO_VERSION_CHECK":"1","PYDANTIC_AI_NO_BANNER":"1",
           "AWS_EC2_METADATA_DISABLED":"true"}
    with patch.dict(os.environ,flags):
        return _run_adapter(name,product_id,executor=executor)

def _run_adapter(name, product_id, *, executor=None):
    sdk,distribution,label,module=ADAPTERS[name]
    expected=lookup_stock(product_id).stock
    provenance={"framework":label,"model":"scripted / local" if name!="langgraph" else "none",
                "timing":"virtual","capture":"tool callback"}
    if executor is None:
        provenance["version"]=importlib.metadata.version(distribution)
        executor=importlib.import_module(f"lab.adapters.{module}").run
    trace=Trace(f"{name}-stock",f"Tool Calling · {label}",
        "Stesso contratto inventario, eseguito con il runtime selezionato.",
        "Il risultato è verificato insieme all'effettiva invocazione del callback. Nessun LLM esterno.",
        [node("user","Utente","human",100,170),node("agent",label,"agent",350,170),node("tool","Stock Tool","tool",600,170)])
    end=trace.send("user","agent","request",{"product_id":product_id},0)
    calls=[]

    def lookup(argument):
        nonlocal end
        if argument!=product_id:
            raise ValueError("Scripted model called with unexpected argument")
        calls.append(argument)
        end=trace.send("agent","tool","tool.call",{"product_id":argument},end)
        result=lookup_stock(argument).stock
        end=trace.send("tool","agent","tool.result",{"stock":result},end)
        return result

    outcome=executor(product_id,lookup)
    if calls!=[product_id] or outcome!=expected:
        raise RuntimeError(f"{label}: expected exactly one tool call and verified output")
    trace.result={"product_id":product_id,"stock":outcome}
    trace.send("agent","user","response",trace.result,end)
    data=trace.export()
    data.update(mode="framework-mock" if provenance.get("version") else "synthetic",
                provenance=provenance)
    return data

def main():
    parser=argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--framework",choices=[*ADAPTERS,"all"],default="all")
    parser.add_argument("--product",default="ABC")
    parser.add_argument("--output",type=Path,default=Path("build/framework-traces.json"))
    args=parser.parse_args()
    names=list(ADAPTERS) if args.framework=="all" else [args.framework]
    traces=[]
    failures=[]
    for name in names:
        if importlib.util.find_spec(ADAPTERS[name][0]) is None:
            failures.append(f"{name}: SDK missing (see requirements-lab.txt)")
            continue
        try:
            traces.append(run_adapter(name,args.product))
        except Exception as exc:
            failures.append(f"{name}: {type(exc).__name__}: {exc}")
    if traces:
        args.output.parent.mkdir(exist_ok=True,parents=True)
        args.output.write_text(json.dumps(traces,ensure_ascii=False,indent=2)+"\n",encoding="utf-8")
        print(args.output)
    for problem in failures:
        print(problem)
    return int(bool(failures))

if __name__=="__main__":
    raise SystemExit(main())
