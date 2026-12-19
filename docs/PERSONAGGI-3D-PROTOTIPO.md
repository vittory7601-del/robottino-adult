# Personaggi 3D — prototipo isolato

Data: 18 dicembre 2026  
Base: `fase-11-snello-moderno` v0.17.0, testa pubblicata `0d7bbc8`  
Branch proposto: `personaggi-prototipo`  
Stato: prima consegna locale + correzioni collaudo (bootstrap read-only,
landscape mobile, code/maschere) + modifica Betty 18 dic 20:45 (maschere
senza bordo e colore abbinato, pancia pulita) + Betty 18 dic 21:05
«Ora fai restanti personaggi»: aggiunti Principessa, Unicorno, Dinosauro,
Leoncino, Cagnolino, Pulcino. Selettore completo a 10 personaggi.
Betty 19 dic 01:18 «Continua con le animazioni»: esposti tutti gli
11 movimenti reali del rig per tutti i 10 personaggi (aggiunti Cammina,
Inchino, Seduto, Bravo), con follow-through secondario leggero di
orecchie/code/criniera in Cammina/Balla/Salta. Betty 19 dic 01:21
«Manca salta»: Salta reso chiaramente visibile senza scorrimento nascosto
in portrait/landscape/desktop. Betty 19 dic 01:45: corpo dei 9 personaggi
dello stesso colore della maschera e maschera in avanti al livello del
viso; Robottino originale invariato (conferma Betty).
Non pubblicato in questa passata, nessun merge. Galaxy A15 **NON TESTATO**.

## Obiettivo

Prototipo funzionante con 10 personaggi: Robottino originale, Gattino,
Orsetto, Coniglietto, Principessa, Unicorno, Dinosauro, Leoncino,
Cagnolino e Pulcino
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
- accessori esistenti nascosti durante i personaggi per evitare
  sovrapposizioni, ripristinati tornando a Robottino;
- maschera forzata Classica per i personaggi: occhi ciano piccoli e
  ravvicinati, nessuna bocca umana; dettagli animale sotto/sopra gli occhi,
  senza coprirli. **Niente bordo/montatura per i personaggi** (Betty
  18 dic 20:45, esteso 21:05 ai restanti sei): geometria `MaskSetting`
  nascosta per tutti i personaggi non originali, palette `border` uguale
  a `mask`, volto colorato abbinato (Gattino `#b85c38`, Orsetto
  `#6f421f`, Coniglietto `#6d5aa8`, Principessa `#9b4d86`, Unicorno
  `#7c5cbf`, Dinosauro `#3e7d4e`, Leoncino `#c47a1e`, Cagnolino
  `#7a4a2b`, Pulcino `#d99a16`) e `FacePlate`
  appena allargata a riempire l'apertura testa (Gattino 1,08×1,02 larga,
  Orsetto 1,05×1,08 quasi tonda, Coniglietto 1,04×1,12 stretta/alta).
  Robottino ripristina 1×1, montatura, palette e maschera precedenti;
  Classica/Con viso/Dolce intatte;
- **corpo colore maschera** (Betty 19 dic 01:45): per i 9 personaggi
  `palette.body === palette.mask`; il materiale peluche condiviso colora
  testa, torso, braccia, mani, gambe e piedi nella tinta del volto,
  simbolo `>-` ciano luminoso e cuoricino restano leggibili, pancia
  pulita. Robottino originale escluso: palette e aspetto precedenti
  ripristinati esattamente tornando a Robottino;
- **maschera in avanti al livello del viso** (Betty 19 dic 01:45):
  `FacePlate` e occhi avanzano di 0,075 rispetto alla posizione incassata
  originale (fronte maschera circa z 0,415 contro fronte testa 0,409),
  senza bordo/montatura e senza sporgere come scatola staccata.
  Muso/becco/guance/dettagli slot mask erano già a z 0,42-0,50 e restano
  aderenti/leggibili in tutti i movimenti. Robottino ripristina le
  posizioni originali incassate con montatura;
- **pancia/petto puliti**: slot `outfit: 'none'` per tutti i personaggi,
  nessun collare, campanella, gilet, sciarpa, salopette, fiocco, bottoni,
  gonna o oggetto staccato/non aderente sul torso. Sul torso resta solo la
  coda (o le ali laterali del Pulcino) agganciata lateralmente/
  posteriormente; Principessa non ha coda né mantellina. Simbolo `>-` e
  cuoricino esistente liberi; il cuore
  conserva la visibilità scelta in personalizzazione.

## Personaggi

### Robottino

Originale invariato, nessuno slot aggiunto. Palette, maschera e accessori
precedenti ripristinati.

