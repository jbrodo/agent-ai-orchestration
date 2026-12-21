# Replay trace v1

Formato applicativo didattico, non un wire format ufficiale MCP, A2A o OpenTelemetry. Ogni fixture è un oggetto con schema_version=1, mode="synthetic", id, title, description, takeaway, nodes, events, duration_ms e result.

nodes: id univoco, label, role (human/agent/tool), x, y nel viewBox 700×340.
events: id univoco per trace, source/target (id dei nodi), kind, payload JSON, status (ok/error), start_ms/end_ms interi. Entrambi gli estremi sono tempo virtuale in ms dal principio della trace. Intervalli sovrapposti rappresentano attività concorrenti. Ordinamento stabile per start_ms. Gli eventi sono attivi nell'intervallo [start_ms,end_ms). duration_ms è l'ultimo end_ms.
result: JSON reso visibile soltanto alla fine.

Evoluzione futura: trace_id e span_id, parent_span_id e links, status/error, event_id, outcome, protocol, metadati di modello e usage. Adapter OTLP → formato replay con rimozione dei dati sensibili. Non esportare contenuti reali nel repository pubblico.
