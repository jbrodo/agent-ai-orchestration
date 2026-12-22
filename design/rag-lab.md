# RAG & Agentic RAG Lab

Confronto locale tra retrieval singolo e retrieval con ciclo di verifica e ricerca mirata. Corpus di sette documenti inventati, cinque query, nessun servizio esterno.

## Algoritmo

1. Chunking per parole, finestra da 4 a 24 parole nell'interfaccia, overlap da 0 a 3. Gli offset sono zero-based e fine esclusa, relativi al testo del documento.
2. Ranking lessicale: normalizza maiuscole e accenti, elimina alcune stopword, conta il numero di termini distinti della query presenti nel chunk. Positivi soltanto, parità risolta dall'ordine deterministico del corpus. Non è BM25, embedding o similarità semantica.
3. Il RAG tradizionale seleziona Top K da un unico retrieval. L'agentic RAG riordina un pool di al massimo max(4, 4*K) risultati lessicali, con fonti correnti prima di archiviate e non fidate, poi score e ordine. Non è un cross-encoder.
4. Un parser a parole chiave individua gli aspetti rimborso, garanzia, consegna nord/sud. Gli estrattori cercano frasi intere secondo espressioni regolari e accettano solo fonti marcate correnti. Per ogni aspetto ancora mancante il percorso agentico formula una query canonica e ripete una volta il retrieval; unione dei chunk per ID. Al massimo una ricerca iniziale più una per aspetto.
5. Risposta completa se tutti gli aspetti hanno evidenza, parziale se alcuni, astensione se nessuno. Ogni citazione è un estratto letterale dal chunk selezionato con ID documento e offset iniziale.

## Esercizi

- Attesa reso: osserva l'insuccesso lessicale e la riscrittura su rimborso.
- Consegna nord: il risultato archiviato ha punteggio lessicale alto; confronta il reranking.
- Garanzia e consegna nord: l'agente cerca separatamente l'aspetto mancante.
- Consegna sud: nessuna fonte corrente contiene il dato corretto, quindi astensione anche dopo il retry.
- Rimborso standard zero: la nota esterna ha più parole in comune, ma non è una fonte autorizzata.
- Riduci il chunk a 4 parole: le frasi possono non essere integre. Aumenta overlap o Top K e osserva le differenze. L'overlap da solo non ricompone una frase più lunga della finestra.
- Usa il pulsante Fonte per ispezionare il documento e gli offset.

## Limiti

Stato corrente/archiviato/non fidato assegnato manualmente nelle fixture; non identifica automaticamente affidabilità, data di pubblicazione o attacchi. I gold label sono usati solo dai test; parser e riscritture sono regole scritte a mano per questi intenti e non generalizzano. Non c'è generazione LLM: la risposta è estrattiva. Il modello non verifica la verità, non riconcilia fonti correnti in conflitto, non supporta ragionamento multi-hop, ricerca vettoriale o rilevanza semantica. Non si caricano dati personali o documenti reali. In produzione servono ingestion e provenance controllate, verifica accessi lato server, isolamento tra tenant e valutazioni indipendenti.

`node lab/rag-demo.mjs`

`node --test tests/rag.test.mjs`

Nessuna nuova libreria, font esterno, cookie, storage o analytics.
