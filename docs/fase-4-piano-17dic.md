# Robottino Adult — Piano Fase 4 (17 dicembre 2026)

## Obiettivo e vincoli

Dopo l'integrazione Fase 2 + Fase 3, trasformare la chat segnaposto in un
assistente locale semplice e onesto: risposte base in italiano, comandi per
movimenti/espressioni/sfondi, fumetto sincronizzato, sintesi vocale del
browser, riconoscimento vocale solo se supportato e con permesso esplicito,
memoria locale controllabile. Zero costi, nessuna API key, nessun servizio
esterno obbligatorio, privacy sul dispositivo, Robottino sempre in primo
piano e mai coperto da chat/pannelli.

Non è un piano per un modello linguistico generale: senza servizi esterni
Robottino non deve fingere di sapere tutto. Deve rispondere bene a ciò che
conosce, eseguire comandi chiari, chiedere chiarimento quando è ambiguo e
dichiarare i limiti.

## Audit dello stato attuale

### App e chat

- `app/src/App.tsx`: chat solo in memoria React (`messages: string[]`).
  `sendChat()` aggiunge il testo utente, imposta espressione `parla` e dopo
  1,6 s `felice`; non genera risposta, non salva nulla, non distingue ruoli.
- Pannello Chat discreto in basso, input + Invia, Enter supportato.
- Barra inferiore: Animazioni / Personalizza / Movimenti / Chat.
- Movimenti già comandabili: idle, wave, walking, dance, jump, yes, no, bow,
  sitting, bravo, hug. Espressioni: felice, calmo, sorpreso, triste,
  ascolta, parla.

### Ponte avatar

- `app/src/avatar/AvatarFrame.tsx` carica una scheda alla volta in iframe
  `srcDoc`, libreria 3D incorporata, nessun CDN.
- Ponte `postMessage` con lista chiusa: accetta solo `motion`, `expression`,
  `panel`, `ui` da `window.parent`, poi clicca i pulsanti della scheda.
  Origine `srcDoc` può essere opaca (`null`) su alcuni telefoni: il controllo
  reale è identità della finestra padre + valori in lista chiusa.
- Limite chiave Fase 4: sfondi, stanza, fumetto e simboli vivono solo nella
  scheda Personalizzazione. In vista Animazioni non sono visibili/comandabili.
  Un comando chat "metti la spiaggia" deve quindi o cambiare vista, o usare
  un nuovo canale controllato verso Personalizzazione, senza riscrivere le
  schede e senza perdere Fase 2.

### Schede e persistenza esistente

- `scheda-animazioni-v4.html` (~746 KB): movimenti/espressioni, nessuna voce,
  nessun fumetto/sfondo, legge personalizzazione da
  `robottino-adult-personalizzazione-v1`.
- `scheda-personalizzazione-v23.html` (~835 KB): colori/maschere/accessori,
  configurazioni nominate IndexedDB, sfondi preset/galleria 12/immagine
  personale/stanza 3D, grandezza in scena, fumetto e simboli emozionali.
  Chiavi locali: `robottino-adult-personalizzazione-v1`,
  `robottino-adult-sfondo-v1`, `robottino-adult-fumetto-v1`,
  `robottino-adult-fumetto-testi-v1`; IndexedDB `robottino-adult-sfondi`
  (immagine personale/scelta) e database configurazioni.
- Fumetto: `#robotBubble`, `#userBubble`, `#emotionSymbols`, controlli
  `comicEnabled`, dimensione/posizione, simboli nessuno/felicita/curiosita/
  sorpresa/pensiero/affetto/sonno/ascolto/comprensione/tristezza. Oggi testo
  di prova; nota in scheda dichiara voce non sincronizzata.
- Nessun `speechSynthesis`, `SpeechRecognition`/`webkitSpeechRecognition` o
  `getUserMedia` nelle schede/app: voce e microfono sono da aggiungere ex novo.
