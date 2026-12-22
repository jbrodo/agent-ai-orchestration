# Agent AI Orchestration Lab

Laboratorio aperto di divulgazione e sperimentazione delle architetture agentiche. Un pattern, diverse implementazioni, una traccia osservabile.

## Avvio rapido

Richiede Python 3.10+ e un browser moderno. Non servono chiavi API per i primi esempi.

```bash
git clone https://github.com/jbrodo/agent-ai-orchestration.git
cd agent-ai-orchestration
python -m lab.generate
python -m unittest discover -s tests -v
node --test tests/replay.test.mjs  # facoltativo: Node 18+
python -m http.server 8000 --directory docs
```

Apri http://localhost:8000. Il viewer usa Anime.js 4.2.2 incluso localmente, senza CDN, cookie, analytics o font remoti. Il sito usa GitHub Pages, che registra gli IP per sicurezza. Il titolare deve completare identità, recapito privato e valutazione dei trattamenti nell'[informativa privacy](docs/privacy.html); vedi [audit navigazione e privacy](design/navigation-privacy-audit.md). Resta da approvare [la licenza del progetto](docs/licenses.html). Per pubblicarlo su GitHub Pages seleziona Settings → Pages → Deploy from a branch → main /docs.

## Pattern disponibili

- **Tool Calling**: chiamata a uno strumento deterministico e risposta.
- **Parallel Fan-out / Fan-in**: due specialisti indipendenti e aggregazione.
- **Handoff**: trasferimento della responsabilità da Triage a Billing.
- **Sequential Pipeline**: passaggio ordinato dei risultati tra tre specialisti.
- **Router**: scelta di un singolo destinatario.
- **Agents as Tools**: delega con ritorno del controllo al supervisore.
- **Retry / Fallback**: due tentativi, backoff virtuale, recupero con dati marcati come non aggiornati.
- **MCP Discovery / Call**: simulazione didattica (non traffico MCP reale).
- **MCP locale · SDK**: sessione FastMCP/ClientSession reale su stdio, discovery, risorsa, prompt e tool; dati sintetici e tempi virtuali.
- **A2A locale · HTTP**: sottoinsieme JSON-RPC ispirato a v0.3, Agent Card, Message, Task e Artifact; waterfall di span misurate.
- Replay delle comunicazioni, tempo logico, avanzamento manuale e payload.
- Esecuzione Python pura, dati sintetici, test riproducibili.

I tempi del replay sono simulati, non benchmark di modelli o framework. Non è un sistema multi-agent LLM in produzione.

## SDK locali (facoltativi)
Il sito statico non richiede SDK aggiuntivi. Per eseguire il vero MCP locale, installa nella tua virtualenv `mcp==1.29.0` e lancia:

```bash
python -m lab.mcp_client --output build/mcp-local.json
```

Per gli adapter Pydantic AI, Strands, LangChain e LangGraph con modelli scripted:

```bash
python -m pip install -r requirements-lab.txt
python -m lab.compare --framework all
```

Importa il JSON prodotto dalla pagina principale. Nessun upload, nessun accesso a servizi LLM a pagamento. L'adapter deve invocare realmente una volta il tool e restituire l'output corretto; gli SDK mancanti o falliti non generano risultati fittizi. I quattro SDK sono stati collaudati insieme su Python 3.12 con le versioni dirette fissate in requirements-lab.txt (non un lockfile transitivo). Per i dettagli: [laboratorio comparativo](design/frameworks.md).

## A2A e osservabilità locale
Il laboratorio A2A non richiede SDK aggiuntivi: usa HTTP loopback e dati sintetici. Esegue discovery, message/send e tasks/get (sottoinsieme didattico v0.3, non implementazione completa).

```bash
python -m lab.a2a_local
# build/a2a-local.json (replay con waterfall misurato)
# build/a2a-otlp.json (export OTLP JSON locale, sottoinsieme)
```

