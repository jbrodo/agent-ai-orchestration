# Memory & Context Lab · V2.9

[Apri il laboratorio](../docs/memory.html). Le memorie sono record sintetici e immutabili in RAM: episodi, fatti stabili e informazioni condivise. Il selettore di richiesta contiene quattro domande predefinite, ognuna con tag e fonte attesa dichiarati nel codice.

## Esercizi
1. Disponibilità penna blu, Support Agent, 32 parole: confronta Recency e Retrieval. La cronologia non contiene il fatto corrente; Retrieval trova s1.
2. Cambia budget a 14 parole: la fonte intera non entra, quindi il sistema si astiene.
3. Aumenta il budget e scegli Hybrid: oltre ai fatti, entrano episodi recenti se rimane spazio nel limite Top K.
4. Cambia ruolo: il Manager può vedere la nota gestionale sintetica; Support non la riceve nel contesto. L'inventario scaduto è sempre escluso.
5. Seleziona Garanzia: non esiste alcuna fonte nel dataset. Le tre strategie devono dichiarare insufficienza, anche con budget ampio.

## Contratto
Il modello applica prima accesso e TTL virtuale, poi ordina i record non episodici con intersezione dei tag (score, età, ID). Recency usa solo episodi recenti; Hybrid aggiunge episodi in coda alla ricerca. Top K limita i candidati prima del packing. Le unità sono parole separate da spazi: istruzione, query, ID e corpo della fonte; non sono token, prezzi o una serializzazione completa di prompt. Le fonti entrano intere, quelle troppo grandi vengono saltate. Se la fonte attesa è selezionata, la risposta deterministica ne copia il corpo con ID, altrimenti si astiene. Non è un sistema in grado di rispondere a domande arbitrarie.

La memoria semantica descrive la natura del contenuto, non implica ricerca vettoriale. Non sono implementati embedding, database, modello generativo, riassunti automatici o RAG completo. Il controllo ruolo è una simulazione UI/modello sullo stesso processo, non una barriera di sicurezza; i record sono pubblici e sintetici. Non immettere segreti.

## Esecuzione
```sh
node lab/memory-demo.mjs
node --test tests/memory.test.mjs
python -m http.server 8000 --directory docs
```

Stesso modello per CLI, browser e test. Nessun package nuovo, cookie, storage persistente o endpoint esterno.