- `README.md` e `docs/AVATAR-INTEGRATION.md` descrivono ancora Fase 1 e
  limiti in parte superati: da aggiornare a fine Fase 4, non prima.

## Architettura consigliata

Tenere l'intelligenza nell'app React, non nelle schede 3D:

- `app/src/assistant/types.ts` — tipi messaggio/comando/intento/stato.
- `app/src/assistant/intents.ts` — normalizzazione italiano (minuscole,
  accenti, punteggiatura) e regole deterministiche con priorità.
- `app/src/assistant/replies.ts` — risposte base, varianti non ripetitive,
  fallback onesti, ora/data locali, aiuto comandi.
- `app/src/assistant/memory.ts` — memoria controllabile IndexedDB con
  fallback localStorage, export/import/cancella.
- `app/src/assistant/speech.ts` — sintesi vocale e riconoscimento opzionale,
  rilevamento supporto, errori in italiano.
- `app/src/assistant/AssistantPanel.tsx` — UI chat/voce/memoria discreta.
- `App.tsx` orchestra: messaggio → intento → risposta + azioni avatar.
- `AvatarFrame.tsx` estende il ponte con messaggi in lista chiusa:
  `background`, `room`, `comic`, `emotion`, sempre validati; nessuna
  esecuzione di testo libero dentro l'iframe.

Regola di sicurezza: il testo utente non diventa mai codice, selettore o HTML.
Solo intenti riconosciuti producono azioni; valori ammessi in liste chiuse.

## Fase 4.1 — Chat locale e comandi (senza microfono)

### Funzioni

1. Messaggi con ruolo utente/Robottino, ora, scorrimento, stato "sta
   pensando" breve e cancellabile.
2. Risposte base locali:
   - saluti, come stai, chi sei, cosa sai fare, aiuto;
   - ora/data/giorno dal dispositivo;
   - grazie, ciao, complimenti, tristezza/stanchezza con risposta empatica
     breve senza diagnosi mediche;
   - battuta/storia breve da repertorio locale piccolo e dichiarato;
   - fallback: "Non lo so ancora. Posso però…" + esempi comandi.
3. Comandi movimenti: saluta, balla, salta, cammina, fermo, sì, no, inchino,
   seduto, bravo, abbraccio/abbracciami.
4. Comandi espressioni/simboli: felice, calmo, sorpreso, triste, ascoltami,
   parla; cuori, curiosità, sorpresa, pensiero, sonno, comprensione.
5. Comandi sfondi: 12 ambienti per nome/sinonimi, stanza 3D giorno/notte,
   azzurra/rosa, preset, sfondo originale, grandezza in scena.
   Se serve, passa a Personalizzazione mantenendo chat/pannello discreto e
   Robottino visibile; dichiara in risposta cosa ha cambiato.
6. Fumetto sincronizzato testuale: risposta Robottino nella nuvoletta,
   messaggio utente opzionale, simbolo coerente, espressione `parla` durante
   la risposta poi ritorno a espressione coerente. Rispetta impostazioni
   fumetto esistenti; se fumetto spento, non riaccenderlo in silenzio:
   mostrare solo chat o chiedere/indicare il controllo.
7. Pulsanti rapidi in chat: Saluta, Balla, Spiaggia, Stanza, Aiuto. Utili se
   tastiera/voce sono scomode.

### File da toccare

- Nuovi: `app/src/assistant/types.ts`, `intents.ts`, `replies.ts`,
  `AssistantPanel.tsx`.
- Modificati: `app/src/App.tsx`, `app/src/styles.css`,
  `app/src/avatar/AvatarFrame.tsx` (ponte sfondo/fumetto/simbolo).
- Solo se indispensabile: piccoli hook mirati in
  `scheda-personalizzazione-v23.html`; non toccare scheda animazioni.
- Test nuovi se si introduce runner leggero già disponibile; altrimenti
  script di verifica locale documentato, senza dipendenze a pagamento.

