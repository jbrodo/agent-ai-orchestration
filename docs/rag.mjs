import {documents,scenarios,defaults,runScenario} from './rag-model.mjs';
const $=id=>document.getElementById(id);
const el=(tag,cls,value)=>{const n=document.createElement(tag);if(cls)n.className=cls;if(value!==undefined)n.textContent=value;return n};
const states={current:'Corrente',archived:'Archiviata',untrusted:'Non fidata'};
const outcomes={complete:'Completa',partial:'Parziale',abstain:'Astensione'};
const labels={refund:'Rimborso',warranty:'Garanzia',north:'Consegna nord',south:'Consegna sud'};
let runs=[],cursor=0,timer=null;
function pause(){if(timer!==null){clearInterval(timer);timer=null}$('rg-play').textContent='Riproduci'}
function restart(){pause();cursor=0;renderResults()}
function fill(id,items){$(id).replaceChildren(...items.map(s=>{const o=el('option',null,s.title);o.value=s.id;return o}))}
function recompute(){
 const options=Object.fromEntries(['size','overlap','topK'].map(k=>[k,Number($('rg-'+k).value)]));
 for(const k of Object.keys(options))$('rg-'+k+'-v').textContent=String(options[k]);
 runs=runScenario($('rg-scenario').value,options);$('rg-question').textContent=runs[0].query;
 $('rg-count').textContent=runs[0].chunks.length+' chunk complessivi · offset a parole, intervallo [inizio, fine).';
 renderChunks();restart()
}
function renderChunks(){
 const d=documents.find(d=>d.id===$('rg-doc').value);$('rg-original').textContent=d.id+' · '+states[d.state]+' — '+d.text;
 $('rg-chunks').replaceChildren(...runs[0].chunks.filter(c=>c.docId===d.id).map(c=>{
  const card=el('div','rg-chunk');card.append(el('strong',null,c.id+' · parole '+c.start+'–'+c.end),el('p',null,c.text));return card
 }))
}
function total(){return Math.max(...runs.map(r=>r.rounds.length))+1}
function renderResults(){
 $('rg-results').replaceChildren(...runs.map((r,i)=>{
  const panel=el('section','rg-strategy'),header=el('div','rg-head');
  header.append(el('h3',null,i?'Agentic RAG':'RAG tradizionale'));
  const done=cursor>r.rounds.length;
  const state=el('span','rg-state',done?outcomes[r.status]:'In corso');state.dataset.state=done?r.status:'waiting';header.append(state);panel.append(header);
  panel.append(el('p','small',i?'Reranking, verifica e ricerca mirata per gli aspetti mancanti.':'Un solo retrieval sul testo originale.'));
  for(const [j,round] of r.rounds.slice(0,cursor).entries()){
   const box=el('div','rg-round');box.append(el('h4',null,'Ricerca '+(j+1)+' · '+round.query),el('p','small',round.rerank?'Pool lessicale → priorità fonte → Top K':'Pool in ordine lessicale → Top K'));
   if(!round.ranked.length)box.append(el('p','small','Nessun candidato con parole in comune.'));
   const list=el('ul','rg-rank-list');
   for(const c of round.ranked){
    const picked=round.picked.some(x=>x.id===c.id),li=el('li','rg-rank-item');li.dataset.picked=String(picked);
    const line=el('div','rg-rank-head');line.append(el('strong',null,c.id+' · '+states[c.state]),el('span',null,'Score '+c.score+(picked?' · Selezionato':'')));li.append(line,el('p',null,c.text));list.append(li)
   }box.append(list);panel.append(box)
  }
  if(done){
   const evidence=el('div','rg-evidence');evidence.append(el('h4',null,'Risposta verificata'),el('p','small',r.rounds.length+' ricerche · '+r.selected.length+' chunk distinti selezionati'));
   if(!r.evidence.length)evidence.append(el('p',null,'Nessun aspetto riconosciuto.'));
   for(const e of r.evidence){
    const line=el('div','rg-citation');line.append(el('strong',null,labels[e.facet]??e.facet),el('p',null,e.text??'Evidenza insufficiente: astensione.'));
    if(e.source){const button=el('button','secondary','Fonte '+e.chunk);button.type='button';button.addEventListener('click',()=>{$('rg-doc').value=e.source;renderChunks();$('rg-doc').focus()});line.append(button)}
    evidence.append(line)
   }panel.append(evidence)
  }return panel
 }));
 const end=cursor>=total();$('rg-progress').textContent='Passo '+cursor+' di '+total();$('rg-step').disabled=end;$('rg-play').disabled=end;if(end)pause();
}
function step(){if(cursor<total()){cursor++;renderResults()}}
fill('rg-scenario',scenarios);fill('rg-doc',documents);
$('rg-scenario').addEventListener('change',recompute);$('rg-doc').addEventListener('change',renderChunks);
for(const k of ['size','overlap','topK'])$('rg-'+k).addEventListener('input',recompute);
$('rg-step').addEventListener('click',step);$('rg-restart').addEventListener('click',restart);
$('rg-play').addEventListener('click',()=>{if(timer!==null){pause();return}timer=setInterval(step,650);$('rg-play').textContent='Pausa';step()});
function reset(){$('rg-scenario').value=scenarios[0].id;$('rg-doc').value=documents[1].id;for(const k of ['size','overlap','topK'])$('rg-'+k).value=defaults[k];recompute()}
$('rg-reset').addEventListener('click',reset);reset();
