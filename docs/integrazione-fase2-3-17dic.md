# Robottino Adult — integrazione locale Fase 2 + Fase 3

Data: 17 dicembre 2026  
Base locale: `~/workspace/robottino-adult-fase3`  
Head Fase 3 pubblicato fornito: `c1565404074f7d349679925b714e520c4816791b`  
Head Fase 2 fornito: `571b820`  
Ambito rispettato: nessuna azione su GitHub, `main` o merge. Pubblicazione su branch separato e decisione di merge restano al main agent/Betty.

## Esito

Integrazione locale pronta per pubblicazione su branch separato, con una correzione bloccante mirata dichiarata sotto. La build contiene insieme:

- scheda animazioni Fase 2 esatta;
- personalizzazione Fase 3 attuale, inclusi 12 sfondi, stanza 3D con mobili separati, grandezza in scena, fumetto/simboli e configurazioni;
- pose Fase 2 sincronizzate anche nella scheda personalizzazione, così Saluta/Balla/Salta/Abbraccio non tornano alle pose vecchie quando Betty usa Movimenti restando in Personalizza/stanza.

## File verificati / upload copy

### Scheda animazioni Fase 2

- Sorgente: `app/src/avatar/scheda-animazioni-v4.html`
- MD5: `6c752c409095356511c70d0268997f1a`
- Dimensione: 746.355 byte
- Upload copy byte-identica: `workspace/your_files/robottino-adult/fase-integrazione-upload/app/src/avatar/scheda-animazioni-v4.html`
- Marcatori Fase 2 verificati nel sorgente:
  - Saluta: `palmTurn`, `rightArmY` finale `-1.45`, `rightElbowX` finale `-0.25`, `rightElbowY = 1.45 * palmTurn` (palmo verso chi guarda, pollice lato interno).
  - Balla: braccia `±0.78` ampiezza `0.22`, gomiti `-0.90` ampiezza `0.22`.
  - Salta: `airborne * 0.30`.
  - Abbraccio Fase 2 con `elbowClose`, gomiti fuori dal torso e mani ai fianchi.

### Scheda personalizzazione Fase 3

- Sorgente prima della correzione integrazione: MD5 `e64d0f7814121731fe7d947cb8f41afd`, 834.770 byte.
- Sorgente dopo correzione: MD5 `603c96f1655d10e020cd4e3463d4fa59`, 836.743 byte.
- Upload copy byte-identica: `workspace/your_files/robottino-adult/fase-integrazione-upload/app/src/avatar/scheda-personalizzazione-v23.html`
- Copia aggiornata anche in `workspace/your_files/robottino-adult/fase3-upload/app/src/avatar/scheda-personalizzazione-v23.html`.
- Contenuti Fase 3 verificati: 9 categorie Personalizza, Galleria ambienti con 12 sfondi, Grandezza in scena, stanza 3D Giorno/Notte e Azzurra/Rosa, fumetto/simboli, configurazioni con Duplica/Rinomina/Esporta JSON/Importa JSON.
- Sfondi sorgente: 12 WebP in `app/public/backgrounds/`, totale 2.551.388 byte; presenti anche in `dist/backgrounds/`.

## Correzione bloccante mirata applicata

Durante la regressione è emerso un vero gap d’integrazione:

1. La scheda personalizzazione conteneva ancora le pose vecchie di Saluta, Balla, Salta e Abbraccio. Da Animazioni si vedevano le pose Fase 2, ma da Personalizza/Movimenti Saluta/Balla tornavano alla versione precedente.
2. In Personalizza esistevano pulsanti `data-motion` solo per Fermo/Saluta/Balla. Salta, Abbraccio e gli altri movimenti dal pannello Movimenti dell’app non partivano in quella vista: il bridge restava in attesa di un pulsante inesistente. Il test mirato lo ha riprodotto con timeout su Salta.

Correzione, solo `app/src/avatar/scheda-personalizzazione-v23.html`:

- blocchi posa `wave`, `dance`, `jump`, `hug` sostituiti con gli stessi blocchi della scheda animazioni Fase 2;
- pulsanti rapidi visibili invariati: Fermo/Saluta/Balla/Occhi tondi;
- aggiunti pulsanti movimento nascosti per Cammina/Salta/Sì/No/Inchino/Seduto/Bravo/Abbraccio, azionabili solo dal bridge dell’app, così tutti i movimenti partono anche con stanza/sfondo/fumetto attivi;
- nessuna modifica ad App.tsx, styles.css, AvatarFrame.tsx, scheda animazioni, sfondi o configurazioni;
- diff verso la personalizzazione pre-integrazione: +87/−49 righe circa, un solo file. Patch: `workspace/your_files/robottino-adult/check-integrazione-fase2-3-17dic/diff-personalizzazione-pose-fase2.patch`.

Nota per pubblicazione: sul branch separato vanno caricati **entrambi** i file in `fase-integrazione-upload/app/src/avatar/`, non solo la scheda animazioni. Se si carica solo la scheda animazioni su base Fase 3, resta il gap pose/movimenti in Personalizza.

## Build

- `npm run build`: superata prima e dopo la correzione mirata.
- Solo warning noto: chunk oltre 500 kB.
- Dist finale:
  - `dist/assets/index-BACNQUbd.js`
  - `dist/assets/index-B2V71vig.css`
  - `dist/assets/scheda-animazioni-v4-nA118kxV.js`
  - `dist/assets/scheda-personalizzazione-v23-BoI5ggWa.js`
  - `dist/backgrounds/*.webp` (12)

## Regressione realmente eseguita

Ambiente: Chrome headless locale, WebGL software/SwiftShader, tocchi/click reali via CDP. Non è una prova sul telefono reale.

### Regressione completa mobile + desktop

- Mobile 390×844 DPR 2 e desktop 1280×720.
- **42/42 assert**, 37 screenshot, 0 errori console/pagina applicativi; esclusi e dichiarati 3 soli 404 `/favicon.ico`.
- Verificati:
  - apertura solo Robottino in primo piano, 4 pulsanti Animazioni/Personalizza/Movimenti/Chat, controlli scheda nascosti;
  - Personalizza 9 categorie;
  - nome/colori/maschera Dolce/bocca gattino/accessori applicati e autosalvati;
  - sfondo preset Rosa pastello;
  - immagine personale locale + Intera/contain;
  - stanza Rosa/Notte e Azzurra/Giorno;
  - galleria 12 ambienti con anteprime caricate a larghezza naturale 1920, Biblioteca applicata, ritorno sfondo originale;
  - fumetto Robottino + utente + simbolo Felicità;
  - configurazione complessa in IndexedDB senza testi fumetto;
  - duplica, rinomina con prompt reale, export JSON reale (3.528 byte), elimina con conferma reale, import JSON reale senza sovrascrittura/conflitti rinominati;
  - richiamo configurazione complessa e persistenza dopo reload completo;
  - Animazioni apre con Base/Divertimento/Emozioni/Espressioni;
  - Movimenti da Animazioni: Saluta/Balla/Salta/Abbraccio, 4 frame screenshot ciascuno, movimento attivo in ogni frame;
  - desktop apertura, galleria 12 e Saluta da Movimenti.

Questa run completa è stata eseguita sulla build immediatamente precedente alla sincronizzazione pose in Personalizza; la correzione successiva è stata riverificata con build + run mirata sotto. Le funzioni Fase 3 non toccate dalla correzione restano quelle della run completa.

### Stanza 3D / mobili separati

- **4/4 assert**, 8 screenshot, 0 errori applicativi; esclusi 2 favicon 404.
- Mobile: stanza Azzurra/Giorno con mobili separati, Rosa/Notte/Media, persistenza dopo reload con scala target 0,88.
- Desktop 1280×720: Rosa/Notte/Media scala 0,88, pannello Sfondo a sinistra, Azzurra/Giorno/Automatica scala 0,84, crop piedi/ombra.
- Screenshot ispezionati: mobili separati, Robottino intero protagonista, piedi sul tappeto con ombra.

