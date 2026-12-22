import {TOOLS,validateArena,normalizeSpans,parseOtlp,reducedOtlp} from './telemetry-model.mjs?v=2.6.0';
const $=id=>document.getElementById(id),NS='http://www.w3.org/2000/svg';
const fmt=n=>n.toLocaleString('it-IT',{maximumFractionDigits:6});
let data,scenario='success',selected='otel',imported=null,current;
function el(tag,cls,text){const n=document.createElement(tag);if(cls)n.className=cls;if(text!==undefined)n.textContent=text;return n}
function svg(tag,attrs={},text){const n=document.createElementNS(NS,tag);for(const [k,v] of Object.entries(attrs))n.setAttribute(k,v);if(text!==undefined)n.textContent=text;return n}
function drawCards(){
 const host=$('tel-cards');host.replaceChildren();
 for(const r of data.runtimes){const m=TOOLS[r.id],c=r.cases[scenario],trace=normalizeSpans(c.spans,r.id==='langsmith'?'uuid':'hex'),card=el('button','tel-card');card.type='button';card.dataset.sdk=r.id;card.setAttribute('aria-pressed',String(!imported&&selected===r.id));
 const title=el('span','tel-card-title',m.name),version=el('span','tel-version','v'+r.version),head=el('span','tel-card-head');head.append(title,version);
 const graph=svg('svg',{viewBox:'0 0 270 57','aria-hidden':'true'});graph.append(svg('rect',{x:0,y:8,width:270,height:13,rx:4,fill:'#2b374b'}),svg('rect',{x:0,y:33,width:270,height:13,rx:4,fill:'#2b374b'}));
 trace.rows.forEach((s,i)=>graph.append(svg('rect',{x:270*s.offset/trace.duration,y:8+25*i,width:Math.max(1,270*s.duration/trace.duration),height:13,rx:3,fill:s.status==='error'?'#fda4af':i?'#6ee7b7':'#67e8f9'})));
 card.append(head,el('span','tel-card-focus',m.focus),el('span','tel-card-format',m.format),graph,el('span','tel-card-state',trace.rows.length+' span · '+(scenario==='error'?'errore':'non errore')),el('span','tel-card-duration',fmt(trace.duration)+' ms misurati'),el('span','tel-card-link','Ispeziona →'));
 card.addEventListener('click',()=>{selected=r.id;imported=null;drawCards();drawInspector()});host.append(card)
 }
 $('tel-result').textContent=scenario==='success'?'Stock: 42 unità':'unknown_product';
}
function detail(s){
 $('tel-span-name').textContent=s.name;$('tel-span-detail').textContent=JSON.stringify({trace_id:s.trace_id,id:s.id,parent_id:s.parent_id,start_ns:s.start_ns,end_ns:s.end_ns,duration_ms:s.duration,status:s.status},null,2);
 for(const b of $('tel-span-buttons').children)b.setAttribute('aria-pressed',String(b.dataset.span===s.id))
}
function drawInspector(){
 const r=data.runtimes.find(x=>x.id===selected),c=r.cases[scenario],meta=TOOLS[selected];current=imported??normalizeSpans(c.spans,selected==='langsmith'?'uuid':'hex');
 $('tel-origin').textContent=imported?'Import locale non verificato · attributi ignorati':meta.name+' · '+r.transport+' · '+meta.note;
 $('tel-export').disabled=!!imported||selected==='langsmith';$('tel-export').title=selected==='langsmith'?'UUID nativi: non convertiti artificialmente in ID OTLP':'';$('tel-restore').hidden=!imported;
 const g=$('tel-waterfall'),height=48+current.rows.length*35,scale=t=>195+465*t/current.duration;g.setAttribute('viewBox','0 0 680 '+height);g.replaceChildren(svg('title',{},'Waterfall su scala relativa alla singola trace'));
 for(let i=0;i<5;i++){const x=195+465*i/4;g.append(svg('line',{x1:x,x2:x,y1:25,y2:height-10,stroke:'#354259','stroke-dasharray':'4 4'}),svg('text',{x,y:17,'text-anchor':i===0?'start':i===4?'end':'middle','font-size':10,fill:'#a9b5c9'},fmt(current.duration*i/4)+' ms'))}
 for(const [i,s] of current.rows.entries()){
  const y=33+i*35;g.append(svg('text',{x:8+Math.min(s.depth,3)*10,y:y+14,'font-size':11,fill:'#eaf0fa'},s.name.slice(0,23)),svg('rect',{x:scale(s.offset),y:y+1,width:Math.max(1,465*s.duration/current.duration),height:17,rx:3,fill:s.status==='error'?'#fda4af':s.depth?'#6ee7b7':'#67e8f9'}));
 }
 const host=$('tel-span-buttons');host.replaceChildren();for(const s of current.rows){const b=el('button','secondary tel-span');b.type='button';b.dataset.span=s.id;b.append(el('span','',s.name),el('span','',fmt(s.duration)+' ms · '+(s.status==='error'?'errore':'non errore')));b.addEventListener('click',()=>detail(s));host.append(b)}
 detail(current.rows[0]);
}
function save(){
 const r=data.runtimes.find(x=>x.id===selected);if(imported||selected==='langsmith')return;
 const payload=reducedOtlp(r.cases[scenario].spans,'arena-'+selected),url=URL.createObjectURL(new Blob([JSON.stringify(payload,null,2)],{type:'application/json'})),a=el('a');a.href=url;a.download='otel-reduced-'+selected+'-'+scenario+'.json';document.body.append(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(url),1000)
}
async function start(){
 const response=await fetch('./data/observability-arena.json?v=2.6.0');if(!response.ok)throw Error('Fixture mancante');data=validateArena(await response.json());
 document.querySelectorAll('input[name=tel-case]').forEach(n=>n.addEventListener('change',()=>{if(n.checked){scenario=n.value;imported=null;drawCards();drawInspector()}}));
 $('tel-export').addEventListener('click',save);$('tel-restore').addEventListener('click',()=>{imported=null;$('tel-file-status').textContent='Ripristinata la trace SDK.';drawCards();drawInspector()});
 $('tel-file').addEventListener('change',async e=>{const f=e.target.files[0];if(!f)return;try{if(f.size>1000000)throw Error('File troppo grande');imported=parseOtlp(JSON.parse(await f.text()));$('tel-file-status').textContent='Importato localmente: '+imported.rows.length+' span. Origine non verificata.';drawCards();drawInspector()}catch(err){$('tel-file-status').textContent='Importazione rifiutata: '+err.message}finally{e.target.value=''}});
 drawCards();drawInspector();$('tel-content').hidden=false;$('tel-loading').hidden=true
}
start().catch(e=>{$('tel-loading').textContent='Caricamento non riuscito: '+e.message});
