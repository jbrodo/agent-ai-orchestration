import {actors,tasks,createOrganization,advance,decide,increaseBudget,readMemory} from './organization-model.mjs';
const $=id=>document.getElementById(id);
const labels={queued:'In coda',running:'In corso',done:'Completato',budget:'Budget esaurito',approval:'Attende approvazione',rejected:'Respinto',ready:'Pronto'};
const name=id=>actors.find(x=>x.id===id)?.name??id;
const el=(tag,cls,value)=>{const n=document.createElement(tag);if(cls)n.className=cls;if(value!==undefined)n.textContent=value;return n};
let state=createOrganization(), timer=null;
function pause(){if(timer!==null){clearInterval(timer);timer=null}$('org-play').textContent='Riproduci'}
function render(){
  $('org-state').textContent=labels[state.status];
  $('org-tick').textContent=state.tick;
  $('org-spent').textContent=state.spent+' / '+state.budget;
  $('org-progress').max=state.budget;$('org-progress').value=state.spent;
  $('org-done').textContent=Object.values(state.items).filter(x=>x.state==='done').length+' / '+tasks.length;
  const rows=tasks.map(t=>{
    const item=state.items[t.id],row=el('div','org-task'),copy=el('div');
    row.dataset.state=item.state;copy.append(el('strong',null,t.name),el('small',null,name(t.owner)+' · '+t.cost+' crediti'));
    row.append(copy,el('span','org-task-state',labels[item.state]));return row
  });
  $('org-tasks').replaceChildren(...rows);
  for(const node of document.querySelectorAll('.org-node')){const item=state.items[node.dataset.task];node.dataset.state=item.state;node.querySelector('.org-svg-state').textContent=labels[item.state]}
  const wait=state.status==='approval'||state.status==='budget',approval=state.status==='approval';
  $('org-gate').hidden=!wait;
  $('org-approve').hidden=!approval;$('org-reject').hidden=!approval;$('org-topup').hidden=approval;
  $('org-topup').disabled=state.budget+3>30;
  if(wait){$('org-gate-title').textContent=approval?'Decisione richiesta':'Budget insufficiente';$('org-gate-copy').textContent=approval?'Autorizza o rifiuta la consegna simulata. Nessuna azione esterna.':'Le attività sono ferme. Solo il consiglio può aumentare il budget virtuale.'}
  const actor=$('org-actor').value;
  $('org-memory').replaceChildren(...(state.memory.length?state.memory.map(m=>{
    const item=el('div','org-memory-entry'),r=readMemory(state,actor,m.id);
    item.dataset.denied=String(!r.allowed);
    item.append(el('strong',null,r.allowed?m.id:'Nota riservata'),el('span',null,r.allowed?r.value:'Accesso negato'));return item
  }):[el('p','small','Nessuna memoria prodotta.')]));
  $('org-audit').replaceChildren(...state.audit.slice().reverse().map(e=>{
    const item=el('li','org-audit-entry');item.dataset.kind=e.kind;
    item.append(el('small',null,'T'+e.tick+' · '+name(e.actor)+' · '+e.kind),el('span',null,e.message));return item
  }));
  const stopped=['budget','approval','done','rejected'].includes(state.status);
  $('org-step').disabled=stopped;$('org-play').disabled=stopped;if(stopped)pause();
}
function step(){state=advance(state);render()}
function reset(){pause();state=createOrganization({budget:Number($('org-budget').value),scenario:$('org-scenario').value});render()}
$('org-step').addEventListener('click',step);
$('org-play').addEventListener('click',()=>{if(timer!==null){pause();return}timer=setInterval(step,650);$('org-play').textContent='Pausa';step()});
for(const id of ['org-reset','org-scenario','org-budget'])$(id).addEventListener(id==='org-reset'?'click':'change',reset);
$('org-actor').addEventListener('change',render);
$('org-approve').addEventListener('click',()=>{state=decide(state,'approve');render()});
$('org-reject').addEventListener('click',()=>{state=decide(state,'reject');render()});
$('org-topup').addEventListener('click',()=>{state=increaseBudget(state);render()});
$('org-export').addEventListener('click',()=>{const blob=new Blob([JSON.stringify({schema:'organization-audit-v1',simulation:true,scenario:state.scenario,budget:state.budget,spent:state.spent,status:state.status,events:state.audit},null,2)],{type:'application/json'});const url=URL.createObjectURL(blob);const a=el('a');a.href=url;a.download='organization-audit.json';a.click();setTimeout(()=>URL.revokeObjectURL(url),1000)});
render();
