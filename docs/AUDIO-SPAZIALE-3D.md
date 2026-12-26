# Audio spaziale 3D — Robottino Adult

Branch: `feat/robottino-behavior-engine`

## Decisione

Tutti i suoni dell'esperienza Gemini/Behavior Engine sono rifatti come
sorgenti 3D Web Audio. Non ci sono file audio, campioni, melodie o effetti
protetti: ogni suono è sintetizzato localmente con oscillatori, rumore
generato, filtri, inviluppi e riverbero a convoluzione generato sul
dispositivo.

Il modulo è `app/src/avatar/spatial-audio.js`, iniettato nell'app e
nell'anteprima dopo ambienti 3D e prima di memoria contestuale e Behavior Engine.

## Consenso, volume e mute

- **OFF al primo avvio**: nessun `AudioContext` e nessun suono prima che
  Betty attivi **Suoni 3D**.
- Se Betty ha già dato il consenso in una sessione precedente, il browser
  richiede comunque un gesto per riprendere l'audio; nessun ambiente parte
  da solo all'apertura.
- Volume effetti/ambiente e volume voce spaziale sono separati.
- **Silenzia effetti e ambiente** ferma effetti e ambience, ma lascia la
  voce Gemini udibile: il mute degli effetti non deve rendere muto
  Robottino.
- Categorie disattivabili separatamente: interfaccia, emozioni, movimenti,
  ambiente, avvisi ostacoli/sensori, voce dalla testa 3D.
- Le impostazioni sono salvate solo localmente in
  `robottino-spatial-audio-v1`; nessun audio viene salvato o inviato.

## Modello spaziale

- Ascoltatore davanti a Robottino, orientamento verso la scena.
- Ogni effetto usa `PannerNode` con `panningModel: 'HRTF'`, modello di
  distanza `inverse`, cono di emissione e orientamento.
- La voce Gemini usa lo stesso `AudioContext` del microfono/playback e
  passa da un PannerNode HRTF che segue posizione e yaw della testa 3D.
  Attenuazione e cono sono volutamente moderati per mantenere la voce
  intelligibile; una piccola componente diretta evita che sembri lontana.
- Effetti movimento hanno traiettorie: saluto laterale, giro orbitale,
  lancio in profondità, spinta/allontanamento, tira/avvicinamento,
  sguardo sinistra-destra, caduta alto-basso.
- UI: la posizione del pulsante sullo schermo viene mappata in coordinate
  3D sinistra/destra/alto/basso.
- Riverbero generato localmente con durata e quantità dipendenti
  dall'ambiente: più asciutto fuori/spiaggia, più lungo in castello/bagno.

## Catalogo rifatto

Audit prima dell'intervento: non esistevano effetti sonori UI/emozioni/
movimenti; l'unico suono era la voce Gemini collegata direttamente a
`audioCtx.destination`.

Ora sono coperti:

- interfaccia: tap, tab, toggle, conferma, annulla, errore, salva,
  elimina, slider, apertura/chiusura pannello;
- sessione: ascolto start/stop, collegamento/pensiero, Auto ON/OFF;
- memoria: salva, dimentica/elimina, export e import cifrati;
- emozioni Lab e Behavior Engine: gioia, allegria, calma, affetto,
  tristezza, rabbia, paura, sorpresa, meraviglia, curiosità, attenzione,
  confusione, concentrazione, noia, stanchezza/sonnolenza, orgoglio,
  soddisfazione, timidezza e altre voci del catalogo;
- 49 movimenti catalogo e 38 primitive della banca movimenti, inclusi
  passi alternati, applauso, salto/atterraggio, ballo, giro, abbraccio,
  calcio, punta di piedi, equilibrio, presa e lancio;
- coreografie libere: i pattern correnti vengono letti da
  `data-current-body-patterns` e suonati come sorgenti 3D;
- ostacoli camera: cautela, frenata, sterzata sinistra/destra, passo
  laterale, stop e percorso libero, posizionati per zona e vicinanza
  approssimata;
- sensori telefono: scuotimento, caduta simulata, atterraggio, passo,
  buio, batteria bassa, offline/online;
- ambienti virtuali e stanza rilevata localmente: salotto, studio,
  camera, giardino, spiaggia, montagna, inverno, spazio, aula, castello,
  caffetteria, biblioteca, cucina, soggiorno, bagno, esterno, ufficio;
- test manuali sinistra, centro, destra e giro 3D.

Durante un comando vocale silenzioso non viene aggiunta una conferma
sonora o una seconda voce: suona solo l'eventuale gesto/emozione eseguito,
se Betty ha attivato quella categoria.

## Ambiente sonoro

L'ambience è composta da due sorgenti di rumore filtrato ai lati/in
profondità più eventi sparsi sintetizzati e posizionati: uccelli e foglie
in giardino, onde/gabbiani in spiaggia, vento in montagna/inverno, hum e
beacon nello spazio, gocce in castello/bagno, tazze/mormorio in
caffetteria, pagine/orologio in biblioteca, frigorifero/tazze in cucina,
tastiera/carta in ufficio.

Se la comprensione ambiente locale è attiva e la stanza ha confidenza
almeno 45%, il profilo sonoro segue la stanza rilevata; altrimenti segue
l'ambiente virtuale selezionato. Nessuna immagine o dato grezzo viene
usato dal modulo audio: legge solo contratti astratti già esistenti.

## Sicurezza e limiti

- Pagina nascosta: ambience ed effetti attivi vengono fermati.
- Limite alle sorgenti simultanee e cooldown per evitare accumuli e
  ripetizioni fastidiose.
- Compressore dinamico finale per ridurre picchi.
- HRTF è più evidente con cuffie; con altoparlante telefono l'effetto è
  ridotto e dipende dal dispositivo.
- Galaxy A15, altoparlante, cuffie, PWA/iframe, eco microfono e consumo
  batteria restano **NON TESTATO** finché Betty non prova sul telefono.
