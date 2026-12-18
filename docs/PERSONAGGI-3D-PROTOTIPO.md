# Personaggi 3D — prototipo isolato

Data: 18 dicembre 2026  
Base: `fase-11-snello-moderno` v0.17.0, testa pubblicata `0d7bbc8`  
Branch proposto: `personaggi-prototipo`  
Stato: prima consegna locale + correzioni collaudo (bootstrap read-only,
landscape mobile, code/maschere) + modifica Betty 18 dic 20:45 (maschere
animaletti senza bordo e colore abbinato, pancia pulita), non pubblicata in
questa passata, nessun merge. Galaxy A15 **NON TESTATO**.

## Obiettivo

Prototipo funzionante con Robottino originale, Gattino, Orsetto e Coniglietto
come personaggi/costumi modulari sullo stesso rig plush approvato. Maschere,
orecchie, code e cuscinetto mano sono geometrie Three.js reali agganciate
ai gruppi animati del rig, non overlay 2D.

Il prototipo è separato dal file già presente su `gh-pages`
`prototipi/personaggi-costumi-3d.html` di altra IA: quel file non è stato
sovrascritto né usato come sorgente. Il nuovo percorso è
`app/public/prototipi/personaggi-3d.html`, quindi in anteprima sarà
`prototipi/personaggi-3d.html` senza il suffisso `-costumi`.

## Analisi del rig esistente

Le schede avatar sono HTML autonomi con Three.js incorporato:

- `app/src/avatar/scheda-animazioni-v4.html` — circa 746 KB;
- `app/src/avatar/scheda-personalizzazione-v23.html` — circa 838 KB.

`AvatarFrame.tsx` le importa come raw HTML, le mostra in iframe `srcDoc` e
inietta a runtime un ponte `postMessage` con liste chiuse per movimenti
(`idle`, `wave`, `walking`, `dance`, `jump`, `yes`, `no`, `bow`, `sitting`,
`bravo`, `hug`) ed espressioni (`felice`, `calmo`, `sorpreso`, `triste`,
`ascolta`, `parla`). Le schede su disco restano byte-identiche.

In entrambe le schede `createArticulatedRobot(scene)` costruisce il modello
procedurale e restituisce un rig con gruppi reali:

- `root` — posizione, rotazione e squash dell'intero personaggio;
- `torso` — corpo a pera, simbolo petto `>-`, respiro, pitch/roll;
- `head` — testa grande, maschera incastonata, occhi, maschere
  Classica/Con viso/Dolce;
- `leftArm` / `rightArm` — spalle;
- `leftElbow` / `rightElbow` — gomiti, avambracci e mani;
- `leftLeg` / `rightLeg`, ginocchia e piedi.

Gli accessori esistenti confermano il modello di aggancio corretto:
fiocco/cappellino/occhiali/cuffie sono figli di `rig.head`; cuoricino e
sciarpa sono figli di `rig.torso`. Perciò seguono movimenti e scala testa.

Limite strutturale: `rig` vive nella closure `init()` della scheda. Una
pagina esterna o un iframe separato non può accedere ai gruppi testa/corpo/
braccia; potrebbe solo disegnare overlay 2D o duplicare il modello. Per
agganciare davvero gli elementi al rig serve codice nello stesso scope.

## Soluzione scelta

Non riscrivere le schede e non duplicare manualmente 700 KB:

1. `app/src/avatar/character-system.js` contiene definizioni dati, validazione,
   builder Three.js e manager con cleanup/dispose.
2. `scripts/build-character-prototype.mjs` legge la scheda animazioni,
   verifica un marker unico dopo `applyAllToUI()`, inietta il sistema
   personaggi nello scope `init()` e genera
   `app/public/prototipi/personaggi-3d.html`.
3. Il file generato è autonomo: Three.js resta quello già incorporato nella
   scheda, nessun CDN, nessun asset esterno, nessuna licenza nuova, zero spend.
4. Bootstrap **read-only** nel solo file generato (correzione collaudo):
   sonda storage con `getItem` invece di set/remove, `suppressAutosave=true`
   fin dalla dichiarazione (prima del caricamento scelte), guardia in
   `saveNow()` e `storeSet`/`storeRemove` no-op. Apertura e clic
   personaggi/movimenti/espressioni non scrivono né normalizzano la
   personalizzazione: test sentinella con campo extra byte-identico.
   Le schede su disco restano byte-identiche; il generatore verifica ogni
   sostituzione a occorrenza unica.
