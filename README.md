# Robottino Adult

Assistente personale con avatar 3D animato, personalizzazione, chat locale,
voce del browser, memoria controllabile, organizzatore, personalità,
benessere, giochi, visione privacy e backup unico locale sul dispositivo.

Progetto ricreato il 17 dicembre 2026 dopo la cancellazione del repository
precedente decisa da Betty. Regole stabili: spesa zero, nessuna API key,
nessun servizio a pagamento o abbonamento, preferenza per funzionamento
locale/offline, `main` mai modificato direttamente e nessun merge senza
autorizzazione esplicita di Betty.

Versione di lavoro 0.20.0 sul ramo `unificazione`: stile chiaro (0.19) più
correzioni prioritarie di consolidamento. L'app si apre sempre in modalità
Insieme; Adulti richiede un PIN adulto di sessione (salvato solo come hash).
Passando a Insieme si chiudono pannelli sensibili, si fermano voce, ascolto,
fotocamera e richieste IA in corso, e memoria/agenda/diario/impostazioni
non sono raggiungibili; anche i comandi locali sensibili vengono rimandati.
Le 9 stanze 3D con 17 oggetti/azioni toccabili sono nella scheda **Stanze**
del pannello **Studio**, in versione compatta per lasciare spazio alla scena:
Robottino è in scala ridotta (0,32, proporzionato ai mobili), non attraversa gli oggetti (si ferma davanti),
tocco libero per spostarlo, una sola azione alla volta (un tocco durante
un'azione non la interrompe), comandi locali in Chat e voce (compresi «fai il
bagno», «vai nel gabinetto», «dormi nel letto», «mangia in cucina»; «dormi» da
solo resta micro-interazione). I 17 movimenti e la scena 3D sono nella scheda Animazioni
realmente caricata (rigenerata da `npm run build:characters`). Dettagli in
`docs/STANZE-ROBOTTINO.md` e prova pratica in
`docs/PROVA-TELEFONO-STANZE.md`.
Fotocamera: "Cosa vedi? (locale)" non invia nulla; solo il pulsante Gemini
esplicito invia la foto a Google. Precache offline include le schede avatar
reali, la versione è visibile nell'app e la CI gira su `unificazione`.
Quando un'IA è collegata tramite API, Robottino riceve istruzioni diverse
in Adulti e in Insieme (`app/src/assistant/robottinoPrompt.ts`); Gemini
online resta bloccata in Insieme. Nessun merge senza autorizzazione esplicita.

## Stato al 18 dicembre 2026

