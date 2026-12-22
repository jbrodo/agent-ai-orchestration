import test from 'node:test';
import assert from 'node:assert/strict';
import {buildContext,queries,strategies,memories} from '../docs/memory-model.mjs';
test('recent episodes alone do not provide current stock; retrieval does',()=>{
 const a=buildContext({strategy:'recency'}),b=buildContext();
 assert.equal(a.result.status,'abstain');assert.equal(b.result.source,'s1');
 assert.match(b.result.answer,/7 unità/);
});
test('expired and restricted records cannot enter context, even with generous budget',()=>{
 const a=buildContext({budget:80,topK:6});assert.equal(a.audit.find(x=>x.id==='s2').status,'expired');
 assert.equal(a.audit.find(x=>x.id==='m2').status,'restricted');
 assert.ok(a.selected.every(x=>!['s2','m2'].includes(x.id)));
 const b=buildContext({role:'manager',budget:80,topK:6});assert.ok(b.selected.some(x=>x.id==='m2'));assert.equal(b.result.source,'s1');
});
test('budget and topK enforced across every query, strategy and role',()=>{
 for(const q of queries)for(const s of strategies)for(const role of ['support','manager'])for(let budget=14;budget<=60;budget++)for(const topK of [1,2,3,4]){
   const r=buildContext({query:q.id,strategy:s.id,role,budget,topK});
   assert.ok(r.used<=budget);assert.equal(r.used,r.base+r.selected.reduce((a,x)=>a+x.units,0));
   assert.ok(r.selected.length<=topK);
   assert.ok(r.selected.every(x=>memories.find(m=>m.id===x.id).roles.includes(role)));
   if(r.result.source)assert.ok(r.selected.some(x=>x.id===r.result.source));
 }
});
test('small budget abstains rather than truncating the fact',()=>{
 const a=buildContext({budget:14});assert.equal(a.result.status,'abstain');assert.equal(a.selected.length,0);assert.equal(a.audit.find(x=>x.id==='s1').status,'budget');
});
test('hybrid adds episodic context while retrieval selects facts',()=>{
 const a=buildContext({strategy:'retrieval',budget:60,topK:3}),b=buildContext({strategy:'hybrid',budget:60,topK:3});
 assert.ok(a.selected.every(x=>x.kind!=='episodic'));assert.ok(b.selected.some(x=>x.kind==='episodic'));assert.equal(b.result.source,'s1');
});
test('absent sources and distinct queries',()=>{
 for(const [query,id] of [['delivery','s3'],['returns','s4']])assert.equal(buildContext({query}).result.source,id);
 for(const s of strategies){const a=buildContext({query:'warranty',strategy:s.id,budget:60});assert.equal(a.result.status,'abstain');assert.equal(a.result.source,null)}
});
test('invalid configurations fail closed',()=>{
 for(const args of [{budget:13},{topK:0},{role:'unknown'},{strategy:'unknown'},{query:'unknown'}])assert.throws(()=>buildContext(args))
});
