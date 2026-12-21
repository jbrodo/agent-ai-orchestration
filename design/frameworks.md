# Laboratorio comparativo: tool calling e controllo del flusso

## Contratto comune
Input: product_id (ABC o XYZ), risultato sintetico rispettivamente 42 o 7. Le chiamate hanno un solo effetto di lettura locale. Il runner registra un callback reale, verifica un'unica invocazione con l'argomento atteso e confronta l'output con l'inventario noto. Tempi di animazione virtuali: non confrontare performance o token sulla base di questi replay.

| Implementazione | Meccanismo | Stato |
|---|---|---|
| Pydantic AI | FunctionModel + Agent.tool_plain | adapter predisposto, test SDK non eseguito |
| Strands | custom Model streaming + tool | adapter predisposto, test SDK non eseguito |
| LangChain | FakeMessagesListChatModel + create_agent | adapter predisposto, test SDK non eseguito |
| LangGraph | StateGraph con nodo deterministico | adapter predisposto, test SDK non eseguito |
| MCP | FastMCP + ClientSession stdio | verificato con SDK 1.29.0 |

I primi tre agent loop usano risposte mock, non ragionamento AI reale. LangGraph dimostra un nodo applicativo esplicito, non tool calling deciso da un modello. MCP è invece un protocollo reale e il relativo esempio interroga un processo locale. Le trace sintetiche del portale rimangono separate dalle trace normalizzate dei runtime.

## Esecuzione
Usare un ambiente virtuale isolato Python 3.10+; per SDK futuri verificare i requisiti Python. L'installazione richiede PyPI, il laboratorio non richiede API key. Il file requirements-lab.txt contiene intervalli proposti, non un lockfile validato. Prima di distribuire dipendenze di terzi verificare versione, licenza, avvisi e dipendenze transitive; non vengono vendorizzati questi SDK nel portale.

```bash
python -m pip install -r requirements-lab.txt
python -m lab.compare --framework all
python -m lab.compare --framework langgraph --product XYZ
python -m lab.mcp_client --product ABC
```

Importare i JSON da build/ nel viewer. Se un SDK manca o fallisce il runner restituisce un exit code non zero e pubblica esclusivamente le trace riuscite in locale; le altre non vengono simulate in silenzio. Rimuovere eventuali output precedenti prima di un nuovo confronto, perché un'esecuzione senza risultati non sovrascrive i file.

La CLI disattiva tracing OpenTelemetry e LangSmith tramite variabili d'ambiente prima di importare gli SDK. Non fornisce credenziali, provider remoti, database o servizi esterni.

## Esercizi
1. Eseguire il caso XYZ e controllare il valore 7.
2. Cambiare l'argomento generato dal modello di test: il contratto deve fallire.
3. Eliminare la chiamata al tool dal modello: un output corretto non è sufficiente; deve fallire la verifica del callback.
4. Mettere a confronto la trace della simulazione MCP e quella reale: identificare le primitive e l'inizializzazione.
5. Introdurre un prodotto inesistente con gestione esplicita dell'errore; non trasformare l'errore in stock zero.

## Fonti tecniche
- https://pydantic.dev/docs/ai/guides/testing/
- https://strandsagents.com/docs/user-guide/sdk/model-providers/custom_model_provider/
- https://docs.langchain.com/oss/python/langchain/overview
- https://docs.langchain.com/oss/python/langgraph/overview
- https://github.com/modelcontextprotocol/python-sdk
