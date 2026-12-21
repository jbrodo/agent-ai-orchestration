import {validateTrace,frame} from './replay.mjs';
export const RUNTIME_IDS=['pydantic-ai','strands','langchain','langgraph'];
export const ARCHITECTURES={
 'pydantic-ai':{focus:'Agent tipizzato',mechanism:'FunctionModel + tool_plain',path:['Agent','FunctionModel','Tool callback','Agent'],difference:'Il runtime valida gli argomenti del tool; il modello locale legge il ToolReturnPart.'},
 strands:{focus:'Eventi streaming',mechanism:'Agent + provider Model',path:['Agent','Model.stream','Tool callback','Agent'],difference:'Il provider emette eventi di tool use; il secondo turno legge il toolResult nella cronologia.'},
 langchain:{focus:'Loop di messaggi',mechanism:'create_agent + BaseChatModel',path:['Agent','ChatModel','Tool callback','Agent'],difference:'Il modello locale emette una AIMessage con tool_calls e legge il ToolMessage restituito dal runtime.'},
 langgraph:{focus:'Stato esplicito',mechanism:'StateGraph + TypedDict',path:['START','Nodo stock','Callback locale','END'],difference:'Il nodo riceve lo stato e restituisce stock. Non c’è un modello che decida se chiamare il tool.'}
};
export function validateArena(data){
 if(data?.schema_version!==1||data.kind!=='framework-arena'||data.timing!=='virtual'||data.capture!=='executed local scripted SDKs'||!Array.isArray(data.runtimes)||data.runtimes.length!==4||!Array.isArray(data.products)||data.products.length!==2)throw Error('Fixture Arena non valida');
 const ids=data.runtimes.map(r=>r.id);
 if(new Set(ids).size!==4||!RUNTIME_IDS.every(k=>ids.includes(k)))throw Error('Runtime non validi');
 if(data.products[0]?.id!=='ABC'||data.products[0].stock!==42||data.products[1]?.id!=='XYZ'||data.products[1].stock!==7)throw Error('Prodotti non validi');
 for(const r of data.runtimes){
  if(typeof r.name!=='string'||typeof r.version!=='string'||!r.version||typeof r.source!=='string'||typeof r.source_path!=='string'||!/^lab\/adapters\/[a-z_]+\.py$/.test(r.source_path))throw Error('Sorgente runtime mancante');
  for(const p of data.products){
   const t=validateTrace(r.traces?.[p.id]);
   if(t.mode!=='framework-mock'||t.provenance?.version!==r.version||t.provenance?.framework!==r.name||t.provenance?.timing!=='virtual'||t.telemetry||t.result?.product_id!==p.id||t.result?.stock!==p.stock)throw Error('Contratto non verificato');
   const kinds=t.events.map(e=>e.kind);
   if(kinds.join(',')!=='request,tool.call,tool.result,response'||t.events[1].payload?.product_id!==p.id||t.events[2].payload?.stock!==p.stock)throw Error('Callback non verificato');
  }
 }
 return data;
}
export function arenaRun(data,product){
 if(!data.products.some(p=>p.id===product))throw Error('Prodotto sconosciuto');
 const rows=data.runtimes.map(runtime=>({runtime,trace:runtime.traces[product]}));
 return {product,rows,duration:Math.max(...rows.map(r=>r.trace.duration_ms)),boundaries:[...new Set(rows.flatMap(r=>r.trace.events.flatMap(e=>[e.start_ms,e.end_ms])))].sort((a,b)=>a-b)};
}
export function arenaFrame(run,time){return run.rows.map(({runtime,trace})=>({runtime,trace,...frame(trace,time)}))}
export function selectedTraces(run){return run.rows.map(r=>r.trace)}