Il viewer include una trace acquisita localmente, con replay virtuale e durate misurate separate. Il recorder didattico propaga traceparent; l'esempio SDK OpenTelemetry in memoria è stato collaudato con la versione 1.46.2 in V2.5; non è un Collector o un exporter remoto.

```bash
python -m pip install -r requirements-observability.txt
python -m lab.otel_sdk
```

Vedi [guida al tracing e A2A](design/observability.md).

## Verifica

Il replay usa funzioni pure testabili con Node senza dipendenze; la suite Python verifica contratti, routing, join, fallback e corrispondenza delle fixture. Il test manuale in browser è descritto in [design/testing.md](design/testing.md).

## Percorso

- [Visione, architettura e roadmap](design/architecture.md)
- [Contratto del replay](design/trace-format.md)
- [Catalogo interattivo](docs/index.html)
- [Implementazioni Python](lab/patterns.py)

## Principi

1. Separare pattern, framework e protocollo.
2. Partire da codice deterministico e introdurre gradualmente gli LLM.
3. Derivare animazioni dalle tracce, non da sceneggiature duplicate.
4. Integrare OpenTelemetry, eval e fault injection prima dei benchmark reali.
5. Confrontare Pydantic AI, Strands Agents, LangChain/LangGraph; studiare Raven e Paperclip come casi organizzativi e meta-agentici.

Contributi: ogni pattern aggiunge spiegazione, esempio, trace sintetica o acquisita (chiaramente identificata), test e riferimenti. Nessun segreto o dato personale nelle tracce pubblicate.

## Visual Academy V2 · primo incremento

La homepage include un catalogo visuale, un playground a tema scuro e la lezione pilota Parallel Fan-out / Fan-in. Il progresso dei rami e il join derivano dalla stessa trace JSON riprodotta da Anime.js. Nessuna nuova dipendenza runtime: il design system originale usa HTML/CSS/JavaScript e font di sistema. Le pagine secondarie e la migrazione React restano incrementi successivi.

Test del modello didattico: `node --test tests/*.test.mjs`.

### V2.1 · Inspector e microlezioni

Il Message Inspector è un'isola React + Motion, sincronizzata con i confini degli eventi dell'orologio Anime.js. I dieci pattern inclusi hanno guide specifiche e una domanda interattiva; le tracce importate conservano una guida generica. Il bundle è incluso in docs/vendor per GitHub Pages senza build remota.

Per rigenerarlo: `cd frontend && npm ci && npm run build`. Versioni bloccate nel lockfile; licenze runtime in docs/vendor/LICENSE-inspector.txt. Nessuna chiamata a API remote. Kokonut UI, Bklit UI e Lenis sono candidati per incrementi successivi, non dipendenze installate.

### V2.2 · Trace Explorer

La [dashboard di osservabilità](docs/observability.html) usa la trace A2A acquisita localmente, con waterfall selezionabile, filtri per servizio/stato/testo, relazioni parent-child e sparkline delle durate per servizio (Bklit UI MIT, adattamento dal registry ufficiale). La scala misurata è distinta dalla timeline virtuale di replay. Si possono importare trace del contratto v1 in memoria (non OTLP grezzo); le trace senza span non producono metriche inventate. Le trace importate non sono verificate dal sito.

Build: `cd frontend && npm ci && npm run build:observability`. Sorgenti e attribuzioni in `frontend/src/bklit`, licenze runtime in `docs/vendor/LICENSE-observability.txt`. Nessun backend di telemetria o analytics attivato. 

### V2.3 · Viaggio guidato

[Sei capitoli interattivi](docs/story.html) dal tool calling ad A2A: ogni passo deriva dai confini temporali della trace v1, senza sceneggiature duplicate né benchmark. Indice dei capitoli adattato dalla funzione markTicks di Kokonut UI Scroll Index (MIT, licenza locale), con navigazione da tastiera; diagrammi e animazioni CSS originali senza nuovi package, rispettano prefers-reduced-motion. React Bits non è redistribuito a causa delle condizioni aggiuntive rispetto alla MIT. Nessun servizio remoto, nessun progresso persistito.

