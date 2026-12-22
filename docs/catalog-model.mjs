const advanced=new Set(['react-loop','planner-executor','evaluator-optimizer','reflection','swarm','debate','blackboard','dynamic-dag']);
const resilience=new Set(['retry-fallback','saga','checkpoint-resume','idempotency']);
export function category(trace,imported=false){
 if(imported)return 'imported';
 if(trace.id==='mcp-simulation'||trace.mode==='local-mcp'||trace.mode==='local-a2a')return 'protocol';
 if(advanced.has(trace.id))return 'advanced';
 if(resilience.has(trace.id))return 'reliability';
 if(trace.id==='pubsub')return 'protocol';
 return 'basic';
}
export function matches(trace,filter,query,imported=false){
 return (filter==='all'||category(trace,imported)===filter)&&[trace.title,trace.description,trace.id].some(x=>x.toLocaleLowerCase('it').includes(query.trim().toLocaleLowerCase('it')));
}
const functions={'tool-calling':'tool_calling',parallel:'parallel',handoff:'handoff',sequential:'sequential',router:'route','agents-as-tools':'agents_as_tools','retry-fallback':'retry_fallback','mcp-simulation':'mcp_simulation','react-loop':'react_loop','planner-executor':'planner_executor','evaluator-optimizer':'evaluator_optimizer',reflection:'reflection',swarm:'swarm',debate:'debate',blackboard:'blackboard','dynamic-dag':'dynamic_dag',pubsub:'pubsub',saga:'saga','checkpoint-resume':'checkpoint_resume',idempotency:'idempotency'};
export function pythonExample(trace,imported=false){
 const name=!imported&&trace.mode==='synthetic'&&Object.hasOwn(functions,trace.id)&&functions[trace.id];
 return typeof name==='string'?'from lab.patterns import '+name+'\ntrace = '+name+'()\nprint(trace["result"])':null;
}