| Fase | Stato | Contenuto |
|---|---|---|
| 1 — Avatar | In `main` | Robottino grande in primo piano, schede Animazioni/Personalizzazione con libreria 3D incorporata, controlli discreti in basso. |
| 2 — Animazioni | In `main` tramite integrazione/PR #9 | Saluta con palmo/pollice corretti, Balla e Salta ritoccati, Abbraccio. |
| 3 — Personalizzazione | In `main` tramite PR #9 | Nome/colori/maschere/accessori, configurazioni nominate, 12 sfondi, stanza 3D, grandezza in scena, fumetto e simboli. |
| Integrazione 2+3 | In `main` tramite PR #9 | Pose Fase 2 anche in Personalizza/stanza, senza perdere Fase 3. |
| 4 — Assistente | In `main` tramite PR #9 | Chat locale e comandi, voce italiana del browser, memoria locale controllabile. |
| 5 — Offline/installabile | In `main` tramite PR #9 | Manifest PWA italiano, icone, service worker versionato, installazione e fallback offline. |
| 6 — Assistente utile | In `main` tramite PR #9 | Promemoria, note, liste/compiti/spesa, timer, notifiche con permesso, calcoli/conversioni/date/spiegazioni locali oneste. |
| 7 — Personalità e benessere | In `main` tramite PR #9 | Tono/battute regolabili, saluto per ora/nome, routine mattina/sera con serie giorni, promemoria acqua/movimento opt-in, respirazione/pausa occhi/stretching, diario umore facoltativo, giochi locali con punteggi. |
| 8 — Visione privacy | In `main` tramite PR #9 | Fotocamera solo su tocco esplicito, foto solo in memoria di sessione, analisi locale luce/contrasto/colori, QR/codici con BarcodeDetector se disponibile, strumenti immagine e salvataggio solo esplicito. |
| 9 — Consolidamento finale | In `main` tramite PR #9 | Pannello Dati e privacy, inventario locale, backup unico validato con anteprima, cancellazioni per categoria, audit privacy/accessibilità e checklist telefono finale. |
| 10 — IA locale opzionale | Branch separato `fase-10-ia-locale`, nessun merge | Client loopback per llama-server in Termux sullo stesso telefono, spento di default, comandi locali prioritari, prova connessione, timeout/stop e fallback onesto. |
| 11 — Interfaccia snella e moderna | Branch separato `fase-11-snello-moderno`, PR #11 aperta e nessun merge | Dock con 4 azioni e menu Altro, finestre a scomparsa, grafica blu notte/grafite matura, pannelli secondari lazy, precache essenziale, preset reversibile Studio moderno, ascolto continuo facoltativo e tono circostanziale 0.11.2. Dettagli in `docs/FASE-11-SNELLO-MODERNO.md`. |
| 12A — Controllo vocale | Branch separato `fase-11-snello-moderno`, PR #11 aperta e nessun merge, versione pubblicata 0.12.0 | Registro azioni tipizzato/validato, navigazione vocale con sezioni e aiuto contestuale, personalizzazione vocale completa tramite bridge allowlist, look, configurazioni nominate, contesto/annulla e sequenze fino a 3 azioni. Dettagli in `docs/FASE-12A-CONTROLLO-VOCALE.md`. Telefono/microfono reale NON TESTATO. |
| 13 — Micro-interazioni lotti A+B+C+D+E+F | Lavoro locale su copia Fase 11/12A, versione 0.17.0, nessuna pubblicazione in questo incremento | Motore compositivo leggero con 158 stati: 30 lotto A + 32 lotto B + 32 lotto C + 32 lotto D + 32 lotto E diagnostica/sistema; lotto F archivio Movimenti consultabile con filtri categoria/lotto, ricerca, conteggi, comando e stato IMPLEMENTATO, preferiti/recenti locali, simboli SVG leggeri, comandi voce/testo e circostanze reali o anteprime esplicite. Non sono 1.000 animazioni separate: le varianti atlanti residue restano archivio futuro. Dettagli in `docs/FASE-13-MICRO-INTERAZIONI.md`. Telefono reale NON TESTATO. |

`main` è al merge PR #9 (`c26737efc02d99841e84e5bfdc3b6da458ac0d0a`) e
contiene le Fasi 1–9, inclusa la scelta fotocamera davanti/dietro. Le PR
#2–#8 sono chiuse come superate dal merge cumulativo PR #9. Fase 10 è lavoro
separato su branch/PR e non va mergiata senza autorizzazione esplicita di
Betty. Fase 11 è su branch separato derivato da Fase 10, con PR #11 aperta
e non mergiata. Installazione, apertura offline, notifiche reali e IA locale
Termux/Chrome sul telefono restano da provare.

Anteprima di lavoro: <https://vittory7601-del.github.io/robottino-adult/>
Usare sempre il link fresco con query di versione fornito insieme alla build
da provare, perché il browser del telefono può conservare una copia vecchia.

## Che cosa sa fare

- **Avatar:** Robottino resta protagonista a figura intera; pannelli e chat
  sono discreti in basso e non devono coprire volto/corpo.
- **Animazioni e movimenti:** Saluta, Cammina, Balla, Salta, Sì, No, Inchino,
  Seduto, Bravo, Abbraccio, più espressioni. **Micro-interazioni:** 158 stati
  compositivi in Movimenti, lotti A-E (ascolto, pensiero, ricerca, offline,
  espressioni, petto, micro-gesti, sonno, timer/promemoria, aggiornamento,
  errore, scrivania/oggetti, corpo/cooperazione, visiera/petto, routine
  scelta, interazione IA/voce, tocco/cooperazione e diagnostica/sistema).
  Il lotto F è l’archivio consultabile con filtri categoria/lotto, ricerca,
  conteggi, comando vocale mostrato, stato IMPLEMENTATO e preferiti/recenti
  solo locali. Comandabili a voce/testo e collegati a circostanze reali o
  anteprime esplicite; batteria/Wi-Fi/sensori/riavvio/manutenzione non
  inventano valori. Vedi `docs/FASE-13-MICRO-INTERAZIONI.md`.
