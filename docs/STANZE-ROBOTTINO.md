# Stanze Robottino — integrazione nel ramo unificazione

Data: 22 dicembre 2026.
Base: `unificazione` (commit `cfc0f86`).
Piano di riferimento: `docs/STANZE-ROBOTTINO-ANALISI.md` (PR #24, ramo `stanze-robottino`).

## Cosa è stato fatto

Il prototipo HTML `robottino-stanze.html` citato nel piano non era presente nel
repository. Le stanze, gli oggetti e le frasi sono stati ricostruiti dal piano
(e restano dati modificabili in un solo file).

- **Nuovo modulo logica pura** `app/src/assistant/stanze.ts`:
  - 4 stanze: Cucina, Sala giochi, Bagno, Camera.
  - 6 azioni: mangiare, bere, giocare, costruire, lavarsi, dormire.
  - 6 oggetti toccabili: piatto, bicchiere, palla, blocchi, lavandino, letto.
  - Macchina a stati `idle` / `running`: una sola azione alla volta; una seconda
    richiesta viene rifiutata con un messaggio che dice qual è l'azione in corso.
  - `annullaAzione` riporta sempre a `idle` (stop, uscita dalla vista, errore).
  - Parser locale in italiano per testo e voce (`parseStanzaCommand`), senza
    servizi online.
- **Pannello Studio** (`StudioPanel.tsx`): nuova scheda **Stanze** con scelta
  stanza, oggetti-azione e pulsante **Ferma azione**. La scheda Scena 3D resta
  la scheda Animazioni; aprendo Studio il pannello riporta l'avatar lì.
- **Scena 3D** (`scheda-animazioni-v4.html`):
  - due nuove stanze disegnate con geometrie native Three.js: `gioco` (scaffale,
    palla, torre di blocchi, cesto) e `bagno` (vasca, lavandino, specchio,
    asciugamano, piastrelle);
  - varianti `cucina-stanze` e `camera-stanze` con gli oggetti-azione toccabili
    (piatto e bicchiere in tavola, letto);
  - azione in 3 fasi: Robottino cammina fino all'oggetto (0,9 s con posa di
    cammino), fa il gesto dell'azione con l'espressione scelta, torna al centro
    (0,9 s) e avvisa il pannello;
  - trascinare la scena annulla l'azione in corso (movimento manuale).
- **Ponte** (`AvatarFrame.tsx`): messaggi tipizzati `stanza-azione` e
  `stanza-annulla`, con allowlist chiusa di oggetti e azioni; eventi di ritorno
  `stanza-finita` e `stanza-annullata`.
- **Chat e voce** (`App.tsx`): i comandi con prefisso esplicito aprono Studio
  sulla scheda Stanze e avviano l'azione:
  - «vai in cucina», «vai in bagno», «vai in sala giochi», «vai in camera da letto»;
  - «stanza, mangia», «stanza, bevi», «stanza, gioca con la palla»,
    «stanza, costruisci», «robottino, laviamoci le mani», «stanza, dormi»;
  - «stanza, ferma» / «robottino, ferma».
  Il prefisso evita di rubare frasi ad altre funzioni (per esempio «dormi» delle
  micro-interazioni).

## Verifiche eseguite

- `npm run typecheck`: ok.
- `npm test`: tutti i test superati, inclusi i 5 nuovi `tests/stanze.test.mjs`
  (dati stanze, macchina a stati, parser, scena 3D e ponte, scheda Animazioni).
- `npm run build`: ok, service worker rigenerato.
- Anteprima locale su `http://localhost:4173/` (e rete locale) per la prova manuale.

## Non ancora verificato

- Prova visiva e di fluidità su telefono reale (cucina, sala giochi, bagno,
  camera, cammino fino all'oggetto e ritorno).
- Il prototipo originale non era disponibile: nomi, frasi e gesti delle azioni
  sono una proposta da confermare con Betty.
- Riconoscimento vocale interamente offline: questa integrazione usa il
  riconoscimento già presente nell'app (Web Speech del browser) e il parser
  locale sulle parole riconosciute. Non aggiunge motori on-device.

Nessuna modifica a `main` o `gh-pages`.