### Gattino

- corpo e maschera albicocca/corallo senza bordo, maschera in avanti;
- strisce fronte marrone scuro, musetto crema, nasino rosa, baffi ciano corti;
- orecchie triangolari albicocca con interno crema;
- coda curva laterale/posteriore con punta crema e strisce;
- nessun oggetto su collo/pancia/petto;
- cuscinetto crema sulla mano destra.

### Orsetto

- corpo e maschera miele/marrone senza bordo, maschera in avanti, sopracciglia miele;
- muso crema, naso marrone, guance miele;
- orecchie grandi tonde miele con interno crema;
- coda corta sferica crema sul fianco sinistro basso, leggermente
  visibile frontalmente/tre quarti senza attraversare corpo o braccio;
- nessun oggetto su collo/pancia/petto;
- cuscinetto crema sulla mano destra.

### Coniglietto

- corpo e maschera lavanda senza bordo, maschera in avanti, ciuffo lavanda chiaro;
- musetto bianco, nasino/guance rosa, Classica senza bocca e senza denti;
- orecchie lunghe lavanda/perla con interno rosa, destra con punta piegata;
- ponpon bianco sul fianco sinistro basso con ombra rosa, leggermente
  visibile frontalmente/tre quarti senza attraversare corpo o braccio;
- nessun oggetto su collo/pancia/petto;
- cuscinetto rosa sulla mano destra.

### Principessa

- corpo e volto rosa/porpora senza bordo, maschera in avanti, guance rosa, ciglia piccole;
- corona oro aderente alla sommità testa: fascia, cinque punte, gemme
  incastonate; frangia a festoni e ciocche laterali aderenti, occhi liberi;
- nessuna gonna, mantellina o oggetto su pancia/petto; nessuna coda;
- cuscinetto stellina oro sulla mano destra.

### Unicorno

- corpo e volto lavanda senza bordo, maschera in avanti, musetto chiaro, narici, guance rosa;
- corno oro centrato con base aderente e anelli a spirale, orecchie
  piccole, ciuffo e criniera arcobaleno morbida aderente ai lati/retro
  testa senza coprire il volto;
- coda arcobaleno laterale/posteriore con ciuffi colorati;
- nessun oggetto su pancia/petto; cuscinetto rosa sulla mano destra.

### Dinosauro

- corpo e volto verde senza bordo, maschera in avanti, creste sopracciliari morbide, musetto chiaro,
  narici, guance verdi; niente denti spaventosi;
- placche morbide aderenti ad arco sulla sommità testa, visibili anche
  frontalmente, e sulla coda spessa laterale/posteriore;
- nessun oggetto su pancia/petto; cuscinetto crema sulla mano destra.

### Leoncino

- corpo e volto miele/arancio senza bordo, maschera in avanti, muso crema, naso marrone, puntini baffi;
- criniera folta ad anello intorno alla testa, dietro il volto e aderente,
  orecchie tonde davanti alla criniera;
- coda lunga laterale/posteriore con ciuffo marrone;
- nessun oggetto su pancia/petto; cuscinetto crema sulla mano destra.

### Cagnolino

- corpo e volto caramello/marrone senza bordo, maschera in avanti, macchia scura intorno all'occhio
  destro dietro l'occhio luminoso, muso crema, naso marrone, lentiggini;
- orecchie lunghe cadenti aderenti ai lati della testa con interno chiaro;
- coda curva laterale/posteriore con punta crema;
- nessun oggetto su pancia/petto; cuscinetto crema sulla mano destra.

### Pulcino

- corpo e volto giallo caldo senza bordo, maschera in avanti, guance arancio, ciglia piccole;
- ciuffo di tre piume morbide sulla sommità;
- becco arancio piccolo integrato al centro basso del volto, base
  aderente alla maschera, non staccato;
- ali piccole piatte aderenti ai lati del corpo, mai sulla pancia;
  coda di piume corta posteriore;
- cuscinetto arancio sulla mano destra.

Proporzioni conservate: testa grande, maschera colorata senza bordo per gli
personaggi (blu notte originale per Robottino), occhi
ciano piccoli e ravvicinati, Classica senza bocca, corpo corto a pera,
simbolo `>-`, braccia corte, gambe piccole, niente proporzioni umanoidi.
Nota: nella scheda esistente testa e corpo condividono un unico materiale
peluche; con la regola Betty 19 dic 01:45 questo significa che nei
personaggi testa, torso, braccia e gambe prendono tutti il colore della
maschera, mentre Robottino originale resta invariato. Orecchie, code,
criniere e cuscinetto mano conservano i loro accenti aderenti.

