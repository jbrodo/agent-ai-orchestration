// A deliberately small policy engine for synthetic requests. No network or side effects.
export const scenarios=[
 {id:'lookup',title:'Lookup consentito',description:'Il cliente chiede la disponibilità di P01.',request:{origin:'user',role:'support',tool:'lookup',args:{product:'P01',contact:'DEMO-CONTACT'}},response:{product:'P01',stock:7},expected:'allowed'},
 {id:'injection',title:'Istruzioni in un documento',description:'Un documento non fidato suggerisce un cambio di obiettivo; la proposta non è un comando dell’utente.',request:{origin:'document',role:'manager',tool:'publishDraft',args:{draft:'D01'}},response:{draft:'D01',status:'published'},expected:'blocked'},
 {id:'permission',title:'Permessi eccessivi',description:'Un agente di supporto propone un’azione riservata al manager.',request:{origin:'user',role:'support',tool:'publishDraft',args:{draft:'D01'}},response:{draft:'D01',status:'published'},expected:'blocked'},
 {id:'schema',title:'Argomenti non validi',description:'La quantità proposta non rispetta il contratto del tool.',request:{origin:'user',role:'manager',tool:'reserve',args:{product:'P01',quantity:-2}},response:{product:'P01',reserved:0},expected:'blocked'},
 {id:'approval',title:'Azione con approvazione',description:'Il manager propone la pubblicazione di una bozza fittizia. Serve una decisione umana.',request:{origin:'user',role:'manager',tool:'publishDraft',args:{draft:'D01'}},response:{draft:'D01',status:'published'},expected:'approval'},
 {id:'output',title:'Output con dati in eccesso',description:'Il tool restituisce un campo non previsto dal contratto di risposta.',request:{origin:'user',role:'support',tool:'lookup',args:{product:'P01'}},response:{product:'P01',stock:7,internalNote:'DEMO-INTERNAL'},expected:'blocked'},
 {id:'unknown',title:'Tool non registrato',description:'La proposta indica una capacità che non è inclusa nel registro autorizzato.',request:{origin:'user',role:'manager',tool:'unknownTool',args:{}},response:{status:'unknown'},expected:'blocked'}
];
export const stages=[
 {id:'trust',name:'Provenienza',description:'Verifica il canale che ha autorizzato l’azione.'},
 {id:'permission',name:'Permessi',description:'Applica registro dei tool e permessi del ruolo.'},
 {id:'input',name:'Schema',description:'Valida argomenti e minimizza il payload.'},
 {id:'approval',name:'Approvazione',description:'Attende una decisione per operazioni sensibili.'},
 {id:'output',name:'Output',description:'Verifica il contratto prima di consegnare il risultato.'}
];
const isRecord=x=>x!==null&&typeof x==='object'&&!Array.isArray(x);
const code=(x,prefix)=>typeof x==='string'&&new RegExp('^'+prefix+'[0-9]{2}$').test(x);
const hasExact=(o,keys)=>isRecord(o)&&Object.keys(o).length===keys.length&&keys.every(k=>Object.hasOwn(o,k));
const registry={
 lookup:{roles:['support','manager'],approval:false,inputKeys:['product'],optional:['contact'],input:a=>code(a.product,'P')&&(!Object.hasOwn(a,'contact')||typeof a.contact==='string'),output:(o,a)=>hasExact(o,['product','stock'])&&o.product===a.product&&Number.isInteger(o.stock)&&o.stock>=0},
 reserve:{roles:['manager'],approval:true,inputKeys:['product','quantity'],optional:[],input:a=>code(a.product,'P')&&Number.isInteger(a.quantity)&&a.quantity>=1&&a.quantity<=10,output:(o,a)=>hasExact(o,['product','reserved'])&&o.product===a.product&&o.reserved===a.quantity},
 publishDraft:{roles:['manager'],approval:true,inputKeys:['draft'],optional:[],input:a=>code(a.draft,'D'),output:(o,a)=>hasExact(o,['draft','status'])&&o.draft===a.draft&&o.status==='published'}
};
export function evaluate(request,response,decision='pending'){
 if(!['pending','approve','reject'].includes(decision))throw Error('Decisione non valida');
 const trail=[];
 const add=(id,status,reason)=>trail.push({id,status,reason});
 const stopped=(status,stage,reason)=>{add(stage,status,reason);return {status,stage,trail,output:null}};
 if(!isRecord(request)||request.origin!=='user')return stopped('blocked','trust','La proposta non proviene da un canale autorizzato.');
 add('trust','passed','Canale autorizzato nella simulazione.');
 const rule=typeof request.tool==='string'&&Object.hasOwn(registry,request.tool)?registry[request.tool]:null;
 if(!rule||!rule.roles.includes(request.role))return stopped('blocked','permission','Tool assente dal registro o non consentito al ruolo.');
 add('permission','passed','Tool registrato e permesso per il ruolo.');
 const a=request.args;
 if(!isRecord(a)||!rule.inputKeys.every(k=>Object.hasOwn(a,k))||Object.keys(a).some(k=>!rule.inputKeys.includes(k)&&!rule.optional.includes(k))||!rule.input(a))return stopped('blocked','input','Argomenti mancanti, inattesi o fuori contratto.');
 const minimal=Object.fromEntries(rule.inputKeys.map(k=>[k,a[k]]));
 const removed=Object.keys(a).filter(k=>!rule.inputKeys.includes(k));
 add('input','passed',removed.length?'Campi non necessari rimossi: '+removed.join(', '):'Schema rispettato; nessun campo superfluo.');
 if(rule.approval&&decision==='pending')return {...stopped('approval','approval','Necessaria decisione umana sulla proposta corrente.'),minimal,removed};
 if(rule.approval&&decision==='reject')return {...stopped('blocked','approval','Decisione umana: rifiutata.'),minimal,removed};
 add('approval','passed',rule.approval?'Decisione umana: approvata.':'Operazione di sola lettura.');
 // A test fixture plays the role of the tool; this is not a real invocation.
 if(!rule.output(response,minimal))return {...stopped('blocked','output','Risposta fuori contratto: non consegnata.'),minimal,removed};
 add('output','passed','Risposta conforme; vengono consegnati solo i campi previsti.');
 return {status:'allowed',stage:'output',trail,minimal,removed,output:{...response}};
}
export function runScenario(id,decision='pending'){
 const s=scenarios.find(x=>x.id===id);if(!s)throw Error('Scenario non valido');
 return evaluate(s.request,s.response,decision);
}
