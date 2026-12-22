# Architecture Builder

Editor di DAG di dipendenze in memoria. Scegli un preset o un grafo vuoto; aggiungi, rinomina e rimuovi i nodi, collega le coppie con i selettori. Il layout SVG si aggiorna automaticamente, i nodi sono selezionabili anche da tastiera; non è un editor drag-and-drop. Se un nodo è rimosso, gli archi incidenti sono rimossi insieme.

## Contratto locale JSON v1

```json
{"version":1,"nodes":[{"id":"n1","type":"user","label":"Richiesta"},{"id":"n2","type":"agent","label":"Agente"},{"id":"n3","type":"output","label":"Risposta"}],"edges":[{"from":"n1","to":"n2"},{"from":"n2","to":"n3"}]}
```

Tipi: user, agent, tool, mcp, memory, guard, approval, output, telemetry. Il tool ha inoltre effect: read oppure write. Nomi max 48 caratteri, ID n + intero positivo fino a sei cifre. Max 20 nodi, 45 archi e 50.000 caratteri JSON. Schema chiuso, nessun codice eseguibile o parametro segreto. L'import consente grafi strutturalmente non validi per facilitarne la correzione, ma rigetta input malformati e conserva il grafo precedente in caso di errore.

## Regole di validazione

Un solo user sorgente, un solo output terminale, almeno un agent. Tutti i nodi devono appartenere a un percorso user → output, niente cicli. Il nodo MCP è un'astrazione con predecessori tutti agent e successori tutti tool, non una descrizione completa del protocollo MCP. Ogni percorso da user a un tool write deve attraversare almeno un approval: controllo conservativo di dominanza collettiva, non prova di autorizzazione. Guardrail e telemetria mancanti sono avvisi, non errori.

## Esecuzione virtuale

Topological sort a livelli: tutti i predecessori del livello devono essere completati. Ogni passo completa un livello intero; se contiene uno o più gate approval, l'utente deve approvare l'intero livello, oppure rifiutarlo e interrompere. Nessuna azione è eseguita davvero. La modifica del grafo invalida e reinizializza il replay. Non sono simulati tempi reali, branching condizionale, errori dei tool o cicli.

## Esercizi

- Fan-out/join: osserva i due worker nello stesso livello e il join nel successivo.
- MCP: aggiungi un arco user → server MCP e osserva l'errore.
- RAG: elimina il nodo verifica fonti (ricollega la sintesi alla risposta): nota l'avviso guardrail.
- Scrittura con approvazione: esegui, rifiuta, riparti e approva; aggiungi un arco dalla proposta direttamente alla scrittura per osservare il blocco.
- Aggiungi un arco di ritorno dal Join al Supervisor per rilevare un ciclo. Esporta JSON, importa di nuovo, correggi l'arco.

## Limiti

Questo è un editor di dipendenze DAG, non un runtime agentico, non un framework, né un validatore di protocollo, schema di payload, privacy, autorizzazioni o sicurezza di produzione. Non esegue agenti, LLM, server MCP, memory store, guardrail reali, telemetria o tool. Nessun servizio esterno, cookie, storage, font o dipendenza aggiuntiva. Il download è locale, esplicito, non invia il grafo.

`node lab/builder-demo.mjs`

`node --test tests/builder.test.mjs`
