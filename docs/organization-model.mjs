// Original deterministic teaching simulator. All actions and costs are virtual.
export const actors = [
  {id:'board',name:'Consiglio',role:'Decisioni umane'},
  {id:'lead',name:'Coordinator',role:'Piano e integrazione'},
  {id:'research',name:'Researcher',role:'Fonti sintetiche'},
  {id:'writer',name:'Writer',role:'Sintesi e bozza'},
  {id:'review',name:'Reviewer',role:'Controllo qualità'}
];
export const tasks = [
  {id:'plan',name:'Definisci piano',owner:'lead',deps:[],cost:1,duration:1,output:'Piano approvabile'},
  {id:'research',name:'Raccogli fonti',owner:'research',deps:['plan'],cost:3,duration:2,output:'Tre fonti sintetiche'},
  {id:'outline',name:'Prepara struttura',owner:'writer',deps:['plan'],cost:2,duration:2,output:'Struttura della guida'},
  {id:'draft',name:'Scrivi guida',owner:'writer',deps:['research','outline'],cost:2,duration:2,output:'Bozza integrata'},
  {id:'review',name:'Verifica guida',owner:'review',deps:['draft'],cost:2,duration:1,output:'Esito revisione'},
  {id:'publish',name:'Consegna simulata',owner:'lead',deps:['review'],cost:1,duration:1,approval:true,output:'Guida consegnata (simulazione)'}
];
const taskById = Object.fromEntries(tasks.map(t=>[t.id,t]));
const clone = s=>JSON.parse(JSON.stringify(s));
function log(s,kind,actor,message,task=null){s.audit.push({tick:s.tick,kind,actor,task,message})}
export function createOrganization({budget=11,scenario='normal'}={}){
  if(!Number.isInteger(budget)||budget<1||budget>30||!['normal','privacy'].includes(scenario))throw Error('Configurazione non valida');
  const s={tick:0,budget,spent:0,scenario,approval:'pending',status:'ready',items:Object.fromEntries(tasks.map(t=>[t.id,{state:'queued',remaining:t.duration}])),memory:[],audit:[]};
  log(s,'goal','board','Obiettivo: preparare una guida didattica');
  return s;
}
export function readMemory(s,actor,id){
  const entry=s.memory.find(x=>x.id===id);
  if(!entry||!actors.some(a=>a.id===actor)||!entry.readers.includes(actor))return {allowed:false};
  return {allowed:true,value:entry.value};
}
function finish(s,t){
  const item=s.items[t.id]; item.state='done';
  const readers=t.id==='review'?['review','lead','board']:actors.map(a=>a.id);
  s.memory.push({id:t.id,owner:t.owner,readers,value:t.output});
  log(s,'done',t.owner,t.id==='review'?'Revisione completata; nota riservata':t.output,t.id);
  if(t.id==='review'&&s.scenario==='privacy'){
    // Attempt from Writer to access a restricted review, through the same gate.
    const result=readMemory(s,'writer','review');
    log(s,result.allowed?'read':'denied','writer',result.allowed?'Accesso consentito':'Lettura della nota riservata negata','review');
  }
}
function refresh(s){
  if(s.items.publish.state==='done'){s.status='done';return}
  if(s.approval==='rejected'){s.status='rejected';return}
  if(Object.values(s.items).some(x=>x.state==='running')){s.status='running';return}
  if(Object.values(s.items).some(x=>x.state==='approval')){s.status='approval';return}
  if(Object.values(s.items).some(x=>x.state==='budget')){s.status='budget';return}
  s.status='ready';
}
export function advance(state){
  if(['done','rejected','approval','budget'].includes(state.status))return state;
  const s=clone(state);s.tick++;
  // Running tasks complete first; newly scheduled tasks don't consume a tick yet.
  for(const t of tasks){const item=s.items[t.id];if(item.state==='running'&&--item.remaining===0)finish(s,t)}
  for(const t of tasks){
    const item=s.items[t.id];
    if(!['queued','budget','approval'].includes(item.state)||!t.deps.every(d=>s.items[d].state==='done'))continue;
    if(t.approval&&s.approval!=='approved'){
      if(item.state!=='approval')log(s,'approval','lead','Richiesta decisione al consiglio',t.id);
      item.state='approval';continue;
    }
    if(s.spent+t.cost>s.budget){
      if(item.state!=='budget')log(s,'budget',t.owner,'Budget insufficiente: nessuna esecuzione',t.id);
      item.state='budget';continue;
    }
    // Reserve cost atomically before starting. Never refund a completed action.
    s.spent+=t.cost;item.state='running';
    log(s,'start',t.owner,'Task avviato · '+t.cost+' crediti virtuali',t.id);
  }
  refresh(s);return s;
}
export function decide(state,decision){
  if(!['approve','reject'].includes(decision)||state.status!=='approval')return state;
  const s=clone(state);s.approval=decision==='approve'?'approved':'rejected';
  log(s,decision,'board',decision==='approve'?'Consegna autorizzata':'Consegna respinta','publish');
  s.items.publish.state=decision==='approve'?'queued':'rejected';refresh(s);return s;
}
export function increaseBudget(state,amount=3){
  if(state.status!=='budget'||!Number.isInteger(amount)||amount<1||state.budget+amount>30)return state;
  const s=clone(state);s.budget+=amount;log(s,'budget-increase','board','Aggiunti '+amount+' crediti virtuali');
  for(const item of Object.values(s.items))if(item.state==='budget')item.state='queued';
  refresh(s);return s;
}
export function taskInfo(id){return taskById[id]}