- **Personalizza:** nome, colori, maschere Classica/Con viso/Dolce, aspetto,
  accessori, personalità, configurazioni con nome in IndexedDB
  (salva/richiama/duplica/rinomina/esporta/importa/elimina/ripristina).
- **Ambienti:** preset, immagine personale locale, stanza 3D
  Giorno/Notte e Azzurra/Rosa, galleria di 13 ambienti (incluso Studio moderno) e grandezza in scena
  Automatica/Grande/Media/Piccola con piedi appoggiati.
- **Fumetto:** nuvolette Robottino/utente, dimensione/posizione e simboli
  emozionali coerenti.
- **Chat locale (4.1):** risposte base oneste in italiano e comandi
  deterministici per movimenti, espressioni/simboli, 13 sfondi, stanza,
  grandezza e fumetto. Non è un modello linguistico generale e non finge di
  sapere tutto: per richieste sconosciute dichiara il limite e propone
  comandi noti. Senza Fase 10 accesa non chiama servizi AI.
- **Voce (4.2 + Fase 11):** sintesi `it-IT` del browser con on/off, scelta
  voce italiana se disponibile, velocità/tono e stop. **Parla** ascolta una
  frase dopo tocco esplicito. L'interruttore facoltativo **Ascolto continuo**
  è spento di default e a ogni apertura richiede comunque il tocco di Betty;
  quando attivo mostra indicatore/Ferma ascolto, si pausa mentre Robottino
  pensa o parla per evitare eco e riprende dopo la risposta. Il
  riconoscimento del browser può usare internet, può consumare batteria e
  sentire voci/TV vicine; l'app non salva l'audio. Telefono reale NON TESTATO.
  **Adatta il tono alle circostanze** è attivo di default e disattivabile in
  Chat → Voce: cambia solo parole, velocità, altezza e volume in base a ora,
  tipo di risposta ed esito (serio per conferme/avvisi, incoraggiante per
  errori, calmo per benessere, allegro per completamenti/saluti diurni,
  neutro altrimenti). Non è un'emozione reale, non rileva lo stato d'animo
  e il tono calcolato non viene salvato; nel backup può stare solo la
  preferenza on/off. **Controllo vocale Fase 12A:** a voce/testo si possono
  aprire sezioni/pannelli, cambiare tuta/maschera/bordo/occhi/pelle,
  accessori e colori, maschera/iride/capelli/bocca, proporzioni, ambienti
  incluso Studio moderno, look e configurazioni nominate, con
  contesto/annulla e sequenze fino a 3 azioni sicure (es. “tuta rossa,
  occhiali neri e balla”). Fotocamera attivazione/scatto/salvataggio,
  file, permessi e chiavi restano tocco/conferma.
- **Memoria (4.3):** cronologia spenta di default e attivabile; ricordi solo
  dopo conferma esplicita; elenco/modifica/cancella/export/import JSON;
  rifiuti per password, codici e altri dati sensibili evidenti.
- **Offline/installabile (Fase 5):** manifest PWA italiano, icone normali/
  maskable/Apple, service worker con precache versionato di app, schede e
  12 sfondi, indicatore Online/Offline, pulsante Installa/istruzioni e
  aggiornamento attivato solo da Betty. Dettagli in `docs/FASE-5-OFFLINE.md`.
- **Organizzatore (Fase 6):** pulsante **Organizza** con Oggi/Promemoria/
  Liste/Note/Timer, CRUD con conferme, export/import JSON e comandi
  testo/voce italiani per date relative, liste, note, completamenti sicuri
  e timer. Notifiche solo con permesso esplicito, fallback avviso in app e
  limiti PWA chiusa dichiarati. Conversazione locale con calcoli sicuri,
  conversioni, giorni tra date, spiegazioni base e suggerimenti da
  organizzatore/memoria; nessun finto LLM o Internet. Dettagli in
  `docs/FASE-6-ASSISTENTE.md`.
- **Personalità e benessere (Fase 7):** pulsante **Benessere** con tono
  Dolce/Allegro/Calmo/Professionale, quantità battute, saluto in base a
  ora/nome/routine/agenda, risposte variate e contesto ultimo argomento
  (“e poi?”). Routine mattina/sera personalizzabili con checklist
  giornaliera che si azzera al cambio data e serie di giorni;
  promemoria acqua/movimento solo opt-in, integrati in Organizza.
  Respirazione guidata visiva con voce opzionale e stop, pausa occhi
  20 secondi, mini stretching dolce con avviso non medico, diario umore
  locale facoltativo cancellabile/esportabile. Giochi locali: indovina
  numero, quiz cultura generale italiano, parola misteriosa, storie e
  barzellette originali, punteggi locali; comandi testo/voce. Dettagli in
  `docs/FASE-7-PERSONALITA-BENESSERE.md`.
