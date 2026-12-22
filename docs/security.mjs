import {scenarios,stages,runScenario} from './security-model.mjs';
const $=id=>document.getElementById(id);
const el=(tag,cls,value)=>{const n=document.createElement(tag);if(cls)n.className=cls;if(value!==undefined)n.textContent=value;return n};
const pretty=v=>JSON.stringify(v,null,2);
const states={passed:'Superato',blocked:'Bloccato',approval:'Attende consenso',waiting:'In attesa'};
let scenario=scenarios[0],decision='pending',report=runScenario(scenario.id),cursor=0,timer=null;
function pause(){if(timer!==null){clearInterval(timer);timer=null}$('sec-play').textContent='Riproduci'}
function render(){
 const visible=report.trail.slice(0,cursor),atEnd=cursor===report.trail.length,gate=atEnd&&report.status==='approval';
 const finished=atEnd&&!gate;
 $('sec-case').textContent=scenario.title;$('sec-desc').textContent=scenario.description;
 const {args,...meta}=scenario.request;$('sec-proposal').textContent=pretty(meta);
 $('sec-input').textContent=pretty(args);
 $('sec-minimal').textContent=visible.some(x=>x.id==='input'&&x.status==='passed')&&report.minimal?pretty(report.minimal):'Non consegnato';
 // A blocked or awaiting report never exposes an output.
 $('sec-output').textContent=finished?(report.status==='allowed'?pretty(report.output):'Nessuna risposta consegnata'):'In attesa…';
 $('sec-pipeline').replaceChildren(...stages.map((s,i)=>{
  const current=visible.find(x=>x.id===s.id),card=el('div','sec-stage');
  card.dataset.state=current?.status??'waiting';card.append(el('span','sec-stage-index',String(i+1)),el('strong',null,s.name),el('small',null,states[card.dataset.state]),el('p',null,current?.reason??s.description));return card
 }));
 $('sec-audit').replaceChildren(...(visible.length?visible:[{id:'start',status:'waiting',reason:'Avvia i controlli.'}]).map(e=>{
  const li=el('li','sec-event');li.dataset.state=e.status;li.append(el('strong',null,stages.find(s=>s.id===e.id)?.name??'Avvio'),el('span',null,e.reason));return li
 }));
 $('sec-status').textContent=gate?'Attende approvazione':finished?(report.status==='allowed'?'Consentito':'Bloccato'):cursor?'Verifica in corso':'Pronto';
 $('sec-status').dataset.state=gate?'approval':finished?report.status:'waiting';
 $('sec-gate').hidden=!gate;$('sec-step').disabled=atEnd;$('sec-play').disabled=atEnd;if(atEnd)pause();
}
function reset(){pause();scenario=scenarios.find(s=>s.id===$('sec-scenario').value);decision='pending';report=runScenario(scenario.id);cursor=0;render()}
function step(){if(cursor<report.trail.length){cursor++;render()}}
function approve(value){if(report.status!=='approval'||cursor!==report.trail.length)return;decision=value;report=runScenario(scenario.id,decision);cursor=report.status==='blocked'?report.trail.length:report.trail.findIndex(e=>e.id==='approval')+1;render()}
$('sec-scenario').replaceChildren(...scenarios.map(s=>{const o=el('option',null,s.title);o.value=s.id;return o}));
$('sec-scenario').addEventListener('change',reset);$('sec-reset').addEventListener('click',reset);$('sec-step').addEventListener('click',step);
$('sec-play').addEventListener('click',()=>{if(timer!==null){pause();return}timer=setInterval(step,650);$('sec-play').textContent='Pausa';step()});
$('sec-approve').addEventListener('click',()=>approve('approve'));$('sec-reject').addEventListener('click',()=>approve('reject'));
render();
