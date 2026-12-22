import test from 'node:test';
import assert from 'node:assert/strict';
import {createOrganization,advance,decide,increaseBudget,readMemory,tasks} from '../docs/organization-model.mjs';
function until(s,status){for(let i=0;i<30&&s.status!==status;i++){let n=advance(s);if(n===s)break;s=n}assert.equal(s.status,status);return s}
test('DAG fans out at same tick; join waits for both tasks',()=>{
  let s=createOrganization();s=advance(s);s=advance(s);
  assert.equal(s.items.research.state,'running');assert.equal(s.items.outline.state,'running');
  assert.equal(s.items.draft.state,'queued');s=advance(s);assert.equal(s.items.draft.state,'queued');
  s=advance(s);assert.equal(s.items.draft.state,'running');assert.equal(s.items.research.state,'done');assert.equal(s.items.outline.state,'done')
});
test('publish never starts before human approval and costs exactly 11',()=>{
  let s=until(createOrganization(),'approval');assert.equal(s.spent,10);assert.equal(advance(s),s);
  s=decide(s,'approve');s=until(s,'done');assert.equal(s.spent,11);assert.equal(s.memory.length,tasks.length)
});
test('rejection terminal without delivery',()=>{
  let s=until(createOrganization(),'approval');s=decide(s,'reject');assert.equal(s.status,'rejected');assert.equal(advance(s),s);assert.equal(s.spent,10);assert.equal(readMemory(s,'board','publish').allowed,false)
});
test('budget reservation cannot overspend; human restores progress',()=>{
  let s=until(createOrganization({budget:6}),'budget');assert.equal(s.spent,6);assert.equal(advance(s),s);s=increaseBudget(s,3);s=until(s,'budget');assert.ok(s.spent<=9);s=increaseBudget(s,3);s=until(s,'approval');s=decide(s,'approve');s=until(s,'done');assert.equal(s.spent,11);assert.equal(s.budget,12)
});
test('restricted note denied to writer; audit has no note value',()=>{
  const s=until(createOrganization({scenario:'privacy'}),'approval');assert.deepEqual(readMemory(s,'writer','review'),{allowed:false});assert.equal(readMemory(s,'review','review').allowed,true);assert.equal(s.audit.filter(x=>x.kind==='denied').length,1);assert.ok(!JSON.stringify(s.audit).includes('Esito revisione'))
});
test('invalid commands cannot bypass gates or mutate input',()=>{
  const s=createOrganization();assert.equal(decide(s,'approve'),s);assert.equal(increaseBudget(s,3),s);const n=advance(s);assert.equal(s.tick,0);assert.equal(n.tick,1);assert.throws(()=>createOrganization({budget:-1}));assert.throws(()=>createOrganization({scenario:'unknown'}))
});
