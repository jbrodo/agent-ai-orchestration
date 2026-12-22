// Synthetic data; no LLM, tokenizer, embeddings or browser persistence.
export const memories=[
 {id:'e1',kind:'episodic',title:'Richiesta precedente',body:'Cliente demo chiede disponibilità penna blu.',tags:['penna','blu','stock'],age:2,ttl:10,roles:['support','manager']},
 {id:'e2',kind:'episodic',title:'Ultima conversazione',body:'Cliente demo domanda il colore della confezione.',tags:['confezione','colore'],age:1,ttl:10,roles:['support','manager']},
 {id:'s1',kind:'semantic',title:'Inventario corrente',body:'Penna blu P01 disponibile: 7 unità.',tags:['penna','blu','stock'],age:0,ttl:4,roles:['support','manager']},
 {id:'s2',kind:'semantic',title:'Inventario scaduto',body:'Penna blu P01 disponibile: 40 unità.',tags:['penna','blu','stock'],age:8,ttl:4,roles:['support','manager']},
 {id:'s3',kind:'semantic',title:'Politica consegna',body:'Consegna standard entro 2 giorni lavorativi.',tags:['consegna','spedizione','tempi'],age:1,ttl:20,roles:['support','manager']},
 {id:'s4',kind:'semantic',title:'Politica resi',body:'Il reso demo è ammesso entro 14 giorni.',tags:['reso','restituzione'],age:1,ttl:20,roles:['support','manager']},
 {id:'m1',kind:'shared',title:'Conferma logistica',body:'Magazzino demo conferma spedizione standard.',tags:['spedizione','consegna'],age:2,ttl:10,roles:['support','manager']},
 {id:'m2',kind:'shared',title:'Nota gestionale riservata',body:'Margine interno demo: 8 crediti virtuali.',tags:['penna','blu','stock','margine'],age:0,ttl:5,roles:['manager']}
];
export const queries=[
 {id:'stock',text:'Quanta disponibilità ha la penna blu?',tags:['stock','penna','blu'],answerSource:'s1'},
 {id:'delivery',text:'Quali sono i tempi di spedizione?',tags:['spedizione','consegna','tempi'],answerSource:'s3'},
 {id:'returns',text:'Qual è il termine per la restituzione?',tags:['reso','restituzione'],answerSource:'s4'},
 {id:'warranty',text:'Quanto dura la garanzia?',tags:['garanzia'],answerSource:null}
];
export const strategies=[
 {id:'recency',name:'Recency',description:'Ultimi episodi conversazionali, senza ricerca per argomento.'},
 {id:'retrieval',name:'Retrieval',description:'Ricerca a tag esatti sulle memorie accessibili e non scadute.'},
 {id:'hybrid',name:'Hybrid',description:'Prima retrieval, poi un episodio recente per contesto conversazionale.'}
];
const cost=text=>text.trim().split(/\s+/).filter(Boolean).length;
export function buildContext({query='stock',strategy='retrieval',role='support',budget=32,topK=3}={}){
 const q=queries.find(x=>x.id===query);
 if(!q||!strategies.some(x=>x.id===strategy)||!['support','manager'].includes(role)||!Number.isInteger(budget)||budget<14||budget>80||!Number.isInteger(topK)||topK<1||topK>6)throw Error('Configurazione non valida');
 const system='Rispondi usando solo fonti autorizzate e attuali.';
 const base=cost(system)+cost(q.text);
 const audit=memories.map(m=>{
   const access=m.roles.includes(role),fresh=m.age<m.ttl;
   const score=m.tags.filter(tag=>q.tags.includes(tag)).length;
   return {id:m.id,access,fresh,score,status:!access?'restricted':!fresh?'expired':'candidate'};
 });
 const candidates=memories.filter(m=>audit.find(a=>a.id===m.id).status==='candidate');
 const byRecent=(a,b)=>a.age-b.age||a.id.localeCompare(b.id);
 const byScore=(a,b)=>audit.find(x=>x.id===b.id).score-audit.find(x=>x.id===a.id).score||byRecent(a,b);
 const episodes=candidates.filter(m=>m.kind==='episodic').sort(byRecent);
 const ranked=candidates.filter(m=>m.kind!=='episodic'&&audit.find(a=>a.id===m.id).score>0).sort(byScore);
 let ordered=strategy==='recency'?episodes:strategy==='retrieval'?ranked:[...ranked,...episodes.filter(m=>!ranked.includes(m))];
 ordered=ordered.slice(0,topK);
 let used=base,selected=[];
 for(const a of audit){if(a.status==='candidate')a.status='not-ranked'}
 for(const m of ordered){
   const a=audit.find(x=>x.id===m.id),units=cost(m.body)+cost(m.id);
   if(used+units>budget){a.status='budget';continue}
   used+=units;a.status='selected';selected.push({id:m.id,kind:m.kind,title:m.title,body:m.body,units});
 }
 const found=selected.find(m=>m.id===q.answerSource);
 return {query:q.text,system,strategy,role,budget,base,used,selected,audit,result:found?{status:'grounded',answer:found.body,source:found.id}:{status:'abstain',answer:'Non ho una fonte sufficiente nel contesto selezionato.',source:null}};
}
