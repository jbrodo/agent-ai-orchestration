import {buildStory,storyFrame} from './story-model.mjs?v=2.3.0';
import {markTicks} from './story-index.mjs?v=2.3.0';
const NS='http://www.w3.org/2000/svg';
const $=id=>document.getElementById(id);
function el(tag,cls,text){const n=document.createElement(tag);if(cls)n.className=cls;if(text!==undefined)n.textContent=text;return n}
function svg(tag,attrs={},text){const n=document.createElementNS(NS,tag);for(const [k,v] of Object.entries(attrs))n.setAttribute(k,v);if(text!==undefined)n.textContent=text;return n}
function button(label,cls='secondary'){const b=el('button',cls,label);b.type='button';return b}
function makeChapter(c,i){
 const section=el('section','story-chapter');section.id=c.id;
 const copy=el('div','story-copy'),heading=el('h2','',c.title);heading.id=c.id+'-heading';section.setAttribute('aria-labelledby',heading.id);
 copy.append(el('p','eyebrow','0'+(i+1)+' / '+c.trace.title),heading,el('h3','story-question',c.question),el('p','story-note',c.note),el('p','story-contrast',c.contrast));
 const link=el('a','story-link','Apri il playground di questo pattern →');link.href='./?pattern='+encodeURIComponent(c.id)+'#lesson';copy.append(link);
 const stage=el('div','story-stage'),meta=el('div','story-meta'),mode=el('span','story-mode',c.trace.mode==='synthetic'?'SIMULAZIONE':'SESSIONE LOCALE'),count=el('span','');meta.append(mode,count);
 const graph=svg('svg',{viewBox:'0 0 700 340',role:'img','aria-label':'Comunicazioni: '+c.trace.title});
 const desc=svg('desc');graph.append(desc);
 const defs=svg('defs');for(const error of [false,true]){const m=svg('marker',{id:'story-arrow-'+i+(error?'-err':''),viewBox:'0 0 10 10',refX:'9',refY:'5',markerWidth:'6',markerHeight:'6',orient:'auto-start-reverse'});m.append(svg('path',{d:'M0 0 L10 5 L0 10 Z',fill:error?'#fda4af':'#67e8f9'}));defs.append(m)}graph.append(defs);
 const edgeLayer=svg('g'),nodeLayer=svg('g');graph.append(edgeLayer,nodeLayer);
 const nodeMap=new Map(c.trace.nodes.map(n=>[n.id,n]));
 const nodeEls=new Map();for(const n of c.trace.nodes){const g=svg('g',{'class':'story-node '+n.role,transform:'translate('+n.x+' '+n.y+')'});g.append(svg('rect',{x:-79,y:-28,width:158,height:56,rx:10}),svg('text',{x:0,y:-6,'class':'node-role','text-anchor':'middle'},n.role.toUpperCase()),svg('text',{x:0,y:14,'text-anchor':'middle'},n.label));nodeLayer.append(g);nodeEls.set(n.id,g)}
 const graphBox=el('div','story-graph');graphBox.append(graph);
 const events=el('div','story-events');events.setAttribute('aria-live','polite');events.setAttribute('aria-atomic','true');
 const controls=el('div','story-controls'),prev=button('← Indietro'),next=button('Avanti →',''),reset=button('Ricomincia');const seek=el('input');seek.type='range';seek.min='0';seek.max=String(c.boundaries.length-1);seek.step='1';seek.setAttribute('aria-label','Passo del capitolo '+(i+1));
 controls.append(prev,next,reset);stage.append(meta,graphBox,seek,controls,events,el('p','story-foot','Tempo virtuale della trace, non una misura delle prestazioni.'));section.append(copy,stage);
 let ix=0;
 function render(value){
  const f=storyFrame(c,value);ix=f.index;seek.value=String(ix);seek.setAttribute('aria-valuetext','Passo '+(ix+1)+' di '+f.total+', '+f.time+' ms virtuali');
  count.textContent='PASSO '+(ix+1)+' / '+f.total+' · '+f.time+' ms';prev.disabled=ix===0;next.disabled=f.complete;reset.disabled=ix===0;
  edgeLayer.replaceChildren();const activeNodes=new Set();
  for(const e of f.active){const a=nodeMap.get(e.source),b=nodeMap.get(e.target);activeNodes.add(a.id);activeNodes.add(b.id);const dx=b.x-a.x,dy=b.y-a.y;if(!dx&&!dy)continue;
   const k=1/Math.max(Math.abs(dx)/79,Math.abs(dy)/28),x1=a.x+dx*k,y1=a.y+dy*k,x2=b.x-dx*k,y2=b.y-dy*k;
   const path=svg('path',{d:'M'+x1+' '+y1+' L'+x2+' '+y2, class:'story-edge '+(e.status==='error'?'failed':''),'marker-end':'url(#story-arrow-'+i+(e.status==='error'?'-err':'')+')'});edgeLayer.append(path)
  }
  for(const [id,g] of nodeEls)g.classList.toggle('is-active',activeNodes.has(id));
  events.replaceChildren();const message=(e,prefix)=>{const a=nodeMap.get(e.source),b=nodeMap.get(e.target);const row=el('div','story-event '+(e.status==='error'?'failed':''));row.append(el('span','story-event-state',prefix),el('strong','',e.kind),el('span','story-event-route',a.label+' → '+b.label+(e.status==='error'?' · errore':'')));return row};
  for(const e of f.arrived)events.append(message(e,'Concluso'));for(const e of f.active)events.append(message(e,'In corso'));
  if(!f.active.length&&!f.arrived.length)events.append(el('p','','Attesa: nessun messaggio in volo.'));
  if(f.complete)events.append(el('p','story-result','Trace completata · '+c.trace.takeaway));
  desc.textContent=events.textContent;
 }
 prev.addEventListener('click',()=>render(ix-1));next.addEventListener('click',()=>render(ix+1));reset.addEventListener('click',()=>render(0));seek.addEventListener('input',()=>render(Number(seek.value)));render(0);return section;
}
async function start(){
 const [patterns,mcp,a2a]=await Promise.all(['patterns','mcp-local','a2a-local'].map(async name=>{const r=await fetch('./data/'+name+'.json');if(!r.ok)throw Error('Caricamento trace non riuscito');return r.json()}));
 const chapters=buildStory([...patterns,mcp,a2a]),content=$('story-content'),index=$('story-index');content.replaceChildren();
 const sections=chapters.map((c,i)=>makeChapter(c,i));content.append(...sections);
 const ticks=chapters.map((c,i)=>{const b=button('0'+(i+1)+'  '+c.title,'story-tick');b.addEventListener('click',()=>sections[i].scrollIntoView({block:'start'}));b.addEventListener('keydown',e=>{if(!['ArrowUp','ArrowDown','ArrowLeft','ArrowRight','Home','End'].includes(e.key))return;e.preventDefault();const n=e.key==='Home'?0:e.key==='End'?ticks.length-1:Math.max(0,Math.min(ticks.length-1,i+(['ArrowDown','ArrowRight'].includes(e.key)?1:-1)));ticks[n].focus()});return b});index.append(...ticks);markTicks(ticks,0);
 let last=-1,queued=false;const update=()=>{queued=false;let active=0;for(let i=0;i<sections.length;i++)if(sections[i].getBoundingClientRect().top<=innerHeight*.45)active=i;if(last!==active){markTicks(ticks,active);last=active}};
 const schedule=()=>{if(!queued){queued=true;requestAnimationFrame(update)}};window.addEventListener('scroll',schedule,{passive:true});window.addEventListener('resize',schedule);update();
}
start().catch(e=>{$('story-content').replaceChildren(el('p','',e.message))});
