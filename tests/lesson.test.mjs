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
import {inspectorSnapshot} from '../docs/lesson.mjs';
import {getGuide} from '../docs/lesson-guide.mjs';
test('message inspector follows replay boundaries and retains simultaneous messages',()=>{
 const t=traces.find(t=>t.id==='parallel');
 const a=inspectorSnapshot(t,600),b=inspectorSnapshot(t,900),c=inspectorSnapshot(t,1900),d=inspectorSnapshot(t,2900);
 assert.equal(a.active.length,2);
 assert.equal(a.key,b.key);
 assert.equal(c.active.length,1);
 assert.equal(d.active.length,0);
 assert.equal(d.focus.kind,'response');
 assert.equal(d.status[d.focus.id],'done');
});
test('all bundled lessons have distinct quiz feedback and imported traces use generic guide',()=>{
 const local=['mcp-local','a2a-local'].map(id=>JSON.parse(readFileSync(new URL('../docs/data/'+id+'.json',import.meta.url))));
 for(const t of [...traces,...local]){
  const g=getGuide(t);
  assert.ok(g.steps.length>=3);
  assert.ok(g.question&&g.why&&g.choices[g.correct]);
  assert.equal(getGuide(t,true).question,undefined);
 }
});
