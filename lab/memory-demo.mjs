import {queries,strategies,buildContext} from '../docs/memory-model.mjs';
for(const q of queries)for(const s of strategies){
 const r=buildContext({query:q.id,strategy:s.id});
 console.log(JSON.stringify({query:q.id,strategy:s.id,selected:r.selected.map(x=>x.id),words:r.used,result:r.result}));
}