5. Robottino originale resta selezionabile: rimuove tutti gli slot, ripristina
   palette, tipo maschera e accessori precedenti.

Il file generato pesa circa 775 KB perché contiene la scheda completa. È il
prezzo per riusare modello, rig, movimenti ed espressioni reali senza
riscriverli. Non entra nel precache PWA essenziale: la generazione service
worker precacha solo shell, scheda animazioni base e chunk chat; il prototipo
verrebbe runtime-cache solo se aperto.

## Architettura modulare

`CharacterDefinition`:

```js
{
  id, label, description,
  palette: { body, mask, border, eyes },
  colors: { fur, furDark, inner, cream, accent, accentDark, gold, line },
  slots: { mask, ears, tail, outfit, accessory }
}
```

Slot e attach point:

| Slot | Attach point rig | Segue |
|---|---|---|
| `mask` | `rig.head` | pitch/yaw/roll testa, scala testa |
| `ears` | `rig.head` | pitch/yaw/roll testa, scala testa |
| `tail` | `rig.torso` | respiro, pitch/roll torso, root |
| `outfit` | `rig.torso` | slot previsto ma `none` per tutti: pancia pulita |
| `accessory` | `rig.rightElbow` | spalla, gomito, mano destra |

Regole anti-duplicazione:

- un solo gruppo per slot;
- ogni cambio personaggio rimuove prima tutti gli slot attivi;
- geometrie e materiali rimossi vengono disposti (`dispose()`);
- ID validati, definizioni duplicate rifiutate;
- ID sconosciuto non cambia il personaggio attivo;
- accessori esistenti nascosti durante Gattino/Orsetto/Coniglietto per evitare
  sovrapposizioni, ripristinati tornando a Robottino;
- maschera forzata Classica per i personaggi: occhi ciano piccoli e
  ravvicinati, nessuna bocca umana; dettagli animale sotto/sopra gli occhi,
  senza coprirli. **Niente bordo/montatura per gli animaletti** (Betty
  18 dic 20:45): geometria `MaskSetting` nascosta solo per
  Gattino/Orsetto/Coniglietto, palette `border` uguale a `mask`, volto
  colorato abbinato (Gattino albicocca/corallo `#b85c38`, Orsetto
  miele/marrone `#6f421f`, Coniglietto lavanda `#6d5aa8`) e `FacePlate`
  appena allargata a riempire l'apertura testa (Gattino 1,08×1,02 larga,
  Orsetto 1,05×1,08 quasi tonda, Coniglietto 1,04×1,12 stretta/alta).
  Robottino ripristina 1×1, montatura, palette e maschera precedenti;
  Classica/Con viso/Dolce intatte;
- **pancia/petto puliti**: slot `outfit: 'none'` per i tre animaletti,
  nessun collare, campanella, gilet, sciarpa, salopette, fiocco o bottoni
  sul torso. Sul torso resta solo la coda agganciata lateralmente/
  posteriormente. Simbolo `>-` e cuoricino esistente liberi; il cuore
  conserva la visibilità scelta in personalizzazione.

## Personaggi

### Robottino

Originale invariato, nessuno slot aggiunto. Palette, maschera e accessori
precedenti ripristinati.

### Gattino

- base perla, maschera albicocca/corallo senza bordo;
- strisce fronte marrone scuro, musetto crema, nasino rosa, baffi ciano corti;
- orecchie triangolari albicocca con interno crema;
- coda curva laterale/posteriore con punta crema e strisce;
- nessun oggetto su collo/pancia/petto;
- cuscinetto crema sulla mano destra.

### Orsetto

- base perla, maschera miele/marrone senza bordo, sopracciglia miele;
- muso crema, naso marrone, guance miele;
- orecchie grandi tonde miele con interno crema;
- coda corta sferica crema sul fianco sinistro basso, leggermente
  visibile frontalmente/tre quarti senza attraversare corpo o braccio;
- nessun oggetto su collo/pancia/petto;
- cuscinetto crema sulla mano destra.

### Coniglietto

- base perla, maschera lavanda senza bordo, ciuffo lavanda chiaro;
- musetto bianco, nasino/guance rosa, Classica senza bocca e senza denti;
- orecchie lunghe lavanda/perla con interno rosa, destra con punta piegata;
- ponpon bianco sul fianco sinistro basso con ombra rosa, leggermente
  visibile frontalmente/tre quarti senza attraversare corpo o braccio;
