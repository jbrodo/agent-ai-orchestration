# Test del laboratorio

## Automatizzati (senza API o account)
```bash
python -m lab.generate
python -m unittest discover -s tests -v
node --test tests/replay.test.mjs
node --check docs/app.js
```
Le suite verificano fixture, comportamento dei pattern, intervalli temporali, concorrenza, fallback, assenza di risorse remote dichiarate e configurazione del viewer. Non sono un test end-to-end del browser o un audit GDPR.

## Collaudo manuale in browser
1. Avvia `python -m http.server 8000 --directory docs`; apri http://localhost:8000 (0.0.0.0 è l'indirizzo di bind del server).
2. Seleziona Tool Calling e premi Riproduci: al termine compare stock 42 e 4/4 messaggi. Pausa e ripresa non devono cambiare il pattern.
3. Parallel: avanza al tempo 600 ms, due messaggi sono attivi insieme; il risultato compare dopo il join.
4. Retry/Fallback: durante il replay i due errori appaiono in rosso; alla fine risultano 2 errori, fallback cache e fresh=false.
5. Handoff: la risposta finale parte da Billing; Agents as Tools: dal Supervisor.
6. Cambia pattern durante il replay, reset, velocità e scrub: nessun evento del pattern precedente deve rimanere attivo.
7. Attiva la preferenza di movimento ridotto: Riproduci diventa Passo successivo.
8. Verifica con tastiera, schermo stretto, console e pannello Network. Nessun errore JS; tutte le risorse del viewer devono provenire dalla stessa origine. In Application/Storage, nessun cookie o dato persistente creato dal viewer. I log del server sono un aspetto separato.
9. Controlla link Privacy e Licenze. Nell'informativa vanno indicati titolare e contatto. Se una modifica introduce cookie, storage o richieste esterne, aggiorna prima l'informativa e valuta il banner di consenso.

## Integrazioni opzionali

- La suite Python esegue un vero client/server MCP stdio quando il relativo SDK è installato. I test degli adapter sono saltati se i rispettivi framework non sono installati.
- In browser, seleziona MCP locale · SDK e verifica l'etichetta, le operazioni tools/list, resources/read, prompts/get, tools/call e il risultato 42.
- Importa una trace JSON da build/ (nessun upload), verifica che appaia nel catalogo; importa un JSON malformato o una trace con nodo inesistente e verifica il messaggio di errore.

## A2A e waterfall

- Seleziona A2A locale · HTTP: verifica Agent Card, invio Message, recupero Task, Artifact. Controlla waterfall: servizi supervisor/inventory-agent, trace ID comune, parent server corrispondente al client. I tempi misurati devono essere distinti dai tempi virtuali.
- Il test Python esegue HTTP loopback, verifica errori JSON-RPC e correlazione reale; il test SDK OpenTelemetry è facoltativo.
