const HEX_TRACE=/^[0-9a-f]{32}$/,HEX_SPAN=/^[0-9a-f]{16}$/,UUID=/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/;
const time=value=>{if(typeof value!=='string'||!/^\d{1,20}$/.test(value))throw Error('Timestamp nanosecondi non valido');return BigInt(value)};
export const TOOLS={
 otel:{name:'OpenTelemetry',focus:'Standard e trasporto',format:'OTLP HTTP/protobuf',note:'L’exporter ufficiale invia protobuf a un ricevitore HTTP loopback. Non è un Collector reale.'},
 logfire:{name:'Pydantic Logfire',focus:'Span applicativi',format:'OpenTelemetry in memoria',note:'Logfire.configure con send_to_logfire=False e un exporter in memoria. Nessun progetto cloud.'},
 langfuse:{name:'Langfuse',focus:'Osservazioni agent / tool',format:'OpenTelemetry in memoria',note:'SDK Langfuse v5 con osservazioni agent e tool, exporter personalizzato. Nessun backend Langfuse.'},
 langsmith:{name:'LangSmith',focus:'Run e gerarchia',format:'Run API JSON',note:'Client.create_run e update_run inviano JSON al ricevitore loopback. Gli identificativi nativi sono UUID.'}
};
export function normalizeSpans(spans,idType='hex'){
 if(!Array.isArray(spans)||spans.length<1||spans.length>100)throw Error('Sono richiesti da 1 a 100 span');
 const idRegex=idType==='uuid'?UUID:HEX_SPAN,traceRegex=idType==='uuid'?UUID:HEX_TRACE;
 const byId=new Map(),rows=[];
 for(const s of spans){
  if(typeof s.name!=='string'||!s.name||s.name.length>150||typeof s.id!=='string'||!idRegex.test(s.id)||!traceRegex.test(s.trace_id)||/^0+$/.test(s.id)||/^0+$/.test(s.trace_id)||byId.has(s.id)||!['ok','error'].includes(s.status)||!(s.parent_id===null||typeof s.parent_id==='string'&&idRegex.test(s.parent_id)))throw Error('Span non valido');
  const start=time(s.start_ns),end=time(s.end_ns);if(end<=start)throw Error('Durata non valida');
  const row={...s,start,end};byId.set(s.id,row);rows.push(row)
 }
 const trace=rows[0].trace_id;if(rows.some(s=>s.trace_id!==trace))throw Error('Importa una sola trace');
 if(rows.filter(s=>s.parent_id===null).length!==1)throw Error('Serve una radice unica');
 for(const s of rows){let p=s.parent_id,seen=new Set([s.id]),depth=0;while(p!==null){if(seen.has(p)||!byId.has(p))throw Error('Gerarchia span non valida');seen.add(p);p=byId.get(p).parent_id;depth++}s.depth=depth}
 const origin=rows.reduce((m,r)=>r.start<m?r.start:m,rows[0].start),finish=rows.reduce((m,r)=>r.end>m?r.end:m,rows[0].end),duration=Number(finish-origin)/1e6;
 if(!Number.isFinite(duration)||duration>120000)throw Error('Trace fuori dai limiti del laboratorio (120 s)');
 return {trace_id:trace,duration,rows:rows.sort((a,b)=>a.start<b.start?-1:a.start>b.start?1:a.depth-b.depth).map(({start,end,...s})=>({...s,offset:Number(start-origin)/1e6,duration:Number(end-start)/1e6}))}
}
export function validateArena(data){
 if(data?.schema_version!==1||data.kind!=='observability-arena'||data.timing!=='measured'||!Array.isArray(data.runtimes)||data.runtimes.length!==4)throw Error('Fixture non valida');
 const ids=data.runtimes.map(r=>r.id);if(new Set(ids).size!==4||!Object.keys(TOOLS).every(k=>ids.includes(k)))throw Error('SDK mancanti');
 for(const r of data.runtimes){
  if(typeof r.version!=='string'||typeof r.transport!=='string')throw Error('Provenienza mancante');
  for(const key of ['success','error']){
   const c=r.cases?.[key],t=normalizeSpans(c?.spans,r.id==='langsmith'?'uuid':'hex');
   if(t.rows.length!==2||t.rows[0].name!=='agent.run'||t.rows[1].name!=='inventory.lookup'||t.rows.some(s=>s.status!==(key==='error'?'error':'ok'))|| (key==='error'?c.result?.error!=='unknown_product':c.result?.stock!==42))throw Error('Caso non verificato');
  }
 }
 return data;
}
/** Strict subset: OTLP JSON hex IDs, one complete trace; attributes deliberately ignored. */
export function parseOtlp(raw){
 if(!raw||!Array.isArray(raw.resourceSpans))throw Error('Formato OTLP JSON non valido');
 const spans=[];
 for(const rs of raw.resourceSpans){
  if(!Array.isArray(rs.scopeSpans))throw Error('scopeSpans mancante');
  for(const ss of rs.scopeSpans){
   if(!Array.isArray(ss.spans))throw Error('spans mancante');
   for(const s of ss.spans){
    if(spans.length>=100)throw Error('Troppi span');
    const code=s.status?.code??0;if(![0,1,2,'STATUS_CODE_UNSET','STATUS_CODE_OK','STATUS_CODE_ERROR'].includes(code))throw Error('Status OTLP non valido');
    spans.push({name:s.name,trace_id:s.traceId,id:s.spanId,parent_id:s.parentSpanId||null,start_ns:s.startTimeUnixNano,end_ns:s.endTimeUnixNano,status:code===2||code==='STATUS_CODE_ERROR'?'error':'ok'});
   }
  }
 }
 return normalizeSpans(spans);
}
export function reducedOtlp(spans,service){
 normalizeSpans(spans);
 return {resourceSpans:[{resource:{attributes:[{key:'service.name',value:{stringValue:service}}]},scopeSpans:[{scope:{name:'agentic-patterns-lab'},spans:spans.map(s=>({name:s.name,traceId:s.trace_id,spanId:s.id,...(s.parent_id?{parentSpanId:s.parent_id}:{}),startTimeUnixNano:s.start_ns,endTimeUnixNano:s.end_ns,status:{code:s.status==='error'?2:0}}))}]}]};
}
