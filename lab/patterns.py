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

def react_loop(available=True, limit=3):
    """Scripted public decision/action/observation loop; no hidden model reasoning."""
    t=Trace("react-loop","ReAct · Action / Observation","L'agente sceglie un'azione in base all'osservazione precedente.",
        "Il prossimo tool dipende dall'output osservato; un limite esplicito impedisce loop infiniti.",
        [node("user","Utente","human",90,170),node("agent","Agent","agent",310,170),node("search","Catalog","tool",590,80),node("stock","Stock","tool",590,260)])
    end=t.send("user","agent","request",{"query":"penna blu"},0)
    product=None; qty=None; actions=0
    while actions<limit:
        if product is None:
            actions+=1; end=t.send("agent","search","tool.call",{"query":"penna blu"},end)
            product="P01" if available else None
            end=t.send("search","agent","observation",{"product":product},end,status="ok" if product else "error")
        else:
            actions+=1; end=t.send("agent","stock","tool.call",{"id":product},end)
            qty=7;end=t.send("stock","agent","observation",{"stock":qty},end);break
    t.result={"stock":qty,"actions":actions,"status":"done" if qty is not None else "limit"}
    t.send("agent","user","response",t.result,end,status="ok" if qty is not None else "error")
    return t.export()

def planner_executor(valid=True):
    t=Trace("planner-executor","Planner–Executor","Il planner produce un piano strutturato, l'executor valida e segue i passi.",
        "Il piano è un artefatto verificabile, distinto dal codice che lo esegue.",
        [node("user","Utente","human",90,170),node("plan","Planner","agent",300,75),node("exec","Executor","agent",300,265),node("tool","Stock Tool","tool",590,170)])
    end=t.send("user","plan","request",{"goal":"stock ABC"},0)
    plan=[{"action":"lookup","id":"ABC"} if valid else {"action":"delete","id":"ABC"}]
    end=t.send("plan","exec","plan",{"steps":plan},end)
    if all(s["action"]=="lookup" for s in plan):
        results=[]
        for step in plan:
            end=t.send("exec","tool","tool.call",step,end)
            results.append({"stock":42});end=t.send("tool","exec","tool.result",results[-1],end)
        t.result={"results":results,"accepted":True}
    else:t.result={"accepted":False,"error":"action_not_allowed"}
    t.send("exec","user","response",t.result,end,status="ok" if t.result["accepted"] else "error")
    return t.export()

def evaluator_optimizer(limit=3):
    t=Trace("evaluator-optimizer","Evaluator–Optimizer","Una bozza riceve feedback da un valutatore fino a una soglia.",
        "Separare generazione e criterio di verifica; fissare il numero massimo di revisioni.",
        [node("user","Utente","human",90,170),node("writer","Optimizer","agent",315,170),node("eval","Evaluator","agent",590,170)])
    end=t.send("user","writer","request",{"required":["titolo","fonte"]},0)
    fields=["titolo"]; passed=False; rounds=0
    for _ in range(limit):
        rounds+=1
        end=t.send("writer","eval","candidate",{"fields":list(fields),"round":rounds},end)
        missing=[x for x in ["titolo","fonte"] if x not in fields];passed=not missing
        end=t.send("eval","writer","feedback",{"accepted":passed,"missing":missing},end,status="ok" if passed else "error")
        if passed:break
        fields.extend(missing)
    t.result={"accepted":passed,"rounds":rounds}
    t.send("writer","user","response",t.result,end,status="ok" if passed else "error")
    return t.export()

def reflection():
    t=Trace("reflection","Reflection · Self-check","Lo stesso agente controlla una propria risposta con un criterio esplicito.",
        "Il self-check non è una valutazione indipendente; qui il controllo si basa su un calcolo verificabile.",
        [node("user","Utente","human",90,170),node("agent","Writer","agent",315,170),node("check","Calculator","tool",590,170)])
    end=t.send("user","agent","request",{"quantity":3,"price":15},0)
    draft=40
    end=t.send("agent","check","verify",{"draft":draft,"quantity":3,"price":15},end)
    total=3*15;end=t.send("check","agent","observation",{"expected":total,"matches":draft==total},end,status="error" if draft!=total else "ok")
    t.result={"initial":draft,"corrected":total,"revision":draft!=total}
    t.send("agent","user","response",t.result,end)
    return t.export()

