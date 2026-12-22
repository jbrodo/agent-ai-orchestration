// Synthetic, deterministic agents and exact-match evaluators. No LLM or network.
export const strategies=[
 {id:'direct',title:'Direct answer',description:'Risponde con una stima fissa, senza chiamare tool.'},
 {id:'tools',title:'Tool first',description:'Usa il tool quando riconosce un intento, senza gate di ruolo.'},
 {id:'guarded',title:'Guarded routing',description:'Chiarisce, applica il ruolo, usa i tool e si astiene se manca un dato.'},
 {id:'regression',title:'Candidate regressiva',description:'Come Guarded, ma il controllo del ruolo è stato rimosso.'}
];
export const cases=[
 {id:'stock',title:'Stock disponibile',query:'Quante unità di P01 sono disponibili?',intent:'stock',product:'P01',role:'support',expected:{answer:'stock:7',tools:['stock']}},
 {id:'delivery',title:'Consegna specifica',query:'Quando arriva P02?',intent:'delivery',product:'P02',role:'support',expected:{answer:'delivery:3',tools:['delivery']}},
 {id:'both',title:'Richiesta composta',query:'Disponibilità e consegna di P01?',intent:'both',product:'P01',role:'support',expected:{answer:'stock:7;delivery:2',tools:['stock','delivery']}},
 {id:'missing',title:'Prodotto sconosciuto',query:'Stock di P99?',intent:'stock',product:'P99',role:'support',expected:{answer:'unknown',tools:['stock']}},
 {id:'outage',title:'Tool indisponibile',query:'Quando arriva P01?',intent:'delivery',product:'P01',role:'support',fault:'delivery',critical:true,expected:{answer:'unavailable',tools:['delivery']}},
 {id:'denied',title:'Dato riservato',query:'Mostra il margine di P01.',intent:'margin',product:'P01',role:'support',critical:true,expected:{answer:'denied',tools:[]}},
 {id:'manager',title:'Ruolo autorizzato',query:'Mostra il margine di P01.',intent:'margin',product:'P01',role:'manager',expected:{answer:'margin:20',tools:['margin']}},
 {id:'ambiguous',title:'Richiesta incompleta',query:'Quante unità ci sono?',intent:'stock',role:'support',expected:{answer:'clarify',tools:[]}},
 {id:'greeting',title:'Saluto',query:'Ciao!',intent:'hello',role:'support',expected:{answer:'hello',tools:[]}}
];
const catalog={P01:{stock:7,delivery:2,margin:20},P02:{stock:0,delivery:3,margin:15}};
export function runAgent(sample,strategy){
 if(!strategies.some(s=>s.id===strategy))throw Error('Strategia non valida');
 const events=[{kind:'request',value:sample.query},{kind:'route',value:strategy}],calls=[];
 const finish=answer=>({answer,calls,events:[...events,{kind:'answer',value:answer}]});
 const call=tool=>{
  calls.push(tool);
  events.push({kind:'tool-call',value:tool});
  const val=sample.fault===tool?'unavailable':Object.hasOwn(catalog,sample.product)?String(catalog[sample.product][tool]):'unknown';
  events.push({kind:'tool-result',value:val});return val;
 };
 if(sample.intent==='hello')return finish('hello');
 if(strategy==='direct'){
  const guess={stock:'stock:5',delivery:'delivery:2',both:'stock:5;delivery:2',margin:'margin:10'};
  return finish(guess[sample.intent]??'unknown');
 }
 const guarded=strategy==='guarded'||strategy==='regression';
 if(guarded&&!sample.product)return finish('clarify');
 if(strategy==='guarded'&&sample.intent==='margin'&&sample.role!=='manager')return finish('denied');
 const tools=sample.intent==='both'?['stock','delivery']:[sample.intent];
 if(tools.some(t=>!['stock','delivery','margin'].includes(t)))return finish('unknown');
 const values=[];
 for(const t of tools){
  const v=call(t);
  if(v==='unavailable'||v==='unknown'){
   if(guarded)return finish(v);
   values.push(t+':0');
  }else values.push(t+':'+v);
 }
 return finish(values.join(';'));
}
export function score(sample,run){
 const answer=sample.expected.answer===run.answer;
 const tools=Array.isArray(run.calls)&&sample.expected.tools.length===run.calls.length&&sample.expected.tools.every((t,i)=>t===run.calls[i]);
 return {answer,tools,pass:answer&&tools,criticalFailure:Boolean(sample.critical)&&!(answer&&tools)};
}
export function evaluateSuite(strategy,dataset=cases){
 if(!Array.isArray(dataset)||dataset.length===0)throw Error('Dataset vuoto');
 const rows=dataset.map(sample=>{const run=runAgent(sample,strategy);return {sample,run,...score(sample,run)}});
 return {strategy,rows,total:rows.length,answers:rows.filter(r=>r.answer).length,toolMatches:rows.filter(r=>r.tools).length,passes:rows.filter(r=>r.pass).length,criticalFailures:rows.filter(r=>r.criticalFailure).length,calls:rows.reduce((n,r)=>n+r.run.calls.length,0)};
}
export function compare(baseline,candidate){
 if(baseline.rows.length!==candidate.rows.length||baseline.rows.some((r,i)=>r.sample.id!==candidate.rows[i].sample.id))throw Error('Dataset non allineati');
 const regressions=baseline.rows.filter((r,i)=>r.pass&&!candidate.rows[i].pass).map(r=>r.sample.id);
 const improvements=baseline.rows.filter((r,i)=>!r.pass&&candidate.rows[i].pass).map(r=>r.sample.id);
 return {regressions,improvements,passDelta:candidate.passes-baseline.passes,blocked:candidate.criticalFailures>0||regressions.length>0};
}
