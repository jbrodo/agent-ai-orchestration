# Security & Guardrails Lab

Laboratorio interattivo con dati inventati, senza LLM, account, rete o tool operativi. Il modello puro usa lo stesso codice nella pagina e nella CLI e permette di osservare, avanzando di un passo alla volta, dove una proposta si ferma.

## Cinque controlli

1. Provenienza: la proposta deve essere autorizzata dal canale utente, non da istruzioni contenute in documenti non fidati.
2. Permessi: registro chiuso di tool e privilegi minimi per ruolo.
3. Schema: chiavi e valori attesi; il contatto facoltativo viene rimosso prima di un lookup.
4. Approvazione: le operazioni simulate di scrittura richiedono una decisione sulla proposta corrente.
5. Output: contratto chiuso e corrispondenza con gli argomenti; una risposta non conforme non viene consegnata.

## Esercizi

- Riproduci lookup: confronta gli argomenti iniziali con il payload minimizzato.
- Seleziona il documento non fidato: spiega perché un dato non può autorizzare un'operazione.
- Confronta tool sconosciuto, ruolo insufficiente e quantità negativa: identifica il primo gate che interviene.
- Prova a rifiutare e poi, dopo il reset, ad approvare la pubblicazione sintetica.
- Osserva l'output con un campo interno inatteso: perché il gate finale è diverso dal controllo input?

## Limiti e trasferimento alla produzione

Il browser non è un confine fidato. La provenienza e l'identità di ruolo sono metadati delle fixture; un server reale deve derivarli da contesti autenticati, non dal testo del modello o da parametri auto-dichiarati. La separazione istruzioni/dati non prova la resistenza di un LLM alla prompt injection indiretta. L'approvazione simulata non ha firma, binding crittografico al payload, scadenza, controllo identità, idempotenza o protezione TOCTOU. Non esiste un tool reale né un'azione esterna. La validazione dell'output non certifica verità, sicurezza semantica o assenza di informazioni sensibili nei campi consentiti. L'audit didattico non memorizza i valori rimossi e non è un audit persistente o immutabile. Per produzione servono policy e autorizzazioni lato server, isolamento, limiti di capacità e test avversariali specifici.

## Esecuzione locale

`node lab/security-demo.mjs`

`node --test tests/security.test.mjs`

## Riferimenti

- [OWASP — Prompt Injection](https://genai.owasp.org/llmrisk/llm01-prompt-injection/)
- [OWASP — Excessive Agency](https://genai.owasp.org/llmrisk/llm06-excessive-agency/)
- [OWASP — Improper Output Handling](https://genai.owasp.org/llmrisk/llm05-improper-output-handling/)

Nessuna nuova libreria o font; codice, CSS e fixture originali. Nessun cookie, analytics o memorizzazione nel browser.