- nessun oggetto su collo/pancia/petto;
- cuscinetto rosa sulla mano destra.

Proporzioni conservate: testa grande, maschera colorata senza bordo per gli
animaletti (blu notte originale per Robottino), occhi
ciano piccoli e ravvicinati, Classica senza bocca, corpo corto a pera,
simbolo `>-`, braccia corte, gambe piccole, niente proporzioni umanoidi.
Nota: nella scheda esistente testa e corpo condividono un unico materiale
peluche. Per rispettare la proposta design, i personaggi mantengono base
perla e identità da maschera/orecchie/coda, invece di colorare tutto
il corpo. Separare testa bianco-perla da corpo azzurro/colorato richiederebbe
modificare materiali nella scheda o nel ponte di integrazione, da fare solo
dopo approvazione visiva.

## UI prototipo

- personaggio intero in primo piano;
- pannello discreto in basso: personaggi, movimenti, espressioni;
- movimenti: Fermo, Saluta, Balla, Salta, Sì, No, Abbraccio;
- espressioni: Felice, Calmo, Sorpreso, Triste, Ascolta, Parla;
- portrait mobile e desktop;
- framing per personaggio: portrait invariato (Coniglietto scala 0,80,
  altri 0,84); desktop invariato (Coniglietto FOV 38°, scala 0,84);
  **landscape mobile** (altezza ≤540px, es. 844×390): pannello compatto
  su due righe alto ~75px, area personaggio 310px, scala canvas 1,06 con
  origine 63% e FOV per altezza reale incluse orecchie (Robottino 32°,
  Gattino 36°, Orsetto 35°, Coniglietto 39°): tutti grandi, interi e in
  primo piano, orecchie intere con margine, 17 controlli raggiungibili
  senza scorrimento, stato a sinistra senza coprire la testa;
- `prefers-reduced-motion`: movimenti diversi da Fermo disabilitati nel
  prototipo e stato dichiarato in UI. Il respiro/idle interno della scheda
  resta quello esistente.

## File toccati / non toccati

Nuovi/modificati in questa consegna locale:

- `app/src/avatar/character-system.js` — nuovo sistema modulare;
- `scripts/build-character-prototype.mjs` — nuovo generatore prototipo;
- `app/public/prototipi/personaggi-3d.html` — prototipo generato;
- `tests/character-system.test.mjs` — test puri/fake rig;
- `package.json` — script `build:characters`, test personaggi aggiunto;
- `docs/PERSONAGGI-3D-PROTOTIPO.md` — questo documento.

Non toccati:

- `app/src/avatar/scheda-animazioni-v4.html`;
- `app/src/avatar/scheda-personalizzazione-v23.html`;
- `app/src/avatar/AvatarFrame.tsx`;
- `main`, PR #10, PR #11;
- prototipo gh-pages `prototipi/personaggi-costumi-3d.html`;
- nessuna cancellazione, nessun merge, nessuna pubblicazione GitHub in questa
  consegna locale.

## Test previsti / evidenze

- `npm run build:characters`;
- `node tests/character-system.test.mjs`;
- `npm test`, `npm run typecheck`, `npm run build`;
- headless Chromium mobile/desktop: cambio 4 personaggi ripetuto, slot unici,
  movimenti/espressioni, screenshot, 0 richieste esterne, 0 errori console.

Evidenze fuori repo:
`workspace/your_files/robottino-adult/check-personaggi-prototipo-18dic/`
con report, headless JSON, screenshot/contact sheet e diff.

Galaxy A15 reale: **NON TESTATO** — fluidità, leggibilità pannello, orecchie
lunghe in portrait, coda durante rotazione, batteria/calore e tocco restano da
verificare da Betty.

## Piano integrazione dopo approvazione Betty

Solo dopo prova telefono e approvazione esplicita:

1. Portare `character-system.js` nel ponte runtime di `AvatarFrame.tsx`,
   iniettandolo nello stesso scope scheda come fa il generatore prototipo.
2. Estendere liste chiuse:
   - `CharacterId = 'robottino' | 'gattino' | 'orsetto' | 'coniglietto'`;
   - comando `{ type: 'character', value: CharacterId }`;
   - validazione parent e bridge, ID sconosciuto ignorato con errore onesto.
