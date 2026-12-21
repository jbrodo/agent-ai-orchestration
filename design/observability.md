# Distributed tracing: A2A + OpenTelemetry

## Due esperimenti, due livelli
1. **Verificato:** lab.a2a_local usa TCP HTTP su 127.0.0.1 e porta effimera. Client Supervisor e server Inventory Agent sono ruoli distinti, nello stesso processo ma su thread HTTP separati. Il server espone discovery Agent Card, message/send e tasks/get secondo un sottoinsieme didattico ispirato ad A2A v0.3.0 JSON-RPC. Non usa l'SDK A2A; non è un'implementazione completa, un test di conformità o un esempio di v1.x. Task sincrono completato, memorizzato in RAM; niente streaming, push, cancellazione, auth, TLS o accesso da rete esterna. Non usare il server in produzione.
2. **Opzionale, verificato con SDK 1.46.2 in V2.5:** lab.otel_sdk usa l'SDK OpenTelemetry con due TracerProvider, W3C TraceContextTextMapPropagator e InMemorySpanExporter. Il carrier è in memoria; il campionamento è esplicitamente ALWAYS_ON solo per il caso didattico, così il test della correlazione non dipende dal campionamento ambientale. Nessun server, endpoint o exporter remoto.

## Come eseguire
```bash
python -m lab.a2a_local
# build/a2a-local.json: replay da importare
# build/a2a-otlp.json: export tracce locale
python -m pip install -r requirements-observability.txt
python -m lab.otel_sdk
```

Il recorder didattico lab/telemetry.py genera trace e span ID casuali, una durata misurata con clock monotono, correlazione parent/child e status. Per il trasporto HTTP scrive e interpreta traceparent versione 00; non implementa tracestate, baggage, sampling distribuito o l'intero standard. L'export usa un sottoinsieme OTLP/JSON (resourceSpans, scopeSpans, span, attributi, time in nanosecondi, status). Non è stato validato contro un Collector: non dichiararlo conforme. Dati di business, prompt, credenziali, indirizzi IP e nomi macchina non vengono esportati; i nomi dei servizi sono fissi. Le fixture pubbliche usano esclusivamente dati sintetici.

## Doppio tempo nel viewer
- Diagramma messaggi: millisecondi virtuali, didattici, comparabili solo come coreografia.
- Waterfall: offset e durate misurate degli span in una singola esecuzione HTTP locale; non benchmark distribuito.
- Il trace ID è condiviso; client span e server span collegati con parent_span_id. I nuovi campi sono opzionali nel formato replay v1.

## Test
Il test esegue un socket loopback reale e verifica Artifact (XYZ → 7), recupero del Task, una sola trace, parent server→client, attribuzione dei due service.name, export OTLP, errori JSON-RPC method not found/task not found ed header invalidi. Verifica anche waterfall, gerarchia e import malformati con Node. L'SDK OpenTelemetry è testato soltanto quando installato.

## Privacy e integrazioni future
Nessun servizio di osservabilità è richiesto dal sito. File generati in build/ ignorati dal repository; non caricare automaticamente tracce reali. Lo stesso formato potrà essere inviato a un Collector locale con exporter configurati esplicitamente. Logfire, Langfuse e LangSmith hanno convenzioni, autenticazioni e mapping specifici: verificare i rispettivi backend e licenze prima di integrare. Per ogni exporter remoto: consenso/decisione organizzativa, minimizzazione, redazione, retention, verifica delle condizioni e gestione segreti. Non configurati in questa fase.

## Esercizi
- Rimuovere traceparent (in un test isolato) e osservare la perdita di correlazione.
- Cambiare prodotto, verificare il DataPart dell'Artifact.
- Richiedere un task inesistente e cercare gli span in errore.
- Distinguere il DAG delle span dal grafo dei messaggi; i parent non sono messaggi.
- Installare l'SDK opzionale e confrontare il trace ID e parent ID con l'esperimento loopback.

## Fonti
- https://a2a-protocol.org/v0.3.0/specification/
- https://opentelemetry.io/docs/specs/otlp/
- https://opentelemetry.io/docs/concepts/context-propagation/
- https://opentelemetry.io/docs/languages/python/propagation/
