# Cinque ambienti 3D — Robottino Adult

Branch: `feat/robottino-behavior-engine`

## Ambienti

Cinque ambienti completi e selezionabili da **Personalizza → Sfondo →
Ambienti 3D completi** oppure con comando vocale silenzioso:

1. **Salotto** — finestra con tende, quadro, orologio, libreria, divano,
   poltrona, tavolino, lampada e pianta.
2. **Giardino** — cielo, sole, nuvole, colline, staccionata, alberi,
   cespugli, fiori, panchina, casetta degli uccelli, laghetto e farfalla.
3. **Spiaggia** — mare, onde, riva, palme, ombrellone, asciugamano,
   secchiello, palla, barca, granchio e conchiglie.
4. **Biblioteca** — scaffali con libri, finestra, scala, poltrona da
   lettura, tavolo con libro e lampada, mappamondo e orologio a pendolo.
5. **Spazio** — piattaforma luminosa, stelle, pianeta con anelli, luna,
   razzo, console, satellite, asteroidi, pilastri luminosi, cometa, cassa
   e antenna.

Comandi vocali esempi: “vai in salotto”, “vai in giardino”, “metti
spiaggia 3D”, “vai in biblioteca”, “vai nello spazio”. Il comando è
eseguito in silenzio, senza conferma e senza seconda voce.

## Geometria, luci e primo piano

- Modulo separato `app/src/avatar/environments-3d.js`, iniettato nell'app
  e nell'anteprima prima di audio spaziale, memoria e Behavior Engine.
- Nessun modello, texture o asset esterno: geometrie Three.js procedurali
  originali, geometrie di base condivise e materiali colorati riusati.
- Ogni ambiente è costruito solo alla prima selezione e poi riusato; uno
  solo è visibile alla volta.
- Luci globali hemisphere/key/fill/rim cambiano per ambiente; ogni ambiente
  ha anche una luce locale. Ombre morbide esistenti, ricevute da pavimenti
  e mobili, con caster limitati per Galaxy A15.
- Robottino resta grande, intero e in primo piano al centro. Mobili e
  oggetti principali stanno dietro (`z <= -1.05`) o ai lati; tappeti,
  sentiero, asciugamano e piattaforma sono bassi sul terreno. Nessun mobile
  attraversa il personaggio.
- Scala automatica ambiente 3D: `0.90`, quota piedi `-0.045`, ombra di
  contatto dedicata. Le scelte Grande/Media/Piccola esistenti restano
  disponibili e mantengono i piedi sul terreno.

## Interazioni

Mobili e oggetti principali sono toccabili con raycasting sul canvas.
Un tocco breve, distinto dal trascinamento per ruotare Robottino, produce:

- piccolo impulso visivo dell'oggetto;
- movimento coerente di Robottino (seduto, pensa, saluta, salta, raccoglie,
  ombrello, giro, passo laterale e altri);
- suono spaziale posizionato sull'oggetto, solo se Betty ha attivato i
  Suoni 3D;
- stato testuale nel pannello Sfondo.

Le lampade di salotto e biblioteca si accendono/spengono davvero,
incluse luce puntiforme ed emissive di paralume/bulbo.

## Animazioni ambiente

- Salotto: tende, pianta, lancette.
- Giardino: nuvole, foglie/fiori, laghetto, ali e volo farfalla.
- Spiaggia: onde, riva, palme, barca, palla e granchio.
- Biblioteca: libro, lampada, mappamondo, lancette e pendolo.
- Spazio: stelle, pianeta/anelli, luna, fiamma razzo, console, satellite,
  asteroidi, luci, cometa e antenna.

Le animazioni usano lo stesso `requestAnimationFrame` della scheda e si
fermano a pagina nascosta. Pixel ratio già limitato a 1.25 su schermi
compatti e shadow map a 512.

## Audio spaziale coerente

La selezione aggiorna il profilo HRTF esistente:

- salotto → `salotto-moderno`
- giardino → `giardino-parco`
- spiaggia → `spiaggia-tropicale`
- biblioteca → `biblioteca-elegante`
- spazio → `ambiente-spaziale`

I Suoni 3D restano OFF al primo avvio e partono solo con consenso
esplicito. Nessun file audio protetto.

## Persistenza e compatibilità

- Nuovo modo `backgroundMode: 'ambiente3d'` e campo
  `environment3d: salotto|giardino|spiaggia|biblioteca|spazio`.
- Scelta salvata localmente e nelle configurazioni personalizzate, con
  validazione import.
- Stanza 3D domestica, galleria illustrata, preset e immagine personale
  restano disponibili e non vengono cancellati.
- Anteprima di controllo: `anteprima-behavior-engine.html?ambiente3d=salotto`
  e valori `giardino`, `spiaggia`, `biblioteca`, `spazio`.

## Test e limiti

`tests/environments-3d.test.mjs` costruisce tutti e cinque gli ambienti
con mock Three.js e verifica conteggi, un solo ambiente visibile,
interazioni, animazioni, luci, caster ombra, audio, UI/voce/persistenza e
anteprima esatta.

Galaxy A15 resta **NON TESTATO** per FPS, memoria GPU, calore, batteria,
tocco oggetti in PWA/iframe e resa visiva finale finché Betty non prova
sul telefono.