3. Aggiungere selezione personaggio in Personalizza/Movimenti con pannello
   discreto/a scomparsa; Robottino sempre intero e in primo piano.
4. Salvare scelta solo localmente, inclusa in backup solo se Betty approva;
   escludere eventuali dati non necessari.
5. Comandi voce/testo Fase 12A: “Diventa Gattino”, “Torna Robottino”, ecc.,
   con annulla e ambiguità sicure.
6. Valutare separazione materiale testa/corpo se Betty vuole testa
   bianco-perla anche con corpo animale colorato.
7. Test unitari bridge, headless entrambe le schede, screenshot, prova Galaxy
   A15 prima di qualsiasi merge.

## Branch e PR raccomandati

Creare `personaggi-prototipo` dalla testa corrente
`fase-11-snello-moderno` (`0d7bbc8`), non da `fase-8-visione` e non da `main`
vecchia lettura: `main` contiene Fasi 1–9, ma Fase 10/11/12A/micro sono su
PR #11.

PR separata raccomandata **verso `fase-11-snello-moderno`**, non verso `main`:
così il diff mostra solo personaggi, non duplica tutta PR #11 e non anticipa
merge in `main`. Se Betty vuole PR verso `main` per valutazione esterna, va
dichiarato che includerebbe anche il lavoro PR #11 non ancora mergiato.
Nessun merge senza autorizzazione esplicita di Betty per quel merge specifico.


## Riferimenti vincolanti Betty

- `piano-alleggerimento-animazioni.md`: moduli lazy, dispose al cambio,
  niente duplicati, pixel ratio/ombre prudenti, precache essenziale.
  Nel prototipo: builder personaggio eseguito solo alla selezione, dispose
  completo slot, pixel ratio massimo 1,25, shadow map 512, geometrie con
  segmenti ridotti, nessun secondo renderer, prototipo fuori precache
  essenziale. Frame-rate adattivo/pausa rendering restano intervento sul loop
  condiviso, non forzati nel prototipo per non stravolgere la scheda.
- `design-personaggi-18dic/proposta-design-personaggi.md`: identità sopra
  descritte, riconoscibilità da testa/maschera, simbolo libero, Classica senza
  bocca/denti, orecchie coniglio intere.

## Differenze dal prototipo gh-pages esistente

Ispezione separata del prototipo `prototipi/personaggi-costumi-3d.html`:
10 costumi sullo stesso modello, ma UI mobile copre orecchie/braccio/coda;
Gattino con orecchie ovali poco feline; Orsetto con coda lunga e senza muso;
Coniglietto con coda curva non ponpon; disco pancia sopra simbolo petto;
stessa coda ad arco quasi per tutti; nasi ovali staccati; baffi attraverso il
volto; accessori intersecanti orecchie/cappello/cuffie/fiocco; sciarpa ovale
sul petto; simboli espressione/fumetti disancorati; retro/profilo piatti;
autosalvataggio che può sovrascrivere scelte.

Correzioni in questo sistema:

- solo Robottino + 3 personaggi richiesti, slot unici e dispose;
- orecchie gatto triangolari, orso tonde grandi, coniglio lunghe con punta
  piegata; code tutte diverse: curva gatto, corta orso, ponpon coniglio;
- muso orso integrato, baffi gatto corti luminosi ai lati, nasi aderenti;
- nessun disco pancia e nessun outfit sul torso: pancia pulita, simbolo
  `>-` e cuore liberi;
- accessori esistenti nascosti durante i personaggi, niente intersezioni con
  cappello/cuffie/fiocco;
- UI bassa discreta e inquadratura ridotta per orecchie intere;
- bootstrap read-only: apertura senza scrittura/normalizzazione storage
  (sentinella verificata), clic senza autosalvataggio;
- nessun simbolo espressione/fumetto aggiunto disancorato: espressioni sono
  quelle reali del rig.

Limiti residui onesti: retro/profilo restano quelli del rig esistente; code
Orsetto/Coniglietto ora sporgono sul fianco sinistro e si intravedono
frontalmente, ma restano da giudicare ruotando sul telefono; la forma
maschera distinta è per proporzioni della piastra esistente, non nuova
silhouette mandorla/ovale della maschera incastonata (richiederebbe nuova
geometria nel rig, da approvare a parte).
