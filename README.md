# Agent AI Orchestration Lab

Laboratorio aperto di divulgazione e sperimentazione delle architetture agentiche. Un pattern, diverse implementazioni, una traccia osservabile.

## Avvio rapido

Richiede Python 3.10+ e un browser moderno. Non servono chiavi API per i primi esempi.

```bash
git clone https://github.com/jbrodo/agent-ai-orchestration.git
cd agent-ai-orchestration
python -m lab.generate
python -m unittest discover -s tests -v
python -m http.server 8000 --directory docs
```

Apri http://localhost:8000. Il viewer usa Anime.js 4.2.2 incluso localmente, senza CDN, cookie, analytics o font remoti. Prima di pubblicarlo, completa [l'informativa privacy](docs/privacy.html) e approva [la licenza del progetto](docs/licenses.html). Per pubblicarlo su GitHub Pages seleziona Settings → Pages → Deploy from a branch → main /docs.

## Prima versione

- **Tool Calling**: chiamata a uno strumento deterministico e risposta.
- **Parallel Fan-out / Fan-in**: due specialisti indipendenti e aggregazione.
- **Handoff**: trasferimento della responsabilità da Triage a Billing.
- Replay delle comunicazioni, tempo logico, avanzamento manuale e payload.
- Esecuzione Python pura, dati sintetici, test riproducibili.

I tempi del replay sono simulati, non benchmark di modelli o framework. Non è un sistema multi-agent LLM in produzione.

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
