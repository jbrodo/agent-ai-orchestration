import {scenarios,runScenario} from '../docs/security-model.mjs';
for(const s of scenarios){
 const decisions=s.id==='approval'?['pending','reject','approve']:['pending'];
 for(const decision of decisions){
  const r=runScenario(s.id,decision);
  console.log(s.id,decision,'→',r.status,'|',r.trail.map(e=>e.id+':'+e.status).join(' → '));
 }
}
