import {test} from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {validateArena,normalizeSpans,parseOtlp,reducedOtlp} from '../docs/telemetry-model.mjs';
const fixture=JSON.parse(readFileSync(new URL('../docs/data/observability-arena.json',import.meta.url)));
test('eight verified captures, correct IDs, statuses and measured duration',()=>{
 validateArena(fixture);for(const r of fixture.runtimes)for(const c of Object.values(r.cases)){const t=normalizeSpans(c.spans,r.id==='langsmith'?'uuid':'hex');assert.equal(t.rows.length,2);assert.ok(t.duration>0);assert.equal(t.rows[1].depth,1)}
});
test('reduced OTLP roundtrip preserves relative timestamps precisely',()=>{
 const s=fixture.runtimes[0].cases.success.spans,x=reducedOtlp(s,'lab'),a=parseOtlp(x),b=normalizeSpans(s);
 assert.deepEqual(a,b);x.resourceSpans[0].scopeSpans[0].spans[0].attributes=[{key:'secret',value:{stringValue:'not-persisted'}}];assert.deepEqual(parseOtlp(x),b);
});
test('reject mixed trace, bad parent, malformed ID, UUID export',()=>{
 const raw=()=>reducedOtlp(fixture.runtimes[0].cases.success.spans,'lab');
 let x=raw();x.resourceSpans[0].scopeSpans[0].spans[1].traceId='a'.repeat(32);assert.throws(()=>parseOtlp(x),/sola trace/);
 x=raw();x.resourceSpans[0].scopeSpans[0].spans[1].parentSpanId='a'.repeat(16);assert.throws(()=>parseOtlp(x),/Gerarchia/);
 x=raw();x.resourceSpans[0].scopeSpans[0].spans[0].spanId='garbage';assert.throws(()=>parseOtlp(x),/Span/);
 assert.throws(()=>reducedOtlp(fixture.runtimes[3].cases.success.spans,'lab'),/Span/);
});
