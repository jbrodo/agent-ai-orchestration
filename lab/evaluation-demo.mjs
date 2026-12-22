import {strategies,evaluateSuite,compare} from '../docs/evaluation-model.mjs';
const suites=strategies.map(s=>evaluateSuite(s.id));
console.table(suites.map(({rows,...s})=>s));
for(const suite of suites)console.log(suite.strategy,compare(suites.find(s=>s.strategy==='guarded'),suite));
