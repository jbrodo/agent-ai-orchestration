import {validateTrace, frame} from './replay.mjs';
export const syllabus=[
 {id:'tool-calling',title:'Un agente, uno strumento',question:'Chi prende la decisione?',note:'Il tool esegue un’operazione circoscritta. L’agente conserva il controllo, interpreta il dato e risponde.',contrast:'Responsabilità: resta all’agente.'},
 {id:'agents-as-tools',title:'Delegare senza cedere il controllo',question:'E se lo strumento fosse un altro agente?',note:'Il supervisore chiama uno specialista e ne riceve il risultato. L’utente continua a parlare con il supervisore.',contrast:'Responsabilità: resta al supervisore.'},
 {id:'handoff',title:'Passare il testimone',question:'Chi risponde dopo il trasferimento?',note:'Triage trasferisce la richiesta a Billing. È Billing, non Triage, a rispondere direttamente.',contrast:'Responsabilità: passa a Billing.'},
 {id:'parallel',title:'Lavorare in parallelo',question:'Quando si può unire il risultato?',note:'Stock e Delivery sono indipendenti. Avanzando nella timeline, osserva il risultato stock arrivare mentre Delivery è ancora in corso.',contrast:'Join: la risposta parte dopo entrambi i risultati.'},
 {id:'mcp-local',title:'Scoprire e usare capacità',question:'Come si collegano host e strumenti?',note:'MCP separa l’host dal server che espone capacità. Segui inizializzazione, discovery e invocazione della sessione locale.',contrast:'MCP: accesso standardizzato a capacità.'},
 {id:'a2a-local',title:'Collaborare tra agenti',question:'Come si parlano servizi agentici autonomi?',note:'Il supervisore scopre l’inventario, invia un messaggio e recupera il task e l’artifact. Il replay non misura la latenza: per gli span apri Trace Explorer.',contrast:'A2A: interoperabilità tra agenti.'}
];
export function buildStory(traces){
 const byId=new Map(traces.map(t=>[t.id,validateTrace(t)]));
 return syllabus.map(chapter=>{
  const trace=byId.get(chapter.id);if(!trace)throw Error('Trace mancante: '+chapter.id);
  const boundaries=[...new Set([0,...trace.events.flatMap(e=>[e.start_ms,e.end_ms])])].sort((a,b)=>a-b);
  return {...chapter,trace,boundaries};
 });
}
export function storyFrame(chapter,index){
 const safe=Math.max(0,Math.min(chapter.boundaries.length-1,Number.isInteger(index)?index:0));
 const f=frame(chapter.trace,chapter.boundaries[safe]);
 return {...f,index:safe,total:chapter.boundaries.length,arrived:f.completed.filter(e=>e.end_ms===f.time)};
}