### V2.4 · Resilience Lab

[Laboratorio di fault injection](docs/resilience.html): sei richieste sequenziali con arrivi virtuali ogni 1.500 ms. Configura outage, latenza, timeout, retry, backoff fisso/esponenziale, soglia e cooldown del circuit breaker, fallback. Confronta solo timeout, retry e policy personalizzata sullo stesso carico, distinguendo risposte fresche, degradate ed errori. Le durate includono anche la coda e sono esclusivamente simulate. Il modello non esegue richieste HTTP o LLM.

Replay Anime.js locale, transizioni Closed/Open/Half-open, timeline, log ed export JSON v1 importabile nel playground. Il modello JS puro `docs/resilience-model.mjs` è testabile con Node; il caso Python deterministico originale è in `lab/patterns.py`. Nessuna nuova dipendenza, account, cookie o persistenza.

### V2.5 · Framework Arena

[Confronto sincronizzato](docs/frameworks.html) con otto esecuzioni SDK locali verificate: Pydantic AI 2.83.0, Strands Agents 1.70.0, LangChain 1.7.1, LangGraph 1.3.5, per ABC e XYZ. I primi tre usano modelli deterministici che leggono il risultato del tool; LangGraph usa un nodo esplicito senza modello. Il replay Anime.js mostra trace normalizzate del callback, non tutti gli eventi interni, con tempi virtuali.

Rigenera la fixture pubblica dopo aver installato requirements-lab.txt in un ambiente Python 3.12: `python -m lab.arena --output docs/data/framework-arena.json`. Il generatore rifiuta i tentativi di connessione Internet/DNS a livello socket Python e scrive soltanto se tutti gli otto run passano. Non è una sandbox di sicurezza completa. La fonte Python viene inclusa verbatim nella fixture. Nessun SDK è vendorizzato nel sito; nessun servizio LLM o tracing remoto attivato.

### V2.6 · Observability Arena

[Confronto SDK](docs/telemetry.html): otto trace misurate di OpenTelemetry 1.46.2, Logfire 6.3.0, Langfuse 5.3.0 e LangSmith 0.18.2, in due scenari (successo / errore). I sink sono locali: OTLP HTTP/protobuf e Run API JSON su loopback, exporter in memoria per Logfire/Langfuse. Non ci sono backend hosted. Waterfall, identificativi, gerarchia e import/export OTLP JSON ridotto (singola trace con ID esadecimali, senza attributi completi, UUID LangSmith non convertiti).

Esecuzione: `python -m pip install -r requirements-observability.txt` e `python -m lab.observability_arena`. Versioni dirette fissate, non lockfile transitivo. Guida: [Observability Arena](design/observability-arena.md). Configurazione Collector debug inclusa, esecuzione Docker non collaudata.

### V2.7 · Agent Organization Lab

[Mission control interattivo](docs/organization.html) per un team agentico virtuale: grafo di dipendenze, task board, heartbeat, budget a crediti, approvazione umana, memoria condivisa con controllo accessi simulato e audit esportabile. Ispirato ai concetti pubblici di Raven e Paperclip, non integra né redistribuisce i due prodotti. Il modello non esegue agenti, LLM o azioni esterne. Esercizi, semantica e limiti in [design/organization-lab.md](design/organization-lab.md).

Esegui lo stesso modello del browser con `node lab/organization-demo.mjs`; verifica con `node --test tests/organization.test.mjs`. Nessuna dipendenza aggiuntiva, nessuna persistenza.

### V2.8 · Advanced Patterns