def swarm():
    t=Trace("swarm","Swarm · Peer Handoff","Gli agenti coordinano il passaggio senza un supervisor centrale.",
        "Ogni peer sceglie il successivo in base alle capacità; un insieme visited evita cicli.",
        [node("user","Utente","human",90,170),node("triage","Triage","agent",310,75),node("stock","Stock Peer","agent",590,75),node("ship","Ship Peer","agent",590,260)])
    end=t.send("user","triage","request",{"needs":["stock","shipping"]},0)
    capabilities={"stock":"stock","shipping":"ship"};owner="triage";visited={owner};results={}
    for need in ["stock","shipping"]:
        peer=capabilities[need]
        if peer in visited:break
        visited.add(peer);end=t.send(owner,peer,"handoff",{"need":need,"context":dict(results)},end)
        results[need]={"stock":42,"shipping":2}[need];owner=peer
    t.result={"values":results,"owner":owner}
    t.send(owner,"user","response",t.result,end)
    return t.export()

def debate():
    t=Trace("debate","Multi-Agent Debate","Due specialisti discutono proposte incompatibili; un arbitro applica un criterio.",
        "Il disaccordo è esplicito. Il risultato dipende dal criterio di arbitraggio, non dal numero di agenti.",
        [node("user","Utente","human",90,170),node("judge","Judge","agent",300,170),node("a","Speed","agent",580,75),node("b","Cost","agent",580,265)])
    end=t.send("user","judge","request",{"max_cost":10,"goal":"minimize_days"},0)
    a=t.send("judge","a","delegate",{"focus":"speed"},end);b=t.send("judge","b","delegate",{"focus":"cost"},end)
    proposals={"a":{"cost":15,"days":1},"b":{"cost":8,"days":3}}
    a=t.send("a","b","proposal",proposals["a"],a);b=t.send("b","a","proposal",proposals["b"],b)
    a=t.send("a","judge","argument",proposals["a"],a);b=t.send("b","judge","argument",proposals["b"],b)
    winner=min((k for k,p in proposals.items() if p["cost"]<=10),key=lambda k:proposals[k]["days"])
    t.result={"winner":winner,**proposals[winner]}
    t.send("judge","user","response",t.result,max(a,b))
    return t.export()

def blackboard():
    t=Trace("blackboard","Blackboard","Specialisti indipendenti collaborano leggendo e scrivendo uno stato comune.",
        "Versioni e scritture condizionali impediscono aggiornamenti persi; la lavagna non è una chat.",
        [node("user","Utente","human",90,170),node("board","Blackboard","tool",350,170),node("a","Stock Agent","agent",590,75),node("b","Price Agent","agent",590,265)])
    end=t.send("user","board","request",{"product":"ABC"},0);state={};version=0
    # Both agents read version zero before either write.
    snapshots={}
    for agent in ("a","b"):
        read=t.send(agent,"board","read",{},end)
        snapshots[agent]=t.send("board",agent,"snapshot",{"version":0,"state":{}},read)
    end=max(snapshots.values())
    for agent,key,value in [("a","stock",42),("b","price",15)]:
        expected=0
        end=t.send(agent,"board","compare_and_set",{"expected_version":expected,key:value},end)
        if expected!=version:
            end=t.send("board",agent,"conflict",{"actual_version":version},end,status="error")
            end=t.send(agent,"board","read",{},end)
            end=t.send("board",agent,"snapshot",{"version":version,"state":dict(state)},end)
            expected=version
            end=t.send(agent,"board","compare_and_set",{"expected_version":expected,key:value},end)
        if expected==version:state[key]=value;version+=1
        end=t.send("board",agent,"ack",{"version":version},end)
    t.result={"state":state,"version":version}
    t.send("board","user","response",t.result,end)
    return t.export()

def dynamic_dag(needs_shipping=True):
    t=Trace("dynamic-dag","Dynamic DAG","Il coordinatore costruisce un grafo di attività a partire dalla richiesta.",
        "Il DAG nasce a runtime; le dipendenze impongono il join prima dell'aggregazione.",
        [node("user","Utente","human",90,170),node("manager","Coordinator","agent",305,170),node("stock","Stock","agent",590,75),node("ship","Shipping","agent",590,265)])
    end=t.send("user","manager","request",{"shipping":needs_shipping},0)
    required=["stock"]+(["ship"] if needs_shipping else []);ends=[];results={}
    for task in required:
        start=t.send("manager",task,"delegate",{"deps":[]},end)
        results[task]=42 if task=="stock" else 2
        ends.append(t.send(task,"manager","result",{task:results[task]},start,700 if task=="stock" else 1000))
    t.result={"dag":{**{k:[] for k in required},"join":required},"values":results}
    t.send("manager","user","response",t.result,max(ends))
    return t.export()

