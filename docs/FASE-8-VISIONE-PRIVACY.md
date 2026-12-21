# Fase 8 — Visione e privacy

Copia locale derivata da Fase 7. Nessuna azione GitHub, `main` o merge in
questa implementazione locale.

## Principio

La fotocamera è spenta all'apertura. Comandi testo/voce come “apri
fotocamera”, “scatta foto”, “analizza foto” o “leggi qr” aprono solo il
pannello **Fotocamera** e spiegano il tocco necessario: non attivano mai
`getUserMedia`, non scattano e non scaricano file.

## Fotocamera e foto

- Pulsante esplicito **Attiva fotocamera**; permesso chiesto dal browser.
- Anteprima con indicatore **Fotocamera attiva**, lente/zoom digitale 1–3×,
  specchio anteprima, cambio fronte/retro e torcia solo se la traccia la
  supporta davvero.
- **Scatta foto** produce un solo scatto e spegne subito la fotocamera.
  Spegnimento anche chiudendo il pannello, nascondendo la pagina o dopo
  2 minuti.
- Alternativa: **Scegli immagine locale** (massimo 20 MB).
- La foto resta solo in memoria della sessione tramite object URL:
  mai IndexedDB, mai `localStorage`, mai upload, mai richieste esterne.
  Ricaricando la pagina non c'è più.
- **Cancella foto** revoca l'object URL e azzera canvas/analisi/codici.
- **Salva copia** è l'unica azione che scarica un PNG modificato, e richiede
  un tocco esplicito nel pannello.

## Strumenti locali

- Ruota 90°, specchia, ritaglio intera/quadrata/16:9.
- Luminosità, contrasto, saturazione e bianco e nero.
- L'originale in memoria non viene sovrascritto dalle modifiche; analisi e
  salvataggio usano la versione mostrata nel canvas.
- **Azzera modifiche** ripristina i valori iniziali.

## Analisi onesta

L'analisi è matematica locale sui pixel:

- dimensioni, megapixel, orientamento e rapporto;
- luminosità media ed etichetta;
- contrasto come deviazione standard della luminanza;
- saturazione media;
- stima semplice del dettaglio locale;
- fino a cinque colori dominanti con nome italiano approssimativo, esadecimale
  e percentuale.

Non riconosce persone, volti, oggetti, scene o testo e non inventa una
descrizione AI.

## QR e codici

Se il browser espone `BarcodeDetector`, **Leggi QR/codici** analizza
localmente l'anteprima attiva o la foto in memoria. Il contenuto viene
mostrato e può essere copiato solo su tocco; link e contenuti non vengono
aperti automaticamente.

Se `BarcodeDetector` manca, l'app lo dichiara e non inventa risultati.
Supporto e formati dipendono da browser/dispositivo.

## Errori e permessi

Permesso negato, camera assente/occupata, vincoli non supportati e contesto
non sicuro hanno messaggi italiani distinti. In ogni caso resta disponibile
la scelta di un'immagine locale.

## Offline e limiti

Dopo il primo caricamento online completo, pannello e analisi funzionano
offline perché sono codice locale incluso nella PWA. Restano da provare sul
telefono reale: permesso, qualità/rotazione della camera, torcia, zoom,
selettore immagini, posizione del download, BarcodeDetector e fluidità.
I test headless usano mock di `getUserMedia` e `BarcodeDetector`, quindi non
provano l'hardware reale.

## Aggiornamento opzionale: chiave personale Gemini 2.5 Flash-Lite

- Nel pannello Assistente è disponibile una sezione richiudibile **Gemini 2.5 Flash-Lite (chiave personale)**, **spenta di default**.
- La chiave inserita dall'utente resta solo nel browser locale (`localStorage`, chiave `robottino-adult-gemini-v1`), **non** è presente nel codice né nel bundle e **non** entra nei backup.
- Se attivata dall'utente, il pulsante **«Cosa vedi?»** invia una copia ridimensionata (JPEG, lato max 640 px) a `gemini-2.5-flash-lite` tramite header `x-goog-api-key` per descrivere oggetti, ambiente e presenza generica di persone (mai identità, età o emozioni). Se spenta o non raggiungibile, resta attiva l'analisi locale su luce e colori.
