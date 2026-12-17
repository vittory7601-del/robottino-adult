# Robottino Adult

Progetto ricreato da zero il 17 dicembre 2026, dopo la cancellazione del
repository precedente decisa da Betty. Assistente personale con avatar 3D
animato, voce naturale, memoria persistente e intelligenza locale.
Nessun servizio a pagamento, nessuna API key: funzionamento locale/offline.

## Stato — Fase 1

- Avatar 3D già pronto, spostato in `app/src/avatar/` senza riscriverlo:
  - `scheda-animazioni-v4.html` — movimenti, espressioni, gambe personalizzabili
  - `scheda-personalizzazione-v23.html` — nome, colori, aspetto, accessori
  - Le due schede sono importate dal componente principale
    (`app/src/avatar/AvatarFrame.tsx`) come moduli HTML e mostrate con
    `srcDoc`; la libreria 3D è incorporata nei file, nessun CDN.
- Il personaggio resta sempre visibile in primo piano: chat, pannelli e
  schede in basso occupano una riga propria del layout e non lo coprono mai.
  Quando un pannello si apre, l'area dell'avatar si riduce e il personaggio
  sale e si rimpicciolisce leggermente.
- Movimenti ed espressioni sono comandati dall'app con messaggi controllati
  (`postMessage` con valori in lista chiusa, stessa origine).
- Le personalizzazioni sono salvate sul dispositivo (`localStorage` delle
  schede, con autosalvataggio e codice delle scelte). Limite noto: possono
  sparire se si cancellano i dati del sito/browser; il codice delle scelte
  permette di ripristinarle.
- Limite noto: la tastiera reale non è ancora stata provata sul telefono
  (solo simulazione con altezza ridotta).

## Comandi

```bash
npm install
npm run dev        # sviluppo locale
npm run typecheck  # controllo tipi
npm run build      # build di produzione in dist/
```

## Regole del progetto

1. Non modificare direttamente `main`.
2. Nessun merge senza autorizzazione esplicita di Betty.
3. Lavorare su branch separati.
4. Non cancellare funzionalità già sviluppate.
5. Nessun servizio a pagamento, API key o abbonamento.
6. Preferire funzionamento locale e offline.
7. Non dichiarare test superati senza averli eseguiti.
8. Conservare il lavoro esistente e documentare ogni modifica.

Dettagli di integrazione: `docs/AVATAR-INTEGRATION.md`.
