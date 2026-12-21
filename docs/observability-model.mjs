import {validateTrace,waterfallRows} from './replay.mjs';

/** No fake telemetry: captured spans and virtual messages are kept separate. */
export function traceDashboard(trace){
 validateTrace(trace);
 const rows=trace.telemetry?waterfallRows(trace.telemetry):[];
 const services=[...new Set(rows.map(s=>s.service))].sort();
 return {trace,rows,services,virtualMs:trace.duration_ms,measuredMs:trace.telemetry?.duration_ms??null,errors:rows.filter(s=>s.status==='error').length};
}
export function filterSpans(rows,{service='',status='',search=''}={}){
 const q=search.trim().toLowerCase();
 return rows.filter(s=>(!service||s.service===service)&&(!status||s.status===status)&&(!q||[s.name,s.service,s.id,s.trace_id].some(value=>value.toLowerCase().includes(q))));
}
export function groupServices(rows){
 const groups=new Map();
 for(const span of rows){
  if(!groups.has(span.service))groups.set(span.service,{service:span.service,count:0,errors:0,sumMs:0,spans:[]});
  const g=groups.get(span.service);g.count++;g.errors+=Number(span.status==='error');g.sumMs+=span.duration;g.spans.push(span);
 }
 return [...groups.values()].sort((a,b)=>a.service.localeCompare(b.service));
}
/** Edges are actual cross-service parent/child relations, not inferred network bytes. */
export function serviceEdges(rows){
 const byId=new Map(rows.map(s=>[s.id,s])),edges=new Map();
 for(const s of rows){
  const parent=byId.get(s.parent_id);
  if(!parent||parent.service===s.service)continue;
  const key=JSON.stringify([parent.service,s.service]);
  if(!edges.has(key))edges.set(key,{source:parent.service,target:s.service,count:0});
  edges.get(key).count++;
 }
 return [...edges.values()];
}
export function parseDashboardFile(text){
 const json=JSON.parse(text);
 if(Array.isArray(json))throw Error('Importa una singola trace v1, non un elenco.');
 return traceDashboard(json).trace;
}
