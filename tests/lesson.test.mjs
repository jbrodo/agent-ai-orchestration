import {test} from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {parallelBranches,branchFrame} from '../docs/lesson.mjs';
const traces=JSON.parse(readFileSync(new URL('../docs/data/patterns.json',import.meta.url)));
test('join waits for the slower branch and uses trace timestamps',()=>{
 const trace=traces.find(t=>t.id==='parallel'),branches=parallelBranches(trace);
 assert.equal(branches.length,2);
 assert.equal(branchFrame(branches,0).states[0].status,'waiting');
 assert.deepEqual(branchFrame(branches,1200).states.map(b=>b.status),['active','active']);
 assert.deepEqual(branchFrame(branches,1900).states.map(b=>b.status),['complete','active']);
 assert.equal(branchFrame(branches,2299).ready,false);
 assert.equal(branchFrame(branches,2300).ready,true);
 assert.equal(trace.events.find(e=>e.kind==='response').start_ms,Math.max(...branches.map(b=>b.end)));
});
test('unrelated patterns do not receive a parallel lesson',()=>{
 for(const t of traces.filter(t=>t.id!=='parallel'))assert.deepEqual(parallelBranches(t),[]);
 assert.equal(branchFrame([],0).ready,false);
});
