# Observability Arena V2.6

Stesso lookup sintetico ABC (42) e prodotto sconosciuto (errore). Otto trace effettive, due per SDK. Ciascuna contiene agent.run e inventory.lookup, con gerarchia e status verificati. Le durate sono misurate dai rispettivi SDK, non un benchmark: la strumentazione, i sink, la granularità temporale e il trasporto differiscono.

| SDK diretto | Versione | Sink verificato | Licenza package |
|---|---|---|---|
| OpenTelemetry | 1.46.2 | OTLP HTTP/protobuf, ricevitore locale | Apache-2.0 |
| Logfire | 6.3.0 | SimpleSpanProcessor, InMemorySpanExporter, send_to_logfire=False | MIT |
| Langfuse | 5.3.0 | osservazioni agent/tool con span_exporter in memoria | MIT |
| LangSmith | 0.18.2 | create_run/update_run, ricevitore JSON loopback | MIT |

Non sono stati avviati i backend, usate API key reali o inviate trace remote. Il ricevitore minimale non implementa Collector, autenticazione, retention, storage, dashboard o API complete. Gli SDK sono installabili, non vendorizzati. Il core Langfuse self-hosted è MIT; funzionalità enterprise possono comportare licenze commerciali. SDK Logfire/LangSmith MIT non implicano un backend gratuito/open source.

## Esegui

Python 3.12:

```bash
python -m pip install -r requirements-observability.txt
python -m lab.observability_arena
python -m unittest discover -s tests -p test_observability_arena.py -v
```

Per aggiornare la fixture pubblica: `python -m lab.observability_arena --output docs/data/observability-arena.json`. Il generatore usa URL di loopback, configurazione temporanea, valori dimostrativi e guard Python contro connessioni non locali/DNS (non una sandbox generale). Export pubblicato limitato a nome, ID, parent, timestamps in nanosecondi e stato; nessun attributo completo, prompt, credenziale, ambiente, stacktrace o input personale. Anche la cattura degli SDK rimane in memoria. L'export OTLP JSON ridotto non preserva tutti i metadati o status OK vs UNSET; gli UUID LangSmith non vengono convertiti artificialmente.

## Collector reale (facoltativo, non ancora collaudato)

Per una prova successiva, scegli un tag ufficiale del Collector compatibile e impostalo in OTELCOL_VERSION. In Docker, la porta viene pubblicata esclusivamente su loopback dell'host; il receiver deve ascoltare nel container.

```bash
docker run --rm -p 127.0.0.1:4318:4318 \
  -v "$PWD/config/otel-collector.yaml:/etc/otelcol/config.yaml:ro" \
  "otel/opentelemetry-collector:${OTELCOL_VERSION}" \
  --config=/etc/otelcol/config.yaml
# In un altro terminale:
python -m lab.otel_collector_example
```

Il comando esplicito invia soltanto due span sintetici a 127.0.0.1:4318/v1/traces e controlla la risposta dell'exporter. Il Collector stampa un riepilogo, non esporta a terzi. Il codice client è collaudato contro il ricevitore minimale, non contro Docker/Collector. Nessuna risorsa cloud viene creata.

## Fonti

- https://opentelemetry.io/docs/languages/python/exporters/
- https://pydantic.dev/docs/logfire/reference/testing/
- https://langfuse.com/docs/observability/sdk/overview
- https://langfuse.com/faq/all/self-hosting-langfuse
- https://docs.langchain.com/langsmith/home
