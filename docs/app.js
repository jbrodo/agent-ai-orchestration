import { animate } from './vendor/anime.esm.min.js';
import {clampTime,eventState,nextStep,frame,validateTrace,waterfallRows} from './replay.mjs';

const $=id=>document.getElementById(id);
const NS='http://www.w3.org/2000/svg';
const colors={human:'#b57929',agent:'#234e78',tool:'#0b8d7c'};
const reduced=matchMedia('(prefers-reduced-motion: reduce)').matches;
let traces=[], imported=new Set(), trace, cursor=0, animation=null, packetMap=new Map(), seats=new Map(), rows=new Map();
const svg=(tag,attrs,text)=>{const el=document.createElementNS(NS,tag);for(const [k,v] of Object.entries(attrs))el.setAttribute(k,v);if(text!==undefined)el.textContent=text;return el};
function stop(){if(animation){animation.cancel();animation=null}$('play').textContent=reduced?'Passo successivo':'Riproduci'}
function select(t){
 stop();trace=t;cursor=0;packetMap=new Map();seats=new Map();rows=new Map();
 $('mode').textContent=(imported.has(t.id)?'Importata · ':'')+({synthetic:'Simulazione', 'local-mcp':'MCP SDK locale', 'local-a2a':'A2A subset locale', 'framework-mock':'SDK con mock'}[t.mode]);
 $('title').textContent=t.title;$('description').textContent=t.description;$('takeaway').textContent=t.takeaway;
 $('seek').max=t.duration_ms;$('graph').replaceChildren(svg('title',{id:'graph-title'},t.title));
 $('events').replaceChildren();
 for(const n of t.nodes)seats.set(n.id,n);
 const edges=new Set();
 for(const e of t.events){
  const a=seats.get(e.source),b=seats.get(e.target),key=[a.id,b.id].sort().join(':');
  if(!edges.has(key)){edges.add(key);$('graph').append(svg('line',{x1:a.x,y1:a.y,x2:b.x,y2:b.y,stroke:'#a1b6ae','stroke-width':2,'stroke-dasharray':'5 5'}))}
 }
 for(const n of t.nodes){
  const g=svg('g',{transform:'translate('+n.x+' '+n.y+')'});
  g.append(svg('rect',{x:-72,y:-30,width:144,height:60,rx:11,fill:colors[n.role],stroke:'#fff','stroke-width':2}),svg('text',{'text-anchor':'middle',y:1,fill:'white','font-size':15,'font-weight':700},n.label),svg('text',{'text-anchor':'middle',y:18,fill:'white','font-size':10},n.role.toUpperCase()));
  $('graph').append(g);
 }
 for(const e of t.events){
  const circle=svg('circle',{r:8,fill:e.status==='error'?'#d43434':'#f2b642',stroke:e.status==='error'?'#7b1515':'#67461a','stroke-width':1.5,visibility:'hidden'});
  $('graph').append(circle);packetMap.set(e.id,circle);
  const detail=document.createElement('details');detail.className='event';
  const summary=document.createElement('summary');const time=document.createElement('span');time.textContent=e.start_ms+'–'+e.end_ms+' ms';summary.append(time, e.source+' → '+e.target+' · '+e.kind);
  const payload=document.createElement('pre');payload.textContent=JSON.stringify(e.payload,null,2);detail.append(summary,payload);$('events').append(detail);rows.set(e.id,detail);
 }
 for(const b of $('patterns').children)b.setAttribute('aria-pressed',String(b.dataset.id===t.id));
 render(0);
 renderWaterfall(t);
}
function renderWaterfall(t){
 const section=$('telemetry'),list=$('span-details'),chart=$('waterfall');
 section.hidden=!t.telemetry;list.replaceChildren();chart.replaceChildren();
 if(!t.telemetry)return;
 const rows=waterfallRows(t.telemetry),height=34+rows.length*32;
 chart.setAttribute('viewBox','0 0 760 '+height);
 chart.append(svg('title',{},'Waterfall delle operazioni misurate'));
 for(let tick=0;tick<=4;tick++){
  const x=300+tick*110;chart.append(svg('line',{x1:x,y1:22,x2:x,y2:height,stroke:'#c7d7d0','stroke-dasharray':'3 4'}),svg('text',{x,y:14,'text-anchor':'middle','font-size':11,fill:'#405451'},(t.telemetry.duration_ms*tick/4).toFixed(2)+' ms'));
 }
 rows.forEach((s,i)=>{
  const y=28+i*32;
  chart.append(svg('text',{x:8+s.depth*12,y:y+11,'font-size':11,fill:'#14262e'},s.name.slice(0,34)),svg('text',{x:8+s.depth*12,y:y+24,'font-size':9,fill:'#526660'},s.service.slice(0,40)),svg('rect',{x:300+440*s.offset,y:y+3,width:Math.max(1,440*s.width),height:17,rx:3,fill:s.status==='error'?'#d43434':s.service==='supervisor'?'#234e78':'#0b8d7c'}));
  const detail=document.createElement('details'),summary=document.createElement('summary'),pre=document.createElement('pre');summary.textContent=s.service+' · '+s.name+' · '+s.duration.toFixed(3)+' ms';pre.textContent=JSON.stringify({trace_id:s.trace_id,span_id:s.id,parent_span_id:s.parent_id,start_ms:s.start_ms,end_ms:s.end_ms,status:s.status},null,2);detail.append(summary,pre);list.append(detail);
 });
 $('telemetry-duration').textContent=t.telemetry.duration_ms.toFixed(3)+' ms misurati';
}
function render(value){
 cursor=clampTime(trace,value);
 $('seek').value=cursor;$('time').textContent=cursor+' / '+trace.duration_ms+' ms';
 for(const e of trace.events){
  const {active,done,progress:p}=eventState(e,cursor),a=seats.get(e.source),b=seats.get(e.target);
  const dot=packetMap.get(e.id);dot.setAttribute('cx',a.x+(b.x-a.x)*p);dot.setAttribute('cy',a.y+(b.y-a.y)*p);dot.setAttribute('visibility',active?'visible':'hidden');
  rows.get(e.id).className='event'+(e.status==='error'?' failed':'')+(active?' active':done?' done':'');
 }
 const current=frame(trace,cursor);
 $('progress-label').textContent=current.completed.length+' / '+trace.events.length;
 $('error-count').textContent=current.completed.filter(e=>e.status==='error').length;
 $('result').textContent=current.complete?JSON.stringify(trace.result,null,2):'In attesa…';
}
function play(){
 if(!trace)return;
 if(animation){stop();return}
 if(reduced){advance();return}
 if(cursor>=trace.duration_ms)render(0);
 const clock={time:cursor};
 animation=animate(clock,{time:trace.duration_ms,duration:(trace.duration_ms-cursor)/Number($('speed').value),ease:'linear',onUpdate:()=>render(clock.time),onComplete:()=>{animation=null;render(trace.duration_ms);$('play').textContent=reduced?'Passo successivo':'Riproduci'}});
 $('play').textContent='Pausa';
}
function advance(){stop();render(nextStep(trace,cursor))}
$('play').addEventListener('click',play);$('step').addEventListener('click',()=>trace&&advance());$('reset').addEventListener('click',()=>{if(trace){stop();render(0)}});$('seek').addEventListener('input',e=>{if(trace){stop();render(Number(e.target.value))}});$('speed').addEventListener('change',()=>{if(animation){stop();play()}});
if(reduced){$('play').textContent='Passo successivo';$('status').textContent='Movimento ridotto attivo: la riproduzione avanza per passi.'}
function addTrace(t){
 validateTrace(t);
 if(traces.some(x=>x.id===t.id))throw Error('ID trace già presente: '+t.id);
 traces.push(t);
 const b=document.createElement('button');b.type='button';b.textContent=t.title;b.dataset.id=t.id;
 b.addEventListener('click',()=>select(t));$('patterns').append(b);
}
$('trace-file').addEventListener('change',async e=>{
 const file=e.target.files[0];if(!file)return;
 try{
  if(file.size>1000000)throw Error('File troppo grande (massimo 1 MB)');
  const data=JSON.parse(await file.text()), items=Array.isArray(data)?data:[data];
  if(items.length<1||items.length>10)throw Error('Importa da 1 a 10 tracce per volta');
  const ids=new Set(traces.map(t=>t.id));
  for(const t of items){validateTrace(t);if(ids.has(t.id))throw Error('ID trace già presente: '+t.id);ids.add(t.id)}
  for(const t of items){imported.add(t.id);addTrace(t)}
  select(items[0]);$('import-status').textContent=items.length+' tracce caricate in memoria. Nessun upload.';
 }catch(err){$('import-status').textContent=err.message}finally{e.target.value=''}
});
try{
 const response=await fetch('./data/patterns.json');if(!response.ok)throw Error('HTTP '+response.status);
 for(const t of await response.json())addTrace(t);
 select(traces[0]);
 try{
  const local=await fetch('./data/mcp-local.json');
  if(local.ok)addTrace(await local.json());
  const a2a=await fetch('./data/a2a-local.json');if(a2a.ok)addTrace(await a2a.json());
 }catch(err){$('status').textContent='Trace MCP locale non disponibile: '+err.message}

}catch(e){$('title').textContent='Impossibile caricare le tracce';$('status').textContent='Avvia il sito con python -m http.server 8000 --directory docs. '+e.message}
