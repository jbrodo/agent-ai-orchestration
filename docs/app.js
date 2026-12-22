import { animate } from './vendor/anime.esm.min.js';
import {clampTime,eventState,nextStep,frame,validateTrace,waterfallRows} from './replay.mjs';

import {parallelBranches,branchFrame,inspectorSnapshot} from './lesson.mjs?v=2.1.1';

import {getGuide} from './lesson-guide.mjs?v=2.8.0';
import {category,matches,pythonExample} from './catalog-model.mjs?v=2.8.0';

const $=id=>document.getElementById(id);
const NS='http://www.w3.org/2000/svg';
const colors={human:'#38213c',agent:'#2b2349',tool:'#3e301a'};
const accents={human:'#f9a8d4',agent:'#a78bfa',tool:'#fbbf24'};
const marks={'tool-calling':'↔',parallel:'⑂',handoff:'⇄',sequential:'→',router:'⑃','agents-as-tools':'⊂','retry-fallback':'↻','mcp-simulation':'⇆'};
let branchRows=[],nodeGroups=new Map(),inspectorKey='';
let inspector=()=>{};
const reduced=matchMedia('(prefers-reduced-motion: reduce)').matches;
let traces=[], imported=new Set(), trace, cursor=0, animation=null, packetMap=new Map(), seats=new Map(), rows=new Map();
// The interactive inspector is optional; the base replay stays usable if its bundle fails.
import('./vendor/inspector.bundle.js?v=2.1.1').then(({createInspector})=>{
 inspector=createInspector($('inspector-root'),time=>{stop();render(time)});
 inspectorKey='';if(trace)render(cursor);
}).catch(()=>{$('inspector-root').textContent='Inspector non disponibile. Usa il registro comunicazioni per esaminare i payload.'});
const svg=(tag,attrs,text)=>{const el=document.createElementNS(NS,tag);for(const [k,v] of Object.entries(attrs))el.setAttribute(k,v);if(text!==undefined)el.textContent=text;return el};
function stop(){if(animation){animation.cancel();animation=null}$('play').textContent=reduced?'Passo successivo':'Riproduci'}
function select(t){
 stop();trace=t;cursor=0;packetMap=new Map();seats=new Map();rows=new Map();nodeGroups=new Map();inspectorKey='';
 $('mode').textContent=(imported.has(t.id)?'Importata · ':'')+({synthetic:'Simulazione', 'local-mcp':'MCP SDK locale', 'local-a2a':'A2A subset locale', 'framework-mock':'SDK con mock'}[t.mode]);
 $('title').textContent=t.title;$('description').textContent=t.description;$('takeaway').textContent=t.takeaway;
 $('lesson-name').textContent=t.title;
 const guide=getGuide(t,imported.has(t.id));
 $('lesson-guide').textContent=guide.goal;
 $('lesson-steps').replaceChildren();
 for(const text of guide.steps){const li=document.createElement('li');li.textContent=text;$('lesson-steps').append(li)}
 buildQuiz(guide);
 const example=pythonExample(t,imported.has(t.id));$('pattern-code').hidden=!example;$('pattern-code').open=false;$('pattern-snippet').textContent=example||'';
 buildPilot(t);
 $('seek').max=t.duration_ms;$('graph').replaceChildren(svg('title',{id:'graph-title'},t.title));
 $('events').replaceChildren();
 for(const n of t.nodes)seats.set(n.id,n);
 const edges=new Set();
 for(const e of t.events){
  const a=seats.get(e.source),b=seats.get(e.target),key=[a.id,b.id].sort().join(':');
  if(!edges.has(key)){edges.add(key);$('graph').append(svg('line',{x1:a.x,y1:a.y,x2:b.x,y2:b.y,stroke:'#526781','stroke-width':2,'stroke-dasharray':'5 5'}))}
 }
 for(const n of t.nodes){
  const g=svg('g',{transform:'translate('+n.x+' '+n.y+')'});
  g.append(svg('rect',{x:-72,y:-30,width:144,height:60,rx:11,fill:colors[n.role],stroke:accents[n.role],'stroke-width':1.5}),svg('text',{'text-anchor':'middle',y:1,fill:'white','font-size':15,'font-weight':700},n.label),svg('text',{'text-anchor':'middle',y:18,fill:accents[n.role],'font-size':10},n.role.toUpperCase()));
  $('graph').append(g);nodeGroups.set(n.id,g);
 }
 for(const e of t.events){
  const circle=svg('circle',{r:8,fill:e.status==='error'?'#fda4af':'#67e8f9',stroke:e.status==='error'?'#d43434':'#d7faff','stroke-width':2,visibility:'hidden'});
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
  const x=300+tick*110;chart.append(svg('line',{x1:x,y1:22,x2:x,y2:height,stroke:'#34445c','stroke-dasharray':'3 4'}),svg('text',{x,y:14,'text-anchor':'middle','font-size':11,fill:'#a9b5c9'},(t.telemetry.duration_ms*tick/4).toFixed(2)+' ms'));
 }
 rows.forEach((s,i)=>{
  const y=28+i*32;
  chart.append(svg('text',{x:8+s.depth*12,y:y+11,'font-size':11,fill:'#eaf0fa'},s.name.slice(0,34)),svg('text',{x:8+s.depth*12,y:y+24,'font-size':9,fill:'#a9b5c9'},s.service.slice(0,40)),svg('rect',{x:300+440*s.offset,y:y+3,width:Math.max(1,440*s.width),height:17,rx:3,fill:s.status==='error'?'#fda4af':s.service==='supervisor'?'#a78bfa':'#6ee7b7'}));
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
 const activeNodes=new Set(current.active.flatMap(e=>[e.source,e.target]));
 for(const [id,g] of nodeGroups)g.classList.toggle('node-active',activeNodes.has(id));
 const snapshot=inspectorSnapshot(trace,cursor);
 if(snapshot.key!==inspectorKey){inspectorKey=snapshot.key;inspector(trace,snapshot)}

 $('progress-label').textContent=current.completed.length+' / '+trace.events.length;
 $('active-count').textContent=current.active.length;
 $('graph-phase').textContent=current.complete?'Replay completato':current.active.length?current.active.map(e=>e.kind).join(' · '):'In attesa';
 renderPilot(current);
 $('error-count').textContent=current.completed.filter(e=>e.status==='error').length;
 $('result').textContent=current.complete?JSON.stringify(trace.result,null,2):'In attesa…';
}
function buildQuiz(guide){
 const section=$('quiz'),options=$('quiz-options'),legend=$('quiz-question'),feedback=$('quiz-feedback');
 section.hidden=!guide.question;feedback.textContent='';options.replaceChildren(legend);
 if(section.hidden)return;
 legend.textContent=guide.question;
 guide.choices.forEach((choice,i)=>{
  const label=document.createElement('label'),input=document.createElement('input');
  input.type='radio';input.name='lesson-quiz';input.value=String(i);
  input.addEventListener('change',()=>{feedback.textContent=(i===guide.correct?'Corretto! ':'Riprova. ')+(i===guide.correct?guide.why:'Rivedi il diagramma e i messaggi.');feedback.className=i===guide.correct?'correct':'retry'});
  label.append(input,document.createTextNode(choice));options.append(label);
 });
}
function buildPilot(t){
 $('pilot').hidden=t.id!=='parallel'||imported.has(t.id);branchRows=[];$('branches').replaceChildren();
 if($('pilot').hidden)return;
 for(const branch of parallelBranches(t)){
  const row=document.createElement('div');row.className='branch-row';
  const label=document.createElement('span');label.textContent=branch.label;
  const state=document.createElement('span');const bar=document.createElement('progress');bar.className='branch-bar';bar.max=branch.end-branch.start;bar.value=0;bar.setAttribute('aria-label',label.textContent+' avanzamento');
  row.append(label,state,bar);$('branches').append(row);branchRows.push({branch,row,state,bar});
 }
}
function renderPilot(current){
 if($('pilot').hidden)return;
 const {states,ready}=branchFrame(branchRows.map(b=>b.branch),current.time);
 states.forEach((state,i)=>{
  const b=branchRows[i],done=state.status==='complete';
  b.bar.value=state.elapsed;
  b.state.textContent=done?'Completato':state.status==='active'?'In corso':'In attesa';
  b.row.classList.toggle('complete',done);
 });
 $('join-label').textContent=ready?'Join completato · risposta autorizzata':'Barriera in attesa dei risultati';
 $('join-label').parentElement.classList.toggle('ready',ready);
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
const categoryLabels={basic:'Fondamenti',advanced:'Coordinamento',protocol:'Messaggistica',reliability:'Affidabilità',imported:'Importata'};
function filterCatalog(){
 const filter=$('catalog-filter').value,query=$('catalog-search').value;let shown=0;
 for(const b of $('patterns').children){const t=traces.find(t=>t.id===b.dataset.id);b.hidden=!matches(t,filter,query,imported.has(t.id));if(!b.hidden)shown++}
 $('catalog-count').textContent=shown+' / '+traces.length+' lezioni';$('catalog-empty').hidden=shown!==0;
}
$('catalog-filter').addEventListener('change',filterCatalog);$('catalog-search').addEventListener('input',filterCatalog);
function addTrace(t){
 validateTrace(t);
 if(traces.some(x=>x.id===t.id))throw Error('ID trace già presente: '+t.id);
 traces.push(t);
 const b=document.createElement('button');b.type='button';b.dataset.id=t.id;b.setAttribute('aria-pressed','false');
 const icon=document.createElement('span');icon.className='pattern-icon';icon.setAttribute('aria-hidden','true');icon.textContent=marks[t.id]||(t.mode==='local-a2a'?'⇄':'⇆');
 const title=document.createElement('span');title.className='pattern-title';title.textContent=t.title;
 const kind=document.createElement('span');kind.className='pattern-type';kind.textContent=({synthetic:'Pattern · simulazione','local-mcp':'Protocollo · SDK','local-a2a':'Protocollo · HTTP','framework-mock':'Framework · mock'})[t.mode];
 const cat=category(t,imported.has(t.id));b.dataset.category=cat;kind.textContent=categoryLabels[cat]+' · '+(t.mode==='synthetic'?'Simulazione':t.mode==='local-mcp'?'SDK':t.mode==='local-a2a'?'HTTP':'Mock');
 b.append(icon,title,kind);
 b.addEventListener('click',()=>{select(t);$('lesson').scrollIntoView({behavior:reduced?'auto':'smooth'});});$('patterns').append(b);
 filterCatalog();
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
  $('catalog-filter').value='imported';$('catalog-search').value='';filterCatalog();select(items[0]);$('import-status').textContent=items.length+' tracce caricate in memoria. Nessun upload.';
 }catch(err){$('import-status').textContent=err.message}finally{e.target.value=''}
});
try{
 const response=await fetch('./data/patterns.json');if(!response.ok)throw Error('HTTP '+response.status);
 for(const t of await response.json())addTrace(t);

 try{
  const local=await fetch('./data/mcp-local.json');
  if(local.ok)addTrace(await local.json());
  const a2a=await fetch('./data/a2a-local.json');if(a2a.ok)addTrace(await a2a.json());
 }catch(err){$('status').textContent='Trace locale non disponibile: '+err.message}
 const requested=new URLSearchParams(location.search).get('pattern');
 select(traces.find(t=>t.id===requested)||traces.find(t=>t.id==='parallel')||traces[0]);

}catch(e){$('title').textContent='Impossibile caricare le tracce';$('status').textContent='Avvia il sito con python -m http.server 8000 --directory docs. '+e.message}
