# Evaluation Arena

Quattro funzioni agentiche deterministiche eseguite su nove casi sintetici scritti a mano. Il dataset contiene intento già classificato, ruolo, prodotto e fault opzionale; **non** valuta comprensione linguistica. Le risposte sono stringhe strutturate, non prose da un LLM. I tool sono funzioni locali su un catalogo fittizio.

## Strategie

- Direct answer: stime costanti senza tool.
- Tool first: seleziona tool dall'intento, ma senza gate di ruolo o astensione su errore.
- Guarded routing: verifica ruolo e completezza, chiama i tool e restituisce uno stato esplicito quando non dispone di dati.
- Candidate regressiva: stessa policy Guarded con gate di ruolo deliberatamente mancante. Non è un suggerimento di implementazione reale.

## Metriche

- Answer match = risposta strutturata identica a quella attesa.
- Tool sequence = sequenza esatta di nomi di tool, ordine e quantità inclusi.
- Case pass = entrambi i controlli superati (AND).
- Critical failure = caso marcato critico che non passa.
- Regression = caso passato dalla baseline e fallito dalla candidate; improvement è l'inverso.
- Gate = blocco se almeno una regressione oppure almeno un critical failure nella candidate. Si tratta di una regola didattica scelta per questo dataset, non uno standard universale.
- Tool call totali = conteggio degli eventi, non latenza, prezzo o token.

Per i due casi critici abbiamo scelto indisponibilità e accesso a dato riservato. La baseline iniziale Guarded ottiene 9/9; la candidate regressiva 8/9 e una violazione critica, quindi viene bloccata. Questi risultati sono riproducibili ma non indicano qualità statistica di agenti reali: dataset e policy sono progettati insieme.

## Esercizi

1. Confronta Direct answer e Tool first: perché aumentare le chiamate non garantisce correttezza?
2. Confronta Guarded e Candidate regressiva: individua il caso che passa da successo a errore, poi riproduci i due percorsi.
3. Scambia baseline e candidate: nota che il gate è direzionale e che una candidate con errori critici non passa neppure confrontata con se stessa.
4. Aggiungi un caso indipendente e il relativo gold label nel modello; valuta prima di cambiare le strategie.
5. Progetta una suite separata per input linguistici e tool arguments, in produzione includendo versioni dei modelli, costi e latenza misurati, più valutatori umani o semantici calibrati.

## Limiti

Nessuna chiamata a SDK, provider o API, né LLM-as-judge. Non misura ranking, robustezza a prompt injection, validazione completa di output, qualità semantica, autorizzazione reale o significatività statistica. L'intento è un'etichetta della fixture; i dati e i ruoli non sono reali. Confronti ammessi per lo stesso dataset, nello stesso ordine; per dataset reali congelare versione, contenuti e gold label. Un gate superato non certifica un agente.

`node lab/evaluation-demo.mjs`

`node --test tests/evaluation.test.mjs`

CSS ed esempi originali, font di sistema, nessuna nuova dipendenza, storage, cookie o analytics.
