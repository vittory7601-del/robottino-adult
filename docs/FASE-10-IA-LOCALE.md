# Fase 10 — IA locale opzionale con Termux e llama-server

## Scopo

Robottino Adult può usare, solo se Betty la accende esplicitamente, un modello
GGUF eseguito sullo stesso telefono da `llama-server` in Termux. Maid e
ChatterUI restano app di chat/client: non espongono un server a cui Robottino
possa collegarsi. La prova sul telefono ha confermato che Maid riesce a far
funzionare Qwen2.5 0.5B Instruct Q4_K_M; Fase 10 usa lo stesso file tramite un
server locale separato.

Stato di partenza verificato il 18 dicembre 2026:
`main` = `c26737efc02d99841e84e5bfdc3b6da458ac0d0a`, contenente le Fasi 1–9.
Il lavoro Fase 10 sta su branch separato `fase-10-ia-locale`, senza merge.

## Comportamento implementato

- **Spenta di default.** In Chat → **IA locale** Betty può accenderla o
  spegnerla. La scelta e l’indirizzo non sensibile restano in `localStorage`
  con chiave `robottino-adult-ia-locale-v1`.
- **Solo loopback.** Indirizzo predefinito `http://127.0.0.1:8080`.
  Sono accettati solo `http://127.0.0.1:<porta>` e
  `http://localhost:<porta>`, senza credenziali, query, frammenti o percorsi.
  Endpoint remoti e API key non sono supportati.
- **Comandi locali prioritari.** Movimenti, sfondi, stanza, fumetto, memoria,
  organizzatore, benessere/giochi, fotocamera, calcoli/conversioni e
  spiegazioni locali note vengono gestiti prima. Solo una domanda
  conversazionale che altrimenti cadrebbe nel fallback locale viene inviata
  al modello, se acceso.
- **Dati inviati.** Solo un breve prompt di sistema in italiano e il messaggio
  corrente (massimo 2.000 caratteri). Non vengono inviati memoria,
  cronologia, organizzatore, diario, foto, allegati o impostazioni.
  Messaggi riconosciuti come sensibili evidenti non vengono inviati.
- **Connessione.** **Prova connessione** chiama `GET /health` e poi
  `GET /v1/models`, senza inviare chat. La domanda usa
  `POST /v1/chat/completions` in formato OpenAI-compatible, senza streaming,
  con massimo 220 token di risposta.
- **Timeout e stop.** Prova connessione: 6 secondi. Risposta: 60 secondi.
  Durante l’attesa Chat mostra **Ferma**; spegnere l’IA locale annulla anche
  la richiesta in corso.
- **Fallback onesto.** Se Termux/llama-server è spento, il modello sta
  caricando, Chrome nega il permesso o la risposta è invalida/vuota,
  Robottino mostra la risposta locale di fallback più un errore italiano
  chiaro. Non finge una risposta del modello.
- **Presentazione.** La risposta entra negli stessi flussi esistenti: chat,
  fumetto sincronizzato, espressione/simbolo ed eventuale voce se accesa.
  L’avatar resta in primo piano e il pannello resta discreto in basso.

## Chrome, HTTPS e rete locale

Robottino è servito in HTTPS da GitHub Pages, mentre `llama-server` locale usa
HTTP su loopback. Il client dichiara `targetAddressSpace: 'loopback'` nella
`fetch`, come richiesto dalla guida Chrome Local Network Access per una pagina
pubblica che chiama `127.0.0.1`/`localhost`. Chrome può chiedere a Betty il
permesso di accesso alla rete locale/loopback: va concesso solo per il sito
Robottino. Browser senza questa proprietà la ignorano; in quel caso la
connessione può essere bloccata e l’app mostra il fallback.

`llama-server` supporta CORS. Nelle versioni attuali l’opzione è
`--cors-origins`; per questa PWA va limitata all’origine esatta
`https://vittory7601-del.github.io`. Le vecchie intestazioni Private Network
Access non sono il meccanismo su cui fare affidamento: servono permesso Chrome
e CORS standard. Se la versione Termux installata non riconosce
`--cors-origins`, controllare `llama-server --help`; omettere l’opzione solo
come ripiego temporaneo, mantenendo comunque `--host 127.0.0.1`, e fermare il
server quando non serve.

## Avvio su telefono Android con Termux

