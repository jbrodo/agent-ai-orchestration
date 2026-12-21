"""Deterministic executable models. Times are virtual milliseconds, not wall-clock."""
from dataclasses import dataclass, field

@dataclass
class Trace:
    id: str
    title: str
    description: str
    takeaway: str
    nodes: list
    events: list = field(default_factory=list)
    result: dict = field(default_factory=dict)

    def send(self, source, target, kind, payload, start, duration=600, status="ok"):
        self.events.append(dict(id=f"e{len(self.events)+1}", source=source,
            target=target, kind=kind, payload=payload, status=status, start_ms=start,
            end_ms=start+duration))
        return start+duration

    def export(self):
        return dict(schema_version=1, mode="synthetic", id=self.id,
            title=self.title, description=self.description, takeaway=self.takeaway,
            nodes=self.nodes, events=sorted(self.events, key=lambda e:e["start_ms"]),
            duration_ms=max(e["end_ms"] for e in self.events), result=self.result)

def node(id, label, role, x, y):
    return dict(id=id, label=label, role=role, x=x, y=y)

def tool_calling():
    t=Trace("tool-calling","Tool Calling","Un agente interroga uno strumento deterministico.",
        "L'agente mantiene il controllo; il tool esegue un'operazione senza decidere il prossimo passo.",
        [node("user","Utente","human",100,170),node("agent","Order Agent","agent",350,170),
        node("tool","Stock Tool","tool",600,170)])
    end=t.send("user","agent","request",{"product":"ABC"},0)
    end=t.send("agent","tool","tool.call",{"product":"ABC"},end)
    stock={"ABC":42}["ABC"]
    end=t.send("tool","agent","tool.result",{"stock":stock},end)
    t.result={"stock":stock}
    t.send("agent","user","response",t.result,end)
    return t.export()

def parallel():
    t=Trace("parallel","Parallel Fan-out / Fan-in","Il supervisore delega due attività indipendenti e attende entrambe.",
        "Il join è una barriera: il risultato aggregato può partire solo dopo il completamento dei due rami.",
        [node("user","Utente","human",95,170),node("manager","Supervisor","agent",310,170),
        node("stock","Stock Agent","agent",590,80),node("delivery","Delivery Agent","agent",590,260)])
    end=t.send("user","manager","request",{"product":"ABC"},0)
    a=t.send("manager","stock","delegate",{"product":"ABC"},end)
    b=t.send("manager","delivery","delegate",{"product":"ABC"},end)
    stock=42
    days=2
    a=t.send("stock","manager","result",{"stock":stock},a,700)
    b=t.send("delivery","manager","result",{"days":days},b,1100)
    t.result={"stock":stock,"delivery_days":days}
    t.send("manager","user","response",t.result,max(a,b))
    return t.export()

def handoff():
    t=Trace("handoff","Handoff","Un agente di triage trasferisce la richiesta a Billing.",
        "A differenza della delega come tool, la responsabilità della risposta finale passa al nuovo agente.",
        [node("user","Utente","human",100,170),node("triage","Triage","agent",350,75),
        node("billing","Billing Agent","agent",600,250)])
    end=t.send("user","triage","request",{"issue":"invoice"},0)
    owner="triage"
    if owner=="triage":
        owner="billing"
        end=t.send("triage",owner,"handoff",{"issue":"invoice","owner":owner},end)
    t.result={"owner":owner,"status":"in_review"}
    t.send(owner,"user","response",t.result,end,900)
    return t.export()

def sequential():
    t=Trace("sequential","Sequential Pipeline","Tre specialisti elaborano una richiesta in ordine fisso.",
        "Ogni fase dipende dall'output della precedente. Il codice, non il modello, decide l'ordine.",
        [node("user","Utente","human",90,170),node("read","Reader","agent",265,75),
        node("check","Validator","agent",440,75),node("write","Writer","agent",610,170)])
    end=t.send("user","read","request",{"order":"ABC"},0)
    order={"order":"ABC","quantity":2,"price":15}
    end=t.send("read","check","result",order,end)
    total=order["quantity"]*order["price"]
    end=t.send("check","write","result",{"total":total,"valid":True},end)
    t.result={"summary":f"Ordine ABC: {total} EUR","valid":True}
    t.send("write","user","response",t.result,end)
    return t.export()

