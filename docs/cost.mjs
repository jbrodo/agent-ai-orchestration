import {compare,defaults,strategies,credits} from './cost-model.mjs';
const $=id=>document.getElementById(id);
const el=(tag,cls,value)=>{const n=document.createElement(tag);if(cls)n.className=cls;if(value!==undefined)n.textContent=value;return n};
const svg=(tag,attrs={},value)=>{const n=document.createElementNS('http://www.w3.org/2000/svg',tag);for(const [k,v] of Object.entries(attrs))n.setAttribute(k,v);if(value!==undefined)n.textContent=value;return n};
const keys=['requests','budget','toolMs','tokensPerSecond','inputRate','outputRate'];
const ms=x=>x===null?'—':(x/1000).toFixed(2)+' s';
let results,selected=0,cursor=0,timer=null;
function pause(){if(timer!==null){clearInterval(timer);timer=null}$('co-play').textContent='Riproduci'}
function restart(){pause();cursor=0;renderTimeline()}
function render(){
 const config=Object.fromEntries(keys.map(k=>[k,Number($('co-'+k).value)]));config.cache=$('co-cache').checked;
 for(const k of keys)$('co-'+k+'-v').textContent=k==='budget'?credits(config[k]):String(config[k]);
 results=compare(config);selected=Math.min(selected,config.requests-1);
 $('co-summary').replaceChildren(...results.map((r,i)=>{
  const card=el('section','co-card');card.append(el('h3',null,strategies[i].title),el('strong','co-completion',r.completed+'/'+config.requests),el('span','small','richieste completate'));
  const progress=el('progress');progress.max=config.requests;progress.value=r.completed;progress.setAttribute('aria-label',strategies[i].title+' completate');card.append(progress);
  const dl=el('dl');
  for(const [k,v] of [['Crediti consumati',credits(r.spend)],['Budget residuo',credits(r.remaining)],['Tempo totale',ms(r.totalMs)],['Media completati',ms(r.meanMs)],['Token input / output',r.totalInput+' / '+r.totalOutput],['Hit cache (worker)',String(r.hits)]])dl.append(el('dt',null,k),el('dd',null,v));
  card.append(dl);return card
 }));
 renderMatrix();restart()
}
function renderMatrix(){
 $('co-matrix').replaceChildren(...results[0].rows.map((r,i)=>{
  const tr=el('tr'),th=el('th');th.scope='row';const b=el('button','co-case-button',(i+1)+' · '+r.product);b.type='button';b.setAttribute('aria-pressed',String(i===selected));b.addEventListener('click',()=>{selected=i;renderMatrix();restart();$('co-matrix').querySelectorAll('button')[i].focus()});th.append(b);tr.append(th);
  for(const s of results){const row=s.rows[i],td=el('td'),span=el('span','co-state',row.status==='complete'?'✓ '+credits(row.cost):'× Budget');span.dataset.state=row.status;td.append(span);tr.append(td)}return tr
 }))
}
function maxTime(){return Math.max(0,...results.map(r=>r.rows[selected].duration))}
function boundaries(){return [...new Set([0,...results.flatMap(r=>r.rows[selected].events.flatMap(e=>[e.start,e.end]))])].sort((a,b)=>a-b)}
function renderTimeline(){
 const times=boundaries(),t=times[cursor],max=maxTime();$('co-case').textContent='Critical path · '+(selected+1)+' · '+results[0].rows[selected].product;
 $('co-timeline').replaceChildren(...results.map((s,i)=>{
  const r=s.rows[selected],card=el('div','co-lane');card.append(el('h3',null,strategies[i].title+' · '+(r.status==='complete'?ms(r.duration):'Non avviata')));
  if(r.status==='blocked'){card.append(el('p','co-block','Servono '+credits(r.required)+' crediti; disponibili '+credits(r.remaining)+'.'));return card}
  const chart=svg('svg',{viewBox:'0 0 640 116',role:'img','aria-label':r.events.map(e=>e.name+' '+e.start+'–'+e.end+' ms'+(e.hit?' cache':'')).join(', ')});
  const left=104,right=620,x=v=>left+(right-left)*v/Math.max(max,1);
  for(const [j,e] of r.events.entries()){
   const y=8+j*24;chart.append(svg('text',{x:4,y:y+13,class:'co-svg-label'},e.name));
   chart.append(svg('rect',{x:x(e.start),y,width:Math.max(1,x(e.end)-x(e.start)),height:17,rx:4,class:'co-svg-track'}));
   if(t>e.start)chart.append(svg('rect',{x:x(e.start),y,width:Math.max(0,x(Math.min(t,e.end))-x(e.start)),height:17,rx:4,class:e.hit?'co-svg-hit':'co-svg-fill'}));
  }
  chart.append(svg('line',{x1:x(t),x2:x(t),y1:2,y2:102,class:'co-svg-clock'}),svg('text',{x:left,y:114,class:'co-svg-label'},'0'),svg('text',{x:right,y:114,'text-anchor':'end',class:'co-svg-label'},ms(max)));
  card.append(chart);
  const details=el('div','co-events');for(const e of r.events){const item=el('span','co-event',e.name+': '+(t>=e.end?(e.hit?'cache hit':e.input+'/'+e.output+' tok'):'in attesa'));item.dataset.state=t>=e.end?'done':t>=e.start?'active':'waiting';details.append(item)}card.append(details);return card
 }));
 $('co-progress').textContent='Tempo virtuale '+ms(t)+' / '+ms(max)+' · passo '+cursor+' di '+(times.length-1);
 const end=cursor>=times.length-1;$('co-step').disabled=end;$('co-play').disabled=end;if(end)pause();
}
function step(){if(cursor<boundaries().length-1){cursor++;renderTimeline()}}
for(const k of keys)$('co-'+k).addEventListener('input',render);$('co-cache').addEventListener('change',render);
$('co-step').addEventListener('click',step);$('co-restart').addEventListener('click',restart);$('co-play').addEventListener('click',()=>{if(timer!==null){pause();return}timer=setInterval(step,500);$('co-play').textContent='Pausa';step()});
function reset(){for(const k of keys)$('co-'+k).value=defaults[k];$('co-cache').checked=defaults.cache;selected=0;render()}
$('co-reset').addEventListener('click',reset);reset();
