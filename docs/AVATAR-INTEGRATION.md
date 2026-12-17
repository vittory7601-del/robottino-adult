# Integrazione avatar e assistente — stato Fase 9

Aggiornato il 17 dicembre 2026. Questo documento sostituisce le descrizioni
delle fasi precedenti: chat, voce, memoria, organizzatore, benessere,
fotocamera e Dati sono implementati localmente nelle rispettive fasi.

## Architettura

- `app/src/avatar/scheda-animazioni-v4.html` e
  `app/src/avatar/scheda-personalizzazione-v23.html` sono importate con
  `?raw` da `AvatarFrame.tsx`, mostrate una alla volta in `iframe srcDoc` e
  caricate lazy. La libreria 3D Three.js è incorporata nelle schede: nessun
  CDN. Le schede contengono il copyright Three.js Authors; Three.js è
  distribuito con licenza MIT.
- Le dipendenze npm dichiarate nel lockfile hanno licenze permissive
  (prevalentemente MIT; anche ISC, Apache-2.0, BSD-3-Clause e CC-BY-4.0 per
  dati di compatibilità browser in sviluppo). Nessuna dipendenza a pagamento.
- L'intelligenza locale sta nell'app React, non nelle schede:
  `assistant/intents.ts` (regole italiane deterministiche),
  `assistant/replies.ts` (risposte base), `assistant/speech.ts` (sintesi e
  riconoscimento browser), `assistant/memory.ts` (memoria controllabile),
  `AssistantPanel.tsx`, `MemoryPanel.tsx`, `OrganizerPanel.tsx`,
  `WellbeingPanel.tsx`, `CameraPanel.tsx` e `DataPanel.tsx` lazy (UI discreta).

## Ponte app ↔ avatar

`AvatarFrame.tsx` inietta a runtime un piccolo ponte; i file scheda su disco
non vengono riscritti dal ponte. Regole:

- accetta solo messaggi dalla finestra padre con `source: 'robottino-app'`;
  gli iframe `srcDoc` possono avere origine opaca (`null`) su alcuni telefoni,
  quindi il controllo reale è identità della finestra padre + valori in lista
  chiusa;
- movimenti ammessi: idle, wave, walking, dance, jump, yes, no, bow, sitting,
  bravo, hug;
- espressioni ammesse: felice, calmo, sorpreso, triste, ascolta, parla;
- comandi assistente ammessi solo con valori in lista chiusa per 12 sfondi,
  preset, stanza Giorno/Notte, variante Azzurra/Rosa, grandezza scena,
  simboli emozionali e fumetto on/off;
- il testo libero dell'utente non diventa mai codice, selettore o HTML:
  solo intenti riconosciuti producono azioni; il testo fumetto è troncato e
  scritto nel campo della scheda;
- i comandi emessi durante il cambio Animazioni ↔ Personalizzazione restano
  in coda finché la scheda giusta è pronta, invece di perdersi nella scheda
  precedente;
- in Personalizzazione un setter diretto in lista chiusa avvia anche
  Salta/Abbraccio con stanza/sfondo attivi; le pose sono sincronizzate con
  Fase 2.

## Layout e primo piano

All'apertura si vede solo Robottino grande, con controlli discreti e
scorrevoli in basso: Animazioni, Personalizza, Movimenti, Chat, Organizza,
Benessere, Fotocamera, Dati. Titolo, hint e controlli interni
della scheda restano nascosti finché Betty non apre Animazioni/Personalizza.
Quando un pannello si apre, Robottino sale senza diventare piccolo; chat,
voce e memoria stanno in basso e non devono coprire volto/corpo. In
orizzontale barre e pannelli si compattano. La conferma finale resta la prova
sul telefono reale, inclusi tastiera e rotazione.

## Persistenza locale

- Personalizzazione: `localStorage` della scheda, autosalvataggio e codice
  delle scelte; configurazioni nominate in IndexedDB `robottino-adult`.
- Sfondi: scelta locale, galleria inclusa in `app/public/backgrounds/`,
  immagine personale in IndexedDB `robottino-adult-sfondi` (una sola immagine,
  solo sul dispositivo; export senza immagine).
- Fumetto: impostazioni persistenti; testi nuvolette solo locali ed esclusi
  da configurazioni/export/codice scelte.
- Voce: impostazioni locali `robottino-adult-voce-v1`.
- Memoria assistente: IndexedDB separato `robottino-adult-assistente`
  (`messaggi`, `ricordi`, `impostazioni`), fallback localStorage dichiarato.
  Cronologia spenta di default, massimo 100 messaggi; ricordi massimo 50 e
  solo dopo conferma; export/import JSON validato senza sovrascritture
  silenziose; cancellazioni confermate e isolate da personalizzazione/sfondi.
