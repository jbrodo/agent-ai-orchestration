import {types,presetNames,clonePreset,parseGraph,addNode,removeNode,updateNode,addEdge,removeEdge,validate,createRun,advance} from './builder-model.mjs';
const $=id=>document.getElementById(id);
const el=(tag,cls,value)=>{const n=document.createElement(tag);if(cls)n.className=cls;if(value!==undefined)n.textContent=value;return n};
const svg=(tag,attrs={},value)=>{const n=document.createElementNS('http://www.w3.org/2000/svg',tag);for(const [k,v] of Object.entries(attrs))n.setAttribute(k,v);if(value!==undefined)n.textContent=value;return n};
let g=clonePreset('parallel'),selected='n2',report,run,timer=null;
function options(id,items,preferred){
 const s=$(id),old=preferred??s.value;s.replaceChildren(...items.map(([v,t])=>{const o=el('option',null,t);o.value=v;return o}));if(items.some(([v])=>v===old))s.value=old;
}
function say(message){$('bu-message').textContent=message}
function safe(action){try{action()}catch(e){say(e.message)}}
function pause(){if(timer!==null){clearInterval(timer);timer=null}$('bu-play').textContent='Riproduci'}
function changed(message){pause();report=validate(g);run=report.valid?createRun(g):null;render();say(message)}
function renderSelection(){
 const n=g.nodes.find(n=>n.id===selected);$('bu-node').value=n?.id??'';$('bu-rename').value=n?.label??'';$('bu-edit-effect-wrap').hidden=n?.type!=='tool';$('bu-edit-effect').value=n?.effect??'read';$('bu-save').disabled=!n;$('bu-remove').disabled=!n;
}
function render(){
 const items=g.nodes.map(n=>[n.id,n.id+' · '+n.label]);
 if(!g.nodes.some(n=>n.id===selected))selected=g.nodes[0]?.id??'';
 options('bu-node',items,selected);options('bu-from',items);options('bu-to',items);
 if($('bu-from').value===$('bu-to').value&&items.length>1)$('bu-to').value=items[1][0];
 $('bu-connect').disabled=items.length<2;$('bu-count').textContent=g.nodes.length+' nodi · '+g.edges.length+' archi';
 renderSelection();renderEdges();renderValidation();renderRun()
}
function renderEdges(){
 $('bu-edges').replaceChildren(...g.edges.map(e=>{const row=el('div','bu-edge');const a=g.nodes.find(n=>n.id===e.from),b=g.nodes.find(n=>n.id===e.to);row.append(el('span',null,a.label+' → '+b.label));const btn=el('button','secondary','Rimuovi');btn.type='button';btn.setAttribute('aria-label','Rimuovi arco '+a.label+' → '+b.label);btn.addEventListener('click',()=>{g=removeEdge(g,e.from,e.to);changed('Arco rimosso.')});row.append(btn);return row}));
 if(!g.edges.length)$('bu-edges').append(el('p','small','Nessun collegamento.'));
}
function draw(){
 const cols=[...report.layers];if(report.remaining.length)cols.push(report.remaining);if(!cols.length){$('bu-graph').replaceChildren(el('p','small','Aggiungi il primo nodo.'));return}
 const W=Math.max(500,cols.length*175+20),H=Math.max(165,Math.max(...cols.map(c=>c.length))*82+40);
 const chart=svg('svg',{viewBox:'0 0 '+W+' '+H,width:W,height:H,role:'group','aria-label':'Grafo selezionabile delle dipendenze',class:'bu-svg'});
 const defs=svg('defs'),marker=svg('marker',{id:'bu-arrow',viewBox:'0 0 10 10',refX:9,refY:5,markerWidth:6,markerHeight:6,orient:'auto-start-reverse'});marker.append(svg('path',{d:'M0 0 L10 5 L0 10 z',class:'bu-arrow'}));defs.append(marker);chart.append(defs);
 const pos=new Map();for(const [i,col] of cols.entries())for(const [j,id] of col.entries())pos.set(id,{x:10+i*175,y:20+j*82+(H-40-col.length*82)/2});
 for(const e of g.edges){const a=pos.get(e.from),b=pos.get(e.to);if(!a||!b)continue;const x=a.x+145,y=a.y+29,tx=b.x,ty=b.y+29;const bend=(x+tx)/2;const d=tx>x?'M'+x+' '+y+' C'+bend+' '+y+' '+bend+' '+ty+' '+tx+' '+ty:'M'+x+' '+y+' C'+(x+20)+' '+(y+65)+' '+(tx-20)+' '+(ty+65)+' '+tx+' '+ty;chart.append(svg('path',{d,class:'bu-link','marker-end':'url(#bu-arrow)'}))}
 for(const n of g.nodes){
  const p=pos.get(n.id),status=run?.done.includes(n.id)?'done':run?.batches[run.index]?.includes(n.id)?'active':'waiting';
  const group=svg('g',{class:'bu-graph-node','data-selected':String(n.id===selected),'data-state':status,'data-type':n.type,tabindex:'0',role:'button','aria-label':n.id+' '+n.label+', '+types[n.type]});
  group.append(svg('rect',{x:p.x,y:p.y,width:145,height:58,rx:9}),svg('text',{x:p.x+9,y:p.y+18,class:'bu-node-type'},types[n.type]),svg('text',{x:p.x+9,y:p.y+38,class:'bu-node-label'},n.label.length>17?n.label.slice(0,16)+'…':n.label),svg('title',{},n.label+' · '+n.id));
  const select=()=>{selected=n.id;renderSelection();draw();$('bu-node').focus()};group.addEventListener('click',select);group.addEventListener('keydown',e=>{if(e.key==='Enter'||e.key===' '){e.preventDefault();select()}});chart.append(group)
 }
 $('bu-graph').replaceChildren(chart)
}
function renderValidation(){
 $('bu-status').textContent=report.valid?'Grafo valido':'Grafo non valido';$('bu-status').dataset.state=report.valid?'pass':'fail';
 const list=$('bu-checks');list.replaceChildren(...[...report.errors.map(e=>['error',e]),...report.warnings.map(e=>['warn',e])].map(([kind,e])=>{const li=el('li',null,(kind==='error'?'Errore: ':'Avviso: ')+e.message);li.dataset.state=kind;return li}));
 if(!report.errors.length&&!report.warnings.length)list.append(el('li',null,'Nessun problema strutturale rilevato.'));
}
const runStates={ready:'Pronto',running:'In corso',approval:'Attende approvazione',rejected:'Rifiutato',complete:'Completato'};
function renderRun(){
 const waiting=run?.status==='approval',end=!run||['rejected','complete'].includes(run.status);
 $('bu-run-status').textContent=run?runStates[run.status]+' · '+run.index+'/'+run.batches.length+' fasi':'Simulazione bloccata';
 $('bu-step').disabled=end||waiting;$('bu-play').disabled=end||waiting;$('bu-restart').disabled=!report.valid;$('bu-gate').hidden=!waiting;
 $('bu-log').replaceChildren(...(run?.batches.slice(0,run.index)??[]).map((ids,i)=>el('li',null,'Fase '+(i+1)+' · '+ids.map(id=>g.nodes.find(n=>n.id===id).label).join(' + '))));
 if(waiting)$('bu-log').append(el('li',null,'In attesa del gate umano.'));if(run?.status==='rejected')$('bu-log').append(el('li',null,'Simulazione interrotta.'));
 if(end||waiting)pause();draw()
}
function step(decision){if(!run)return;run=advance(g,run,decision);renderRun()}
options('bu-preset',Object.entries(presetNames));options('bu-type',Object.entries(types));
$('bu-type').value='tool';$('bu-type').addEventListener('change',()=>{$('bu-effect-wrap').hidden=$('bu-type').value!=='tool'});
$('bu-load').addEventListener('click',()=>{g=clonePreset($('bu-preset').value);selected=g.nodes[0].id;changed('Preset caricato.')});
$('bu-empty').addEventListener('click',()=>{g={version:1,nodes:[],edges:[]};selected='';changed('Nuovo grafo vuoto.')});
$('bu-add').addEventListener('click',()=>safe(()=>{g=addNode(g,$('bu-type').value,$('bu-label').value||types[$('bu-type').value],$('bu-effect').value);selected=g.nodes.at(-1).id;$('bu-label').value='';changed('Nodo aggiunto.')}));
$('bu-node').addEventListener('change',()=>{selected=$('bu-node').value;renderSelection();draw()});
$('bu-save').addEventListener('click',()=>safe(()=>{g=updateNode(g,selected,$('bu-rename').value,$('bu-edit-effect').value);changed('Nodo aggiornato.')}));
$('bu-remove').addEventListener('click',()=>{g=removeNode(g,selected);changed('Nodo e archi incidenti rimossi.')});
$('bu-connect').addEventListener('click',()=>safe(()=>{g=addEdge(g,$('bu-from').value,$('bu-to').value);changed('Arco aggiunto.')}));
$('bu-step').addEventListener('click',()=>step());$('bu-play').addEventListener('click',()=>{if(timer!==null){pause();return}timer=setInterval(step,650);$('bu-play').textContent='Pausa';step()});
$('bu-restart').addEventListener('click',()=>{pause();run=createRun(g);renderRun()});$('bu-approve').addEventListener('click',()=>step('approve'));$('bu-reject').addEventListener('click',()=>step('reject'));
$('bu-export').addEventListener('click',()=>{$('bu-json').value=JSON.stringify(g,null,2);say('Configurazione esportata nel campo JSON.')});
$('bu-download').addEventListener('click',()=>{const url=URL.createObjectURL(new Blob([JSON.stringify(g,null,2)],{type:'application/json'}));const a=el('a');a.href=url;a.download='architecture-v1.json';document.body.append(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(url),1000);say('Download JSON richiesto.')});
$('bu-import').addEventListener('click',()=>safe(()=>{const parsed=parseGraph($('bu-json').value);g=parsed;selected=g.nodes[0]?.id??'';changed('Configurazione importata. Verifica il grafo prima di simulare.')}));
changed('Preset Fan-out / join caricato.');
