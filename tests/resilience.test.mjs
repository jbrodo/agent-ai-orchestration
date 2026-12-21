import {test} from 'node:test';
import assert from 'node:assert/strict';
import {DEFAULTS,PRESETS,simulate,comparisons,snapshot,nextBoundary,exportTrace} from '../docs/resilience-model.mjs';
import {validateTrace} from '../docs/replay.mjs';
test('healthy baseline uses one call per request, no retries or cache',()=>{
 const r=simulate(PRESETS.healthy);assert.equal(r.totals.fresh,6);assert.equal(r.totals.attempts,6);assert.equal(r.totals.meanLatency,252);assert.equal(r.totals.stale,0);assert.equal(r.totals.timeouts,0);
});
test('timeout boundary is inclusive and slow healthy service times out',()=>{
 assert.equal(simulate({...PRESETS.healthy,latency:800}).totals.fresh,6);
 assert.equal(simulate({...PRESETS.healthy,latency:801}).totals.fresh,0);
});
test('outage recovery uses half-open probe then closes',()=>{
 const r=simulate(DEFAULTS);assert.deepEqual(r.transitions.map(x=>x.state),['closed','open','half-open','closed']);
 assert.equal(r.totals.fresh,3);assert.equal(r.totals.stale,3);assert.equal(r.totals.skipped,3);
 const opened=r.transitions[1].time,probe=r.transitions[2].time;
 assert.ok(probe>=opened+DEFAULTS.cooldown);
 assert.ok(r.events.filter(e=>e.kind==='primary.call').every(e=>e.start_ms<opened||e.start_ms>=probe));
 assert.equal(snapshot(r,opened).circuit.state,'open');assert.equal(snapshot(r,probe).circuit.state,'half-open');
});
test('persistent fault reopens after failed probe, cache remains degraded',()=>{
 const r=simulate(PRESETS.persistent);assert.equal(r.totals.stale,6);assert.equal(r.totals.fresh,0);
 assert.deepEqual(r.transitions.map(x=>x.state),['closed','open','half-open','open','half-open','open']);
 assert.equal(simulate({...PRESETS.persistent,fallback:false}).totals.failed,6);
});
test('retry budget, exponential vs fixed backoff, and disabled circuit',()=>{
 const c={...PRESETS.persistent,breaker:false,fallback:false,timeout:100,backoff:100,retries:3};
 const a=simulate(c),b=simulate({...c,strategy:'fixed'});
 assert.deepEqual(a.events.filter(e=>e.request===1&&e.kind==='backoff').map(e=>e.end_ms-e.start_ms),[100,200,400]);
 assert.deepEqual(b.events.filter(e=>e.request===1&&e.kind==='backoff').map(e=>e.end_ms-e.start_ms),[100,100,100]);
 assert.ok(a.requests.every(r=>r.attempts<=4));assert.equal(a.totals.skipped,0);
});
test('comparison has identical arrivals and accounts for queue',()=>{
 const rows=comparisons(DEFAULTS);assert.equal(rows.length,3);
 for(const {result:r} of rows){assert.deepEqual(r.requests.map(q=>q.arrival),[0,1500,3000,4500,6000,7500]);assert.equal(r.totals.fresh+r.totals.stale+r.totals.failed,6);assert.ok(r.requests.every(q=>q.latency===q.end-q.arrival&&q.queue===q.start-q.arrival));}
 assert.ok(rows[1].result.requests.some(q=>q.queue>0));
});
test('export trace v1 is valid at limits and has no measured telemetry',()=>{
 for(const c of [...Object.values(PRESETS),{...DEFAULTS,outage:12000,timeout:2000,retries:3,backoff:800,breaker:false,latency:2000}]){
  const r=simulate(c),t=validateTrace(exportTrace(r));assert.equal(t.duration_ms,r.duration);assert.equal(t.mode,'synthetic');assert.equal(t.telemetry,undefined);assert.equal(nextBoundary(r,0),1);assert.equal(snapshot(r,r.duration).completed.length,6);
  assert.ok(r.events.every((e,i)=>e.start_ms<e.end_ms&&(!i||e.start_ms>=r.events[i-1].end_ms)));
 }
 assert.throws(()=>simulate({...DEFAULTS,retries:99}),/Parametri non validi/);
});
