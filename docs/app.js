import { animate } from './vendor/anime.esm.min.js';

const $=id=>document.getElementById(id);
const NS='http://www.w3.org/2000/svg';
const colors={human:'#b57929',agent:'#234e78',tool:'#0b8d7c'};
const reduced=matchMedia('(prefers-reduced-motion: reduce)').matches;
let traces=[], trace, cursor=0, animation=null, packetMap=new Map(), seats=new Map(), rows=new Map();
const svg=(tag,attrs,text)=>{const el=document.createElementNS(NS,tag);for(const [k,v] of Object.entries(attrs))el.setAttribute(k,v);if(text!==undefined)el.textContent=text;return el};
function stop(){if(animation){animation.cancel();animation=null}$('play').textContent=reduced?'Passo successivo':'Riproduci'}
function select(t){
 stop();trace=t;cursor=0;packetMap=new Map();seats=new Map();rows=new Map();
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
  const circle=svg('circle',{r:8,fill:'#f2b642',stroke:'#67461a','stroke-width':1.5,visibility:'hidden'});
  $('graph').append(circle);packetMap.set(e.id,circle);
  const detail=document.createElement('details');detail.className='event';
  const summary=document.createElement('summary');const time=document.createElement('span');time.textContent=e.start_ms+'–'+e.end_ms+' ms';summary.append(time, e.source+' → '+e.target+' · '+e.kind);
  const payload=document.createElement('pre');payload.textContent=JSON.stringify(e.payload,null,2);detail.append(summary,payload);$('events').append(detail);rows.set(e.id,detail);
 }
 for(const b of $('patterns').children)b.setAttribute('aria-pressed',String(b.dataset.id===t.id));
 render(0);
}
function render(value){
 cursor=Math.max(0,Math.min(trace.duration_ms,Math.round(value)));
 $('seek').value=cursor;$('time').textContent=cursor+' / '+trace.duration_ms+' ms';
 for(const e of trace.events){
  const active=cursor>=e.start_ms&&cursor<e.end_ms,a=seats.get(e.source),b=seats.get(e.target),p=Math.max(0,Math.min(1,(cursor-e.start_ms)/(e.end_ms-e.start_ms)));
  const dot=packetMap.get(e.id);dot.setAttribute('cx',a.x+(b.x-a.x)*p);dot.setAttribute('cy',a.y+(b.y-a.y)*p);dot.setAttribute('visibility',active?'visible':'hidden');
  rows.get(e.id).className='event'+(active?' active':cursor>=e.end_ms?' done':'');
 }
 $('result').textContent=cursor>=trace.duration_ms?JSON.stringify(trace.result,null,2):'In attesa…';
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
function advance(){stop();const times=[...new Set(trace.events.flatMap(e=>[e.start_ms,e.end_ms]))].sort((a,b)=>a-b);render(times.find(t=>t>cursor)??trace.duration_ms)}
$('play').addEventListener('click',play);$('step').addEventListener('click',()=>trace&&advance());$('reset').addEventListener('click',()=>{if(trace){stop();render(0)}});$('seek').addEventListener('input',e=>{if(trace){stop();render(Number(e.target.value))}});$('speed').addEventListener('change',()=>{if(animation){stop();play()}});
if(reduced){$('play').textContent='Passo successivo';$('status').textContent='Movimento ridotto attivo: la riproduzione avanza per passi.'}
try{
 const response=await fetch('./data/patterns.json');if(!response.ok)throw Error('HTTP '+response.status);traces=await response.json();
 for(const t of traces){const b=document.createElement('button');b.type='button';b.textContent=t.title;b.dataset.id=t.id;b.addEventListener('click',()=>select(t));$('patterns').append(b)}
 select(traces[0]);
}catch(e){$('title').textContent='Impossibile caricare le tracce';$('status').textContent='Avvia il sito con python -m http.server 8000 --directory docs. '+e.message}