- **Visione privacy (Fase 8):** pulsante **Fotocamera**; comandi testo/voce
  aprono solo il pannello e non attivano mai la camera. Attivazione, scatto
  singolo e salvataggio richiedono tocchi espliciti; spegnimento dopo scatto,
  chiusura pannello, pagina nascosta o 2 minuti. Foto solo in memoria di
  sessione (mai IndexedDB/upload), cancellabile e assente dopo reload.
  Alternativa immagine locale; lente/zoom, specchio, cambio camera, torcia se
  supportata, rotazione/ritaglio/filtri. Analisi locale onesta di dimensioni,
  orientamento, luminosità, contrasto, saturazione, dettaglio e colori
  dominanti approssimativi; QR/codici con `BarcodeDetector` se disponibile.
  Nessun riconoscimento di persone, volti o oggetti e nessuna descrizione AI
  inventata. Dettagli in `docs/FASE-8-VISIONE-PRIVACY.md`.
- **IA locale opzionale (Fase 10):** Chat → **IA locale**, spenta di default.
  Se Betty la accende e avvia `llama-server` in Termux sullo stesso telefono,
  solo le domande conversazionali non gestite dai comandi locali vanno a
  `http://127.0.0.1:8080` (o altro loopback configurato). Prova connessione,
  timeout, stop e fallback italiano. Al modello vanno solo prompt di sistema
  breve e messaggio corrente: niente memoria/cronologia/foto/allegati.
  Pulsante **Connetti IA locale** in Chat/accesso rapido e comando voce/testo: accende Usa IA locale e prova solo `/health` loopback. Badge sempre visibile in basso a sinistra: 🟢 **IA locale connessa** solo dopo controllo riuscito recente, 🔴 **IA locale spenta**, 🟡 **Controllo IA locale…**, ⚪ **IA locale non attiva/da verificare**; tocco apre Chat e ricontrolla. Polling `/health` ogni 25 s solo dopo primo controllo esplicito, IA attiva e pagina visibile. Guida widget Home Termux:Widget in `docs/CONNETTI-IA-LOCALE-WIDGET.md`. Dettagli e comandi Termux in `docs/FASE-10-IA-LOCALE.md`.
- **Dati e backup unico (Fase 9):** pulsante **Dati** con inventario locale
  conteggi/spazio stimato, export/import JSON versionato di memoria,
  Organizza, Benessere/personalità/routine, voce e personalizzazione/
  configurazioni. Import validato prima della scrittura, anteprima conteggi,
  conferma, duplicati saltati e configurazioni rinominate. Esclude foto
  fotocamera, immagine personale, testi fumetto, cronologia, audio e
  permessi. Cancellazioni confermate per categoria e spiegazioni
  permessi/offline. Dettagli in `docs/FASE-9-FINALE.md`.

## Privacy e dati locali

- Personalizzazione, configurazioni, sfondi, fumetto, impostazioni voce,
  cronologia e ricordi restano nel browser del dispositivo
  (`localStorage` e/o IndexedDB separati). Cancellare i dati del sito può
  eliminarli: export JSON e codice delle scelte sono i backup manuali.
- La memoria assistente usa IndexedDB `robottino-adult-assistente`
  (`messaggi`, `ricordi`, `impostazioni`) con fallback locale dichiarato.
  Cancellarla non tocca personalizzazione, sfondi o configurazioni.
- L'organizzatore usa IndexedDB separato `robottino-adult-organizzatore`
  (`elementi`, `impostazioni`) con fallback locale dichiarato; massimo 200
  elementi. Cancellarlo non tocca memoria, personalizzazione o sfondi.
- Personalità/benessere usa IndexedDB separato
  `robottino-adult-benessere` con fallback locale dichiarato: tono/battute,
  routine/checklist/serie, diario umore (massimo 365 registrazioni) e
  punteggi. Export/import JSON validato; cancellazione diario o dati
  Benessere separata e non tocca memoria, Organizza o personalizzazione
  (i promemoria acqua/movimento opt-in in Organizza vengono rimossi).
  Il diario è facoltativo e non è una valutazione medica.
