/** Pure replay math shared by the UI and dependency-free Node tests. */
export function clampTime(trace, value) {
  return Math.max(0, Math.min(trace.duration_ms, Number.isFinite(value) ? Math.round(value) : 0));
}
export function eventState(event, time) {
  return {active: time >= event.start_ms && time < event.end_ms,
    done: time >= event.end_ms,
    progress: Math.max(0, Math.min(1, (time-event.start_ms)/(event.end_ms-event.start_ms)))};
}
export function nextStep(trace,time) {
  const boundaries=[...new Set(trace.events.flatMap(e=>[e.start_ms,e.end_ms]))].sort((a,b)=>a-b);
  return boundaries.find(t=>t>time)??trace.duration_ms;
}
export function frame(trace,time) {
  const t=clampTime(trace,time);
  return {time:t,complete:t>=trace.duration_ms,active:trace.events.filter(e=>eventState(e,t).active),
    completed:trace.events.filter(e=>eventState(e,t).done)};
}
