import test from 'node:test';
import assert from 'node:assert/strict';
import {presets,clonePreset,parseGraph,addNode,removeNode,updateNode,addEdge,removeEdge,layers,validate,createRun,advance} from '../docs/builder-model.mjs';
test('all four presets valid and isolated clones',()=>{
 for(const id of Object.keys(presets)){const g=clonePreset(id);assert.equal(validate(g).valid,true);assert.deepEqual(parseGraph(JSON.stringify(g)),g);assert.notEqual(g,presets[id])}
});
test('parallel dependencies join after both workers',()=>{
 const g=clonePreset('parallel');assert.deepEqual(layers(g).layers,[['n1'],['n2'],['n3','n4'],['n5'],['n6']]);
 let r=createRun(g);for(let i=0;i<3;i++)r=advance(g,r);assert.deepEqual(r.done,['n1','n2','n3','n4']);assert.ok(!r.done.includes('n5'));
 while(r.status!=='complete')r=advance(g,r);assert.equal(r.done.length,6);
});
test('cycle and disconnected node invalidate simulation',()=>{
 const g=addEdge(clonePreset('parallel'),'n5','n2');assert.ok(validate(g).errors.some(e=>e.code==='cycle'));assert.throws(()=>createRun(g));
 const h=addNode(clonePreset('parallel'),'memory','Isolata');assert.ok(validate(h).errors.some(e=>e.code==='orphan'));
});
test('missing root, output or agent blocks',()=>{
 const g=clonePreset('parallel');for(const id of ['n1','n6'])assert.equal(validate(removeNode(g,id)).valid,false);
 assert.equal(validate({version:1,nodes:[],edges:[]}).valid,false);
});
test('edge and node edits preserve import schema and remove incident edges',()=>{
 let g=clonePreset('parallel');g=addNode(g,'tool','Extra','write');const id=g.nodes.at(-1).id;
 g=updateNode(g,id,'Editato','read');assert.equal(g.nodes.at(-1).label,'Editato');assert.equal(g.nodes.at(-1).effect,'read');
 g=addEdge(g,'n2',id);g=addEdge(g,id,'n5');assert.equal(validate(g).valid,true);
 g=removeNode(g,id);assert.deepEqual(g,clonePreset('parallel'));assert.equal(removeEdge(g,'n1','n2').edges.length,g.edges.length-1);
});
test('approval required along every root-to-write path',()=>{
 const g=clonePreset('approval');assert.equal(validate(g).valid,true);
 const bypass=addEdge(g,'n2','n5');assert.ok(validate(bypass).errors.some(e=>e.code==='approval'));assert.throws(()=>createRun(bypass));
 const write=updateNode(clonePreset('parallel'),'n3','Stock','write');assert.ok(validate(write).errors.some(e=>e.code==='approval'));
});
test('approval pauses before phase, rejection terminates, approval resumes',()=>{
 const g=clonePreset('approval');let r=createRun(g);for(let i=0;i<4;i++)r=advance(g,r);
 assert.equal(r.status,'approval');assert.ok(!r.done.includes('n4'));assert.ok(!r.done.includes('n5'));
 assert.equal(advance(g,r).status,'approval');
 const denied=advance(g,r,'reject');assert.equal(denied.status,'rejected');assert.deepEqual(advance(g,denied),denied);
 r=advance(g,r,'approve');assert.deepEqual(r.approved,['n4']);while(r.status!=='complete')r=advance(g,r);assert.ok(r.done.includes('n5'));
});
test('MCP must have agent predecessor and tool successor',()=>{
 const g=clonePreset('mcp');assert.ok(validate(addEdge(g,'n1','n3')).errors.some(e=>e.code==='mcp'));
 assert.ok(validate(addEdge(g,'n3','n5')).errors.some(e=>e.code==='mcp'));
});
test('import rejects malformed schema, unknown keys, duplicate, dangling and self edges',()=>{
 const g=clonePreset('parallel');
 for(const bad of [{...g,version:2},{...g,extra:1},{...g,nodes:[...g.nodes,g.nodes[0]]},{...g,edges:[...g.edges,g.edges[0]]},{...g,edges:[{from:'n1',to:'n99'}]},{...g,edges:[{from:'n1',to:'n1'}]},{...g,nodes:[{id:'n1',type:'constructor',label:'X'}]}])assert.throws(()=>parseGraph(JSON.stringify(bad)));
 assert.throws(()=>parseGraph('x'.repeat(50001)));assert.throws(()=>addEdge(g,'n1','n2'));assert.throws(()=>addNode(g,'agent',''));
});
test('limits enforced, warnings are nonblocking',()=>{
 let g={version:1,nodes:[],edges:[]};for(let i=0;i<20;i++)g=addNode(g,'agent','A');assert.throws(()=>addNode(g,'agent','B'));
 assert.ok(validate(clonePreset('parallel')).warnings.length>0);assert.equal(validate(clonePreset('parallel')).valid,true);
});
