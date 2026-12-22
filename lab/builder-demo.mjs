import {presets,clonePreset,validate,createRun,advance} from '../docs/builder-model.mjs';
for(const id of Object.keys(presets)){
 const g=clonePreset(id),v=validate(g);let r=createRun(g);
 while(r.status!=='complete')r=advance(g,r,r.status==='approval'?'approve':undefined);
 console.log(id, v.layers.map(ids=>ids.join('+')).join(' → '), r.status, 'warnings:',v.warnings.length);
}