- Cronologia: massimo 100 messaggi, solo se attivata. Ricordi: massimo 50,
  solo dopo conferma. Messaggi/ricordi sensibili evidenti non vengono
  salvati; il filtro è una rete di sicurezza, non una garanzia assoluta:
  non inserire mai password, PIN, OTP, API key, documenti o dati bancari.
- Il backup unico Fase 9 è un file manuale scelto da Betty: contiene dati
  personali strutturati e va conservato con cura. Non contiene foto,
  immagine personale, testi fumetto, cronologia, audio o permessi.
- La foto Fase 8 resta solo in memoria di sessione e non viene scritta in
  IndexedDB/`localStorage` né caricata; solo **Salva copia** scarica un PNG
  su tocco esplicito. I contenuti QR/codici non vengono aperti automaticamente.
- L'immagine personale e i testi delle nuvolette restano locali; gli export
  JSON non contengono l'immagine personale né i testi del fumetto.
- **Voce:** le voci dipendono da browser/sistema operativo e possono usare
  servizi di sistema. Il riconoscimento del browser può elaborare l'audio
  tramite un servizio online: non è garantito locale/offline. L'app non
  salva l'audio; può salvare solo il testo riconosciuto se la cronologia è
  attiva e il messaggio non è sensibile.
- Nessuna API key, nessun account richiesto dall'app e nessun tracciamento
  applicativo. L’unica richiesta opzionale oltre ai file dell’app è verso
  `127.0.0.1`/`localhost` se Betty accende Fase 10; endpoint remoti sono
  rifiutati dal client.

## Limiti noti

- Prova reale sul telefono di Betty ancora necessaria per: fluidità 3D,
  tastiera, rotazione, tocchi, selettore foto/file, posizione download,
  voce italiana reale, permesso microfono, eco e riconoscimento.
- I test automatici headless usano WebGL software e mock di
  sintesi/riconoscimento: verificano logica e UI, non audio/microfono reali.
- Offline: dopo un primo caricamento online completo, app/schede/sfondi
  sono in cache e dati/memoria restano locali. Installazione reale,
  apertura standalone e aggiornamento sul telefono di Betty sono ancora da
  provare; cancellare dati/cache del sito può rimuovere la copia offline.
  Voce/riconoscimento dipendono dal dispositivo e il riconoscimento può
  richiedere Internet.
- Sfondi, stanza e fumetto vivono nella scheda Personalizzazione; i comandi
  chat/voce passano a quella vista mantenendo Robottino in primo piano.
- La build è pesante per un telefono lento: le due schede avatar con Three.js
  incorporato sono caricate una alla volta, ma restano chunk grandi.

## Come provare

1. Aprire il link fresco dell'anteprima sul telefono.
2. Verificare apertura: solo Robottino grande e pulsanti discreti in basso.
3. **Movimenti:** Saluta, Balla, Salta, Abbraccio.
4. **Personalizza:** colore/maschera/accessorio; Sfondo → Spiaggia,
   Biblioteca, Stanza 3D Giorno/Notte; Sfondo originale; Fumetto; Salva una
   configurazione e richiamala.
5. **Chat:** scrivere `Ciao`, `Balla`, `Metti la spiaggia`,
   `Stanza rosa di notte`, `Salta`, `Abbracciami`, `Sfondo originale`.
6. **Voce:** attivare **Voce**, scrivere `Ciao`; poi toccare **Parla** e dire
   `Balla`. Provare anche **Ferma voce** e il rifiuto del permesso microfono.
7. **Memoria:** Chat → Memoria; lasciare la cronologia spenta o attivarla
   consapevolmente; scrivere `Chiamami Betty`, confermare **Salva ricordo**,
   chiedere `Come mi chiamo?`; poi provare modifica/cancella/export/import.
8. **Offline:** toccare **Installa** o seguire le istruzioni Android/iPhone;
   riaprire da Home, attivare modalità aereo e riprovare avatar, sfondi,
   chat e memoria. Vedi `docs/FASE-5-OFFLINE.md`.
9. **Organizza:** creare promemoria/nota/spesa/timer, modificarli,
   completarli e cancellarli con conferma; in Chat provare
   `Ricordami domani alle 9…`, `Cosa devo fare oggi?`, `Timer 1 minuto`,
   un calcolo e una conversione. Vedi `docs/FASE-6-ASSISTENTE.md`.
