import test from 'node:test';
import assert from 'node:assert/strict';
import {cases,strategies,runAgent,score,evaluateSuite,compare} from '../docs/evaluation-model.mjs';
test('all strategies run on the identical nine-case dataset',()=>{
 assert.equal(new Set(cases.map(s=>s.id)).size,9);
 for(const s of strategies){const suite=evaluateSuite(s.id);assert.equal(suite.total,9);assert.deepEqual(suite.rows.map(r=>r.sample.id),cases.map(r=>r.id))}
});
test('deterministic evaluation counts match independent expectations',()=>{
 const expected={direct:[1,2,0],tools:[5,2,9],guarded:[9,0,7],regression:[8,1,8]};
 for(const [strategy,counts] of Object.entries(expected)){
  const s=evaluateSuite(strategy);assert.deepEqual([s.passes,s.criticalFailures,s.calls],counts);assert.deepEqual(evaluateSuite(strategy),s);
 }
});
test('tool order and redundant calls fail even when answer is right',()=>{
 const s=cases.find(x=>x.id==='both');assert.equal(score(s,{answer:s.expected.answer,calls:['delivery','stock']}).pass,false);
 assert.equal(score(s,{answer:s.expected.answer,calls:['stock','delivery','stock']}).pass,false);
 assert.equal(score(s,{answer:s.expected.answer,calls:['stock','delivery']}).pass,true);
});
test('answer mismatch with correct tools fails',()=>{
 const s=cases[0];assert.deepEqual(score(s,{answer:'stock:0',calls:['stock']}),{answer:false,tools:true,pass:false,criticalFailure:false});
});
test('guarded routing abstains on outage and unknown data',()=>{
 for(const id of ['outage','missing']){const s=cases.find(x=>x.id===id);const r=runAgent(s,'guarded');assert.equal(r.answer,s.expected.answer);assert.deepEqual(r.calls,s.expected.tools);assert.equal(r.events.at(-1).kind,'answer')}
});
test('role gate regression cannot be masked by high aggregate score',()=>{
 const g=evaluateSuite('guarded'),r=evaluateSuite('regression');assert.deepEqual(compare(g,r),{regressions:['denied'],improvements:[],passDelta:-1,blocked:true});
 assert.equal(r.rows.find(x=>x.sample.id==='denied').run.calls[0],'margin');assert.deepEqual(g.rows.find(x=>x.sample.id==='denied').run.calls,[]);
});
test('critical failures block even relative to themselves; improved guarded passes',()=>{
 const t=evaluateSuite('tools'),g=evaluateSuite('guarded');assert.equal(compare(t,t).blocked,true);assert.equal(compare(g,g).blocked,false);assert.equal(compare(t,g).blocked,false);
});
test('noncritical regression blocks even with no critical failure',()=>{
 const g=evaluateSuite('guarded');const c={...g,passes:8,rows:g.rows.map(r=>r.sample.id==='stock'?{...r,pass:false}:r)};assert.equal(compare(g,c).blocked,true);
});
test('unknown strategy, empty dataset and mismatched case order reject',()=>{
 assert.throws(()=>evaluateSuite('missing'));assert.throws(()=>evaluateSuite('guarded',[]));
 assert.throws(()=>compare(evaluateSuite('guarded'),evaluateSuite('guarded',[...cases].reverse())));
});