Prerequisiti: Termux aggiornato da F-Droid o GitHub ufficiale (non la vecchia
versione Play Store), modello già in Download:
`qwen2.5-0.5b-instruct-q4_k_m.gguf`.

In Termux, una volta sola:

```bash
pkg update && pkg upgrade -y
pkg install -y llama-cpp
termux-setup-storage
```

Concedere a Termux il permesso di accesso ai file quando Android lo chiede.
Verificare che il modello sia visibile:

```bash
ls -lh ~/storage/shared/Download/qwen2.5-0.5b-instruct-q4_k_m.gguf
llama-server --help | grep -E 'cors-origins|host|port'
```

Avvio consigliato, solo sullo stesso telefono:

```bash
llama-server \
  -m ~/storage/shared/Download/qwen2.5-0.5b-instruct-q4_k_m.gguf \
  --host 127.0.0.1 \
  --port 8080 \
  -c 2048 \
  -t 4 \
  --cors-origins https://vittory7601-del.github.io
```

Lasciare Termux aperto mentre si usa Robottino. Android può sospendere o
chiudere Termux in background: se accade, Robottino mostra il fallback e il
server va riavviato. Per fermare il server tornare in Termux e premere
`Ctrl+C`.

Controllo facoltativo in una seconda sessione Termux:

```bash
curl http://127.0.0.1:8080/health
curl http://127.0.0.1:8080/v1/models
```

Poi in Robottino: Chat → **IA locale** → accendere l’interruttore →
**Prova connessione** → concedere l’eventuale permesso Chrome → fare una
domanda conversazionale, per esempio “Perché il cielo è azzurro? Rispondi in
italiano in cinque frasi semplici.”

## Limiti onesti

- Qwen2.5 0.5B è piccolo: può sbagliare, ripetersi o rispondere in modo
  debole. Non è un’intelligenza generale affidabile e non deve essere usato
  per decisioni mediche, legali, finanziarie o di sicurezza.
- Maid funzionante non prova ancora Termux/llama-server né il permesso Chrome
  sul telefono di Betty: sono da provare con la checklist dedicata.
- Senza Termux acceso non c’è risposta del modello; restano comandi e
  risposte locali esistenti.
- Il server non ha API key per scelta di progetto, quindi deve restare su
  `127.0.0.1`, con CORS limitato all’origine Robottino e acceso solo quando
  serve. Non usare `--host 0.0.0.0`.
- La sintesi/riconoscimento vocale restano quelli del browser e possono avere
  limiti online già dichiarati nelle fasi precedenti.

## Test

I test automatici Fase 10 sono riportati nelle evidenze consegnate
con la build e vanno riportati nella PR: unit test con `fetch` mock, build, headless mobile/desktop con
server mock locale, regressioni comandi e fallback. La prova reale
Termux + Chrome + telefono resta **NON TESTATO** finché Betty non la esegue.


## Connessione veloce (18 dicembre 2026)

Betty ha scelto entrambi: pulsante **Connetti IA locale** dentro Robottino (Chat, accesso rapido e comando voce/testo) e widget Home Termux:Widget. Il pulsante accende Usa IA locale e prova solo `GET /health` sul loopback; dal browser non può avviare Termux. Guida e script: `CONNETTI-IA-LOCALE-WIDGET.md` e `termux-widget/robottino-ia.sh`. Telefono NON TESTATO.


Indicatore 0.13.1: badge sempre visibile 🟢 connessa solo con controllo recente, 🔴 spenta, 🟡 controllo, ⚪ non attiva/da verificare; tocco apre Chat e ricontrolla; polling `/health` ogni 25 s solo dopo primo controllo esplicito, IA attiva e pagina visibile. Telefono NON TESTATO.

## Alternativa opzionale: Gemini 2.5 Flash-Lite (chiave personale)

- L'IA locale (`llama-server` su `127.0.0.1`) resta la priorità assoluta e non invia mai dati fuori dal telefono.
- Se l'IA locale è spenta e l'utente attiva esplicitamente la sezione **Gemini 2.5 Flash-Lite (chiave personale)** nel pannello Assistente, le domande conversazionali non gestite dai comandi locali possono usare `askGeminiText` con la chiave personale salvata solo in `localStorage` (`robottino-adult-gemini-v1`, esclusa dai backup, header `x-goog-api-key`).
