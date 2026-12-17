# Robottino Adult

Assistente personale con avatar 3D animato, personalizzazione, chat locale,
voce del browser e memoria controllabile sul dispositivo.

Progetto ricreato il 17 dicembre 2026 dopo la cancellazione del repository
precedente decisa da Betty. Regole stabili: spesa zero, nessuna API key,
nessun servizio a pagamento o abbonamento, preferenza per funzionamento
locale/offline, `main` mai modificato direttamente e nessun merge senza
autorizzazione esplicita di Betty.

## Stato al 17 dicembre 2026

| Fase | Stato | Contenuto |
|---|---|---|
| 1 — Avatar | In `main` | Robottino grande in primo piano, schede Animazioni/Personalizzazione con libreria 3D incorporata, controlli discreti in basso. |
| 2 — Animazioni | Branch `fase-2-animazioni`, integrata nel lavoro Fase 4 | Saluta con palmo/pollice corretti, Balla e Salta ritoccati, Abbraccio. |
| 3 — Personalizzazione | Branch `fase-3-personalizzazione`, PR #2 aperta | Nome/colori/maschere/accessori, configurazioni nominate, 12 sfondi, stanza 3D, grandezza in scena, fumetto e simboli. |
| Integrazione 2+3 | Branch `integrazione-fase2-3`, PR #3 aperta | Pose Fase 2 anche in Personalizza/stanza, senza perdere Fase 3. |
| 4 — Assistente | Branch `fase-4-assistente`, PR #4 aperta | Chat locale e comandi, voce italiana del browser, memoria locale controllabile. |

`main` resta alla Fase 1 (`732e3ca`). Le PR #2, #3 e #4 sono aperte e non
mergiate: la decisione finale di pubblicazione/merge è esclusivamente di
Betty. Questa copia locale di chiusura Fase 4 è preparata dalla Fase 4.3;
eventuale pubblicazione sul branch va verificata separatamente prima di
dichiararla online.

Anteprima di lavoro: <https://vittory7601-del.github.io/robottino-adult/>
Usare sempre il link fresco con query di versione fornito insieme alla build
da provare, perché il browser del telefono può conservare una copia vecchia.

## Che cosa sa fare

- **Avatar:** Robottino resta protagonista a figura intera; pannelli e chat
  sono discreti in basso e non devono coprire volto/corpo.
- **Animazioni e movimenti:** Saluta, Cammina, Balla, Salta, Sì, No, Inchino,
  Seduto, Bravo, Abbraccio, più espressioni.
- **Personalizza:** nome, colori, maschere Classica/Con viso/Dolce, aspetto,
  accessori, personalità, configurazioni con nome in IndexedDB
  (salva/richiama/duplica/rinomina/esporta/importa/elimina/ripristina).
- **Ambienti:** preset, immagine personale locale, stanza 3D
  Giorno/Notte e Azzurra/Rosa, galleria di 12 ambienti e grandezza in scena
  Automatica/Grande/Media/Piccola con piedi appoggiati.
- **Fumetto:** nuvolette Robottino/utente, dimensione/posizione e simboli
  emozionali coerenti.
- **Chat locale (4.1):** risposte base oneste in italiano e comandi
  deterministici per movimenti, espressioni/simboli, 12 sfondi, stanza,
  grandezza e fumetto. Non è un modello linguistico generale e non finge di
  sapere tutto: per richieste sconosciute dichiara il limite e propone
  comandi noti. Nessuna chiamata a servizi AI.
- **Voce (4.2):** sintesi `it-IT` del browser con on/off, scelta voce
  italiana se disponibile, velocità/tono e stop. Riconoscimento solo dopo il
  tocco esplicito su **Parla**, una frase alla volta, nessun ascolto continuo;
  finale incerto da confermare, tastiera sempre disponibile.
- **Memoria (4.3):** cronologia spenta di default e attivabile; ricordi solo
  dopo conferma esplicita; elenco/modifica/cancella/export/import JSON;
  rifiuti per password, codici e altri dati sensibili evidenti.

## Privacy e dati locali

- Personalizzazione, configurazioni, sfondi, fumetto, impostazioni voce,
  cronologia e ricordi restano nel browser del dispositivo
  (`localStorage` e/o IndexedDB separati). Cancellare i dati del sito può
  eliminarli: export JSON e codice delle scelte sono i backup manuali.
- La memoria assistente usa IndexedDB `robottino-adult-assistente`
  (`messaggi`, `ricordi`, `impostazioni`) con fallback locale dichiarato.
  Cancellarla non tocca personalizzazione, sfondi o configurazioni.