Il [catalogo](docs/index.html#catalog) comprende 22 lezioni: 20 pattern sintetici e due trace di protocolli locali. Nuovi pattern: ReAct, Planner–Executor, Evaluator–Optimizer, Reflection, Swarm, Multi-Agent Debate, Blackboard, Dynamic DAG, Pub/Sub, Saga, Checkpoint/Resume, Idempotency Key. Ricerca e filtri per categoria, microlezioni e quiz dedicati. I modelli deterministici in lab/patterns.py generano le fixture, non simulazioni di output LLM spacciate per esecuzioni. [Guida e limiti](design/advanced-patterns.md).

### V2.9 · Memory & Context Lab

[Laboratorio della memoria](docs/memory.html): confronta Recency, Retrieval per tag e Hybrid, sulle stesse quattro richieste sintetiche. Memoria episodica, semantica e condivisa; filtri ruolo/scadenza, budget a parole, Top K, context assembly, provenance e astensione. Modello JS puro, nessun LLM né embedding, dati locali e controllo accessi solo didattico. [Guida e limiti](design/memory-lab.md); CLI: `node lab/memory-demo.mjs`.

### V2.10 · Security & Guardrails Lab

[Laboratorio di sicurezza](docs/security.html): sette scenari sintetici con pipeline a cinque gate, controllo della provenienza, permessi, schema e minimizzazione, decisione umana e validazione del risultato. Replay passo-passo, inspector e audit in memoria. Nessuna azione reale, nessun LLM né garanzia di sicurezza di produzione. [Guida e limiti](design/security-lab.md); CLI: `node lab/security-demo.mjs`.

### V2.11 · Evaluation Arena

[Evaluation Arena](docs/evaluation.html): nove casi sintetici, quattro strategie eseguite localmente, answer exact match, tool sequence, errori critici e regressioni per caso. Matrice comparativa e replay dei due percorsi. Gate iniziale bloccato nonostante l'8/9 della candidate regressiva. Nessun LLM né benchmark reale. [Guida e limiti](design/evaluation-arena.md); CLI: `node lab/evaluation-demo.mjs`.

### V2.12 · Cost & Performance Lab

[Simulatore](docs/cost.html) su otto richieste: sequenziale, parallelo e cache, crediti virtuali e gate di budget, costo input/output, latenza e critical path con replay. Parametri modificabili, timeline ad asse comune, completamento e medie su soli completati. Nessuna tariffa commerciale, benchmark o API reale. [Modello ed esercizi](design/cost-lab.md); CLI: `node lab/cost-demo.mjs`.

### V2.13 · RAG & Agentic RAG Lab

[Retrieval arena](docs/rag.html): corpus fittizio di sette documenti, cinque query, chunking per parole con overlap, ranking lessicale e reranking per stato fonte, riscrittura deterministica e ciclo limitato di ricerca degli aspetti mancanti. Replay comparativo, citazioni estrattive, risposta parziale o astensione. Nessun embedding né LLM. [Guida e limiti](design/rag-lab.md); CLI: `node lab/rag-demo.mjs`.

### V2.14 · Architecture Builder

[Editor visuale](docs/builder.html) di DAG di dipendenze: nove tipi di nodo, quattro preset, modifica e collegamento tramite selettori, layout automatico, validazione strutturale, replay per livelli e gate umano. Import/export JSON locale v1 e download esplicito. Non esegue agenti o protocolli. [Contratto ed esercizi](design/builder-lab.md); CLI: `node lab/builder-demo.mjs`.

### V2.15 · Learning Paths & Challenges

[Percorsi formativi](docs/learning.html): cinque percorsi, tutte le 22 lezioni del catalogo, sedici esercizi con quiz e feedback, punteggio di sessione e una sfida finale con verifica automatica di JSON v1 del Builder. Le risorse si aprono in nuove schede; nessun account, salvataggio automatico, certificazione o LLM-as-judge. [Guida per docenti](design/learning-paths.md).

La roadmap V2.8–V2.15 è completata nella sua forma didattica. I laboratori distinguono simulazioni, esecuzioni SDK locali e sistemi reali; le limitazioni specifiche sono documentate nelle rispettive guide. Rimangono possibili miglioramenti di accessibilità, collaudo multipiattaforma e funzionalità avanzate (LLM, retrieval vettoriale, runtime per workflow), non richiesti per usare i laboratori statici.
