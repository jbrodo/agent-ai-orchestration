# Audit navigazione e privacy — 22 dicembre 2026

## Ambito
Le 16 pagine HTML pubblicate da `docs/`. Il portale è statico, non commerciale e senza account. I laboratori Python eseguiti separatamente (in particolare SDK opzionali, eventuali exporter di telemetria e provider LLM) non rientrano nella dichiarazione sul sito web: chi li esegue deve verificare configurazione, destinazioni e dati.

## Navigazione
- Stessa navigazione principale ovunque: Lezioni, Percorsi, Viaggio guidato, Laboratori, Osservabilità e valutazione, Builder, GitHub.
- Menu raggruppati con elementi HTML nativi `details/summary` e nome comune (apertura esclusiva nei browser compatibili); nessuno script per la navigazione.
- Tutte le pagine didattiche raggiungibili da ogni pagina; collegamenti legali permanenti nel footer, indicatore della pagina corrente, skip link e focus visibile.
- Layout adattivo senza risorse remote. `tests/test_navigation.py` verifica l'insieme dei link, l'ordine del menu, la pagina corrente, i file e i frammenti locali statici.

## Inventario tecnico
- Nessuna integrazione di consenso, analytics, pixel, pubblicità, account, cookie o API di persistenza nel codice pubblicato. I test verificano script (inclusi bundle), stili e risorse HTML; non costituiscono una prova assoluta di assenza di tracking.
- Il portale carica asset e fixture dalla stessa origine; i link esterni sono attivati dall'utente. CSP meta con risorse limitate alla stessa origine, niente form remoti e Referrer-Policy no-referrer.
- Trace, configurazioni e risposte sono elaborate in memoria; file esportati su scelta esplicita. Evitare dati personali, credenziali e segreti. Cache, cronologia e recupero dei moduli dipendono dal browser.
- GitHub Pages dichiara di registrare gli IP per sicurezza. Il progetto non accede a tali log. Le regole di GitHub si applicano ai trattamenti del fornitore; non si presume l'assenza di log o cookie della piattaforma.

## Valutazione e azioni residue
L'assenza di tracciamento soggetto a consenso rende superfluo un banner di consenso per le funzionalità documentate. L'informativa rimane necessaria per i trattamenti di dati personali applicabili; l'assenza di finalità lucrative non esenta dal GDPR.
Da completare a cura del titolare, prima di qualificare il sito come pienamente conforme:
1. Confermare e pubblicare identità e recapito privato per i diritti (non usare GitHub Issues per richieste personali).
2. Documentare la base giuridica, l'eventuale bilanciamento del legittimo interesse e l'assetto dei ruoli con GitHub Pages; verificare destinatari, tempi/criteri di conservazione, trasferimenti e garanzie applicabili, ed eventuale necessità di accordi ex art. 28.
3. Definire una procedura per richieste degli interessati, sicurezza e incidenti, valutando gli ulteriori adempimenti in base ai trattamenti effettivi. Verificare HTTPS nelle impostazioni Pages.
4. Ripetere il controllo di rete e storage nel browser di produzione ad ogni modifica delle dipendenze; riesaminare l'informativa prima di introdurre servizi esterni, tracking o LLM.
5. Se vengono introdotti strumenti non tecnici soggetti a consenso, disattivarli per impostazione predefinita e implementare una scelta libera, granulare e revocabile prima del loro caricamento.

## Fonti primarie
- [GDPR, artt. 5, 6, 12–13, 15–22, 25, 28, 32, 44–49](https://eur-lex.europa.eu/eli/reg/2016/679/oj?locale=it).
- [Garante, FAQ cookie e Linee guida del 10 giugno 2021](https://www.garanteprivacy.it/faq/cookie).
- [GitHub Pages, Data collection](https://docs.github.com/en/pages/getting-started-with-github-pages/what-is-github-pages).
- [GitHub General Privacy Statement](https://docs.github.com/en/site-policy/privacy-policies/github-general-privacy-statement).

Questo documento è un audit tecnico e una checklist, non un'attestazione di conformità giuridica.
