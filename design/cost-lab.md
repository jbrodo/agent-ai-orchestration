# Cost & Performance Lab

Esempio deterministico di critical path, conteggio token, cache e budget. Non usa provider commerciali e non attribuisce a nessun modello prezzi o misure. I crediti sono una valuta inventata, non euro o dollari.

## Workflow e carico

Otto richieste, con prodotti P01, P02, P01, P01, P02, P03, P02, P03. Ogni richiesta completa ha quattro step: routing (300 input, 60 output), stock (500, 90), consegna (500, 110), sintesi (700, 180). Totale senza cache: 2000 input e 440 output. Le richieste arrivano una alla volta senza attesa aggiuntiva. Il modello parallelo sovrappone i due worker, non richieste distinte. La cache è privata della simulazione e per prodotto, con dati immutabili ed hit perfetti, nessuna scadenza. Riuso solo dei due worker; routing e sintesi sono sempre eseguiti. La cache parte vuota per ciascun confronto.

## Calcoli

- 1 credito = 1.000.000 microcrediti. Costo dello step in microcrediti = input × tariffa input + output × tariffa output, dove la tariffa è in crediti per milione di token; nessun costo per hit cache. Default 2 e 8.
- Durata di uno step = 100 ms fissi + ceil(output / token al secondo × 1000) + eventuale latenza tool. La durata del hit cache è 25 ms. Non è modellato il tempo di elaborazione dell'input né il costo del lookup.
- Sequenziale: somma; parallelo: routing + max(stock, consegna) + sintesi.
- Ammissione atomica: se il costo stimato esatto del lavoro eccede il budget residuo, non avviare alcuno step. Il budget vale per l'intero carico; una richiesta successiva più economica può ancora entrare. La cache viene aggiornata soltanto su completamento.
- Tempo totale: somma delle durate virtuali dei completati. Media: stessa somma divisa per il numero dei completati, o non disponibile se zero. Il rifiuto di budget si assume istantaneo.

Default: 0,040000 crediti, 700 ms tool, 100 token/s. I due workflow senza cache completano 5/8; il parallelo riduce il tempo totale da 31 a 22,5 s senza ridurre il costo. Con cache: 7/8, 24 s, 0,038240 crediti. Il tempo totale è più alto del semplice parallelo perché completa più richieste; la media scende.

## Esercizi

1. Porta il budget a 0,100000: confronta le tre strategie con tutte le richieste ammesse.
2. Cambia la latenza del tool: trova il critical path nella timeline.
3. Disattiva la cache: il terzo scenario coincide col parallelo.
4. Metti il budget a zero: con tariffe positive nessuna richiesta parte.
5. Metti entrambe le tariffe a zero: spiega perché il gate permette tutte le richieste.

## Limiti

Token, durate e tariffe sono assunti, non misurati. Nessun costo di rete, orchestratore, cache, storage, hardware, fee o retry; nessun limite di concorrenza provider, throughput multiutente, percentile, accuratezza o qualità misurata. Si assume un contratto di risultato identico, che non è valutato. In produzione, la stima del costo è incerta, va prenotato un margine realistico ed eventualmente riconciliato dopo l'esecuzione; cache con scadenza, invalidazione, segregazione utente/tenant e versionamento. Nessuna garanzia di risparmio reale.

`node lab/cost-demo.mjs`

`node --test tests/cost.test.mjs`

Nessuna nuova libreria, font, cookie, storage o servizio esterno.
