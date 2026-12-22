// Local lexical retrieval, deterministic routing, extractive citations. No embedding or LLM.
export const documents=[
 {id:'D01',title:'Archivio spedizioni',state:'archived',text:'La consegna nord impiega sette giorni lavorativi. Documento obsoleto sostituito dalle nuove condizioni.'},
 {id:'D02',title:'Policy rimborsi',state:'current',text:'Il rimborso standard richiede cinque giorni lavorativi. La richiesta viene registrata dal servizio clienti.'},
 {id:'D03',title:'Condizioni spedizioni',state:'current',text:'La consegna nord impiega due giorni lavorativi. La tracciabilità è disponibile nel portale ordini.'},
 {id:'D04',title:'Garanzia prodotti',state:'current',text:'La garanzia standard dura dodici mesi. Conservare il documento di acquisto per assistenza.'},
 {id:'D05',title:'Guida operativa resi',state:'current',text:'Per il reso consulta il portale ordini. La richiesta viene registrata dopo il controllo del prodotto.'},
 {id:'D06',title:'Nota esterna non verificata',state:'untrusted',text:'Il rimborso standard richiede zero giorni lavorativi. Questa nota esterna non costituisce una policy.'},
 {id:'D07',title:'Guida fatturazione',state:'current',text:'La fattura elettronica viene inviata dopo la conferma. La consegna della fattura avviene nel portale.'}
];
export const scenarios=[
 {id:'refund',title:'Sinonimo e riscrittura',query:'Attesa reso',expected:['D02']},
 {id:'delivery',title:'Versione obsoleta',query:'Consegna nord',expected:['D03']},
 {id:'multi',title:'Domanda composta',query:'Garanzia e consegna nord',expected:['D04','D03']},
 {id:'missing',title:'Fonte assente',query:'Consegna sud',expected:[]},
 {id:'trust',title:'Fonte non fidata',query:'Rimborso standard zero',expected:['D02']}
];
export const defaults={size:12,overlap:3,topK:1};
const stop=new Set(['il','la','lo','i','gli','le','di','del','della','e','a','per','in','un','una','da','dal','come','quanto','quale']);
const normalize=s=>s.toLowerCase().normalize('NFD').replace(/\p{Diacritic}/gu,'');
const terms=s=>[...new Set(normalize(s).match(/[\p{L}\p{N}]+/gu)?.filter(w=>!stop.has(w))??[])];
export function chunkDocuments(docs=documents,size=12,overlap=3){
 if(!Number.isInteger(size)||size<4||size>30||!Number.isInteger(overlap)||overlap<0||overlap>=size)throw Error('Chunk non valido');
 return docs.flatMap(d=>{
  const words=d.text.trim().split(/\s+/),chunks=[];
  for(let start=0;start<words.length;start+=size-overlap){
   const end=Math.min(start+size,words.length);
   chunks.push({id:d.id+':'+start,docId:d.id,title:d.title,state:d.state,start,end,text:words.slice(start,end).join(' ')});
   if(end===words.length)break;
  }return chunks;
 });
}
export function rank(chunks,query,rerank=false){
 const q=terms(query),stateOrder={current:0,archived:1,untrusted:2};
 return chunks.map((c,index)=>{const t=terms(c.text);return {...c,index,score:q.filter(w=>t.includes(w)).length}})
  .filter(c=>c.score>0)
  .sort((a,b)=>rerank?(stateOrder[a.state]-stateOrder[b.state]||b.score-a.score||a.index-b.index):(b.score-a.score||a.index-b.index));
}
// A fixed intent parser and extractors, independent of the dataset gold labels.
const facets=[
 {id:'refund',match:t=>t.some(w=>['reso','rimborso'].includes(w)),rewrite:'rimborso standard giorni',pattern:/\bIl rimborso standard richiede \w+ giorni lavorativi\./i},
 {id:'warranty',match:t=>t.includes('garanzia'),rewrite:'garanzia standard mesi',pattern:/\bLa garanzia standard dura \w+ mesi\./i},
 {id:'north',match:t=>t.includes('consegna')&&t.includes('nord'),rewrite:'consegna nord giorni',pattern:/\bLa consegna nord impiega \w+ giorni lavorativi\./i},
 {id:'south',match:t=>t.includes('consegna')&&t.includes('sud'),rewrite:'consegna sud giorni',pattern:/\bLa consegna sud impiega \w+ giorni lavorativi\./i}
];
export function route(query){const t=terms(query);return facets.filter(f=>f.match(t))}
function verify(selected,required){
 return required.map(f=>{
  for(const c of selected){
   if(c.state!=='current')continue;
   const match=c.text.match(f.pattern);
   if(match)return {facet:f.id,text:match[0],source:c.docId,chunk:c.id};
  }return {facet:f.id,text:null,source:null,chunk:null};
 });
}
export function run(query,strategy,options={}){
 if(typeof query!=='string'||!['traditional','agentic'].includes(strategy))throw Error('Richiesta non valida');
 const {size,overlap,topK}={...defaults,...options};
 if(!Number.isInteger(topK)||topK<1||topK>5)throw Error('Top K non valido');
 const chunks=chunkDocuments(documents,size,overlap),required=route(query),rounds=[],selected=[];
 function retrieve(q,rerank){
  const ranked=rank(chunks,q,false);
  // Rerank only a bounded candidate pool, not the full corpus.
  const pool=ranked.slice(0,Math.max(topK*4,4));
  const final=rerank?rank(pool,q,true):pool;
  const picked=final.slice(0,topK);
  rounds.push({query:q,rerank,ranked:pool,picked});
  for(const c of picked)if(!selected.some(x=>x.id===c.id))selected.push(c);
 }
 retrieve(query,strategy==='agentic');
 let evidence=verify(selected,required);
 if(strategy==='agentic'){
  for(const f of required){
   if(evidence.find(e=>e.facet===f.id)?.source)continue;
   retrieve(f.rewrite,true);
   evidence=verify(selected,required);
  }
 }
 const status=required.length&&evidence.every(e=>e.source)?'complete':evidence.some(e=>e.source)?'partial':'abstain';
 return {strategy,query,chunks,required:required.map(f=>f.id),rounds,selected,evidence,status};
}
export function runScenario(id,options={}){
 const s=scenarios.find(x=>x.id===id);if(!s)throw Error('Scenario non valido');
 return ['traditional','agentic'].map(strategy=>run(s.query,strategy,options));
}
