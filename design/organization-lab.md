# Agent Organization Lab · V2.7

[Apri il laboratorio](../docs/organization.html). È una simulazione originale, non un adapter per Raven o Paperclip. Non esegue software di terzi, non usa LLM, non pubblica contenuti, non ha costi reali e non è una soluzione di governance production-ready.

## Modelli organizzativi

- [Raven](https://raven.evermind.ai/): scomposizione di un obiettivo in grafo, assegnazione a specialisti, coordinamento concorrente o sequenziale, integrazione del risultato. Nel laboratorio la scelta dei ruoli e del DAG è predefinita, non auto-evolutiva.
- [Paperclip](https://docs.paperclip.ing/guides/welcome/key-concepts/): organizzazione, agenti, task, heartbeat, adapter, budget e approvazioni. Nel laboratorio non esistono adapter reali, processi persistenti o scheduler distribuito. Il consiglio umano opera solo nelle transizioni previste.

## Esercizi

1. Budget 11, scenario normale. Riproduci fino alla richiesta di approvazione: 10 crediti impegnati, 5 task conclusi. Approva e riprendi: 11 crediti, 6 task completati.
2. Budget 6. Avvia la missione: ricerca e struttura consumano il budget con il piano. I task successivi rimangono in attesa. Aggiungi 3 crediti due volte, soltanto quando il simulatore è bloccato. Completa con 11 su 12 crediti.
3. Rifiuta la consegna: stato terminale, nessuna attività di consegna, 10 crediti impegnati.
4. Scenario lettura non autorizzata: dopo la revisione, Writer tenta di leggere la nota riservata e riceve un diniego. Cambia la vista memoria da Consiglio a Writer per vedere la differenza. L'audit esportabile non contiene il valore della nota.

## Semantica

Un heartbeat virtuale termina prima i task in corso, poi pianifica quelli con tutte le dipendenze concluse. Task indipendenti possono partire allo stesso heartbeat. I crediti interi vengono impegnati atomicamente prima di ogni avvio; non sono prezzi di token o misure di consumo reale. L'approvazione precede la prenotazione del costo dell'ultimo task. Tutti gli aggiornamenti restituiscono uno stato nuovo; nessun processo remoto. L'export rappresenta eventi di dominio, non OTLP.

La visibilità delle memorie è un modello didattico: il valore completo è nel processo JS locale e chi usa gli strumenti di sviluppo può leggerlo. In produzione, autorizzazione, separazione tenant, autenticazione, audit immutabile e budget concorrente devono essere applicati lato server; mai affidarsi a un controllo UI. L'audit sintetico omette la nota riservata, non implementa una politica completa di redazione.

Il pulsante Riproduci avanza ogni 650 ms e si arresta ai gate. La vista del grafo e il task board condividono lo stesso stato. Con movimento ridotto l'animazione CSS è disabilitata. Tutte le risorse restano same-origin, i dati in RAM, l'export è un download locale.

## Riproduzione CLI

```sh
node lab/organization-demo.mjs
node --test tests/organization.test.mjs
```

Per le prove manuali, usare la pagina HTML servita localmente. Nessuna nuova dipendenza, né codice o asset Raven/Paperclip incorporati.
