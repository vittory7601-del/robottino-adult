# Stanze Robottino — integrazione nel ramo unificazione

Data: 24 dicembre 2026.
Base: ramo `unificazione` (commit `cf6fce2`).
Fonti: `app/src/assistant/stanze.ts`, `docs/STANZE-ROBOTTINO-ANALISI.md`
(piano della PR #24), commit `444cebc`, `8b83af7`, `6d8a95a`, `0bed455`,
`cf6fce2`.

## Cosa c'è ora

- **9 stanze**: Cucina, Sala giochi, Bagno, Camera, Giardino, Biblioteca,
  Officina, Spiaggia, Spazio.
- **17 oggetti toccabili e 17 azioni**, una alla volta.
- **Robottino in scala ridotta e proporzionato ai mobili** nelle Stanze
  (0,32: alto circa 0,74 unità, poco più del tavolo 0,44 e del gabinetto
  0,67; fuori torna a grandezza piena) e **niente sovrapposizioni**: il tocco libero, l'andata verso l'oggetto e il
  ritorno si fermano davanti agli ostacoli invece di attraversarli.
- **Tocco libero**: toccando il pavimento o un punto vuoto della scena
  Robottino cammina fin lì; "Torna al centro" lo riporta al centro.
- **Regola una azione alla volta**: un tocco (oggetto o pavimento) durante
  un'azione in corso viene ignorato e non la interrompe. Per fermarla prima
  della fine si usa **Ferma azione**, il comando «stanza, ferma» oppure si
  trascina la scena.
- **Pannello Studio → scheda Stanze compatto**: stanze in una sola riga
  scorrevole, oggetti compatti e testi di aiuto lunghi solo su schermi larghi,
  per lasciare più spazio tattile alla scena 3D in verticale. La scena 3D dello
  Studio resta nella scheda Animazioni.

## Stanze, oggetti e azioni

| Stanza | Oggetto toccabile | Azione |
| --- | --- | --- |
| Cucina | Piatto | Mangiare |
| Cucina | Bicchiere | Bere |
| Sala giochi | Palla | Giocare |
| Sala giochi | Blocchi | Costruire |
| Bagno | Gabinetto | Fare il bagno |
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
- **Pannello Studio** (`StudioPanel.tsx`): scheda **Stanze** compatta con le
  9 stanze in una riga scorrevole, gli oggetti della stanza scelta
  (disabilitati mentre un'azione è in corso), **Ferma azione** durante
  l'azione oppure **Torna al centro** quando Robottino è fermo. Aprendo la
  scheda si entra nella stanza scelta (scena 3D e sfondo) e il messaggio
  diventa quello della stanza. Se l'app va in background (schermo spento,
  altra app) l'azione in corso viene annullata e Robottino torna fermo; se la
  scena 3D non risponde, una rete di sicurezza manda `stanza-annulla` e
  riporta il pannello a fermo.
- **Scena 3D** (`scheda-animazioni-v4.html`, più i prototipi rigenerati in
  `app/public/prototipi/`):
  - 9 stanze disegnate con geometrie native Three.js e relative palette;
  - ogni oggetto-azione ha un bersaglio di tocco invisibile;
  - nelle 9 scene Stanze Robottino è ridotto a **0,32** (`STANZA_SCALA_ROBOT`:
    alto circa 0,74 unità contro i ~2,3 della scala piena), scelto prendendo
    come riferimento i mobili (tavolo 0,44, gabinetto 0,67, vasca 0,57);
    fuori torna a `1.0`;
  - ogni oggetto è anche un ostacolo circolare (`STANZA_OSTACOLI`): tocco
    libero, andata e ritorno usano `stanzaRespingi` / `stanzaPassoLibero` e
    non attraversano la geometria; l'azione si ferma davanti all'oggetto;
  - azione in 3 fasi: Robottino cammina fino all'oggetto (0,9 s con posa di
    cammino), fa il gesto con l'espressione scelta, torna al centro (0,9 s) e
    avvisa il pannello; la durata dell'azione è un dato (1,8–3,0 s, più
    andata e ritorno) ed è uguale in `stanze.ts` e nella scena 3D;
  - tocco libero su pavimento/sfondo: il punto viene proiettato sul piano del
    pavimento e Robottino cammina lì (velocità limitata, coordinate contenute
    nella stanza). Se un'azione è in corso il tocco libero viene ignorato;
  - trascinare la scena resta un movimento manuale: se c'è un'azione in corso
    la annulla.
- **Ponte** (`AvatarFrame.tsx`): messaggi tipizzati `stanza-azione` e
  `stanza-annulla` in ingresso, `stanza-sposta` per il tocco libero, eventi di
  ritorno `stanza-finita` e `stanza-annullata`; allowlist chiusa di oggetti
  (17) e azioni (17), con un test che la confronta con `stanze.ts`. Un comando
  rifiutato dalla scena (es. azione già in corso) viene scartato subito e non
  resta in coda; si aspetta solo che la scena sia pronta.
