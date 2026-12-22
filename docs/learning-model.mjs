import {parseGraph,validate} from './builder-model.mjs';
const lesson=(id,title)=>({title,href:'index.html?pattern='+id+'#lesson'});
const lab=(href,title)=>({href,title});
const q=(id,title,task,question,options,correct,explanation,resource)=>({id,title,task,question,options,correct,explanation,resource});
export const paths=[
 {id:'foundations',title:'Fondamenti',level:'Base',description:'Distingui i ruoli, segui i messaggi e riconosci fan-out e handoff.',resources:[lesson('tool-calling','Tool calling'),lesson('agents-as-tools','Agents as tools'),lesson('sequential','Sequential'),lesson('parallel','Parallel'),lesson('handoff','Handoff'),lesson('router','Router'),lab('story.html#chapters','Viaggio guidato')],challenges:[
 q('tool','Confine agente/tool','Riproduci Tool calling e individua chi propone la chiamata e chi la esegue.','Qual è il ruolo del tool?',['Decide autonomamente il prossimo obiettivo','Esegue una capacità e restituisce un risultato','Sostituisce sempre l’utente'],1,'Il tool svolge una capacità definita; l’agente decide se chiamarlo, secondo le policy.',lesson('tool-calling','Apri Tool calling')),
 q('join','Fan-out / join','Riproduci Parallel e osserva lo stock terminare prima della consegna.','Quando può procedere il join dell’esempio?',['Appena arriva lo stock','Quando parte il primo worker','Quando entrambi i risultati richiesti sono disponibili'],2,'Il join attende tutte le dipendenze richieste; il solo risultato più rapido non basta.',lesson('parallel','Apri Parallel')),
 q('handoff','Passaggio di responsabilità','Confronta Handoff e Agents as tools.','Che cosa distingue l’handoff?',['La responsabilità della conversazione passa a un altro agente','Si elimina ogni messaggio intermedio','Il tool restituisce sempre un risultato strutturato'],0,'Handoff trasferisce il controllo; agents-as-tools conserva il caller come coordinatore.',lesson('handoff','Apri Handoff'))]},
 {id:'protocols',title:'Protocolli e framework',level:'Intermedio',description:'Confronta capacità esposte, task tra agenti e implementazioni locali.',resources:[lesson('mcp-simulation','MCP simulato'),lesson('mcp-local','MCP SDK locale'),lesson('a2a-local','A2A HTTP locale'),lesson('pubsub','Pub/Sub'),lab('frameworks.html#arena','Framework Arena')],challenges:[
 q('mcp','Capacità MCP','Nel replay MCP locale osserva la scoperta dei tool e la chiamata.','Quale separazione mostra questo esempio?',['MCP è il modello linguistico','Il client usa capacità esposte dal server','Ogni server deve essere un agente autonomo'],1,'MCP permette al client di scoprire e usare capacità esposte dal server; il modello non è il protocollo.',lesson('mcp-local','Apri MCP locale')),
 q('a2a','Collaborazione A2A','Osserva Agent Card e task nel replay A2A locale.','Quale operazione è propria del caso A2A?',['Valutazione del costo in token','Chunking di un documento','Scambio di task e risultati tra agenti'],2,'A2A riguarda la collaborazione tra agenti; il caso locale non misura interoperabilità universale.',lesson('a2a-local','Apri A2A locale')),
 q('framework','Confronto SDK','Confronta lo stesso prodotto nei quattro replay SDK.','Che cosa puoi concludere dai tempi del replay?',['Mostrano una sequenza virtuale, non un benchmark','Il più rapido nel replay è il framework più veloce in produzione','Misurano costi di provider reali'],0,'La normalizzazione didattica non confronta prestazioni reali dei framework.',lab('frameworks.html#arena','Apri Framework Arena'))]},
 {id:'context',title:'Coordinamento e contesto',level:'Intermedio',description:'Evolvi dal piano statico verso cicli di valutazione, memoria e retrieval.',resources:[lesson('react-loop','ReAct'),lesson('planner-executor','Planner–Executor'),lesson('evaluator-optimizer','Evaluator–Optimizer'),lesson('reflection','Reflection'),lesson('swarm','Swarm'),lesson('debate','Debate'),lesson('blackboard','Blackboard'),lesson('dynamic-dag','Dynamic DAG'),lab('organization.html#org-lab','Organization Lab'),lab('memory.html#memory-lab','Memory Lab'),lab('rag.html#rag-lab','RAG Lab')],challenges:[
 q('react','Ciclo di ragionamento e azione','Segui ReAct e il risultato del tool.','Perché un ciclo deve avere una condizione di uscita?',['Perché i tool non possono restituire dati','Per limitare ripetizioni, costi e mancata terminazione','Per impedire sempre ogni retry'],1,'Un loop senza stop può continuare anche senza progresso; definire budget e stop è una scelta architetturale.',lesson('react-loop','Apri ReAct')),
 q('memory','Contesto minimizzato','Nel Memory Lab abbassa il budget parole e osserva i record selezionati.','Quale criterio è insufficiente da solo?',['Controllare ruolo e scadenza','Applicare un budget al contesto','Prendere sempre tutto ciò che è recente'],2,'Recenza non equivale a rilevanza, autorizzazione o validità.',lab('memory.html#memory-lab','Apri Memory Lab')),
 q('rag','Fonte mancante','Nel RAG Lab scegli Fonte assente e riproduci entrambe le strategie.','Qual è il risultato agentico atteso?',['Astensione dopo la ricerca aggiuntiva','Invenzione della consegna sud','La fonte archiviata diventa corrente'],0,'Il loop limitato non genera evidenza nuova se il corpus non la contiene.',lab('rag.html#rag-lab','Apri RAG Lab')),
 q('org','Coordinamento di squadra','Nel Mission Control osserva le dipendenze e il budget virtuale.','Perché una task con dipendenze non concluse non parte?',['Perché serve sempre un nuovo LLM','Per rispettare i prerequisiti del lavoro','Perché tutti i task devono essere sequenziali'],1,'La dipendenza impone un ordine parziale; task indipendenti possono progredire separatamente.',lab('organization.html#org-lab','Apri Organization Lab'))]},
 {id:'reliability',title:'Affidabilità e osservabilità',level:'Avanzato',description:'Analizza errori, resilienza, tracce, regressioni e budget.',resources:[lesson('retry-fallback','Retry / fallback'),lesson('saga','Saga'),lesson('checkpoint-resume','Checkpoint / resume'),lesson('idempotency','Idempotency'),lab('resilience.html#experiment','Resilience Lab'),lab('observability.html#obs-dashboard','Trace Explorer'),lab('telemetry.html#telemetry-arena','Observability Arena'),lab('evaluation.html#eval-lab','Evaluation Arena'),lab('cost.html#cost-lab','Cost Lab')],challenges:[
 q('breaker','Circuit breaker','Nel Resilience Lab osserva Closed, Open e Half-open.','Che cosa prova Half-open nel modello?',['Tutte le chiamate senza limiti','Solo un fallback permanente','Una chiamata di prova dopo il cooldown'],2,'Una prova controllata decide se il circuito torna chiuso oppure si riapre.',lab('resilience.html#experiment','Apri Resilience Lab')),
 q('span','Relazioni tra span','Nel Trace Explorer seleziona uno span figlio e osserva il parent.','Che cosa descrive il parent ID?',['La relazione strutturale con lo span padre','Il costo certo in euro','Il nome del provider LLM'],0,'Il parent ID ricostruisce la gerarchia di tracing; non è una misura economica.',lab('observability.html#obs-dashboard','Apri Trace Explorer')),
 q('eval','Regression gate','Apri Evaluation Arena con i parametri iniziali.','La candidate con 8/9 passa il gate?',['Sì, supera la maggioranza','No, fallisce un caso critico e introduce una regressione','Sì, perché usa più tool'],1,'Il risultato aggregato non annulla un errore critico; il gate didattico blocca.',lab('evaluation.html#eval-lab','Apri Evaluation Arena')),
 q('cost','Critical path','Nel Cost Lab usa il preset iniziale e confronta sequenziale e parallelo.','Che cosa cambia tra questi due scenari senza cache?',['La tariffa input per milione','Il numero di richieste completate','La latenza, a parità di costo e richieste completate'],2,'Entrambi completano 5/8 con 0,037600 crediti; la latenza media scende da 6,20 a 4,50 s.',lab('cost.html#cost-lab','Apri Cost Lab'))]},
 {id:'design',title:'Governance e progettazione',level:'Avanzato',description:'Applica guardrail e progetta una pipeline verificabile.',resources:[lab('security.html#security-lab','Security Lab'),lab('builder.html#builder-lab','Architecture Builder')],challenges:[
 q('trust','Provenienza non fidata','Nel Security Lab esegui Istruzioni in un documento.','Perché il gate di provenienza blocca la proposta?',['Un documento recuperato non autorizza un’azione','Ogni documento è sempre falso','I manager non possono usare tool'],0,'La provenienza deve essere attribuita da un contesto fidato; un dato non è un comando autorizzato.',lab('security.html#security-lab','Apri Security Lab')),
 q('gate','Scrittura con gate','Nel Builder aggiungi un arco Proposta → Scrittura nel preset con approvazione.','Che cosa segnala la validazione?',['Il grafo è più veloce','Esiste un percorso di scrittura senza approvazione','Le due azioni vengono annullate automaticamente'],1,'La regola conservativa richiede un gate su ogni percorso di scrittura.',lab('builder.html#builder-lab','Apri Architecture Builder'))]}
];
export const quizzes=paths.flatMap(p=>p.challenges);
export function grade(id,choice){
 const q=quizzes.find(x=>x.id===id);if(!q||!Number.isInteger(choice)||choice<0||choice>=q.options.length)throw Error('Risposta non valida');
 return {correct:choice===q.correct,explanation:q.explanation};
}
export function progress(answers={},capstone=null){
 const tracks=paths.map(p=>({id:p.id,total:p.challenges.length,attempted:p.challenges.filter(q=>Object.hasOwn(answers,q.id)).length,correct:p.challenges.filter(q=>Object.hasOwn(answers,q.id)&&answers[q.id]===q.correct).length}));
 return {tracks,correct:tracks.reduce((n,t)=>n+t.correct,0)+(capstone?1:0),total:quizzes.length+1,attempted:tracks.reduce((n,t)=>n+t.attempted,0)+(capstone!==null?1:0)};
}
function reachable(g,roots,skip){
 const seen=new Set(),queue=[...roots];
 while(queue.length){const id=queue.shift();if(seen.has(id)||skip.has(id))continue;seen.add(id);for(const e of g.edges)if(e.from===id)queue.push(e.to)}
 return seen;
}
export function gradeCapstone(json){
 let g,v;
 try{g=parseGraph(json);v=validate(g)}catch(e){return {pass:false,checks:[{label:'JSON v1 ben formato',pass:false,detail:e.message}]}}
 const writes=g.nodes.filter(n=>n.type==='tool'&&n.effect==='write'),roots=g.nodes.filter(n=>n.type==='user').map(n=>n.id),output=g.nodes.find(n=>n.type==='output');
 const guardIds=new Set(g.nodes.filter(n=>n.type==='guard').map(n=>n.id)),telemetryIds=new Set(g.nodes.filter(n=>n.type==='telemetry').map(n=>n.id));
 const bypassGuard=reachable(g,roots,guardIds);
 const checks=[
  {label:'JSON v1 ben formato',pass:true},
  {label:'Grafo valido secondo il Builder',pass:v.valid,detail:v.errors.map(e=>e.message).join(' · ')},
  {label:'Almeno un tool di scrittura',pass:writes.length>0},
  {label:'Guardrail su ogni percorso verso ogni scrittura',pass:writes.length>0&&writes.every(n=>!bypassGuard.has(n.id))},
  {label:'Osservabilità su ogni percorso dalla scrittura alla risposta',pass:Boolean(output)&&writes.length>0&&writes.every(n=>!reachable(g,[n.id],telemetryIds).has(output.id))}
 ];
 return {pass:checks.every(x=>x.pass),checks};
}
