# Robottino Adult — Fase 5 offline/installabile

Data: 17 dicembre 2026  
Stato: implementata e testata localmente; pubblicazione, installazione reale
sul telefono e merge restano da verificare/autorizzare separatamente.

## Che cosa è stato aggiunto

- Manifest PWA italiano (`app/public/manifest.webmanifest`): nome
  “Robottino Adult”, nome breve “Robottino”, descrizione, `lang: it`,
  `display: standalone`, `orientation: any`, colori tema/sfondo coerenti
  con l'avatar e percorsi relativi `start_url`/`scope`.
- Icone locali generate proceduralmente dal design stabilito dell'avatar
  (testa grande bianco-azzurra, faccia blu notte, occhi ad arco ciano,
  corpo compatto e simbolo `>-`): misure 72–512 px, maskable 192/512,
  Apple touch 180 e favicon 16/32. Nessun marchio esterno.
  Rigenerazione: `npm run icons`.
- Service worker generato dopo la build da
  `scripts/generate-service-worker.mjs`: la lista di precache deriva dai
  file reali in `dist/` e include app shell, JS/CSS, schede Animazioni e
  Personalizzazione, manifest, icone, pagina offline e tutti i 12 sfondi.
  La versione cache è un hash dei contenuti.
- Registrazione solo nella build di produzione servita via HTTPS, con
  script e scope relativi: funziona sotto `/robottino-adult/` su GitHub
  Pages senza hard-coding del nome repository.
- Indicatore discreto Online/Offline in alto a sinistra, pulsante
  **Installa** quando il browser offre `beforeinstallprompt`, istruzioni
  Android/iPhone quando il prompt non è disponibile e pulsante
  **Aggiornamento pronto** quando un nuovo service worker è in attesa.
- Pagina `offline.html` italiana come fallback se la copia locale
  dell'app non è ancora disponibile.

## Strategia cache e aggiornamenti

- Installazione: precache completo con richieste `cache: reload`, così una
  nuova versione non viene riempita da una vecchia cache HTTP.
- Navigazioni: network-first con timeout breve; online si riceve la shell
  aggiornata, offline si usa `index.html` in cache e, in ultima istanza,
  `offline.html`.
- Asset Vite con hash nel nome: cache-first, perché immutabili.
- Sfondi, icone, manifest e altri file same-origin: stale-while-revalidate
  con cache runtime limitata a 80 voci; non restano vecchi per sempre.
- Un aggiornamento non si attiva a sorpresa durante l'uso: resta in attesa
  finché Betty tocca **Aggiornamento pronto**. All'attivazione vengono
  eliminate tutte le vecchie cache `robottino-adult-*`.
- Le immagini personali restano Blob/IndexedDB locali e non passano dal
  service worker. Personalizzazione, configurazioni e memoria restano nei
  loro archivi locali esistenti.

## Privacy e limiti

- Nessun analytics, nessuna API, nessun account e nessuna intercettazione
  cross-origin nel service worker.
- Il primo caricamento deve avvenire online. Se l'utente cancella dati del
  sito/cache, browser o sistema possono rimuovere anche la copia offline.
- Avatar, personalizzazione, chat locale, sfondi inclusi e memoria locale
  sono pensati per funzionare offline dopo il primo caricamento completo.
- Sintesi e soprattutto riconoscimento vocale dipendono dal browser:
  il riconoscimento può usare un servizio online del fornitore e **non è
  garantito offline**. L'app non salva l'audio.
- L'installazione reale su Android/iPhone, l'icona in Home, l'apertura
  standalone e l'aggiornamento su rete reale restano da provare sul
  telefono di Betty; i test headless non li sostituiscono.

## Come provare sul telefono (dopo pubblicazione)

1. Aprire il link fresco HTTPS e attendere che Robottino sia visibile.
2. Toccare **Installa** se presente; altrimenti seguire le istruzioni
   Android/iPhone mostrate dall'app.
3. Chiudere e riaprire Robottino dall'icona in Home.
4. Attivare la modalità aereo, riaprire l'app e provare Movimenti,
   Personalizza → Sfondo spiaggia/stanza, Chat `Balla` e Memoria.
5. Disattivare la modalità aereo: l'indicatore deve tornare Online.
6. Segnare OK / NO / NON TESTATO per installazione, icona, apertura
   offline, fluidità, voce e microfono.

## Build

```bash
npm run icons   # solo se si vogliono rigenerare le icone
npm run build   # tsc + Vite + generazione dist/sw.js
```
