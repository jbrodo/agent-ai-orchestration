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

    def send(self, source, target, kind, payload, start, duration=600):
        self.events.append(dict(id=f"e{len(self.events)+1}", source=source,
            target=target, kind=kind, payload=payload, start_ms=start,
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

PATTERNS=(tool_calling,parallel,handoff)
