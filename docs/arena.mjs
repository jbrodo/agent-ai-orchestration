import {animate} from './vendor/anime.esm.min.js';
import {ARCHITECTURES,validateArena,arenaRun,arenaFrame,selectedTraces} from './arena-model.mjs?v=2.5.0';
const $=id=>document.getElementById(id);
const NS='http://www.w3.org/2000/svg';
const reduced=matchMedia('(prefers-reduced-motion: reduce)');
let data,run,time=0,animation=null,cards=new Map(),selected='pydantic-ai',lastKey='';
const labels={request:'Richiesta', 'tool.call':'Callback', 'tool.result':'Risultato tool',response:'Risposta'};
function el(tag,cls,text){const n=document.createElement(tag);if(cls)n.className=cls;if(text!==undefined)n.textContent=text;return n}
function svg(tag,attrs={},text){const n=document.createElementNS(NS,tag);for(const [k,v] of Object.entries(attrs))n.setAttribute(k,v);if(text!==undefined)n.textContent=text;return n}
function stop(){if(animation){animation.cancel();animation=null}$('arena-play').textContent=reduced.matches?'Passo successivo':'Riproduci tutti'}
function makeCard(r){
 const meta=ARCHITECTURES[r.id],card=el('section','arena-card');card.dataset.runtime=r.id;const head=el('div','arena-card-head'),title=el('h3','',r.name),version=el('span','arena-version','v'+r.version);head.append(title,version);
 const architecture=el('p','arena-mechanism',meta.mechanism),graph=svg('svg',{viewBox:'0 0 360 110',role:'img','aria-label':'Trace normalizzata '+r.name});
 graph.append(svg('path',{d:'M95 53H130 M230 53H264',class:'arena-wire',fill:'none'}));
 const nodes={};for(const [id,x,label,role] of [['user',49,'Utente','human'],['agent',180,r.id==='langgraph'?'StateGraph':'Agent','agent'],['tool',312,'Stock','tool']]){const n=svg('g',{transform:'translate('+x+' 53)',class:'arena-node '+role});n.append(svg('rect',{x:-46,y:-23,width:92,height:46,rx:9}),svg('text',{'text-anchor':'middle',y:4},label));nodes[id]=n;graph.append(n)}
 const packet=svg('circle',{r:5,fill:'#67e8f9',visibility:'hidden'});graph.append(packet);
 const steps=el('div','arena-mini-steps'),ticks=[];for(const label of Object.values(labels)){const t=el('span','',label);ticks.push(t);steps.append(t)}
 const active=el('p','arena-current'),out=el('div','arena-output'),inspect=el('button','secondary','Ispeziona codice e stato →');inspect.type='button';inspect.addEventListener('click',()=>{selected=r.id;$('runtime-select').value=selected;lastKey='';render(time);$('inspect-title').scrollIntoView({block:'start'})});
 card.append(head,architecture,graph,steps,active,out,inspect);cards.set(r.id,{card,nodes,packet,ticks,active,out});return card;
}
function setupCards(){const host=$('runtime-cards');host.replaceChildren();cards.clear();for(const r of data.runtimes)host.append(makeCard(r))}
function selectProduct(product){stop();run=arenaRun(data,product);$('expected').textContent=data.products.find(p=>p.id===product).stock;$('arena-seek').max=run.duration;lastKey='';render(0)}
function drawInspector(f){
 const r=f.runtime,m=ARCHITECTURES[r.id],key=r.id+'|'+run.product+'|'+f.active.map(e=>e.id).join(',')+'|'+f.complete;if(key===lastKey)return;lastKey=key;
 const host=$('arena-inspector');host.replaceChildren();const info=el('div','arena-detail'),title=el('h3','',r.name+' · '+m.focus);info.append(title,el('p','',m.difference));
 const path=el('div','arena-path');for(const [i,p] of m.path.entries()){if(i)path.append(el('span','arena-path-arrow','→'));path.append(el('span','arena-path-node',p))}info.append(path);
 const evt=f.active[0]??f.completed.at(-1),payload=el('pre','',JSON.stringify({event:evt?.kind??null,payload:evt?.payload??null,complete:f.complete,result:f.complete?f.trace.result:null},null,2));
 info.append(el('h4','','Payload nello step corrente'),payload,el('p','small','Versione '+r.version+' · callback verificato · '+f.trace.provenance.timing));
 const code=el('div','arena-code'),codeHead=el('div','arena-code-head'),link=el('a','',r.source_path);link.href='https://github.com/jbrodo/agent-ai-orchestration/blob/main/'+r.source_path;link.rel='noreferrer';codeHead.append(link);const pre=el('pre',''),text=el('code','',r.source);pre.append(text);code.append(codeHead,pre);host.append(info,code);
}
function render(value){
 time=Math.max(0,Math.min(run.duration,Math.round(value)));$('arena-time').textContent=time+' / '+run.duration+' ms';$('arena-seek').value=time;$('arena-seek').setAttribute('aria-valuetext',time+' millisecondi virtuali');
 const frames=arenaFrame(run,time);let count=0;for(const f of frames){const c=cards.get(f.runtime.id),e=f.active[0];if(f.complete)count++;for(const [id,n] of Object.entries(c.nodes))n.classList.toggle('active',!!e&&(e.source===id||e.target===id));
  if(e){const x={user:49,agent:180,tool:312},progress=(time-e.start_ms)/(e.end_ms-e.start_ms);c.packet.setAttribute('cx',x[e.source]+(x[e.target]-x[e.source])*progress);c.packet.setAttribute('cy',53);c.packet.setAttribute('visibility','visible')}else c.packet.setAttribute('visibility','hidden');
  for(const [i,tick] of c.ticks.entries()){tick.dataset.state=f.completed.some(ev=>ev.kind===Object.keys(labels)[i])?'done':e?.kind===Object.keys(labels)[i]?'active':'ahead'}
  c.active.textContent=e?labels[e.kind]+' · '+e.source+' → '+e.target:f.complete?'Contratto verificato':'In attesa';c.out.textContent=f.complete?'Stock: '+f.trace.result.stock+' unità · verificato':'Risposta in attesa';c.out.classList.toggle('complete',f.complete);
 }
 $('arena-progress').textContent=count+' / 4 runtime completati nel replay';drawInspector(frames.find(f=>f.runtime.id===selected))
}
function step(){stop();render(run.boundaries.find(t=>t>time)??run.duration)}
function play(){if(animation){stop();return}if(reduced.matches){step();return}if(time===run.duration)render(0);const clock={time};animation=animate(clock,{time:run.duration,duration:run.duration-time,ease:'linear',onUpdate:()=>render(clock.time),onComplete:()=>{animation=null;render(run.duration);$('arena-play').textContent='Riproduci tutti'}});$('arena-play').textContent='Pausa'}
function save(){const blob=new Blob([JSON.stringify(selectedTraces(run),null,2)],{type:'application/json'}),url=URL.createObjectURL(blob),a=el('a');a.href=url;a.download='framework-traces-'+run.product+'.json';document.body.append(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(url),1000)}
async function start(){
 const r=await fetch('./data/framework-arena.json?v=2.5.0');if(!r.ok)throw Error('Fixture non disponibile');data=validateArena(await r.json());
 setupCards();for(const rt of data.runtimes){const o=el('option','',rt.name);o.value=rt.id;$('runtime-select').append(o)}
 document.querySelectorAll('input[name=product]').forEach(n=>n.addEventListener('change',()=>{if(n.checked)selectProduct(n.value)}));
 $('runtime-select').addEventListener('change',()=>{selected=$('runtime-select').value;lastKey='';render(time)});
 $('arena-play').addEventListener('click',play);$('arena-step').addEventListener('click',step);$('arena-reset').addEventListener('click',()=>{stop();render(0)});$('arena-seek').addEventListener('input',()=>{stop();render(Number($('arena-seek').value))});$('arena-export').addEventListener('click',save);reduced.addEventListener('change',stop);selectProduct('ABC');$('arena-content').hidden=false;$('arena-error').hidden=true
}
start().catch(e=>{$('arena-error').textContent='Impossibile caricare le trace verificate: '+e.message});
