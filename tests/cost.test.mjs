import test from 'node:test';
import assert from 'node:assert/strict';
import {compare,simulate,defaults,credits,validate,workload} from '../docs/cost-model.mjs';
test('exact default comparison and accounting',()=>{
 const r=compare();assert.deepEqual(r.map(x=>[x.completed,x.spend,x.totalMs,x.hits]),[[5,37600,31000,0],[5,37600,22500,0],[7,38240,24000,8]]);
 for(const s of r){
  assert.equal(s.completed+s.blocked,defaults.requests);assert.equal(s.spend+s.remaining,defaults.budget);
  assert.equal(s.spend,s.rows.reduce((a,x)=>a+x.cost,0));assert.equal(s.totalMs,s.rows.reduce((a,x)=>a+x.duration,0));
  assert.equal(s.spend,s.totalInput*defaults.inputRate+s.totalOutput*defaults.outputRate);
 }
});
test('parallel only changes critical path, not cost or workload',()=>{
 const [s,p]=compare({requests:1,budget:200000});
 assert.equal(s.spend,p.spend);assert.equal(s.totalInput,p.totalInput);assert.equal(s.totalOutput,p.totalOutput);
 const [route,stock,delivery,synth]=p.rows[0].events;assert.equal(stock.start,route.end);assert.equal(delivery.start,stock.start);assert.equal(synth.start,Math.max(stock.end,delivery.end));assert.equal(p.totalMs,4500);assert.equal(s.totalMs,6200);
});
test('cache cold miss then hit on duplicate product, only workers skipped',()=>{
 const s=simulate('cached',{requests:3,budget:200000});
 assert.deepEqual(s.rows.map(r=>r.events.filter(e=>e.hit).length),[0,0,2]);
 assert.equal(s.rows[2].cost,3920);assert.equal(s.rows[2].duration,2625);
 for(const e of s.rows[2].events.filter(e=>e.hit)){assert.equal(e.end-e.start,25);assert.equal(e.input,0);assert.equal(e.output,0)}
 assert.deepEqual(s.rows[2].events.filter(e=>!e.hit).map(e=>e.id),['route','synth']);
});
test('cache disabled equals parallel',()=>{
 const [,,c]=compare({cache:false});const p=simulate('parallel',{cache:false});
 assert.deepEqual(c.rows,p.rows);assert.equal(c.hits,0);
});
test('atomic budget admission with exact boundary and zero budget',()=>{
 const r=simulate('parallel',{budget:7520,requests:2});assert.equal(r.completed,1);assert.equal(r.remaining,0);assert.deepEqual(r.rows[1].events,[]);assert.equal(r.rows[1].cost,0);
 const z=simulate('cached',{budget:0});assert.equal(z.completed,0);assert.equal(z.hits,0);assert.equal(z.meanMs,null);assert.equal(z.totalMs,0);
 const free=simulate('cached',{budget:0,inputRate:0,outputRate:0});assert.equal(free.completed,8);assert.equal(free.spend,0);
});
test('blocked new product does not warm cache, later cheap request can fit',()=>{
 const s=simulate('cached',{budget:11440,requests:4});assert.deepEqual(s.rows.map(r=>r.status),['complete','blocked','complete','blocked']);assert.equal(s.hits,2);assert.equal(s.spend,11440);
});
test('rate and latency changes independently affect model',()=>{
 const s=simulate('parallel',{budget:200000,requests:1}),f=simulate('parallel',{budget:200000,requests:1,toolMs:0,tokensPerSecond:200});
 assert.equal(s.spend,f.spend);assert.ok(f.totalMs<s.totalMs);
 const expensive=simulate('parallel',{budget:200000,requests:1,inputRate:3});assert.equal(expensive.totalMs,s.totalMs);assert.equal(expensive.spend-s.spend,2000);
});
test('all supported workloads stay within budget and deterministic',()=>{
 for(let budget=0;budget<=100000;budget+=7000)for(const r of compare({budget})){
  assert.ok(r.spend<=budget);assert.deepEqual(r.rows.map(x=>x.product),workload);
  assert.deepEqual(r,simulate(r.strategy,{budget}));
 }
});
test('invalid inputs rejected and units exact',()=>{
 for(const bad of [{budget:-1},{requests:0},{tokensPerSecond:0},{outputRate:1.5},{toolMs:Infinity},{cache:'false'}])assert.throws(()=>validate(bad));
 assert.throws(()=>simulate('missing'));assert.equal(credits(7520),'0.007520');
});