### Test 4.1

- Unitari intenti: accenti, maiuscole, sinonimi, frasi con comando dentro
  ("puoi ballare per favore?"), negazioni ("non ballare") non eseguite,
  ambiguità ("metti il mare" → spiaggia; "stanza" → chiedere o stanza 3D
  dichiarato), fallback.
- Browser headless 390×844 e desktop: invio, risposta, fumetto, movimenti,
  sfondo galleria/stanza/originale, pannello non copre volto/corpo.
- Regressione Fase 2+3: Saluta/Balla/Salta/Abbraccio, Personalizza,
  configurazioni, stanza mobili separati, grandezza scena.
- Telefono Betty: tastiera reale, leggibilità, tocchi, rotazione.

## Fase 4.2 — Voce: sintesi italiana e riconoscimento opzionale

### Sintesi vocale

- `speechSynthesis` del browser, lingua `it-IT`, scelta voce italiana se
  presente; altrimenti voce predefinita dichiarata.
- Controlli: Voce on/off (predefinito da decidere con Betty; consigliato off
  finché non attivata), Ferma voce, velocità/tono semplici se non affollano.
- Sincronizzazione: espressione `parla` + nuvoletta pulsante da `onstart` a
  `onend/onerror`; timeout di sicurezza se gli eventi non arrivano.
- Interruzione: nuovo messaggio/comando ferma la frase precedente; pulsante
  stop sempre raggiungibile.
- Limiti onesti: voci disponibili dipendono da telefono/browser; alcune voci
  di sistema possono usare servizi del sistema operativo. Non promettere
  offline vocale assoluto senza prova sul dispositivo.

### Riconoscimento vocale

- Solo `SpeechRecognition`/`webkitSpeechRecognition` se presente; pulsante
  microfono esplicito, mai ascolto continuo automatico in Fase 4.
- Permesso richiesto solo al tocco; indicatore evidente "Sto ascoltando",
  espressione/simbolo Ascolto, trascrizione provvisoria se disponibile,
  invio solo dopo risultato finale o conferma se incerto.
- Errori in italiano: permesso negato, microfono assente, nessun parlato,
  rete/servizio non disponibile, browser non supportato. Fallback tastiera
  sempre visibile.
- Privacy: dichiarare prima dell'uso che il riconoscimento del browser può
  elaborare audio tramite servizi del browser/sistema, a seconda del
  dispositivo; quindi non è garantito locale/offline. Nessun audio salvato
  dall'app; si salva solo eventuale testo in cronologia se memoria attiva.
- Evitare eco: mentre Robottino parla, microfono disattivato; riattivazione
  solo manuale. Comando vocale "zitto/fermati" solo se riconoscimento già
  attivo, senza promettere interruzione mentre ascolta la propria voce.

### File da toccare

- Nuovo `app/src/assistant/speech.ts`; tipi riconoscimento in `types.ts`.
- `AssistantPanel.tsx`, `App.tsx`, `styles.css`.
- Nessuna modifica schede salvo sincronizzazione fumetto già prevista in 4.1.

### Test 4.2

- Mock sintesi/riconoscimento: supporto assente, voce italiana assente,
  start/end/error, stop, nuovo comando interrompe.
- Headless: UI stati, permessi simulati, fallback; non dichiarare prova
  microfono reale.
- Telefono Betty obbligatorio: Chrome Android, permesso concesso/negato,
  voce italiana, volume, eco, riconoscimento frasi comandi, rotazione,
  chiamata/notifica che interrompe, ritorno all'app.
- Computer: almeno un browser supportato e uno non supportato se disponibili.

## Fase 4.3 — Memoria locale controllabile

### Funzioni

- Interruttore memoria conversazione separato da personalizzazione.
  Predefinito consigliato: cronologia recente attiva solo dopo scelta chiara,
  oppure attiva locale con cancellazione evidente; decisione Betty.
