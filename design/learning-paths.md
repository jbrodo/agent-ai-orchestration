# Learning Paths & Challenges

V2.15 conclude la roadmap didattica V2.8–V2.15. Cinque percorsi, tutte le 22 lezioni del catalogo collegate, 16 esercizi con domande a scelta singola e feedback, una sfida finale di progetto.

## Percorsi

| Percorso | Obiettivo | Attività |
| --- | --- | --- |
| Fondamenti | Tool, handoff, fan-out/join | 3 |
| Protocolli e framework | MCP, A2A e confronto SDK | 3 |
| Coordinamento e contesto | Loop, memoria, RAG, organizzazione | 4 |
| Affidabilità e osservabilità | Circuit breaker, tracing, regresso, costi | 4 |
| Governance e progettazione | Provenienza, gate e architettura | 2 + capstone |

I livelli sono indicativi e l'accesso è libero. Ogni quiz propone una prova concreta nel laboratorio collegato; le risorse aggiuntive sono per studio e approfondimento. Aprire in nuova scheda preserva il percorso corrente finché rimane aperto. Il punteggio è il numero di attività risolte all'ultimo tentativo più la sfida finale se superata; non misura competenza professionale e non è una certificazione. Non ci sono dati personali, account, classifiche, analytics, persistenza o LLM-as-judge.

## Sfida finale

Progettare un workflow di scrittura controllato nell'Architecture Builder. Esportare e incollare il JSON v1 qui. Il valutatore riusa parser e validatore del Builder; verifica almeno un tool write, assenza di percorsi user → write che aggirano tutti i guardrail e assenza di percorsi write → output che aggirano tutti i nodi osservabilità. Il Builder verifica l'approvazione umana. Criteri conservativi su DAG, non prove di sicurezza o di comportamento. Il preset di scrittura con approvazione è un esempio risolto: il docente può richiedere di modificarlo e motivare le dipendenze. Non vengono eseguiti tool reali.

## Uso in aula

1. Scegli un percorso; apri il replay nel laboratorio collegato.
2. Fai osservare i dati, poi fai rispondere alla domanda.
3. Discuti il feedback; il discente può correggere la risposta.
4. Per il capstone, aggiungi deliberatamente un arco di bypass e verifica il fallimento, poi correggilo.
5. Concludi con una discussione delle differenze tra simulazione, trace SDK locale e sistema reale.

## Limiti

Autovalutazione aperta, risposte visibili nel codice, nessuna prova anti-copia o verifica dell'identità. Il progresso si perde ricaricando. La verifica della sfida finale non certifica autorizzazioni, conformità, qualità o sicurezza. Le prove sono calibrate sui laboratori e sui loro parametri; non sono benchmark reali. Nessuna nuova dipendenza, servizio esterno o font.

`node --test tests/learning.test.mjs`
