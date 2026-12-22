# Visual Academy V2

Primo incremento: conservare il runner Python, le fixture, il replay e il deploy statico. Realizzare un design system originale a contrasto elevato, catalogo responsive e una lezione completa sul fan-out/fan-in. Il join dipende dagli eventi di risposta dei due rami; nessuna animazione inventa la durata delle operazioni.

## Stack candidato

- Anime.js (MIT): motore di replay già incluso.
- Motion (MIT): eventuali transizioni UI in React; non duplicare il clock del replay.
- Lenis (MIT): scrollytelling opzionale, non nel playground e disattivato con movimento ridotto.
- Kokonut UI e Bklit UI: selezionare solo componenti MIT e verificare le dipendenze; Studio/Pro sono esclusi.
- GSAP, React Bits e 21st.dev: riferimento estetico, non introdotti in questo incremento; verificare licenze e condizioni per la redistribuzione.
- React/Vite/TypeScript: migrazione incrementale futura, output statico compatibile con Pages e base path del repository.

Non incorporare CDN, immagini, font remoti o servizi di telemetria di terzi. Importazione JSON in memoria e navigazione senza account. Le metriche sintetiche sono identificate come tali; le durate misurate sono separate dal tempo virtuale. L'informativa e la licenza generale necessitano ancora di approvazione.

## Verifica
- `python -m unittest discover -s tests -v`
- `node --test tests/*.test.mjs`
- Test manuale: scegliere ognuno dei dieci pattern; play, pause, step, seek, reset, velocità e import. Sul parallelo verificare che lo stock termini prima della consegna e che il join non si sblocchi prima di entrambe le risposte. Verificare mobile e movimento ridotto, e l'apertura dei link alle pagine secondarie.

## Incremento V2.1

Isola React/Motion per il Message Inspector: il runtime React gestisce soltanto selezione, payload e transizioni UI; Anime.js possiede ancora il clock. Lo snapshot viene aggiornato ai confini degli eventi, non a ogni frame. Guida e quiz per ciascuna trace inclusa, senza persistenza delle risposte. Pagine Framework e Osservabilità allineate al tema. Bundle e licenze locali, build riproducibile con npm ci e npm run build nella directory frontend. Le librerie UI esterne candidate non sono ancora integrate.

## Incremento V2.2

Trace Explorer come seconda isola React. BarSparkline di Bklit UI dal registry MIT, modifiche e attribuzioni conservate; waterfall originale accessibile tramite pulsanti di span. I filtri agiscono sulla vista, non sulla trace né sul clock Anime.js. Le barre rappresentano le durate degli span registrati (non serie temporali di campionamento, non benchmark). Il confronto con il replay virtuale è didattico, non una misura dell'accelerazione. Importazione JSON v1 solo in memoria; nessun invio al collector o a servizi esterni. OTLP grezzo, dashboard di backend e altre librerie UI restano fuori da questo incremento.

## Incremento V2.3

Viaggio guidato a scorrimento naturale: Tool Calling, Agents as Tools, Handoff, Parallel, MCP locale, A2A locale. Le scene hanno controlli indipendenti e il medesimo modello di trace del playground; i confini sono calcolati dai tempi, inclusi avvii simultanei e risposte concorrenti. Nessuna seconda animazione temporizzata o scroll hijacking. L’indice riutilizza solo markTicks del componente MIT Scroll Index di Kokonut UI, senza React/Tailwind aggiuntivi; il resto è originale. React Bits (MIT + Commons Clause) resta riferimento estetico, non sorgente redistribuito.

## Incremento V2.4

Resilience Lab: modello deterministico separato dalla vista. Arrivi fissi, servizio sequenziale, fault in base all’istante di avvio della chiamata, timeout inclusivo sulla latenza, circuit breaker a errori consecutivi con una singola prova dopo cooldown, cache sempre disponibile e dichiarata non fresca. Il backoff non viene eseguito se il circuito è già aperto; ogni retry successivo passa dal gate. Non è un benchmark, né un’implementazione concorrente production-ready; nessun jitter o side effect reale. Il replay Anime.js usa gli eventi del modello e l’export v1 non dichiara telemetria misurata. La comparazione usa la medesima sequenza di arrivi, ma le diverse policy possono modificare la coda e gli istanti di chiamata.

## Incremento V2.5

Framework Arena sostituisce la pagina comparativa statica con quattro replay normalizzati sincronizzati, prodotto selezionabile, ispezione payload e codice originale, export delle quattro trace del prodotto. Fixture generata da otto esecuzioni SDK locali verificate; versione e origine sono esplicite. Unico clock Anime.js, nessun framework Python nel browser; il replay non è esecuzione del codice né confronto di performance.

