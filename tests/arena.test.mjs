import {test} from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {validateArena,arenaRun,arenaFrame,selectedTraces} from '../docs/arena-model.mjs';
const root=new URL('../',import.meta.url),fixture=JSON.parse(readFileSync(new URL('docs/data/framework-arena.json',root)));
test('verified fixture contains four runtimes, eight real callback captures, exact source',()=>{
 validateArena(fixture);
 for(const r of fixture.runtimes){assert.equal(r.source,readFileSync(new URL(r.source_path,root),'utf8'));for(const [p,stock] of [['ABC',42],['XYZ',7]])assert.deepEqual(r.traces[p].result,{product_id:p,stock})}
});
test('all four traces follow the normalized clock and preserve result per product',()=>{
 for(const p of ['ABC','XYZ']){const run=arenaRun(fixture,p);assert.equal(run.rows.length,4);assert.ok(arenaFrame(run,0).every(f=>f.active[0].kind==='request'));assert.ok(arenaFrame(run,600).every(f=>f.active[0].kind==='tool.call'));assert.ok(arenaFrame(run,run.duration).every(f=>f.complete));assert.equal(selectedTraces(run).length,4)}
 assert.throws(()=>arenaRun(fixture,'missing'),/Prodotto/);
});
test('reject incorrect or synthetic provenance',()=>{
 const bad=structuredClone(fixture);bad.runtimes[0].traces.ABC.mode='synthetic';assert.throws(()=>validateArena(bad),/Contratto/);
 const missing=structuredClone(fixture);missing.runtimes.pop();assert.throws(()=>validateArena(missing),/Fixture/);
});
