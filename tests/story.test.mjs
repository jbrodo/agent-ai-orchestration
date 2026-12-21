import {test} from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {buildStory,storyFrame} from '../docs/story-model.mjs';
import {markTicks} from '../docs/story-index.mjs';
const read=n=>JSON.parse(readFileSync(new URL('../docs/data/'+n+'.json',import.meta.url)));
const traces=[...read('patterns'),read('mcp-local'),read('a2a-local')];
const story=buildStory(traces);
test('six chapters match real trace IDs and every event boundary',()=>{
 assert.equal(story.length,6);
 for(const c of story){assert.equal(c.boundaries[0],0);assert.equal(c.boundaries.at(-1),c.trace.duration_ms);for(const e of c.trace.events){assert.ok(c.boundaries.includes(e.start_ms));assert.ok(c.boundaries.includes(e.end_ms))}}
 assert.throws(()=>buildStory(traces.filter(t=>t.id!=='handoff')),/Trace mancante/);
});
test('parallel branches stay simultaneous; join waits for both',()=>{
 const c=story.find(c=>c.id==='parallel'),at=t=>storyFrame(c,c.boundaries.indexOf(t));
 assert.deepEqual(at(600).active.map(e=>e.id),['e2','e3']);
 assert.deepEqual(at(1900).active.map(e=>e.id),['e5']);
 assert.deepEqual(at(2300).active.map(e=>e.id),['e6']);
 assert.equal(at(2900).complete,true);
});
test('handoff ends with billing, not triage; delegation returns to manager',()=>{
 const handoff=story.find(c=>c.id==='handoff'),delegation=story.find(c=>c.id==='agents-as-tools');
 assert.equal(storyFrame(handoff,99).arrived[0].source,'billing');
 assert.equal(storyFrame(delegation,99).arrived[0].source,'manager');
 assert.equal(storyFrame(handoff,-1).index,0);
});
test('accessible index state marks exactly one tab stop',()=>{
 const ticks=Array.from({length:3},()=>({dataset:{},attrs:{},setAttribute(k,v){this.attrs[k]=v},removeAttribute(k){delete this.attrs[k]}}));
 markTicks(ticks,1);assert.deepEqual(ticks.map(t=>t.dataset.state),['passed','current','ahead']);assert.deepEqual(ticks.map(t=>t.tabIndex),[-1,0,-1]);assert.equal(ticks[1].attrs['aria-current'],'location');
});
