import {scenarios,runScenario} from '../docs/rag-model.mjs';
console.table(scenarios.flatMap(s=>runScenario(s.id).map(r=>({case:s.id,strategy:r.strategy,status:r.status,searches:r.rounds.length,sources:r.evidence.filter(e=>e.source).map(e=>e.source).join(', ')}))));