## Incremento V2.6

Observability Arena: selezione scenario successo/errore, quattro schede SDK, waterfall selezionabile e dettaglio ID/timestamp; le durate sono misurate dagli SDK ma non confrontabili come benchmark. Import OTLP JSON ristretto a una trace completa (max 100 span, 1 MB) con ID esadecimali; nessun upload e attributi scartati. Export OTLP ridotto dalla fixture solo per SDK con ID OTLP; niente conversione inventata degli UUID LangSmith. Tutti gli SDK hanno sink locali verificati; configurazione Collector distinta dal ricevitore di test.

## Incremento V2.7

Agent Organization Lab: grafico DAG originale, task board, heartbeat, crediti virtuali prenotati prima dell'esecuzione, gate umano e vista memoria per ruolo. L'audit è un export di eventi di dominio, non una trace OTLP. Il modello JS puro è riutilizzato da CLI, test e UI. Animazione CSS disattivata con prefers-reduced-motion. Simulazione in RAM, non replica Raven/Paperclip né controllo accessi reale.

## Incremento V2.8

Catalogo esteso da 10 a 22 lezioni con ricerca testuale, categorie e conteggio filtrato. Dodici esempi Python deterministici generano le tracce; il replay Anime.js e l'inspector condivisi non cambiano formato. Quiz originali, feedback, test di comportamento e documentazione dei limiti. Nessuna nuova libreria.

## Incremento V2.9

Memory & Context Lab: confronto simultaneo delle tre strategie, inspector dei record con score, scadenze e accesso simulato, composizione del contesto con budget di parole e risposta ancorata a fonte o astensione. Nessuna chiamata a LLM, embedding, storage o servizio esterno. Animazione CSS riducibile, niente nuova dipendenza.

## Incremento V2.10

Security & Guardrails Lab: pipeline originale con cinque controlli, scenario sintetico selezionabile, avanzamento manuale o automatico, approvazione/rifiuto e audit visibile. L'output non compare prima del suo gate; la proposta resta distinta dal payload minimizzato. Il modello JS puro è riutilizzato da CLI e test; nessuna azione reale, autenticazione, LLM o prova di sicurezza. CSS con supporto movimento ridotto; nessuna nuova dipendenza o storage.

## Incremento V2.11

Evaluation Arena: confronto baseline/candidate sul medesimo dataset, indicatori con numeratore e denominatore, matrice case-level selezionabile, eventi reali delle funzioni sintetiche e gate regressioni/criticità. Modello puro condiviso da pagina, CLI e test; animazioni CSS riducibili. Non è un benchmark LLM, non usa servizi ospitati o persistenza.

## Incremento V2.12

Cost & Performance Lab: tre architetture, stesso carico deterministico, token e prezzi sintetici modificabili, gate di ammissione per richiesta e cache worker. Gantt SVG originale ad asse comune, controlli manuali/automatici, matrice selezionabile e contatori. Nessuna misura di qualità o benchmark; media solo per completati e completamento esplicito. Modello puro, CLI e test; nessuna dipendenza aggiuntiva e nessuna persistenza.

## Incremento V2.13

RAG & Agentic RAG Lab: chunk inspector con offset, confronto tra retrieval singolo e ciclo limitato, pool di ranking e selezione Top K, citazioni letterali selezionabili e verifica fonte corrente. Controlli chunking/overlap/Top K, replay manuale o automatico, CSS con movimento ridotto. Corpus, algoritmo e test locali, nessun embedding, LLM o persistenza.

## Incremento V2.14

Architecture Builder: grafo SVG con layout a livelli, nodi selezionabili, editor e collegamenti tramite controlli, quattro preset, schema JSON v1 chiuso con import/export locale. Validazione DAG e gate per scritture, replay a fasi con pausa umana. Modello puro condiviso da pagina, CLI e test; nessuna libreria aggiuntiva o persistenza, nessuna esecuzione reale.

## Incremento V2.15

Learning Paths & Challenges: cinque percorsi con tutte le 22 lezioni del catalogo e i laboratori tematici; sedici compiti di osservazione con verifica a scelta singola e feedback, progressi session-only e capstone con rubric strutturale sul JSON v1 del Builder. Le risorse si aprono in nuove schede; nessuna persistenza, certificazione, servizio o dipendenza aggiuntiva. Roadmap didattica V2.8–V2.15 completata.
