import {animate} from './vendor/anime.esm.min.js';
import {DEFAULTS,PRESETS,simulate,comparisons,snapshot,nextBoundary,exportTrace} from './resilience-model.mjs?v=2.4.0';
const $=id=>document.getElementById(id);
const NS='http://www.w3.org/2000/svg';
const num=['outage','latency','timeout','retries','backoff','threshold','cooldown'];
const bool=['breaker','fallback'];
const motion=matchMedia('(prefers-reduced-motion: reduce)');
const fmt=n=>n.toLocaleString('it-IT');
const words={fresh:'Fresca',stale:'Degradata',failed:'Fallita',closed:'CLOSED',open:'OPEN','half-open':'HALF-OPEN',disabled:'DISATTIVATO'};
const colors={ok:'#6ee7b7',error:'#fda4af',backoff:'#a78bfa',cache:'#fbbf24',skip:'#a9b5c9',request:'#67e8f9',response:'#67e8f9'};
const positions={user:[80,135],supervisor:[300,135],primary:[545,70],cache:[545,200]};
let run,cursor=0,animation=null,lastActive=null,timelineCursor;
function el(tag,cls,text){const n=document.createElement(tag);if(cls)n.className=cls;if(text!==undefined)n.textContent=text;return n}
function svg(tag,attrs={},text){const n=document.createElementNS(NS,tag);for(const [k,v] of Object.entries(attrs))n.setAttribute(k,v);if(text!==undefined)n.textContent=text;return n}
function setControls(c){for(const k of num)$(k).value=c[k];for(const k of bool)$(k).checked=c[k];$('strategy').value=c.strategy}
function readControls(){const c={strategy:$('strategy').value};for(const k of num)c[k]=Number($(k).value);for(const k of bool)c[k]=$(k).checked;return c}
function stop(){if(animation){animation.cancel();animation=null}$('res-play').textContent=motion.matches?'Passo successivo':'Riproduci'}
function updateSettings(c){for(const k of num)$(k+'-value').textContent=fmt(c[k])+(['retries','threshold'].includes(k)?'':' ms');$('threshold').disabled=$('cooldown').disabled=!c.breaker;$('backoff').disabled=$('strategy').disabled=c.retries===0}
function eventColor(e){return e.kind==='primary.call'?colors[e.status==='ok'?'ok':'error']:e.kind==='backoff'?colors.backoff:e.kind==='fallback.cache'?colors.cache:e.kind==='breaker.skip'?colors.skip:colors.request}
const scale=t=>110+660*t/run.duration;
function drawTimeline(){
 const g=$('res-timeline');g.setAttribute('viewBox','0 0 790 262');g.replaceChildren(svg('title',{},'Timeline dei tentativi, attese e cache'));
 for(let i=0;i<5;i++){const t=run.duration*i/4,x=scale(t);g.append(svg('line',{x1:x,x2:x,y1:30,y2:252,stroke:'#354259','stroke-dasharray':'4 5'}),svg('text',{x,y:18,'text-anchor':i===0?'start':i===4?'end':'middle','font-size':11,fill:'#a9b5c9'},fmt(Math.round(t))))}
 for(const r of run.requests){const y=36+(r.number-1)*35;g.append(svg('text',{x:8,y:y+15,'font-size':12,fill:'#eaf0fa'},'Richiesta '+r.number),svg('text',{x:8,y:y+29,'font-size':10,fill:'#a9b5c9'},words[r.outcome]),svg('rect',{x:scale(r.arrival),y:y+3,width:Math.max(1,scale(r.end)-scale(r.arrival)),height:19,rx:3,fill:'#2b374b'}));
  for(const e of run.events.filter(e=>e.request===r.number)){if(['request','response'].includes(e.kind))continue;const x=scale(e.start_ms),width=Math.max(2,scale(e.end_ms)-x);const bar=svg('rect',{x,y:y+3,width,height:19,rx:2,fill:eventColor(e)});bar.append(svg('title',{},e.kind+' · '+e.detail+' · '+fmt(e.end_ms-e.start_ms)+' ms'));g.append(bar)}
 }
 timelineCursor=svg('line',{x1:scale(0),x2:scale(0),y1:27,y2:252,stroke:'#eaf0fa','stroke-width':2,'pointer-events':'none'});g.append(timelineCursor);
 const result=$('request-results');result.replaceChildren();
 for(const r of run.requests){const item=el('div','res-request-result '+r.outcome);item.append(el('strong','','#'+r.number+' · '+words[r.outcome]),el('span','',r.attempts+' tentativi · '+fmt(r.latency)+' ms (coda '+fmt(r.queue)+')'));result.append(item)}
}
function drawCompare(){
 const host=$('comparison');host.replaceChildren();
 for(const item of comparisons(run.config)){const t=item.result.totals,card=el('div','res-comparison-card');if(item.name==='Configurazione scelta')card.classList.add('chosen');card.append(el('h3','',item.name));
 const outcomes=el('div','res-outcome-bar');outcomes.setAttribute('aria-label',t.fresh+' fresche, '+t.stale+' degradate, '+t.failed+' fallite');
 for(const k of ['fresh','stale','failed'])for(let i=0;i<t[k];i++){const bit=el('span',k);bit.setAttribute('aria-hidden','true');outcomes.append(bit)}card.append(outcomes);
 const row=el('div','res-outcome-label');for(const k of ['fresh','stale','failed'])row.append(el('span',k,t[k]+' '+({fresh:'fresche',stale:'degradate',failed:'fallite'}[k])));card.append(row);
 const dl=el('dl','res-stats');for(const [name,value] of [['Tentativi primari',t.attempts],['Timeout',t.timeouts],['Chiamate evitate',t.skipped],['Backoff totale',fmt(t.backoffMs)+' ms'],['Latenza media',fmt(t.meanLatency)+' ms'],['Durata totale',fmt(t.duration)+' ms']]){dl.append(el('dt','',name),el('dd','',String(value)))}card.append(dl);host.append(card)
 }
}
function drawLog(){
 const host=$('decision-log');host.replaceChildren();
 for(const r of run.requests){const detail=el('details','res-log-item'),summary=el('summary','', 'Richiesta '+r.number+' · '+words[r.outcome]+' · '+fmt(r.latency)+' ms');detail.append(summary);
 for(const e of run.events.filter(e=>e.request===r.number)){const row=el('div','res-log-row '+(e.status==='error'?'err':''));row.append(el('span','',fmt(e.start_ms)+'–'+fmt(e.end_ms)+' ms'),el('strong','',e.kind),el('span','',e.detail));detail.append(row)}host.append(detail)}
 const d=el('details','res-log-item');d.append(el('summary','','Transizioni circuit breaker'));for(const t of run.transitions){const row=el('div','res-log-row');row.append(el('span','',fmt(t.time)+' ms'),el('strong','',words[t.state]),el('span','',t.reason));d.append(row)}host.append(d)
}
function render(time){
 const f=snapshot(run,time);cursor=f.time;$('res-seek').value=cursor;$('res-seek').setAttribute('aria-valuetext',fmt(cursor)+' millisecondi virtuali');$('cursor').textContent=fmt(cursor)+' / '+fmt(run.duration)+' ms';
 $('graph-state').textContent=words[f.circuit.state];$('circuit').textContent=words[f.circuit.state];$('circuit').dataset.state=f.circuit.state;
 $('primary-state').textContent=cursor<run.config.outage?'OUTAGE':run.config.latency>run.config.timeout?'SLOW':'AVAILABLE';
 $('primary-node').classList.toggle('fault',cursor<run.config.outage||run.config.latency>run.config.timeout);
 const e=f.active,packet=$('packet');for(const k of ['supervisor','primary','cache'])$(k+'-node').classList.toggle('active',!!e&&(e.source===k||e.target===k));
 if(e&&e.source!==e.target){const a=positions[e.source],b=positions[e.target],p=(cursor-e.start_ms)/(e.end_ms-e.start_ms);packet.setAttribute('cx',a[0]+(b[0]-a[0])*p);packet.setAttribute('cy',a[1]+(b[1]-a[1])*p);packet.setAttribute('fill',eventColor(e));packet.setAttribute('visibility','visible')}else packet.setAttribute('visibility','hidden');
 if(timelineCursor){timelineCursor.setAttribute('x1',scale(cursor));timelineCursor.setAttribute('x2',scale(cursor))}
 const key=e?.id??(cursor===run.duration?'complete':'idle');if(key!==lastActive){lastActive=key;$('active-event').replaceChildren(el('strong','',e?'Richiesta '+e.request+' · '+e.kind:cursor===run.duration?'Esperimento completato':'In attesa della prossima richiesta'),el('span','',e?e.detail:cursor===run.duration?'Confronta le strategie sotto la timeline.':'Nessuna operazione in corso.'))};$('progress-note').textContent=f.completed.length+' / '+run.requests.length+' richieste completate nel replay.';
}
function refresh(){stop();const c=readControls();updateSettings(c);run=simulate(c);lastActive=null;for(const k of ['fresh','stale','failed','skipped'])$(k).textContent=run.totals[k];$('res-seek').max=run.duration;drawTimeline();drawCompare();drawLog();render(0)}
function step(){stop();render(nextBoundary(run,cursor))}
function play(){if(animation){stop();return}if(motion.matches){step();return}if(cursor===run.duration)render(0);const clock={time:cursor};animation=animate(clock,{time:run.duration,duration:(run.duration-cursor)/Number($('res-speed').value),ease:'linear',onUpdate:()=>render(clock.time),onComplete:()=>{animation=null;render(run.duration);$('res-play').textContent='Riproduci'}});$('res-play').textContent='Pausa'}
function loadPreset(name){setControls(PRESETS[name]);$('preset').value=name;refresh()}
for(const k of [...num,...bool,'strategy'])$(k).addEventListener('input',()=>{$('preset').value='custom';refresh()});
$('preset').addEventListener('change',()=>{if($('preset').value!=='custom')loadPreset($('preset').value)});
$('restore').addEventListener('click',()=>loadPreset('transient'));$('res-play').addEventListener('click',play);$('res-step').addEventListener('click',step);$('res-reset').addEventListener('click',()=>{stop();render(0)});$('res-seek').addEventListener('input',()=>{stop();render(Number($('res-seek').value))});$('res-speed').addEventListener('change',()=>{if(animation){stop();play()}});motion.addEventListener('change',stop);
$('export-trace').addEventListener('click',()=>{const blob=new Blob([JSON.stringify(exportTrace(run),null,2)],{type:'application/json'}),url=URL.createObjectURL(blob),a=el('a');a.href=url;a.download='resilience-experiment.json';document.body.append(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(url),1000)});
setControls(DEFAULTS);refresh();