- Fase 9 aggiunge inventario Dati, backup unico validato con anteprima e
  cancellazioni per categoria. Il backup esclude foto fotocamera, immagine
  personale, testi fumetto, cronologia, audio e permessi.
- Cancellare dati sito/browser può rimuovere tutto: backup unico, export
  singoli e codice scelte sono backup manuali.

## Voce e privacy

- Sintesi: `speechSynthesis`, lingua `it-IT`, voce italiana se disponibile,
  on/off persistente, velocità/tono, stop, una frase alla volta, timeout di
  sicurezza e sincronizzazione espressione Parla/fumetto/simbolo.
- Riconoscimento: solo pulsante esplicito **Parla**, una frase, interim nel
  campo, finale chiaro auto-inviato, finale incerto da confermare, errori in
  italiano, microfono disabilitato mentre Robottino parla per evitare eco.
- Avviso in UI: il riconoscimento del browser può usare un servizio online e
  non è garantito offline; l'app non salva audio. Anche alcune voci di
  sistema possono dipendere da servizi del sistema operativo.
- `getUserMedia` solo dopo tocco esplicito in Fotocamera, audio disattivato
  e foto solo in sessione. Nessuna API key, endpoint AI o tracciamento
  applicativo. Il codice app non fa richieste di rete esterne; carica solo
  asset locali inclusi nella build.

## Sicurezza e accessibilità — audit Fase 9

- Ricerca sorgenti: nessuna chiave/segreto, nessun Authorization/Bearer,
  nessun `eval`; le occorrenze `fetch`/`new Function` sono dentro la libreria
  Three.js incorporata, non chiamate applicative a servizi esterni.
- Import JSON singoli e backup unico validati prima della scrittura;
  anteprima e conferma per il backup unico; import invalido o sensibile
  annulla tutto. In caso di errore di scrittura tra archivi separati, l'app
  prova a ripristinare lo snapshot precedente e dichiara l'esito.
- Filtro dati sensibili per ricordi/cronologia: password/PIN/OTP/API key/
  token/IBAN/carta/CVV/codice fiscale/documenti evidenti. È una rete di
  sicurezza, non una garanzia assoluta.
- Accessibilità base app: `lang="it"`, titolo iframe, nomi accessibili dei
  pulsanti, `aria-pressed`, stati `aria-live`, focus tastiera visibile,
  target principali almeno 44 px, barra inferiore scorrevole e
  `prefers-reduced-motion` per l'app React. Le schede avatar storiche non
  sono state riscritte; restano da giudicare con uso reale/assistivo.
- Contrasto: testo principale bianco su blu e pulsanti attivi superano 4,5:1
  nei colori base; la bolla Robottino è stata scurita in chiusura perché il
  blu precedente era circa 3,69:1.

## Peso e limiti

La build include due schede avatar grandi con Three.js incorporato, il bundle
app e 12 sfondi WebP. Le schede sono lazy e caricate una alla volta, ma il
primo caricamento e il cambio vista possono essere lenti su telefoni deboli o
rete lenta. Vite segnala chunk oltre 500 kB: warning noto, non errore.

La PWA aggiunge manifest italiano, icone e service worker generato con
precache versionato (app shell, schede, icone, pagina offline e 12 sfondi).
Registrazione solo produzione/HTTPS e scope relativo per GitHub Pages.
Navigazioni network-first con fallback cache/offline, asset hashati
cache-first, altri file stale-while-revalidate e aggiornamento attivato
dall'utente. Installazione/apertura offline reali sul telefono restano
pending; riconoscimento vocale può richiedere Internet.

## Branch, PR e cancelli

- `main`: Fase 1, `732e3ca`; non modificare direttamente.
- `fase-2-animazioni`: animazioni Fase 2.
- `fase-3-personalizzazione`: PR #2 aperta, non mergiata.
- `integrazione-fase2-3`: PR #3 aperta, non mergiata.
- `fase-4-assistente`: PR #4 aperta, non mergiata.
- `fase-5-offline`: PR #5 aperta, non mergiata.
- `fase-6-assistente`: PR #6 aperta, non mergiata.
- `fase-7-personalita`: PR #7 aperta, non mergiata.
- `fase-8-visione`: PR #8 aperta, non mergiata.
- La copia locale Fase 9 deriva da Fase 8 e aggiunge consolidamento
  Dati/privacy, backup unico, audit, documentazione e test dedicati.
  Pubblicazione e merge restano decisioni esplicite di Betty; non dichiarare
  online ciò che è solo locale.

Checklist di prova finale: `docs/FASE-9-CHECKLIST-TELEFONO.md`.
