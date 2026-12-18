# Fase 10 — Checklist telefono IA locale

Segnare ogni punto **OK**, **NO** oppure **NON TESTATO**. Non dichiarare OK
senza averlo provato sul telefono.

| # | Prova | Esito | Nota |
|---|---|---|---|
| 1 | Termux aggiornato installato da F-Droid/GitHub ufficiale | NON TESTATO |  |
| 2 | `pkg install -y llama-cpp` completato senza pagare nulla | NON TESTATO |  |
| 3 | `termux-setup-storage` concesso e Qwen visibile in `~/storage/shared/Download/` | NON TESTATO |  |
| 4 | `llama-server` avviato solo su `127.0.0.1:8080` con Qwen2.5 0.5B Q4_K_M | NON TESTATO |  |
| 5 | Robottino anteprima Fase 10 si carica, avatar grande in primo piano | NON TESTATO |  |
| 6 | Chat → IA locale risulta spenta di default | NON TESTATO |  |
| 7 | Accendo IA locale e tocco **Prova connessione** | NON TESTATO |  |
| 8 | Chrome chiede il permesso rete locale/loopback e riesco a concederlo | NON TESTATO |  |
| 9 | Prova connessione dice modello pronto | NON TESTATO |  |
| 10 | Domanda conversazionale italiana riceve risposta dal modello | NON TESTATO | tempo circa: |
| 11 | Risposta compare in chat e fumetto; voce la legge se accesa | NON TESTATO |  |
| 12 | **Balla** resta comando locale immediato, senza aspettare il modello | NON TESTATO |  |
| 13 | **Metti la spiaggia** resta comando locale | NON TESTATO |  |
| 14 | Memoria/Organizza continuano a funzionare | NON TESTATO |  |
| 15 | **Ferma** durante una risposta lunga annulla la richiesta | NON TESTATO |  |
| 16 | Fermando llama-server con `Ctrl+C`, Robottino mostra fallback italiano chiaro | NON TESTATO |  |
| 17 | Riavviando llama-server, **Prova connessione** torna OK | NON TESTATO |  |
| 18 | Telefono non si scalda troppo e Robottino resta fluido | NON TESTATO |  |
| 19 | Rotazione orizzontale: avatar e pannello IA locale utilizzabili | NON TESTATO |  |
| 20 | Spegnendo IA locale, nessuna domanda viene inviata al modello | NON TESTATO |  |

Comando server da provare:

```bash
llama-server \
  -m ~/storage/shared/Download/qwen2.5-0.5b-instruct-q4_k_m.gguf \
  --host 127.0.0.1 \
  --port 8080 \
  -c 2048 \
  -t 4 \
  --cors-origins https://vittory7601-del.github.io
```

Se `--cors-origins` non è riconosciuto, segnare NO al punto 4 e riportare
l’errore esatto o uno screenshot: non usare `--host 0.0.0.0`.