def route(issue="invoice"):
    t=Trace("router","Router","Un router seleziona un solo agente specializzato.",
        "Il router controlla la destinazione; gli altri rami restano inattivi. Qui la scelta è deterministica.",
        [node("user","Utente","human",95,170),node("router","Router","agent",310,170),
        node("billing","Billing","agent",590,80),node("support","Support","agent",590,260)])
    end=t.send("user","router","request",{"issue":issue},0)
    destination="billing" if issue=="invoice" else "support"
    end=t.send("router",destination,"route",{"issue":issue},end)
    t.result={"assigned_to":destination,"status":"received"}
    end=t.send(destination,"router","result",t.result,end)
    t.send("router","user","response",t.result,end)
    return t.export()

def agents_as_tools():
    t=Trace("agents-as-tools","Agents as Tools","Il supervisore chiama uno specialista come fosse un tool.",
        "Lo specialista restituisce un risultato; il supervisore conserva la responsabilità della risposta finale.",
        [node("user","Utente","human",95,170),node("manager","Supervisor","agent",350,170),
        node("expert","Pricing Agent","agent",600,170)])
    end=t.send("user","manager","request",{"quantity":3},0)
    end=t.send("manager","expert","agent.call",{"quantity":3},end)
    quote=3*15
    end=t.send("expert","manager","agent.result",{"quote_eur":quote},end)
    t.result={"quote_eur":quote,"owner":"manager"}
    t.send("manager","user","response",t.result,end)
    return t.export()

def retry_fallback():
    t=Trace("retry-fallback","Retry / Fallback","Un tool principale fallisce; dopo un tentativo limitato si usa il backup.",
        "Un retry limitato su operazioni di sola lettura evita cicli infiniti. Il fallback restituisce dati marcati come tali.",
        [node("user","Utente","human",95,170),node("manager","Order Agent","agent",310,170),
        node("primary","Primary API","tool",590,80),node("backup","Backup API","tool",590,260)])
    end=t.send("user","manager","request",{"product":"ABC"},0)
    for attempt in (1,2):
        end=t.send("manager","primary","tool.call",{"attempt":attempt},end)
        end=t.send("primary","manager","tool.error",{"error":"timeout","attempt":attempt},end,status="error")
        if attempt==1:
            end+=300 # virtual backoff, no real sleeping
    end=t.send("manager","backup","fallback",{"product":"ABC"},end)
    end=t.send("backup","manager","tool.result",{"stock":40,"source":"cache","fresh":False},end)
    t.result={"stock":40,"fresh":False,"source":"cache","attempts":2}
    t.send("manager","user","response",t.result,end)
    return t.export()

def mcp_simulation():
    t=Trace("mcp-simulation","MCP Discovery / Call","Simulazione del discovery e di una chiamata MCP tra client e server.",
        "MCP standardizza l'interfaccia dei tool. Questa traccia educativa non è traffico JSON-RPC reale e presuppone una sessione inizializzata.",
        [node("host","AI Host","agent",95,170),node("client","MCP Client","agent",310,170),
        node("server","MCP Server","tool",590,170)])
    end=t.send("host","client","request",{"intent":"stock ABC"},0)
    end=t.send("client","server","tools/list",{},end)
    end=t.send("server","client","tools/list.result",{"tools":[{"name":"get_stock"}]},end)
    end=t.send("client","server","tools/call",{"name":"get_stock","arguments":{"id":"ABC"}},end)
    end=t.send("server","client","tools/call.result",{"stock":42},end)
    t.result={"stock":42,"protocol":"MCP (simulazione)"}
    t.send("client","host","response",t.result,end)
    return t.export()

PATTERNS=(tool_calling,parallel,handoff,sequential,route,agents_as_tools,retry_fallback,mcp_simulation)