- Salva sul dispositivo: ultimi messaggi (limite dichiarato, es. 100),
  nome utente solo se detto esplicitamente ("chiamami…"), preferenze semplici
  ("ricorda che mi piace…") con conferma prima di salvare fatti personali.
- Comandi: "cosa ricordi di me?", "dimentica il mio nome", "cancella la
  conversazione", "dimentica tutto". Cancellazioni con conferma e risultato
  verificabile.
- Pannello Memoria: elenco leggibile, modifica/cancella singola voce,
  esporta/importa JSON locale, svuota tutto. Nessun dato sensibile richiesto;
  avviso se utente prova a salvare password/codici/documenti: rifiuto gentile.
- IndexedDB database separato es. `robottino-adult-assistente`, store
  `messaggi`, `ricordi`, `impostazioni`; fallback localStorage con limite e
  messaggio onesto. Non mescolare con configurazioni/sfondi esistenti.
- Ripristino all'avvio senza coprire Robottino; se dati corrotti, conserva
  app funzionante, segnala e offre reset memoria senza toccare avatar.

### File da toccare

- Nuovo `app/src/assistant/memory.ts`; UI in `AssistantPanel.tsx` o
  `MemoryPanel.tsx`; `App.tsx`, `styles.css`.
- Documentazione privacy in README/docs a fine fase.

### Test 4.3

- Salva/ricarica, limite messaggi, nome/preferenza, modifica/cancella,
  export/import valido e invalido, memoria off non scrive, fallback senza
  IndexedDB, dati corrotti, cancellazione non tocca personalizzazione/sfondi.
- Telefono: chiusura/riapertura browser, dati sito cancellati dichiarati come
  limite, spazio/quota, rotazione/tastiera.

## Rischi smartphone e mitigazioni

- Tastiera copre chat/avatar: pannello basso compatto, `100dvh`, safe-area,
  Robottino sale senza rimpicciolire; prova reale obbligatoria.
- Iframe `srcDoc` origine opaca: mantenere controllo finestra padre + liste
  chiuse; testare comandi dopo cambio vista e prima che pulsanti esistano.
- Schede pesanti (~746/835 KB) e cambio vista: lazy load esistente, comandi
  in coda con conferma visiva; non caricare entrambe senza necessità.
- Voce diversa/assente, eventi sintesi inaffidabili: timeout, stop manuale,
  testo sempre visibile.
- Riconoscimento non locale o non supportato: consenso esplicito, niente
  ascolto continuo, fallback tastiera, dichiarazione privacy.
- Eco microfono/altoparlante: niente ascolto durante sintesi.
- Memoria percepita come sorveglianza: interruttori, elenco, cancella,
  export, nessun invio esterno.
- Risposte troppo robotiche/ripetitive: repertorio piccolo ma variato,
  contesto ultimo comando, fallback onesti; non fingere intelligenza generale.
- Offline: chat/regole/memoria locali; sfondi già nel pacchetto; voce e
  riconoscimento dipendono dal dispositivo. Nessun service worker oggi:
  offline completo richiede fase separata PWA/cache con test aggiornamenti.

## Ordine consigliato e cancelli

1. Integrazione Fase 2+3 verificata e pubblicata su branch separato.
2. 4.1 chat/comandi/fumetto → build, regressione, anteprima, verdict telefono.
3. 4.2 sintesi vocale → verdict telefono; poi riconoscimento opzionale.
4. 4.3 memoria controllabile → test privacy/cancellazione, verdict telefono.
5. Aggiornare README/docs/checklist; PR separata Fase 4; merge solo con
   autorizzazione esplicita Betty.

Ogni incremento: un branch dedicato o commit separati chiari, diff verificata,
test dichiarati solo se eseguiti, main intatto, nessuna cancellazione di
funzionalità, nessun servizio a pagamento/API key.
