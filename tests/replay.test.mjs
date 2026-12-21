import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {clampTime,eventState,nextStep,frame} from '../docs/replay.mjs';
const traces=JSON.parse(readFileSync(new URL('../docs/data/patterns.json',import.meta.url)));
test('every replay starts, progresses and terminates',()=>{
 for(const t of traces){
  assert.equal(clampTime(t,-1),0);
  assert.equal(clampTime(t,t.duration_ms+1),t.duration_ms);
  let time=0,count=0;
  while(time<t.duration_ms){
   const next=nextStep(t,time);
   assert.ok(next>time);
   time=next;
   assert.ok(++count<=t.events.length*2);
  }
  assert.equal(frame(t,time).completed.length,t.events.length);
  assert.equal(frame(t,time).active.length,0);
  assert.equal(frame(t,time).complete,true);
 }
});
test('parallel branches visible simultaneously',()=>{
 const t=traces.find(t=>t.id==='parallel');
 assert.equal(frame(t,600).active.length,2);
 assert.equal(frame(t,1900).active.length,1);
});
test('half-open intervals and interpolation',()=>{
 const e={start_ms:600,end_ms:1200};
 assert.deepEqual(eventState(e,900),{active:true,done:false,progress:0.5});
 assert.deepEqual(eventState(e,1200),{active:false,done:true,progress:1});
});
test('fallback records errors, backoff and recovery',()=>{
 const t=traces.find(t=>t.id==='retry-fallback');
 assert.equal(frame(t,t.duration_ms).completed.filter(e=>e.status==='error').length,2);
 assert.equal(frame(t,1800).active.length,0);
 assert.equal(t.result.fresh,false);
});

import {validateTrace} from '../docs/replay.mjs';
test('all bundled fixtures validate including real SDK trace',()=>{
 for(const t of traces) assert.equal(validateTrace(t),t);
 const mcp=JSON.parse(readFileSync(new URL('../docs/data/mcp-local.json',import.meta.url)));
 assert.equal(validateTrace(mcp).mode,'local-mcp');
});
test('rejects invalid trace nodes, event references and durations',()=>{
 const t=structuredClone(traces[0]);
 t.nodes[0].x='not a number';
 assert.throws(()=>validateTrace(t));
 const broken=structuredClone(traces[0]);
 broken.events[0].target='missing';
 assert.throws(()=>validateTrace(broken));
 const bad=structuredClone(traces[0]);bad.duration_ms=99999999;
 assert.throws(()=>validateTrace(bad));
});