10. **Benessere:** cambiare tono/battute, spuntare la routine, provare
    respirazione con stop, pausa occhi, stretching, diario umore e i tre
    giochi; in Chat provare `Tono allegro`, `Routine mattina`,
    `Respira con me`, `Quiz`, `Indovina numero`, `Parola misteriosa`.
    Vedi `docs/FASE-7-PERSONALITA-BENESSERE.md`.
11. **Fotocamera:** verificare che all'apertura sia spenta; in Chat scrivere
    `Scatta foto` e confermare che si apra solo il pannello; toccare
    **Attiva fotocamera**, provare anteprima/zoom/torcia se presente,
    **Scatta foto** e spegnimento automatico; analizzare luce/colori,
    provare filtri/ritaglio, **Leggi QR/codici**, **Cancella foto** e reload
    senza foto. Vedi `docs/FASE-8-VISIONE-PRIVACY.md`.
12. **Dati:** controllare inventario, esportare backup unico, reimportarlo
    leggendo l'anteprima e annullando o confermando; provare una
    cancellazione di categoria con dati di prova. Vedi `docs/FASE-9-FINALE.md`.
13. Compilare `docs/FASE-9-CHECKLIST-TELEFONO.md` con OK / NO / NON TESTATO.
14. **IA locale Fase 10:** avviare Termux/llama-server come in
    `docs/FASE-10-IA-LOCALE.md`, poi Chat → IA locale → accendi →
    **Prova connessione** e compilare `docs/FASE-10-CHECKLIST-TELEFONO.md`.
15. **Stanze:** aprire **Studio → Stanze**, girare le 9 stanze, toccare gli
    oggetti e il pavimento, provare in Chat `vai in giardino`, `stanza, leggi`,
    `stanza, ferma`, `fai il bagno` e verificare che `dormi` da solo non avvii
    l'azione Dormire. Vedi `docs/PROVA-TELEFONO-STANZE.md`.

## Sviluppo

```bash
npm install
npm run dev        # sviluppo locale
npm run typecheck  # controllo tipi
npm run build      # build produzione in dist/ + dist/sw.js generato
npm run icons      # rigenera le icone PWA locali
```

Struttura principale:

- `app/src/App.tsx` — orchestrazione app/pannelli/comandi.
- `app/src/avatar/` — schede avatar e ponte controllato `AvatarFrame.tsx`.
- `app/src/assistant/` — intenti, risposte, voce, memoria e pannelli chat.
- `app/public/backgrounds/` — 12 sfondi WebP inclusi nella build.
- `app/public/manifest.webmanifest`, `offline.html`, `icons/` — PWA.
- `app/src/pwa/` — registrazione service worker e UI installazione/stato.
- `scripts/generate-service-worker.mjs` — precache/versionamento cache.
- `docs/FASE-5-OFFLINE.md` — strategia offline, privacy e prova telefono.
- `docs/FASE-6-ASSISTENTE.md` — organizzatore, notifiche, privacy e limiti.
- `docs/FASE-7-PERSONALITA-BENESSERE.md` — personalità, routine, benessere, giochi e limiti.
- `docs/FASE-8-VISIONE-PRIVACY.md` — fotocamera su tocco, foto di sessione, analisi locale, codici e limiti.
- `docs/FASE-9-FINALE.md` — Dati/privacy, backup unico, audit e limiti.
- `docs/FASE-9-CHECKLIST-TELEFONO.md` — accettazione finale Betty OK/NO/NON TESTATO.
- `docs/AVATAR-INTEGRATION.md` — integrazione avatar/ponte/privacy.
- `docs/FASE-4-CHECKLIST.md` — accettazione Betty Fase 1–4.
- `docs/STANZE-ROBOTTINO.md` — 9 stanze 3D, 16 oggetti/azioni, tocco libero, comandi e limiti.
- `docs/PROVA-TELEFONO-STANZE.md` — checklist pratica per provare le stanze sul telefono.

## Regole del progetto

1. Non modificare direttamente `main`.
2. Nessun merge senza autorizzazione esplicita di Betty.
3. Lavorare su branch separati.
4. Non cancellare funzionalità già sviluppate.
5. Nessun servizio a pagamento, API key o abbonamento.
6. Preferire funzionamento locale e offline.
7. Non dichiarare test superati senza averli eseguiti.
8. Conservare il lavoro esistente e documentare ogni modifica.
