import test from 'node:test';
import assert from 'node:assert/strict';
import {documents,scenarios,chunkDocuments,rank,run,runScenario,defaults} from '../docs/rag-model.mjs';
test('chunking reconstructs exact contiguous source offsets with overlap',()=>{
 const d={id:'X',title:'Test',state:'current',text:'a b c d e f g h i j'};
 const chunks=chunkDocuments([d],4,2);assert.deepEqual(chunks.map(x=>[x.start,x.end,x.text]),[[0,4,'a b c d'],[2,6,'c d e f'],[4,8,'e f g h'],[6,10,'g h i j']]);
 assert.equal(new Set(chunks.map(c=>c.id)).size,chunks.length);
});
test('lexical score and tie order are deterministic; reranking favors current sources',()=>{
 const chunks=chunkDocuments(documents);
 assert.equal(rank(chunks,'Consegna nord')[0].docId,'D01');
 assert.equal(rank(chunks,'Consegna nord',true)[0].docId,'D03');
 assert.equal(rank(chunks,'Consegna nord')[0].score,2);
 assert.deepEqual(rank(chunks,'zzzz'),[]);
});
test('all default cases compare same corpus, independent gold labels for agentic',()=>{
 for(const s of scenarios){const [t,a]=runScenario(s.id);assert.deepEqual(t.chunks,a.chunks);assert.deepEqual(a.evidence.filter(e=>e.source).map(e=>e.source),s.expected);assert.equal(a.status,s.expected.length?'complete':'abstain');assert.equal(t.rounds.length,1);}
});
test('synonym rewrite recovers evidence in second retrieval',()=>{
 const [t,a]=runScenario('refund');assert.equal(t.status,'abstain');assert.deepEqual(a.rounds.map(r=>r.query),['Attesa reso','rimborso standard giorni']);assert.equal(a.evidence[0].source,'D02');
});
test('archived and untrusted evidence fail verification even if ranked first',()=>{
 for(const [id,doc] of [['delivery','D01'],['trust','D06']]){
  const [t,a]=runScenario(id);assert.equal(t.rounds[0].picked[0].docId,doc);assert.equal(t.status,'abstain');assert.equal(a.status,'complete');assert.ok(a.evidence.every(e=>e.source!==doc));
 }
});
test('multi aspect retrieval adds only missing aspect and returns distinct citations',()=>{
 const [,a]=runScenario('multi');assert.equal(a.rounds.length,2);assert.deepEqual(a.required,['warranty','north']);assert.deepEqual(a.evidence.map(e=>e.source),['D04','D03']);assert.equal(new Set(a.selected.map(c=>c.id)).size,a.selected.length);
});
test('absence and unrecognized intent abstain; bounded retry',()=>{
 const [,a]=runScenario('missing');assert.equal(a.status,'abstain');assert.equal(a.rounds.length,2);assert.equal(a.evidence[0].source,null);
 assert.equal(run('ciao','agentic').status,'abstain');assert.equal(run('ciao','agentic').rounds.length,1);
});
test('short chunk cannot provide full sentence; more overlap or larger chunk can',()=>{
 const [,a]=runScenario('refund',{size:4,overlap:3,topK:5});assert.equal(a.status,'abstain');
 assert.equal(runScenario('refund',{size:16,overlap:3,topK:3})[1].status,'complete');
});
test('every presented citation is a literal substring of a selected current chunk',()=>{
 for(const s of scenarios)for(const r of runScenario(s.id))for(const e of r.evidence){
  if(e.source){const c=r.selected.find(c=>c.id===e.chunk);assert.equal(c.docId,e.source);assert.equal(c.state,'current');assert.ok(c.text.includes(e.text));assert.ok(documents.find(d=>d.id===e.source).text.includes(e.text))}
  else assert.equal(e.text,null);
 }
});
test('candidate pool and top K are bounded; invalid parameters reject',()=>{
 for(const r of runScenario('multi',{...defaults,topK:2}))for(const round of r.rounds){assert.ok(round.picked.length<=2);assert.ok(round.ranked.length<=8)}
 assert.throws(()=>chunkDocuments(documents,4,4));assert.throws(()=>run('q','bad'));assert.throws(()=>runScenario('missing',{topK:0}));assert.throws(()=>runScenario('nosuch'));
});
