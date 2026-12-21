import {test} from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {traceDashboard,filterSpans,groupServices,serviceEdges,parseDashboardFile} from '../docs/observability-model.mjs';
const a2a=JSON.parse(readFileSync(new URL('../docs/data/a2a-local.json',import.meta.url)));
const traces=JSON.parse(readFileSync(new URL('../docs/data/patterns.json',import.meta.url)));
test('measured and virtual clocks remain separate',()=>{
 const model=traceDashboard(a2a);
 assert.equal(model.virtualMs,4800);
 assert.equal(model.measuredMs,a2a.telemetry.duration_ms);
 assert.equal(model.rows.length,8);
 assert.equal(model.services.length,2);
 assert.equal(model.errors,0);
 const synthetic=traceDashboard(traces[0]);
 assert.equal(synthetic.measuredMs,null);
 assert.deepEqual(synthetic.rows,[]);
});
test('filters preserve the full trace coordinates and service grouping',()=>{
 const model=traceDashboard(a2a);
 const rows=filterSpans(model.rows,{service:'inventory-agent',search:'rpc'});
 assert.equal(rows.length,2);
 for(const s of rows)assert.equal(s.offset,s.start_ms/model.measuredMs);
 assert.equal(filterSpans(model.rows,{status:'error'}).length,0);
 const groups=groupServices(model.rows);
 assert.equal(groups.reduce((sum,g)=>sum+g.count,0),model.rows.length);
 assert.ok(groups.reduce((sum,g)=>sum+g.sumMs,0)>model.measuredMs);
});
test('cross-service edges derive from actual parent relations',()=>{
 assert.deepEqual(serviceEdges(traceDashboard(a2a).rows),[{source:'supervisor',target:'inventory-agent',count:3}]);
});
test('local imports reject invalid data and retain synthetic trace without fabricating spans',()=>{
 assert.throws(()=>parseDashboardFile('[]'));
 assert.throws(()=>parseDashboardFile('{}'));
 assert.equal(parseDashboardFile(JSON.stringify(traces[0])).id,traces[0].id);
 const bad=structuredClone(a2a);bad.telemetry.spans[0].parent_id='missing';
 assert.throws(()=>parseDashboardFile(JSON.stringify(bad)));
});
