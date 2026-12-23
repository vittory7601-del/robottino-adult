# Stanze Robottino — integrazione nel ramo unificazione

Data: 23 dicembre 2026.
Base: ramo `unificazione` (commit `6d8a95a`).
Fonti: `app/src/assistant/stanze.ts`, `docs/STANZE-ROBOTTINO-ANALISI.md`
(piano della PR #24), commit `444cebc`, `8b83af7`, `6d8a95a`.

## Cosa c'è ora

- **9 stanze**: Cucina, Sala giochi, Bagno, Camera, Giardino, Biblioteca,
  Officina, Spiaggia, Spazio.
- **16 oggetti toccabili e 16 azioni**, una alla volta.
- **Tocco libero**: toccando il pavimento o un punto vuoto della scena
  Robottino cammina fin lì; "Torna al centro" lo riporta al centro.
- **Regola una azione alla volta**: un tocco (oggetto o pavimento) durante
  un'azione in corso viene ignorato e non la interrompe. Per fermarla prima
  della fine si usa **Ferma azione**, il comando «stanza, ferma» oppure si
  trascina la scena.
- **Pannello Studio → scheda Stanze** con scelta della stanza, oggetti della
  stanza e stato dell'azione. La scena 3D dello Studio resta nella scheda
  Animazioni.

## Stanze, oggetti e azioni

| Stanza | Oggetto toccabile | Azione |
| --- | --- | --- |
| Cucina | Piatto | Mangiare |
| Cucina | Bicchiere | Bere |
| Sala giochi | Palla | Giocare |
| Sala giochi | Blocchi | Costruire |
| Bagno | Lavandino | Lavarsi |
| Camera | Letto | Dormire |
| Giardino | Annaffiatoio | Annaffiare |
| Giardino | Albero di mele | Raccogliere |
| Biblioteca | Libro | Leggere |
| Biblioteca | Scaffale | Ordinare |
| Officina | Piccolo robot | Riparare |
| Officina | Tavolo da pittura | Dipingere |
| Spiaggia | Sabbia | Fare il castello |
| Spiaggia | Barchetta | Navigare |
| Spazio | Pianeta | Esplorare |
| Spazio | Alieno | Salutare gli alieni |

Nomi, frasi e gesti delle azioni sono dati in `app/src/assistant/stanze.ts`
e nella scheda 3D; restano una proposta da confermare con Betty.

## Come funziona

- **Logica pura** (`app/src/assistant/stanze.ts`): elenco stanze, oggetti e
  azioni, macchina a stati `idle` / `running` (una sola azione per volta; una
  seconda richiesta viene rifiutata dicendo quale azione è in corso),
  `annullaAzione` riporta sempre a `idle`, e parser italiano locale per testo
  e voce (`parseStanzaCommand`). Nessun servizio online.
- **Pannello Studio** (`StudioPanel.tsx`): scheda **Stanze** con le 9 stanze,
  gli oggetti della stanza scelta (disabilitati mentre un'azione è in corso),
  **Ferma azione** durante l'azione oppure **Torna al centro** quando
  Robottino è fermo. Aprendo la scheda si entra nella stanza scelta (scena 3D
  e sfondo).
- **Scena 3D** (`scheda-animazioni-v4.html`, più i prototipi rigenerati in
  `app/public/prototipi/`):
  - 9 stanze disegnate con geometrie native Three.js e relative palette;
  - ogni oggetto-azione ha un bersaglio di tocco invisibile;
  - azione in 3 fasi: Robottino cammina fino all'oggetto (0,9 s con posa di
    cammino), fa il gesto con l'espressione scelta, torna al centro (0,9 s) e
    avvisa il pannello; la durata dell'azione è un dato (1,8–3,0 s, più
    andata e ritorno);
  - tocco libero su pavimento/sfondo: il punto viene proiettato sul piano del
    pavimento e Robottino cammina lì (velocità limitata, coordinate contenute
    nella stanza). Se un'azione è in corso il tocco libero viene ignorato;
  - trascinare la scena resta un movimento manuale: se c'è un'azione in corso
    la annulla.
