# Integrazione avatar — Fase 1

## Come è fatto

- Le schede standalone originali di Betty sono in `app/src/avatar/`,
  byte-identiche agli originali (verificato con checksum alla copia):
  `scheda-animazioni-v4.html`, `scheda-personalizzazione-v23.html`.
- `AvatarFrame.tsx` le importa con `?raw` e le mostra in un `iframe srcDoc`.
  Vantaggi: libreria 3D incorporata (nessun CDN, funziona offline), codice
  avatar non riscritto, personalizzazioni in `localStorage` condivise tra le
  due schede perché stessa origine.
- Un piccolo ponte viene aggiunto a runtime (i file su disco non cambiano):
  - accetta solo messaggi `postMessage` dalla stessa origine con
    `source: 'robottino-app'`;
  - movimenti ammessi: idle, wave, walking, dance, jump, yes, no, bow,
    sitting, bravo, hug;
  - espressioni ammesse: felice, calmo, sorpreso, triste, ascolta, parla;
  - il ponte clicca i pulsanti propri della scheda (`data-motion`,
    `data-expression`), quindi la logica dell'avatar resta quella originale;
  - i collegamenti incrociati tra le schede diventano messaggi di cambio
    vista all'app, invece di link a file inesistenti nell'app.

## Regola di layout (personaggio sempre in primo piano)

`App.tsx` usa una griglia a righe: area avatar, pannello (se aperto), barra
in basso. Il pannello non è sovrapposto: occupa spazio proprio, l'area
dell'avatar si riduce e il personaggio sale e si rimpicciolisce leggermente
nel canvas responsivo della scheda. Chat e pannelli non possono coprirlo.

## Limiti noti / da verificare sul telefono

- La chat è un segnaposto di Fase 1: reagisce con espressioni, non risponde
  ancora da assistente.
- Da provare sul telefono di Betty: apertura pannelli, tastiera aperta,
  rotazione schermo, salvataggio personalizzazioni, tempi di caricamento
  (ogni scheda pesa circa 740 KB con la libreria 3D incorporata; ne viene
  caricata una alla volta).
- Se in futuro l'avatar verrà convertito in componente React nativo, le
  schede restano il riferimento visivo approvato da Betty.
