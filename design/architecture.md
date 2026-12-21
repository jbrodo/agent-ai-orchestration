# Architettura e roadmap

## Obiettivo
Un portale statico in italiano, con esempi riproducibili, diagrammi di sequenza, replay Anime.js, confronto di implementazioni e osservabilità. Destinatari: sviluppatori, studenti, formatori. Nessun servizio a pagamento obbligatorio per i laboratori base.

## Livelli
- **Pattern**: definizione indipendente dal framework, quando usarlo, trade-off, esercizio.
- **Esecuzione**: Python puro, modelli test/mock, quindi adapter per Pydantic AI, Strands Agents e LangChain/LangGraph. Gli LLM reali sono opzionali, con costi e credenziali a carico di chi sceglie di usarli.
- **Protocollo**: tool locali, MCP, A2A e integrazioni ACP documentate separatamente.
- **Replay**: eventi normalizzati JSON → SVG → Anime.js; eventi concorrenti visualizzati allo stesso tempo. Controlli play, step, seek, velocità e rispetto di prefers-reduced-motion.
- **Osservabilità**: OpenTelemetry SDK/Collector opzionale; adattamento GenAI, correlazione, redazione, exporter per Logfire, Langfuse, LangSmith e backend locali (Jaeger/Tempo). Nessun exporter nel sito pubblico.
- **Evaluation**: test deterministici, dataset sintetici, Pydantic Evals, eval di Langfuse/LangSmith, benchmark separati dalle simulazioni.
- **Case study**: Raven (multi-harness, task graph, memoria, self-improvement) e Paperclip (gerarchia, heartbeat, governance, budget). Non dipendenze del viewer.

## Roadmap
| Fase | Pattern e risultati |
|---|---|
| 0 – Base disponibile | Tool Calling, Parallel Fan-out/Fan-in, Handoff, Sequential Pipeline, Router, Agents as Tools, Retry/Fallback, MCP Discovery/Call (simulazione): Python puro + replay |
| 1 – Fondamenti | Contratto stock condiviso; quattro adapter locali predisposti con test condizionali. ReAct, tool chains e ulteriori workflow da completare |
| 2 – Coordinamento | Supervisor, Agents as Tools, conditional DAG, swarm, debate, evaluator, shared state |
| 3 – Interoperabilità | MCP SDK locale: initialize, discovery, resources/read, prompts/get, tools/call verificati; A2A subset HTTP locale (Agent Card, message/send, tasks/get, artifact) verificato; async/pub-sub e SDK A2A completo da implementare |
| 4 – Affidabilità | timeout, retry, fallback, circuit breaker, idempotency, saga, checkpoint, human approval |
| 5 – Trace ed eval | traceparent, span misurate, OTLP JSON locale e waterfall verificati; SDK OpenTelemetry opzionale da collaudare; span links, cost accounting, trajectory eval, prompt versioning e regression da sviluppare |
| 6 – Meta-agent | Raven-inspired dynamic graph, memory e skill discovery |
| 7 – Organizzazioni | Paperclip-inspired heartbeat, task checkout, ruoli, budget e audit |

## Definition of done per pattern
Spiegazione, contratto I/O, codice deterministico o mock, test del comportamento, fixture di trace, diagramma animato, scenario di errore, esercizio, riferimenti e licenze. Confronti riproducibili con stessa fixture; non confondere tempi sintetici e misure reali.

## Privacy e risorse
Default statico: nessun cookie, analytics, storage del browser, font remoto, CDN, API esterna o raccolta di dati. Anime.js è incluso in locale con licenza MIT, font di sistema. Prima di attivare GitHub Pages completare l'informativa, verificare logging dell'hosting, responsabilità e trasferimenti. Osservabilità locale esplicita, tracce pubblicate solo sintetiche/redatte; segreti esclusi; verificare nuove dipendenze/licenze e aggiornamenti. Nessun servizio a pagamento richiesto dal viewer.

## Riferimenti
- https://animejs.com/documentation/
- https://ai.pydantic.dev/
- https://strandsagents.com/
- https://docs.langchain.com/
- https://modelcontextprotocol.io/
- https://a2a-protocol.org/
- https://opentelemetry.io/
- https://pydantic.dev/docs/logfire/
- https://langfuse.com/docs
- https://docs.langchain.com/langsmith/
- https://github.com/EverMind-AI/Raven
- https://github.com/paperclipai/paperclip
