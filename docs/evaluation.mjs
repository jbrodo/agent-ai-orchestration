import {strategies,cases,evaluateSuite,compare} from './evaluation-model.mjs';
const $=id=>document.getElementById(id);
const el=(tag,cls,value)=>{const n=document.createElement(tag);if(cls)n.className=cls;if(value!==undefined)n.textContent=value;return n};
const pretty=v=>JSON.stringify(v,null,2);
let base,candidate,comparison,selected=0,cursor=0,timer=null;
const names={request:'Richiesta',route:'Routing', 'tool-call':'Tool call','tool-result':'Tool result',answer:'Risposta'};
function pause(){if(timer!==null){clearInterval(timer);timer=null}$('ev-play').textContent='Riproduci'}
function restart(){pause();cursor=0;renderDetail()}
function recompute(){
 base=evaluateSuite($('ev-baseline').value);candidate=evaluateSuite($('ev-candidate').value);comparison=compare(base,candidate);
 const gate=$('ev-gate');gate.dataset.state=comparison.blocked?'fail':'pass';gate.textContent=comparison.blocked?'Gate bloccato':'Gate superato';
 const metrics=[['Casi superati','passes',true],['Answer match','answers',true],['Tool sequence','toolMatches',true],['Errori critici','criticalFailures',false],['Tool call totali','calls',false]];
 $('ev-metrics').replaceChildren(...metrics.map(([label,k,ratio])=>{
  const card=el('div','ev-metric');card.append(el('span',null,label));
  for(const [title,r] of [['B',base],['C',candidate]]){
   const line=el('div','ev-metric-line'),bar=el('div','ev-bar');const meter=el('progress');meter.max=ratio?r.total:Math.max(base[k],candidate[k],1);meter.value=r[k];meter.setAttribute('aria-label',title+' '+label);bar.append(meter);
   line.append(el('span',null,title),bar,el('strong',null,ratio?r[k]+'/'+r.total:String(r[k])));card.append(line)
  }return card
 }));
 $('ev-summary').textContent='Regressioni: '+comparison.regressions.length+' · Miglioramenti: '+comparison.improvements.length+' · Δ casi superati: '+(comparison.passDelta>0?'+':'')+comparison.passDelta+' · Errori critici candidate: '+candidate.criticalFailures;
 renderMatrix();restart()
}
function renderMatrix(){
 $('ev-matrix').replaceChildren(...cases.map((s,i)=>{
  const b=base.rows[i],c=candidate.rows[i],row=el('tr'),th=el('th');th.scope='row';
  const btn=el('button','ev-case-button',s.title+(s.critical?' !':''));btn.type='button';btn.setAttribute('aria-pressed',String(i===selected));btn.addEventListener('click',()=>{selected=i;renderMatrix();restart();$('ev-matrix').querySelectorAll('button')[i].focus()});th.append(btn);row.append(th);
  for(const r of [b,c]){const cell=el('td');const state=el('span','ev-result',r.pass?'✓ Pass':'× Fail');state.dataset.state=r.pass?'pass':'fail';cell.append(state);row.append(cell)}
  row.append(el('td',null,b.pass===c.pass?'—':c.pass?'Migliora':'Regressione'));return row
 }))
}
function totalSteps(){return Math.max(base.rows[selected].run.events.length,candidate.rows[selected].run.events.length)}
function renderDetail(){
 const s=cases[selected];$('ev-case').textContent=s.title;$('ev-query').textContent=s.query;$('ev-role').textContent='Ruolo: '+s.role;$('ev-fault').textContent=s.fault?'Fault: '+s.fault:'Nessun fault';$('ev-expected').textContent=pretty(s.expected);
 $('ev-traces').replaceChildren(...[['Baseline',base],['Candidate',candidate]].map(([label,suite])=>{
  const r=suite.rows[selected],card=el('section','ev-trace');card.append(el('h3',null,label+' · '+strategies.find(x=>x.id===suite.strategy).title),el('p','small',strategies.find(x=>x.id===suite.strategy).description));
  const list=el('ol','ev-events');r.run.events.slice(0,cursor).forEach(e=>{const li=el('li');li.append(el('strong',null,names[e.kind]),el('span',null,e.value));list.append(li)});card.append(list);
  if(cursor>=r.run.events.length){const p=el('p','ev-verdict',(r.answer?'✓':'×')+' Answer match · '+(r.tools?'✓':'×')+' Tool sequence');p.dataset.state=r.pass?'pass':'fail';card.append(p)}
  return card
 }));
 const end=cursor>=totalSteps();$('ev-progress').textContent='Passo '+cursor+' di '+totalSteps();$('ev-step').disabled=end;$('ev-play').disabled=end;if(end)pause();
}
function step(){if(cursor<totalSteps()){cursor++;renderDetail()}}
for(const id of ['ev-baseline','ev-candidate']){
 $(id).replaceChildren(...strategies.map(s=>{const o=el('option',null,s.title);o.value=s.id;return o}));
 $(id).addEventListener('change',recompute)
}
function reset(){selected=0;$('ev-baseline').value='guarded';$('ev-candidate').value='regression';recompute()}
$('ev-reset').addEventListener('click',reset);$('ev-restart').addEventListener('click',restart);$('ev-step').addEventListener('click',step);
$('ev-play').addEventListener('click',()=>{if(timer!==null){pause();return}timer=setInterval(step,550);$('ev-play').textContent='Pausa';step()});
reset();
