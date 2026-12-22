import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync,existsSync} from 'node:fs';
import {paths,quizzes,grade,progress,gradeCapstone} from '../docs/learning-model.mjs';
import {clonePreset,addEdge,removeNode,updateNode} from '../docs/builder-model.mjs';
const docs=new URL('../docs/',import.meta.url);
test('five paths and sixteen unique exercises with valid answers',()=>{
 assert.equal(paths.length,5);assert.equal(quizzes.length,16);assert.equal(new Set(quizzes.map(q=>q.id)).size,16);
 for(const q of quizzes){assert.equal(q.options.length,3);assert.ok(q.correct>=0&&q.correct<q.options.length);assert.ok(q.explanation&&q.task)}
});
test('all 22 catalog patterns covered and resource files and anchors exist',()=>{
 const ids=[...JSON.parse(readFileSync(new URL('data/patterns.json',docs),'utf8')).map(t=>t.id),'mcp-local','a2a-local'];
 const links=paths.flatMap(p=>[...p.resources,...p.challenges.map(q=>q.resource)]);
 const found=new Set();
 for(const r of links){
  const u=new URL(r.href,docs);assert.equal(u.protocol,'file:');assert.ok(existsSync(u));const html=readFileSync(u,'utf8');
  if(u.hash)assert.ok(html.includes('id="'+u.hash.slice(1)+'"'),r.href);
  if(u.searchParams.has('pattern'))found.add(u.searchParams.get('pattern'));
 }
 assert.deepEqual([...found].sort(),ids.sort());
});
test('answer grading distinguishes correct and wrong choices and rejects unknowns',()=>{
 for(const q of quizzes)for(let i=0;i<3;i++){const r=grade(q.id,i);assert.equal(r.correct,i===q.correct);assert.equal(r.explanation,q.explanation)}
 assert.throws(()=>grade('unknown',0));assert.throws(()=>grade(quizzes[0].id,3));
});
test('progress counts last answer, unique quizzes, and capstone attempt',()=>{
 const answers=Object.fromEntries(quizzes.map(q=>[q.id,q.correct]));
 assert.equal(progress().total,17);assert.equal(progress().correct,0);
 assert.equal(progress(answers,true).correct,17);assert.equal(progress(answers,false).attempted,17);assert.equal(progress(answers,false).correct,16);
 answers[quizzes[0].id]=(quizzes[0].correct+1)%3;assert.equal(progress(answers).correct,15);
});
test('capstone valid approval preset passes all five criteria',()=>{
 const r=gradeCapstone(JSON.stringify(clonePreset('approval')));assert.equal(r.pass,true);assert.equal(r.checks.length,5);assert.ok(r.checks.every(c=>c.pass));
});
test('malformed capstone and no-write graph fail',()=>{
 assert.equal(gradeCapstone('bad').pass,false);assert.equal(gradeCapstone(JSON.stringify(clonePreset('parallel'))).pass,false);
});
test('approval bypass fails builder check',()=>{
 const g=addEdge(clonePreset('approval'),'n2','n5');assert.equal(gradeCapstone(JSON.stringify(g)).checks[1].pass,false);
});
test('guard or telemetry bypass fails additional rubric despite valid builder',()=>{
 const g=addEdge(clonePreset('approval'),'n2','n4');const r=gradeCapstone(JSON.stringify(g));assert.equal(r.checks[1].pass,true);assert.equal(r.checks[3].pass,false);
 const t=addEdge(clonePreset('approval'),'n5','n7');const s=gradeCapstone(JSON.stringify(t));assert.equal(s.checks[1].pass,true);assert.equal(s.checks[4].pass,false);
});
test('all write nodes checked and no-write cannot succeed',()=>{
 const g=updateNode(clonePreset('approval'),'n5','Lettura','read');assert.equal(gradeCapstone(JSON.stringify(g)).checks[2].pass,false);
 const t=removeNode(clonePreset('approval'),'n6');assert.equal(gradeCapstone(JSON.stringify(t)).pass,false);
});
