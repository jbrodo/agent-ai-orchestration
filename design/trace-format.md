# Replay trace v1

Formato applicativo didattico, non un wire format ufficiale MCP, A2A o OpenTelemetry. Ogni fixture è un oggetto con schema_version=1, mode ("synthetic", "local-mcp", "local-a2a", "framework-mock"), id, title, description, takeaway, nodes, events, duration_ms e result.

nodes: id univoco, label, role (human/agent/tool), x, y nel viewBox 700×340.
events: id univoco per trace, source/target (id dei nodi), kind, payload JSON, status (ok/error), start_ms/end_ms interi. Entrambi gli estremi sono tempo virtuale in ms dal principio della trace. Intervalli sovrapposti rappresentano attività concorrenti. Ordinamento stabile per start_ms. Gli eventi sono attivi nell'intervallo [start_ms,end_ms). duration_ms è l'ultimo end_ms.
result: JSON reso visibile soltanto alla fine.

Evoluzione futura: trace_id e span_id, parent_span_id e links, status/error, event_id, outcome, protocol, metadati di modello e usage. Adapter OTLP → formato replay con rimozione dei dati sensibili. Non esportare contenuti reali nel repository pubblico.

## Provenienza e import

`mode` indica simulazione pura, SDK MCP locale realmente eseguito, subset A2A HTTP locale o runtime framework con mock. Le trace SDK contengono `provenance` con versione, tipo di cattura e timing virtuale. L'import utente valida nodi, riferimenti, intervalli, limiti (1 MB, 10 trace, massimo 20 nodi e 200 eventi per trace) e ID distinti. I file sono letti in memoria tramite File API, nessun upload e nessuna persistenza. La provenienza dichiarata da una trace importata non è autenticata. Le etichette importate sono presentate come tali.

Il campo opzionale `telemetry` contiene timing=measured, duration_ms e spans: id (hex 16), trace_id (hex 32), parent_id (id o null), service, name, status (ok/error), start_ms/end_ms misurati rispetto all'origine della trace. Non rappresenta il tempo virtuale del replay. Il viewer valida riferimenti parent, cicli, durata, limite di 100 span e mostra un waterfall dalla telemetria, non dai messaggi.