## UI prototipo

- personaggio intero in primo piano;
- pannello discreto in basso: 10 personaggi, 11 movimenti e 6 espressioni
  sempre visibili senza scorrimento nascosto. Portrait/desktop:
  personaggi griglia 5×2, movimenti 6+5, espressioni 6, pannello circa
  204px e area personaggio sopra (`#app` bottom 208px);
- movimenti completi del rig per tutti i 10 personaggi: Fermo, Saluta,
  **Cammina**, Balla, Salta, Sì, No, **Inchino**, **Seduto**, **Bravo**,
  Abbraccio. Sono i movimenti reali già presenti nella scheda
  (`idle/wave/walking/dance/jump/yes/no/bow/sitting/bravo/hug`), con
  dissolvenza pose e molla criticamente smorzata esistenti: cambio
  movimento senza scatti, Seduto con blend più lungo (0,95s);
- espressioni: Felice, Calmo, Sorpreso, Triste, Ascolta, Parla;
- follow-through secondario leggero solo nel prototipo generato:
  rotazioni piccolissime degli slot `ears`/`tail` già agganciati a
  testa/torso durante Cammina/Balla/Salta, inviluppo smorzato in entrata
  e uscita, ampiezze massime orecchie 0,034 rad e code 0,055 rad
  (ridotte per corona/corno/cresta/criniera). Nessuna geometria nuova,
  nessun oggetto sulla pancia, simbolo/cuore liberi;
- portrait mobile e desktop;
- framing per personaggio: portrait Coniglietto/Unicorno scala 0,80,
  Principessa/Leoncino 0,82 (corona/criniera), altri 0,84; desktop scala
  0,84 e FOV per altezza (Coniglietto 38°, Unicorno 36°, Leoncino 33°,
  Principessa 32°, Dinosauro/Pulcino 31°); **landscape mobile**
  (altezza ≤540px, es. 844×390): pannello compatto su tre righe
  (10 personaggi, 11 movimenti, 6 espressioni), circa 102px, scala
  canvas 0,90 con origine 63% e FOV per altezza reale +2° di
  compensazione (Robottino 34°, Gattino 38°, Orsetto 37°,
  Coniglietto 41°, Principessa 37°, Unicorno 40°, Dinosauro 36°,
  Leoncino 38°, Cagnolino 35°, Pulcino 36°): tutti grandi, interi e in
  primo piano, 27 controlli raggiungibili senza scorrimento, stato a
  sinistra senza coprire la testa;
- `prefers-reduced-motion`: movimenti diversi da Fermo disabilitati nel
  prototipo, follow-through secondario a zero e stato dichiarato in UI.
  Il respiro/idle interno della scheda resta quello esistente.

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
- headless Chromium mobile/desktop: cambio 10 personaggi ripetuto, slot unici,
  movimenti/espressioni, screenshot, 0 richieste esterne, 0 errori console;
- headless animazioni: matrice 10 personaggi × 11 movimenti portrait,
  copertura movimenti nuovi landscape/desktop, sequenze screenshot
  Cammina/Inchino/Seduto/Bravo, ingombro proiettato sopra il pannello,
  altezza rispetto al pavimento, transizioni, reduced-motion,
  storage read-only sentinella.

Evidenze fuori repo:
`workspace/your_files/robottino-adult/check-personaggi-prototipo-18dic/`
con report, headless JSON, screenshot/contact sheet e diff; passata
animazioni in `animazioni/` nella stessa cartella.

Galaxy A15 reale: **NON TESTATO** — fluidità, leggibilità pannello, orecchie
lunghe/corona/corno in portrait, code durante rotazione, batteria/calore e tocco restano da
verificare da Betty.

## Piano integrazione dopo approvazione Betty

Solo dopo prova telefono e approvazione esplicita:

1. Portare `character-system.js` nel ponte runtime di `AvatarFrame.tsx`,
   iniettandolo nello stesso scope scheda come fa il generatore prototipo.
2. Estendere liste chiuse:
   - `CharacterId` con i 10 ID del selettore prototipo;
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

- Robottino + 9 personaggi, slot unici e dispose; i sei restanti del
  vecchio elenco (Principessa, Unicorno, Dinosauro, Leoncino, Cagnolino,
  Pulcino) ricostruiti con dettagli aderenti: corona/capelli senza gonna
  né oggetto pancia, corno+criniera arcobaleno, placche testa-coda,
  criniera ad anello, orecchie cadenti+macchia occhio, becco integrato+
  ali laterali. Niente disco pancia, niente code generiche uguali,
  niente nasi/becco staccati;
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