- **Ponte** (`AvatarFrame.tsx`): messaggi tipizzati `stanza-azione` e
  `stanza-annulla` in ingresso, `stanza-sposta` per il tocco libero, eventi di
  ritorno `stanza-finita` e `stanza-annullata`; allowlist chiusa di oggetti e
  azioni.
- **Chat e voce** (`App.tsx`): i comandi con prefisso esplicito aprono Studio
  sulla scheda Stanze e avviano l'azione o il movimento:
  - «vai in cucina», «vai in bagno», «vai in sala giochi»,
    «vai in camera da letto», «vai in giardino», «vai in biblioteca»,
    «vai in officina», «vai in spiaggia», «vai nello spazio»;
  - «stanza, mangia», «stanza, bevi», «stanza, gioca con la palla»,
    «stanza, costruisci», «robottino, laviamoci le mani», «stanza, dormi»,
    «stanza, annaffia», «stanza, raccogli», «stanza, leggi»,
    «stanza, ordina», «stanza, ripara», «stanza, dipingi»,
    «stanza, castello di sabbia», «stanza, naviga», «stanza, esplora»,
    «stanza, saluta gli alieni»;
  - «stanza, ferma» / «robottino, ferma».
  Il prefisso evita di rubare frasi ad altre funzioni: per esempio «dormi»
  da solo resta alle micro-interazioni, mentre solo «stanza, dormi» avvia
  l'azione Dormire; «vai in camera da letto» cambia stanza e non fa dormire
  perché il nome della stanza viene tolto prima di cercare l'azione.

## Correzioni

- `6d8a95a`: la scena 3D cercava la palette con l'id completo (es.
  `giardino-stanze`) invece dell'id base (`giardino`), quindi 7 stanze su 9
  non venivano disegnate e il tocco libero non aveva bersagli; ora usa l'id
  base e la palette è presente per tutte e 9 le stanze. Inoltre il letto è
  toccabile in Camera anche nella variante Stanze.
- `8b83af7`: aggiunte le 5 stanze (Giardino, Biblioteca, Officina, Spiaggia,
  Spazio) con 10 oggetti/azioni, tocco libero per spostare Robottino e la
  regola «un tocco non interrompe un'azione in corso».
- `444cebc`: prima integrazione con 4 stanze, 6 azioni, macchina a stati,
  parser locale, scheda Stanze e comandi in Chat.

## Verifiche eseguite

- `npm test`: 110 test superati (0 falliti), inclusi i **5 test Stanze**
  (`tests/stanze.test.mjs`): 9 stanze e 16 azioni, macchina a stati,
  comandi locali, scena 3D e ponte, Studio/Animazioni. La suite include anche
  i controlli di regressione su palette per id base, letto toccabile in
  Camera e tocco ignorato durante un'azione.
- `npm run typecheck`: ok (23 dicembre 2026).
- `npm run build` non rieseguito in questa sessione di sola documentazione:
  risultava ok nell'integrazione precedente; qui non sono stati toccati
  codice né schede 3D.
- Anteprima locale: vedi `docs/PROVA-TELEFONO-STANZE.md` per la prova sul
  telefono di Betty.

## Non ancora verificato

- Prova visiva e di fluidità su telefono reale delle 9 stanze, del cammino
  fino all'oggetto e ritorno, del tocco libero e della regola «un tocco non
  interrompe l'azione».
- Offline dopo il deploy e comportamento su iOS/Android reali.
- Riconoscimento vocale interamente offline: il parser locale lavora sulle
  parole riconosciute, ma il riconoscimento vocale usa quello già presente
  nell'app (Web Speech del browser) e non è garantito senza rete.
- Il prototipo originale non era disponibile: nomi, frasi e gesti delle
  azioni sono una proposta da confermare con Betty.

Nessuna modifica a `main` o `gh-pages`.
