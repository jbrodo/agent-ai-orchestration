import {createOrganization,advance,decide,increaseBudget} from '../docs/organization-model.mjs';
let state=createOrganization({budget:6,scenario:'privacy'});
for(let i=0;i<30&&!['done','rejected'].includes(state.status);i++){
  if(state.status==='budget')state=increaseBudget(state,3);
  else if(state.status==='approval')state=decide(state,'approve');
  else state=advance(state);
}
if(state.status!=='done')throw Error('Missione non completata');
console.log(JSON.stringify({simulation:true,spent:state.spent,budget:state.budget,status:state.status,audit:state.audit},null,2));