- Cronologia: massimo 100 messaggi, solo se attivata. Ricordi: massimo 50,
  solo dopo conferma. Messaggi/ricordi sensibili evidenti non vengono
  salvati; il filtro è una rete di sicurezza, non una garanzia assoluta:
  non inserire mai password, PIN, OTP, API key, documenti o dati bancari.
- L'immagine personale e i testi delle nuvolette restano locali; gli export
  JSON non contengono l'immagine personale né i testi del fumetto.
- **Voce:** le voci dipendono da browser/sistema operativo e possono usare
  servizi di sistema. Il riconoscimento del browser può elaborare l'audio
  tramite un servizio online: non è garantito locale/offline. L'app non
  salva l'audio; può salvare solo il testo riconosciuto se la cronologia è
  attiva e il messaggio non è sensibile.
- Nessuna API key, nessun account richiesto dall'app, nessun tracciamento
  applicativo e nessuna richiesta di rete esterna nel codice dell'app. Le
  uniche risorse caricate sono i file dell'app e gli sfondi inclusi.

## Limiti noti

- Prova reale sul telefono di Betty ancora necessaria per: fluidità 3D,
  tastiera, rotazione, tocchi, selettore foto/file, posizione download,
  voce italiana reale, permesso microfono, eco e riconoscimento.
- I test automatici headless usano WebGL software e mock di
  sintesi/riconoscimento: verificano logica e UI, non audio/microfono reali.
- Offline parziale: asset e logica sono locali, ma non ci sono ancora
  service worker/manifest PWA; dopo il primo caricamento non è garantita
  un'app offline completa. Voce/riconoscimento dipendono dal dispositivo.
- Sfondi, stanza e fumetto vivono nella scheda Personalizzazione; i comandi
  chat/voce passano a quella vista mantenendo Robottino in primo piano.
- La build è pesante per un telefono lento: le due schede avatar con Three.js
  incorporato sono caricate una alla volta, ma restano chunk grandi.

## Come provare

1. Aprire il link fresco dell'anteprima sul telefono.
2. Verificare apertura: solo Robottino grande e quattro pulsanti in basso.
3. **Movimenti:** Saluta, Balla, Salta, Abbraccio.
4. **Personalizza:** colore/maschera/accessorio; Sfondo → Spiaggia,
   Biblioteca, Stanza 3D Giorno/Notte; Sfondo originale; Fumetto; Salva una
   configurazione e richiamala.
5. **Chat:** scrivere `Ciao`, `Balla`, `Metti la spiaggia`,
   `Stanza rosa di notte`, `Salta`, `Abbracciami`, `Sfondo originale`.
6. **Voce:** attivare **Voce**, scrivere `Ciao`; poi toccare **Parla** e dire
   `Balla`. Provare anche **Ferma voce** e il rifiuto del permesso microfono.
7. **Memoria:** Chat → Memoria; lasciare la cronologia spenta o attivarla
   consapevolmente; scrivere `Chiamami Betty`, confermare **Salva ricordo**,
   chiedere `Come mi chiamo?`; poi provare modifica/cancella/export/import.
8. Compilare `docs/FASE-4-CHECKLIST.md` con OK / NO / NON TESTATO.

## Sviluppo

```bash
npm install
npm run dev        # sviluppo locale
npm run typecheck  # controllo tipi
npm run build      # build di produzione in dist/
```

Struttura principale:

- `app/src/App.tsx` — orchestrazione app/pannelli/comandi.
- `app/src/avatar/` — schede avatar e ponte controllato `AvatarFrame.tsx`.
- `app/src/assistant/` — intenti, risposte, voce, memoria e pannelli chat.
- `app/public/backgrounds/` — 12 sfondi WebP inclusi nella build.
- `docs/AVATAR-INTEGRATION.md` — integrazione avatar/ponte/privacy.
- `docs/FASE-4-CHECKLIST.md` — accettazione Betty Fase 1–4.

## Regole del progetto

1. Non modificare direttamente `main`.
2. Nessun merge senza autorizzazione esplicita di Betty.
3. Lavorare su branch separati.
4. Non cancellare funzionalità già sviluppate.
5. Nessun servizio a pagamento, API key o abbonamento.
6. Preferire funzionamento locale e offline.
7. Non dichiarare test superati senza averli eseguiti.
8. Conservare il lavoro esistente e documentare ogni modifica.
