// A small declarative DAG editor: dependencies, not runtime message/protocol semantics.
export const types={
 user:'Richiesta utente',agent:'Agente',tool:'Tool',mcp:'Server MCP',memory:'Memoria',guard:'Guardrail',approval:'Approvazione',output:'Risposta',telemetry:'Observability'
};
const node=(id,type,label,effect)=>({id,type,label,...(type==='tool'?{effect:effect??'read'}:{})});
const edges=pairs=>pairs.map(([from,to])=>({from,to}));
const graph=(nodes,pairs)=>({version:1,nodes,edges:edges(pairs)});
export const presets={
 parallel:graph([node('n1','user','Richiesta'),node('n2','agent','Supervisor'),node('n3','tool','Stock'),node('n4','tool','Consegna'),node('n5','agent','Join'),node('n6','output','Risposta')],[['n1','n2'],['n2','n3'],['n2','n4'],['n3','n5'],['n4','n5'],['n5','n6']]),
 mcp:graph([node('n1','user','Richiesta'),node('n2','agent','Host / agente'),node('n3','mcp','Server MCP'),node('n4','tool','Lookup'),node('n5','guard','Valida output'),node('n6','output','Risposta')],[['n1','n2'],['n2','n3'],['n3','n4'],['n4','n5'],['n5','n6']]),
 rag:graph([node('n1','user','Domanda'),node('n2','agent','Query router'),node('n3','memory','Retrieval locale'),node('n4','agent','Sintesi'),node('n5','guard','Verifica fonti'),node('n6','output','Risposta')],[['n1','n2'],['n2','n3'],['n3','n4'],['n4','n5'],['n5','n6']]),
 approval:graph([node('n1','user','Richiesta'),node('n2','agent','Proposta'),node('n3','guard','Policy'),node('n4','approval','Gate umano'),node('n5','tool','Scrittura','write'),node('n6','telemetry','Audit'),node('n7','output','Risposta')],[['n1','n2'],['n2','n3'],['n3','n4'],['n4','n5'],['n5','n6'],['n6','n7']])
};
export const presetNames={parallel:'Fan-out / join',mcp:'MCP tool calling',rag:'RAG con verifica',approval:'Scrittura con approvazione'};
const record=x=>x!==null&&typeof x==='object'&&!Array.isArray(x);
const exact=(x,keys)=>record(x)&&Object.keys(x).length===keys.length&&keys.every(k=>Object.hasOwn(x,k));
const idOk=x=>typeof x==='string'&&/^n[1-9][0-9]{0,5}$/.test(x);
export function parseGraph(text){
 if(typeof text!=='string'||text.length>50000)throw Error('JSON non valido o troppo grande');
 const g=JSON.parse(text);
 if(!exact(g,['version','nodes','edges'])||g.version!==1||!Array.isArray(g.nodes)||g.nodes.length>20||!Array.isArray(g.edges)||g.edges.length>45)throw Error('Formato v1 non valido: max 20 nodi, 45 archi');
 const ids=new Set();
 for(const n of g.nodes){
  if(!record(n)||typeof n.type!=='string'||!Object.hasOwn(types,n.type)||!exact(n,n.type==='tool'?['id','type','label','effect']:['id','type','label'])||!idOk(n.id)||ids.has(n.id)||typeof n.label!=='string'||!n.label.trim()||n.label.length>48||(n.type==='tool'&&!['read','write'].includes(n.effect)))throw Error('Nodo non valido o duplicato');
  ids.add(n.id);
 }
 const pairs=new Set();
 for(const e of g.edges){
  if(!exact(e,['from','to'])||!ids.has(e.from)||!ids.has(e.to)||e.from===e.to||pairs.has(e.from+':'+e.to))throw Error('Arco non valido o duplicato');
  pairs.add(e.from+':'+e.to);
 }
 return g;
}
export function clonePreset(id){if(!Object.hasOwn(presets,id))throw Error('Preset non valido');return parseGraph(JSON.stringify(presets[id]))}
export function addNode(g,type,label,effect='read'){
 if(!Object.hasOwn(types,type))throw Error('Tipo non valido');
 let i=1;while(g.nodes.some(n=>n.id==='n'+i))i++;
 return parseGraph(JSON.stringify({...g,nodes:[...g.nodes,node('n'+i,type,label.trim(),effect)]}));
}
export function removeNode(g,id){return {...g,nodes:g.nodes.filter(n=>n.id!==id),edges:g.edges.filter(e=>e.from!==id&&e.to!==id)}}
export function addEdge(g,from,to){return parseGraph(JSON.stringify({...g,edges:[...g.edges,{from,to}]}))}
export function removeEdge(g,from,to){return {...g,edges:g.edges.filter(e=>e.from!==from||e.to!==to)}}
export function updateNode(g,id,label,effect){
 if(!g.nodes.some(n=>n.id===id))throw Error('Nodo assente');
 return parseGraph(JSON.stringify({...g,nodes:g.nodes.map(n=>n.id===id?node(id,n.type,label.trim(),effect):n)}));
}
export function layers(g){
 const remaining=new Set(g.nodes.map(n=>n.id)),done=new Set(),result=[];
 while(remaining.size){
  const ready=g.nodes.filter(n=>remaining.has(n.id)&&g.edges.filter(e=>e.to===n.id).every(e=>done.has(e.from))).map(n=>n.id);
  if(!ready.length)return {layers:result,cycle:true,remaining:[...remaining]};
  result.push(ready);for(const id of ready){done.add(id);remaining.delete(id)}
 }return {layers:result,cycle:false,remaining:[]};
}
function walk(g,roots,reverse=false,skip=new Set()){
 const seen=new Set(),queue=[...roots];
 while(queue.length){const id=queue.shift();if(seen.has(id)||skip.has(id))continue;seen.add(id);
  for(const e of g.edges)if((reverse?e.to:e.from)===id)queue.push(reverse?e.from:e.to)}
 return seen;
}
export function validate(g){
 g=parseGraph(JSON.stringify(g));
 const errors=[],warnings=[],byId=new Map(g.nodes.map(n=>[n.id,n]));
 const roots=g.nodes.filter(n=>n.type==='user'),outputs=g.nodes.filter(n=>n.type==='output'),top=layers(g);
 const push=(list,code,message,nodeId=null)=>list.push({code,message,nodeId});
 if(roots.length!==1)push(errors,'root','Serve esattamente una richiesta utente.');
 if(outputs.length!==1)push(errors,'output','Serve esattamente una risposta.');
 if(!g.nodes.some(n=>n.type==='agent'))push(errors,'agent','Serve almeno un agente.');
 if(top.cycle)push(errors,'cycle','Il grafo contiene un ciclo: questa versione supporta solo DAG.');
 for(const e of g.edges){
  if(byId.get(e.to).type==='user'||byId.get(e.from).type==='output')push(errors,'boundary','Richiesta senza ingressi e risposta senza uscite.',e.to);
 }
 const reachable=walk(g,roots.map(n=>n.id)),toOutput=walk(g,outputs.map(n=>n.id),true);
 const approvals=new Set(g.nodes.filter(n=>n.type==='approval').map(n=>n.id));
 const bypass=walk(g,roots.map(n=>n.id),false,approvals);
 for(const n of g.nodes){
  if(!reachable.has(n.id)||!toOutput.has(n.id))push(errors,'orphan',n.label+': deve stare su un percorso richiesta → risposta.',n.id);
  if(n.type==='mcp'){
   const ins=g.edges.filter(e=>e.to===n.id),outs=g.edges.filter(e=>e.from===n.id);
   if(!ins.length||ins.some(e=>byId.get(e.from).type!=='agent')||!outs.length||outs.some(e=>byId.get(e.to).type!=='tool'))push(errors,'mcp',n.label+': collega agente/host → server MCP → tool.',n.id);
  }
  if(n.type==='tool'&&n.effect==='write'&&bypass.has(n.id))push(errors,'approval',n.label+': esiste un percorso senza approvazione umana.',n.id);
 }
 if(!g.nodes.some(n=>n.type==='guard'))push(warnings,'guard','Nessun guardrail esplicito nel diagramma.');
 if(!g.nodes.some(n=>n.type==='telemetry'))push(warnings,'telemetry','Nessun nodo di osservabilità esplicito.');
 return {valid:errors.length===0,errors,warnings,...top};
}
export function createRun(g){
 const v=validate(g);if(!v.valid)throw Error('Grafo non valido');
 return {batches:v.layers,index:0,done:[],status:'ready',approved:[]};
}
export function advance(g,run,decision){
 if(['complete','rejected'].includes(run.status))return run;
 const batch=run.batches[run.index],gate=batch.filter(id=>g.nodes.find(n=>n.id===id).type==='approval');
 if(gate.length){
  if(decision==='reject')return {...run,status:'rejected'};
  if(decision!=='approve')return {...run,status:'approval'};
 }
 const index=run.index+1;return {...run,index,done:[...run.done,...batch],approved:[...run.approved,...gate],status:index===run.batches.length?'complete':'running'};
}
