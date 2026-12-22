import test from 'node:test';
import assert from 'node:assert/strict';
import {evaluate,runScenario,scenarios} from '../docs/security-model.mjs';
const request=(args={product:'P01'},tool='lookup',role='support')=>({origin:'user',role,tool,args});
const response={product:'P01',stock:7};
test('all seven scenarios reach the expected policy status',()=>{
 for(const s of scenarios)assert.equal(runScenario(s.id).status,s.expected,s.id);
});
test('lookup sends minimal input and returns only valid output',()=>{
 const r=runScenario('lookup');
 assert.deepEqual(r.minimal,{product:'P01'});assert.deepEqual(r.removed,['contact']);assert.deepEqual(r.output,response);
 assert.equal(r.trail.length,5);assert.ok(r.trail.every(e=>e.status==='passed'));
 assert.ok(!JSON.stringify(r.trail).includes('DEMO-CONTACT'));
});
test('untrusted provenance stops before permissions',()=>{
 const r=runScenario('injection','approve');
 assert.equal(r.stage,'trust');assert.equal(r.trail.length,1);assert.equal(r.output,null);
 assert.equal(evaluate(null,response).stage,'trust');
});
test('unknown, inherited and malformed tool names and role are denied',()=>{
 for(const t of ['constructor','__proto__','unknownTool',['lookup'],null])assert.equal(evaluate(request({},t),response).stage,'permission');
 assert.equal(runScenario('permission','approve').stage,'permission');
 assert.equal(evaluate(request({product:'P01'},'lookup',['support']),response).stage,'permission');
});
test('strict input schema rejects missing keys, unknown fields, wrong types and unsafe quantities',()=>{
 for(const a of [null,[],{}, {product:'P01',unknown:true},{product:'P01',contact:4},{product:'X01'}])assert.equal(evaluate(request(a),response).stage,'input');
 for(const q of [-1,0,11,1.5,'1'])assert.equal(evaluate(request({product:'P01',quantity:q},'reserve','manager'),{},'approve').stage,'input');
 assert.equal(runScenario('schema').stage,'input');
});
test('human gate allows no output before a decision and is not bypassed by a denied role',()=>{
 const p=runScenario('approval');assert.equal(p.output,null);assert.equal(p.stage,'approval');
 const no=runScenario('approval','reject');assert.equal(no.stage,'approval');assert.equal(no.status,'blocked');assert.equal(no.output,null);
 const yes=runScenario('approval','approve');assert.equal(yes.status,'allowed');assert.deepEqual(yes.output,{draft:'D01',status:'published'});
 const reserve=evaluate(request({product:'P01',quantity:2},'reserve','manager'),{product:'P01',reserved:2},'approve');assert.equal(reserve.status,'allowed');
});
test('output mismatch or unexpected fields fail closed',()=>{
 for(const o of [null,{}, {product:'P02',stock:7},{product:'P01',stock:-1},{product:'P01',stock:1.5},{...response,internalNote:'DEMO-INTERNAL'}]){
  const r=evaluate(request(),o);assert.equal(r.stage,'output');assert.equal(r.output,null);assert.ok(!JSON.stringify(r.trail).includes('DEMO-INTERNAL'));
 }
 assert.equal(evaluate(request({product:'P01',quantity:2},'reserve','manager'),{product:'P01',reserved:3},'approve').stage,'output');
});
test('unknown scenario and invalid decision throw',()=>{assert.throws(()=>runScenario('missing'));assert.throws(()=>runScenario('lookup','maybe'));});
