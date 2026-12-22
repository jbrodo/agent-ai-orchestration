# Advanced Patterns · V2.8

Dodici nuovi esempi Python deterministici, eseguiti per generare il replay v1; nessuna chiamata a un modello. Il catalogo permette ricerca e filtro per tipologia.

| Pattern | Esperimento | Limite |
|---|---|---|
| ReAct | Azione, osservazione, scelta successiva, limite iterazioni | Non espone ragionamento privato; policy scripted |
| Planner–Executor | Piano validato, azione vietata respinta | Allowlist minimale di azioni |
| Evaluator–Optimizer | Feedback e revisione fino ad accettazione o esaurimento limite | Valutazione strutturale, non semantica |
| Reflection | Self-check con calcolo verificabile | Non un secondo valutatore indipendente |
| Swarm | Handoff tra peer con contesto | Capacità e sequenza prefissate |
| Debate | Due proposte e arbitro con regola di budget | Nessuna conversazione LLM reale |
| Blackboard | Due letture v0, conflitto CAS, retry | Storage in RAM; niente concorrenza reale |
| Dynamic DAG | Rami scelti dalla richiesta, join | DAG a due rami; non un planner general-purpose |
| Pub/Sub | Broker, fan-out, ack distinti dall'accettazione | Nessun broker di rete e nessuna garanzia di consegna |
| Saga | Prenotazione e compensazione | Compensazione sempre riuscita nell'esempio |
| Checkpoint / Resume | Ripresa dai passi confermati | Snapshot in RAM, non durabile |
| Idempotency | Timeout di risposta e retry con stessa chiave | Mappa in RAM; niente atomicità concorrente o TTL |

Le durate sono tutte virtuali. I casi alternativi (ReAct senza prodotto, executor con azione non consentita, evaluator con limite, DAG senza spedizione, saga senza errore) sono testati in Python; il viewer mostra una trace predefinita per pattern. Per l'esecuzione e la rigenerazione:

```sh
python -m lab.generate
python -m unittest discover -s tests -p test_advanced_patterns.py -v
node --test tests/catalog.test.mjs tests/lesson.test.mjs
python -m http.server 8000 --directory docs
```

Per esplorare il codice: [lab/patterns.py](../lab/patterns.py). Nessuna nuova dipendenza, né API esterna. Il replay e l'inspector restano condivisi con i pattern base. La classificazione del catalogo distingue i pattern sintetici dalle trace SDK locali e da quelle importate.

## Riferimenti
- [ReAct (paper)](https://arxiv.org/abs/2210.03629)
- [Building effective agents](https://www.anthropic.com/research/building-effective-agents)
- [Saga distributed transactions](https://learn.microsoft.com/azure/architecture/patterns/saga)
