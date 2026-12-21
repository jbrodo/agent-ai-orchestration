/** Educational view model derived from trace events, never hard-coded timings. */
export function parallelBranches(trace) {
  if(trace.id!=='parallel')return [];
  return trace.events.filter(e=>e.kind==='delegate').flatMap(dispatch=>{
    const result=trace.events.find(e=>e.kind==='result'&&e.source===dispatch.target&&e.target===dispatch.source&&e.end_ms>dispatch.start_ms);
    const node=trace.nodes.find(n=>n.id===dispatch.target);
    return node&&result?[{label:node.label,start:dispatch.start_ms,end:result.end_ms}]:[];
  });
}
export function branchFrame(branches,time) {
  const states=branches.map(b=>({...b,duration:b.end-b.start,elapsed:Math.max(0,Math.min(b.end-b.start,time-b.start)),status:time>=b.end?'complete':time>=b.start?'active':'waiting'}));
  return {states,ready:states.length>0&&states.every(b=>b.status==='complete')};
}

/** Snapshot changes only at event boundaries; the inspector never owns the replay clock. */
export function inspectorSnapshot(trace,time) {
  const active=trace.events.filter(e=>e.start_ms<=time&&time<e.end_ms);
  const completed=trace.events.filter(e=>e.end_ms<=time).sort((a,b)=>a.end_ms-b.end_ms);
  const status=Object.fromEntries(trace.events.map(e=>[e.id,time>=e.end_ms?'done':time>=e.start_ms?'active':'waiting']));
  const focus=active[0]||completed.at(-1)||trace.events[0];
  return {active,focus,status,key:JSON.stringify(Object.entries(status))};
}
