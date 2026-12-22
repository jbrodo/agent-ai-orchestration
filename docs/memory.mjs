import {memories,strategies,buildContext} from './memory-model.mjs';
const $=id=>document.getElementById(id);
const el=(tag,cls,value)=>{const n=document.createElement(tag);if(cls)n.className=cls;if(value!==undefined)n.textContent=value;return n};
const labels={selected:'Nel contesto',restricted:'Accesso negato',expired:'Scaduta',budget:'Fuori budget','not-ranked':'Non selezionata'};
let strategy='retrieval';
function settings(){return {query:$('mem-query').value,role:$('mem-role').value,budget:Number($('mem-budget').value),topK:Number($('mem-top').value)}}
function render(){
 const cfg=settings(),results=strategies.map(s=>buildContext({...cfg,strategy:s.id})),current=results.find(r=>r.strategy===strategy);
 $('mem-budget-value').textContent=cfg.budget;
 $('mem-strategies').replaceChildren(...strategies.map((s,i)=>{
  const result=results[i],b=el('button','mem-strategy');b.type='button';b.setAttribute('aria-pressed',String(strategy===s.id));
  b.append(el('strong',null,s.name),el('span',null,s.description),el('span','mem-score',result.result.status==='grounded'?'✓ Fonte sufficiente':'◇ Fonte insufficiente'),el('small',null,result.selected.length+' fonti · '+result.used+'/'+result.budget+' parole'));
  b.addEventListener('click',()=>{strategy=s.id;render();$('mem-strategies').children[i].focus()});return b
 }));
 $('mem-candidates').replaceChildren(...memories.map(m=>{
  const a=current.audit.find(a=>a.id===m.id),row=el('div','mem-record');row.dataset.state=a.status;
  const title=el('div','mem-record-title');title.append(el('strong',null,a.access?m.title:'Nota riservata'),el('span','mem-record-label',labels[a.status]));
  row.append(title,el('small',null,m.kind+' · '+(a.access?'Score '+a.score+' · età '+m.age+'/'+m.ttl:'Dettagli non disponibili')));
  if(a.access)row.append(el('p',null,m.body));return row
 }));
 $('mem-usage').textContent=current.used+' / '+current.budget+' parole';$('mem-progress').value=current.used;$('mem-progress').max=current.budget;
 const fragments=[['Istruzione + richiesta ('+current.base+' parole)',current.system+' '+current.query],...current.selected.map(s=>[s.id+' · '+s.kind+' · '+s.units+' parole',s.body])];
 $('mem-context').replaceChildren(...fragments.map(([label,body])=>{const box=el('div','mem-fragment');box.append(el('small',null,label),el('p',null,body));return box}));
 $('mem-answer').dataset.state=current.result.status;$('mem-answer-text').textContent=current.result.answer;$('mem-source').textContent=current.result.source?'Fonte: '+current.result.source:'Astensione · nessuna fonte selezionata sufficiente';
}
for(const id of ['mem-query','mem-role','mem-budget','mem-top'])$(id).addEventListener(id==='mem-budget'?'input':'change',render);
$('mem-reset').addEventListener('click',()=>{$('mem-query').value='stock';$('mem-role').value='support';$('mem-budget').value='32';$('mem-top').value='3';strategy='retrieval';render()});
render();