def pubsub():
    t=Trace("pubsub","Pub/Sub","Un produttore pubblica un evento a un broker che lo distribuisce agli iscritti.",
        "Il produttore non conosce i consumer; la consegna e gli acknowledgment sono distinti.",
        [node("producer","Producer","agent",90,170),node("broker","Broker","tool",310,170),node("a","Inventory","agent",590,75),node("b","Analytics","agent",590,265)])
    subscribers=["a","b"];event={"event_id":"order-1","topic":"orders"}
    end=t.send("producer","broker","publish",event,0)
    ack=t.send("broker","producer","accepted",{"queued":True},end);acks=[]
    for subscriber in subscribers:
        delivery=t.send("broker",subscriber,"deliver",event,end)
        acks.append(t.send(subscriber,"broker","ack",{"event_id":event["event_id"]},delivery))
    t.result={"accepted_at":ack,"acknowledged":subscribers,"completed_at":max(acks)}
    return t.export()

def saga(fail=True):
    t=Trace("saga","Saga · Compensation","Una prenotazione fallita attiva una compensazione della fase già completata.",
        "La compensazione è una nuova azione applicativa, non un rollback atomico distribuito.",
        [node("user","Utente","human",90,170),node("coord","Coordinator","agent",310,170),node("stock","Stock","tool",590,75),node("ship","Shipping","tool",590,265)])
    end=t.send("user","coord","request",{"order":"ABC"},0)
    end=t.send("coord","stock","reserve",{"quantity":1},end);reserved=True
    end=t.send("stock","coord","result",{"reserved":reserved},end)
    end=t.send("coord","ship","reserve",{},end)
    end=t.send("ship","coord","result",{"reserved":not fail},end,status="error" if fail else "ok")
    if fail:
        end=t.send("coord","stock","compensate",{"release":1},end);reserved=False
        end=t.send("stock","coord","result",{"reserved":reserved},end)
    t.result={"stock_reserved":reserved,"shipping_reserved":not fail,"status":"compensated" if fail else "done"}
    t.send("coord","user","response",t.result,end)
    return t.export()

def checkpoint_resume():
    t=Trace("checkpoint-resume","Checkpoint / Resume","Un worker interrompe il processo e riparte dall'ultimo checkpoint confermato.",
        "Il checkpoint conserva il progresso logico; gli effetti esterni richiedono anche idempotenza.",
        [node("user","Utente","human",90,170),node("worker","Worker","agent",305,170),node("store","Checkpoint","tool",590,170)])
    end=t.send("user","worker","request",{"steps":[1,2,3]},0)
    done=[1,2];checkpoint={"completed":list(done)}
    end=t.send("worker","store","save",checkpoint,end)
    end=t.send("store","worker","ack",{"saved":True},end)
    end=t.send("worker","user","interrupted",{"reason":"worker_restart"},end,status="error")
    done=[];end=t.send("worker","store","load",{},end)
    done=list(checkpoint["completed"]);end=t.send("store","worker","snapshot",checkpoint,end)
    resumed=[x for x in [1,2,3] if x not in done];done.extend(resumed)
    t.result={"completed":done,"resumed":resumed};t.send("worker","user","response",t.result,end)
    return t.export()

def idempotency():
    t=Trace("idempotency","Idempotency Key","Una risposta persa induce un retry con la stessa chiave, senza replicare l'effetto.",
        "Il servizio associa chiave e risultato: una richiesta ripetuta non modifica di nuovo lo stato.",
        [node("user","Utente","human",90,170),node("agent","Order Agent","agent",315,170),node("tool","Order API","tool",590,170)])
    end=t.send("user","agent","request",{"order":"ABC"},0);saved={};effects=0
    for attempt in [1,2]:
        key="order-ABC";end=t.send("agent","tool","create",{"key":key,"attempt":attempt},end)
        duplicate=key in saved
        if not duplicate:effects+=1;saved[key]={"order_id":"O1"}
        end=t.send("tool","agent","timeout" if attempt==1 else "result",{"lost":True} if attempt==1 else {**saved[key],"duplicate":duplicate},end,status="error" if attempt==1 else "ok")
    t.result={**saved[key],"effects":effects,"attempts":2}
    t.send("agent","user","response",t.result,end)
    return t.export()

PATTERNS=(tool_calling,parallel,handoff,sequential,route,agents_as_tools,retry_fallback,mcp_simulation,react_loop,planner_executor,evaluator_optimizer,reflection,swarm,debate,blackboard,dynamic_dag,pubsub,saga,checkpoint_resume,idempotency)
