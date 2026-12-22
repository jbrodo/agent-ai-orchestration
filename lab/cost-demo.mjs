import {compare,credits} from '../docs/cost-model.mjs';
console.table(compare().map(r=>({strategy:r.strategy,completed:r.completed,blocked:r.blocked,credits:credits(r.spend),totalMs:r.totalMs,meanMs:r.meanMs,hits:r.hits})));
