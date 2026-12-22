import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {category,matches,pythonExample} from '../docs/catalog-model.mjs';
import {validateTrace,frame} from '../docs/replay.mjs';
const traces=JSON.parse(readFileSync(new URL('../docs/data/patterns.json',import.meta.url)));
test('20 synthetic lessons validate and have complete replay states',()=>{
 assert.equal(traces.length,20);
 for(const t of traces){validateTrace(t);assert.equal(frame(t,t.duration_ms).completed.length,t.events.length)}
});
test('catalog filters by category, trimmed case-insensitive query and imported origin',()=>{
 assert.equal(traces.filter(t=>matches(t,'advanced','')).length,8);
 assert.equal(traces.filter(t=>matches(t,'reliability','')).length,4);
 assert.equal(traces.filter(t=>matches(t,'all','  ReACT  '))[0].id,'react-loop');
 assert.equal(traces.filter(t=>matches(t,'basic','react')).length,0);
 const t=traces[0];assert.equal(category(t,true),'imported');assert.equal(matches(t,'imported','',true),true);
});

test('all synthetic lessons have safe Python snippets; imported traces do not',()=>{
 for(const t of traces){assert.match(pythonExample(t),/^from lab\.patterns import [a-z_]+/);assert.equal(pythonExample(t,true),null)}
});
