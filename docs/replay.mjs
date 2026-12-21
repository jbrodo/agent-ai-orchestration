/** Pure replay math shared by the UI and dependency-free Node tests. */
export function clampTime(trace, value) {
  return Math.max(0, Math.min(trace.duration_ms, Number.isFinite(value) ? Math.round(value) : 0));
}
export function eventState(event, time) {
  return {active: time >= event.start_ms && time < event.end_ms,
    done: time >= event.end_ms,
    progress: Math.max(0, Math.min(1, (time-event.start_ms)/(event.end_ms-event.start_ms)))};
}
export function nextStep(trace,time) {
  const boundaries=[...new Set(trace.events.flatMap(e=>[e.start_ms,e.end_ms]))].sort((a,b)=>a-b);
  return boundaries.find(t=>t>time)??trace.duration_ms;
}
export function frame(trace,time) {
  const t=clampTime(trace,time);
  return {time:t,complete:t>=trace.duration_ms,active:trace.events.filter(e=>eventState(e,t).active),
    completed:trace.events.filter(e=>eventState(e,t).done)};
}
/** Validate incoming trace shape before rendering untrusted JSON locally. */
export function validateTrace(t) {
  const validText=v=>typeof v==="string"&&v.length>0&&v.length<=1000;
  if(!t||t.schema_version!==1||!validText(t.id)||!validText(t.title)||
    !validText(t.description)||!validText(t.takeaway)||
    !["synthetic","local-mcp","local-a2a","framework-mock"].includes(t.mode)||
    !Number.isInteger(t.duration_ms)||t.duration_ms<1||t.duration_ms>120000||
    !Array.isArray(t.nodes)||t.nodes.length<1||t.nodes.length>20||
    !Array.isArray(t.events)||t.events.length<1||t.events.length>200||
    !Object.hasOwn(t,"result")) throw Error("Formato trace v1 non valido");
  const nodes=new Set(),events=new Set();
  for(const n of t.nodes){
    if(!n||!validText(n.id)||nodes.has(n.id)||!validText(n.label)||
      !["agent","tool","human"].includes(n.role)||
      !Number.isFinite(n.x)||n.x<0||n.x>700||!Number.isFinite(n.y)||n.y<0||n.y>340)
      throw Error("Nodo non valido");
    nodes.add(n.id);
  }
  for(const e of t.events){
    if(!e||!validText(e.id)||events.has(e.id)||!nodes.has(e.source)||!nodes.has(e.target)||
      !validText(e.kind)||!["ok","error"].includes(e.status)||
      !Number.isInteger(e.start_ms)||!Number.isInteger(e.end_ms)||
      e.start_ms<0||e.start_ms>=e.end_ms||e.end_ms>t.duration_ms||
      !Object.hasOwn(e,"payload")) throw Error("Evento non valido");
    events.add(e.id);
  }
  if(Math.max(...t.events.map(e=>e.end_ms))!==t.duration_ms)throw Error("Durata incoerente");
  if(t.telemetry!==undefined)validateTelemetry(t.telemetry);
  return t;
}

/** Parent/child span waterfall; measured time is independent of virtual replay. */
export function validateTelemetry(t) {
  if(!t||t.timing!=="measured"||!Number.isFinite(t.duration_ms)||
    t.duration_ms<=0||t.duration_ms>120000||
    !Array.isArray(t.spans)||t.spans.length<1||t.spans.length>100)
    throw Error("Telemetria non valida");
  const spans=new Map();
  for(const s of t.spans){
    if(!s||typeof s.id!=="string"||!/^[a-f0-9]{16}$/.test(s.id)||spans.has(s.id)||
      typeof s.trace_id!=="string"||!/^[a-f0-9]{32}$/.test(s.trace_id)||
      typeof s.name!=="string"||s.name.length>150||typeof s.service!=="string"||s.service.length>100||
      !["ok","error"].includes(s.status)||!Number.isFinite(s.start_ms)||!Number.isFinite(s.end_ms)||
      s.start_ms<0||s.end_ms<=s.start_ms||s.end_ms>t.duration_ms||
      !(s.parent_id===null||typeof s.parent_id==="string")) throw Error("Span non valido");
    spans.set(s.id,s);
  }
  for(const s of t.spans){
    let p=s.parent_id, seen=new Set([s.id]);
    while(p!==null){
      if(seen.has(p)||!spans.has(p)||spans.get(p).trace_id!==s.trace_id)throw Error("Gerarchia span non valida");
      seen.add(p);p=spans.get(p).parent_id;
    }
  }
  return t;
}
export function waterfallRows(telemetry) {
  validateTelemetry(telemetry);
  const byId=new Map(telemetry.spans.map(s=>[s.id,s]));
  return [...telemetry.spans].sort((a,b)=>a.start_ms-b.start_ms).map(s=>{
    let depth=0,p=s.parent_id;
    while(p!==null){depth++;p=byId.get(p).parent_id}
    return {...s,depth,duration:s.end_ms-s.start_ms,
      offset:s.start_ms/telemetry.duration_ms,
      width:(s.end_ms-s.start_ms)/telemetry.duration_ms};
  });
}
