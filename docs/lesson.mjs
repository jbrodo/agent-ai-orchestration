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