- **Chat e voce** (`App.tsx`): i comandi con prefisso esplicito aprono Studio
  sulla scheda Stanze e avviano l'azione o il movimento:
  - «vai in cucina», «vai in bagno», «vai in sala giochi»,
    «vai in camera da letto», «vai in giardino», «vai in biblioteca»,
    «vai in officina», «vai in spiaggia», «vai nello spazio»;
  - «stanza, mangia», «stanza, bevi», «stanza, gioca con la palla»,
    «stanza, costruisci», «robottino, laviamoci le mani», «stanza, dormi»,
    «stanza, fai il bagno», «stanza, annaffia», «stanza, raccogli»,
    «stanza, leggi», «stanza, ordina», «stanza, ripara», «stanza, dipingi»,
    «stanza, castello di sabbia», «stanza, naviga», «stanza, esplora»,
    «stanza, saluta gli alieni»;
  - «stanza, ferma» / «robottino, ferma»;
  - frasi contestuali riconosciute senza prefisso perché nominano oggetto o
    stanza: «fai il bagno», «vai nel gabinetto», «dormi nel letto»,
    «mangia in cucina», ecc. Hanno precedenza sul registro vocale.
  Il prefisso evita di rubare frasi ad altre funzioni: «dormi» da solo resta
  alle micro-interazioni (e «stanza di notte» alla personalizzazione), mentre
  «stanza, dormi» o «dormi nel letto» avviano l'azione Dormire; «vai in
  camera da letto» cambia stanza e non fa dormire perché il nome della stanza
  viene tolto prima di cercare l'azione.

## Correzioni

- `cf6fce2`: pannello Stanze compatto (stanze in riga scorrevole, oggetti
  compatti, aiuti lunghi solo su schermi larghi); messaggio della stanza
  all'apertura della scheda; aggiunti `gabinetto` e `usare_bagno` alle liste
  ammesse del ponte (prima l'azione «Fare il bagno» veniva scartata in
  silenzio e non arrivava alla scena 3D); i comandi Stanze rifiutati non
  restano più in coda; durata di `giocare` allineata a 1,8 s tra TS e scena;
  rete di sicurezza con `stanza-annulla` e reset su `visibilitychange`.
- `0bed455`: Robottino ridotto nelle Stanze (prima 0,5, poi 0,32) e collisioni con gli oggetti;
  nuovo gabinetto 3D in Bagno con azione «Fare il bagno»; frasi contestuali
  senza prefisso (`dormi nel letto`, `mangia in cucina`, `fai il bagno`,
  `vai nel gabinetto`) con precedenza sul registro vocale.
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

- `npm test`: tutti i test superati (0 falliti), inclusi gli **11 test
  Stanze** (`tests/stanze.test.mjs`): 9 stanze e 17 azioni, macchina a stati,
  comandi locali, scena 3D e ponte, scala 0.32 e collisioni, gabinetto e frasi
  contestuali, Studio/Animazioni, pannello compatto, coerenza durate/movimenti
  ed espressioni tra TS e scena 3D, rete di sicurezza e `visibilitychange`,
  ponte senza retry sui comandi rifiutati e liste del ponte complete.
- `npm run typecheck`: ok (24 dicembre 2026).
- `npm run build`: ok, 17 URL in precache.
- Prova in Chrome headless (24 dicembre 2026) su pannello compatto:
  - a 390×844 la scheda Stanze occupa 38–42% dello schermo (prima 46%) senza
    scorrimento verticale; tutte le 9 stanze e i loro oggetti sono a portata;
  - tocco su «Gabinetto · Fare il bagno»: il comando arriva alla scena 3D
    (`__robottinoStanzaAction` → `true`), l'azione finisce da sola e la rete
    di sicurezza non scatta;
  - Chat `stanza, fai il bagno` apre Bagno ed esegue l'azione 3D;
  - un secondo `stanza-azione` inviato al ponte mentre il primo è in corso
    viene rifiutato e non viene ritentato;
  - `visibilitychange` verso `hidden` chiama `__robottinoAnnullaStanza`,
    riporta il pannello a «Torna al centro» e riattiva gli oggetti.
- Anteprima locale: vedi `docs/PROVA-TELEFONO-STANZE.md` per la prova sul
  telefono di Betty.

## Non ancora verificato

- Prova visiva e di fluidità su telefono reale delle 9 stanze, del cammino
  fino all'oggetto e ritorno, del tocco libero, della scala ridotta e delle
  collisioni, del pannello compatto e della regola «un tocco non interrompe
  l'azione».
- WebGL e fluidità su Galaxy A15 reale (il pannello compatto e le collisioni sono
  stati verificati solo in Chrome headless sul computer).
- Offline dopo il deploy e comportamento su iOS/Android reali.
- Riconoscimento vocale interamente offline: il parser locale lavora sulle
  parole riconosciute, ma il riconoscimento vocale usa quello già presente
  nell'app (Web Speech del browser) e non è garantito senza rete.
- Il prototipo originale non era disponibile: nomi, frasi e gesti delle
  azioni (compreso «Fare il bagno» / gabinetto) restano una proposta da
  confermare con Betty.

Nessuna modifica a `main` o `gh-pages`.