### Pose Fase 2 da Personalizza, dopo correzione

- **19/19 assert**, 14 screenshot, 0 errori applicativi; esclusi 2 favicon 404.
- Percorso riprodotto e poi corretto: Personalizza → stanza attiva scala 0,84 → Movimenti.
- Saluta/Balla/Salta/Abbraccio: 3 frame ciascuno, movimento attivo in ogni frame, stanza e scala conservate dopo ogni movimento.
- Persistenza stanza dopo reload verificata.
- Prima della correzione Salta in Personalizza andava in timeout perché mancava il pulsante `data-motion="jump"`; dopo la correzione parte.

Totale assert nelle tre run finali: **65** (42 + 4 + 19), con alcune verifiche stanza/persistenza volutamente ripetute.

## Evidenze

Cartella: `workspace/your_files/robottino-adult/check-integrazione-fase2-3-17dic/`

- `contact-sheet-integrazione.jpg` — apertura, stanza, galleria, fumetto, persistenza, movimenti, desktop.
- `contact-pose-personalizza.jpg` — pose da Personalizza con stanza attiva.
- `report.json`, `report-stanza.json`, `report-pose-personalizza.json`.
- `test-integrazione-cdp.mjs`, `test-stanza-integrazione-cdp.mjs`, `test-pose-personalizza-cdp.mjs`.
- `diff-personalizzazione-pose-fase2.patch`.
- Screenshot `01`–`25` regressione completa, sequenze movimenti `18`–`21` con 4 frame ciascuna, stanza `30`–`37`, pose Personalizza `40`–`45`.
- Export JSON generato dal test in `download/`.

## Checklist per pubblicazione / prova Betty

Da fare dal main agent, su branch separato, senza merge senza autorizzazione esplicita di Betty:

- [ ] Creare/aggiornare branch integrazione da base Fase 3 `c156540`.
- [ ] Caricare `app/src/avatar/scheda-animazioni-v4.html` da `fase-integrazione-upload`.
- [ ] Caricare anche `app/src/avatar/scheda-personalizzazione-v23.html` da `fase-integrazione-upload` (correzione pose/bridge).
- [ ] Verificare diff: solo le due schede rispetto alla base scelta; nessuna modifica a main/Fase 2.
- [ ] Pubblicare anteprima gh-pages con dist finale e link fresco con query nuova.
- [ ] Live-check: Personalizza → stanza/galleria/fumetto; Movimenti Saluta/Balla/Salta/Abbraccio sia da Animazioni sia restando in Personalizza.
- [ ] Betty prova sul telefono: fluidità, Saluta pollice/palmo, Balla/Salta, Abbraccio, stanza mobili separati, sfondi grandezza/piedi a terra, fumetto, configurazioni, rotazione/tastiera.
- [ ] Solo dopo verdetto OK di Betty decidere merge; PR/merge restano sua autorizzazione esplicita.

## Limiti onesti / pending

- Test headless con WebGL software: frame movimenti sono tempi di cattura rallentati, non fasi esatte; fluidità e giudizio visivo finale restano alla prova di Betty su telefono/computer reali.
- Balla/Salta e Saluta pollice su telefono reale restano pending finché Betty non li conferma nella versione integrata pubblicata.
- Stanza/sfondi/fumetto vivono in Personalizza; in Animazioni non si vedono, ma ora i movimenti Fase 2 partono anche da Personalizza conservando la scena.
- Voce non implementata; Chat resta placeholder Fase 1.
- Offline parziale: nessun service worker/manifest, non dichiarare PWA offline completa.
- Immagine personale e testi fumetto restano locali; export JSON non contiene immagine personale né testi fumetto.
- Nessuna pubblicazione GitHub eseguita in questa run locale.
