/** Deterministic, sequential request simulation. No wall-clock, randomness or network. */
export const REQUESTS=6, ARRIVAL_INTERVAL=1500, CACHE_MS=100;
export const DEFAULTS=Object.freeze({
 outage:4500, latency:250, timeout:800, retries:2, backoff:300,
 strategy:'exponential', breaker:true, threshold:2, cooldown:1500, fallback:true
});
export const PRESETS=Object.freeze({
 transient:{...DEFAULTS},
 persistent:{...DEFAULTS,outage:12000},
 slow:{...DEFAULTS,outage:0,latency:1200},
 healthy:{...DEFAULTS,outage:0,latency:250}
});
const limits={outage:[0,12000],latency:[100,2000],timeout:[100,2000],retries:[0,3],backoff:[100,800],threshold:[1,4],cooldown:[500,4000]};
export function validateConfig(c){
 if(!c||Object.entries(limits).some(([k,[lo,hi]])=>!Number.isInteger(c[k])||c[k]<lo||c[k]>hi)||
 !['fixed','exponential'].includes(c.strategy)||typeof c.breaker!=='boolean'||typeof c.fallback!=='boolean')throw Error('Parametri non validi');
 return {...c};
}
export function simulate(config){
 const c=validateConfig(config),events=[],requests=[],transitions=[{time:0,state:c.breaker?'closed':'disabled',reason:'inizializzazione'}];
 let now=0,state=c.breaker?'closed':'disabled',failures=0,openUntil=0,attempts=0,timeouts=0,skipped=0,backoffMs=0;
 function setState(next,reason){if(state!==next){state=next;transitions.push({time:now,state,reason})}}
 function add(request,kind,ms,status,detail,source,target){
  const event={id:'e'+(events.length+1),request,kind,start_ms:now,end_ms:now+ms,status,detail,source,target};
  events.push(event);now+=ms;return event;
 }
 for(let number=1;number<=REQUESTS;number++){
  const arrival=(number-1)*ARRIVAL_INTERVAL;
  now=Math.max(now,arrival);const start=now;let outcome='failed',count=0;
  add(number,'request',1,'ok','Richiesta al supervisor','user','supervisor');
  for(let i=0;i<=c.retries;i++){
   if(state==='open'&&now>=openUntil)setState('half-open','Cooldown terminato: una prova');
   if(state==='open'){
    skipped++;add(number,'breaker.skip',1,'error','Circuito aperto: chiamata primaria evitata','supervisor','supervisor');break;
   }
   count++;attempts++;
   const available=now>=c.outage,ok=available&&c.latency<=c.timeout;
   const duration=ok?c.latency:c.timeout;
   add(number,'primary.call',duration,ok?'ok':'error',ok?'Risposta fresca':available?'Timeout: latenza oltre la soglia':'Timeout: servizio in outage','supervisor','primary');
   if(ok){failures=0;if(c.breaker)setState('closed','Prova riuscita / servizio disponibile');outcome='fresh';break}
   timeouts++;failures++;
   if(c.breaker&&(state==='half-open'||failures>=c.threshold)){openUntil=now+c.cooldown;setState('open','Soglia di errori o prova fallita')}
   if(i<c.retries&&state!=='open'){
    const wait=c.backoff*(c.strategy==='exponential'?2**i:1);backoffMs+=wait;
    add(number,'backoff',wait,'ok','Attesa prima del nuovo tentativo','supervisor','supervisor');
   }
  }
  if(outcome==='failed'&&c.fallback){add(number,'fallback.cache',CACHE_MS,'ok','Cache disponibile: fresh=false','supervisor','cache');outcome='stale'}
  add(number,'response',1,outcome==='failed'?'error':'ok',outcome==='fresh'?'Risposta fresca':outcome==='stale'?'Risposta degradata: fresh=false':'Errore senza fallback','supervisor','user');
  requests.push({number,arrival,start,end:now,latency:now-arrival,queue:start-arrival,outcome,attempts:count});
 }
 const totals={fresh:requests.filter(r=>r.outcome==='fresh').length,stale:requests.filter(r=>r.outcome==='stale').length,failed:requests.filter(r=>r.outcome==='failed').length,attempts,timeouts,skipped,backoffMs,duration:now,meanLatency:Math.round(requests.reduce((a,r)=>a+r.latency,0)/REQUESTS)};
 return {config:c,events,requests,transitions,totals,duration:now};
}
export function comparisons(c){
 return [
  {name:'Solo timeout',result:simulate({...c,retries:0,breaker:false,fallback:false})},
  {name:'Retry + backoff',result:simulate({...c,breaker:false,fallback:false})},
  {name:'Configurazione scelta',result:simulate(c)}
 ];
}
export function snapshot(run,time){
 const t=Math.max(0,Math.min(run.duration,Math.round(Number.isFinite(time)?time:0)));
 const active=run.events.find(e=>e.start_ms<=t&&t<e.end_ms);
 const completed=run.requests.filter(r=>r.end<=t);
 const circuit=run.transitions.filter(e=>e.time<=t).at(-1);
 return {time:t,active,completed,circuit};
}
export function nextBoundary(run,time){
 return [...new Set(run.events.flatMap(e=>[e.start_ms,e.end_ms]))].sort((a,b)=>a-b).find(x=>x>time)??run.duration;
}
export function exportTrace(run){
 return {schema_version:1,mode:'synthetic',id:'resilience-experiment',title:'Resilience Lab · esperimento',description:'Sei richieste sequenziali con parametri configurabili, guasti e recuperi simulati.',takeaway:'Un fallback degradato non è una risposta fresca; il circuit breaker limita tentativi inutili.',duration_ms:run.duration,
 nodes:[{id:'user',label:'Utente',role:'human',x:95,y:170},{id:'supervisor',label:'Supervisor',role:'agent',x:310,y:170},{id:'primary',label:'Primary API',role:'tool',x:590,y:80},{id:'cache',label:'Cache',role:'tool',x:590,y:260}],
 events:run.events.map(e=>({id:e.id,source:e.source,target:e.target,kind:e.kind,status:e.status,start_ms:e.start_ms,end_ms:e.end_ms,payload:{request:e.request,detail:e.detail}})),
 result:{simulation:true,configuration:run.config,summary:run.totals,requests:run.requests,circuit_transitions:run.transitions}};
}
