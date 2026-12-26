# Robottino Behavior Engine

## Scopo
Motore comportamentale locale, separato dalla scheda 3D, con FSM globale, Behavior Tree e arbitro centrale del corpo/viso. Non sostituisce Gemini e non richiede Internet per le decisioni locali. Le emozioni sono stati computazionali simulati, non sentimenti reali.

## Integrazione
- Sorgente: `app/src/avatar/behavior-engine.js`.
- `AvatarFrame.tsx` importa audio spaziale, memoria e motore come testo e li inietta nella vista Gemini insieme al bridge UI dell'app; l'iframe dichiara permessi `microphone; camera; autoplay; accelerometer; gyroscope; magnetometer; ambient-light-sensor`, ma i permessi reali restano richiesti solo da azioni esplicite nella scheda.
- `anteprima-behavior-engine.html` è generata dalla scheda Gemini originale più gli stessi identici `environments-3d.js`, `spatial-audio.js`, `contextual-memory.js` e `behavior-engine.js`, con lo stesso bridge di iniezione dell'app. Non è un modello dimostrativo.
- Animazione, maschera, corpo, banca movimenti e validazione restano nella scheda originale.
- API: `start/stop/toggle/getState`, `request`, `propose`, `release`, `acquireExternalLease`, `canApplyOverlay`, `safetyBlock`, `setPersonality`; alias `window.__robottinoAutonomy`.

## Fase 0 verificata e corretta
- Ostacoli letti dal contratto astratto `{ enabled, action, center, ageMs }`: stop se `action === 'stop'` oppure `center > 0.78` (stessa soglia della scheda); cautela da `center > 0.55` o azione diversa da `nessuna`. Lo stop cancella coreografia/movimento libero e imposta `idle` al polling di 500 ms, anche durante un gesto ordinario.
- Eventi sensore validi massimo 2,5 secondi. Stato sensori valido 5 secondi, ostacoli 2,5 secondi, scena 5 secondi. Dati scaduti non generano reazioni; un sensore ostacoli dichiarato attivo ma non aggiornato mette l'autonomia in pausa invece di dichiarare libero il percorso.
- In background/`pagehide` il timer si ferma; `visibilitychange` e `pageshow` (incluso ripristino bfcache) puliscono lease/coreografie scaduti, ripianificano il polling e rivalutano gli eventi con la loro età reale.
- Priorità voce: comando locale/turno esplicito Parla = utente; `turnActive` (trascrizione/tool/audio modello fino a `turnComplete`/`interrupted`), parlato, risposta in corso e turno silenzioso = Gemini. Il solo microfono attivo in ascolto continuo selezionato non blocca l'autonomia finché non inizia un turno/comando.
- Coreografia autonoma: lease pari a durata piano × loop + transizione + margine, massimo 25 secondi; polling 500 ms per voce/safety senza interromperla; a scadenza viene pulita. È consentita anche con camera ostacoli attiva se il percorso è libero (`action === 'nessuna'`, `center <= 0.55`, spazio scena sufficiente); cautela/stale la vietano. La presenza di una persona non scavalca cautela ostacolo, spazio stretto o energia bassa.
- Generatore e valutazione coreografia leggono solo `abstractForBehavior()` (energia, passo derivato, adattamento, ampiezza, ritmo e fattori astratti ostacolo/scena), applicati solo entro i rispettivi TTL; non leggono oggetti grezzi.

## Fase 1 — FSM + Behavior Tree + lease
Priorità dell'arbitro:
1. safety/stop (100)
2. comandi espliciti utente (90)
3. voce/azioni Gemini (80)
4. riflessi ambientali (70)
5. comportamenti sociali (60)
6. contesto (50)
7. personalità (40)
8. iniziativa autonoma (30)

Ogni lease ha proprietario, priorità, canali `body`/`face`, attività, motivo codificato e scadenza obbligatoria. Una priorità inferiore o pari non ruba il corpo; safety e utente possono interrompere l'autonomia. Comandi locali, tool Gemini e comandi app del bridge **devono ottenere** il lease tramite `acquireExternalLease` prima di eseguire: se negato, l'azione corpo/viso non parte. Gemini è negato durante lease utente; corpo utente/Gemini è negato con stop ostacolo fresco o dati ostacolo stale. Azioni non corporee (colori/accessori/ambienti/maschere/palette e memoria) usano lease effimero `['none']` e non sostituiscono safety/utente/Gemini. Le proposte esterne possono usare `propose()`, anch'esso bloccato da stop/stale. La coreografia ha proprietario e scadenza propri: stop autonomia, voce e scadenza lease non cancellano una coreografia user/Gemini ancora valida; safety la ferma sempre e il proprietario può rilasciarla. `propose()` deriva la durata da durata × loop + transizione (o durata emozione) e aggiorna lease/proprietà con il risultato normalizzato.

La FSM mantiene attività corrente (`off`, `idle`, `acting`, `reacting`, `engaged`, `resting`, `blocked`, `paused-hidden`) evitando cambi casuali a ogni polling. Il Behavior Tree valuta nodi puri in ordine safety → riflessi → sociale → contesto → personalità → iniziativa.

## Emozioni simulate
Sei dimensioni 0–100 con baseline, impulsi e decadimento: curiosità, allegria, calma, attenzione, sorpresa, stanchezza. Vengono applicate solo con lease autonomo del viso tramite il contratto esistente `robottino-lab/emotion@1` (`__robottinoLab.applyAIContract`), con intensità, durata, dissolvenza, velocità, secondaria eventuale e ritorno automatico. Nessun secondo sistema di espressioni.

Mappatura catalogo: curiosità→`curiosita`, allegria→`gioia`, calma→`calmo`, attenzione→`concentrazione`, sorpresa→`sorpresa`, stanchezza→`sonnolenza`.

## Gemini e creatività
Gemini può proporre combinazioni libere tramite i tool esistenti. L'arbitro controlla proprietario/priorità/scadenza/safety; payload, limiti fisici, espressioni libere e coreografie restano validati dai validatori già presenti nella scheda. Gemini non può attivare sensori/permessi, superare safety o interrompere un lease utente.

## Privacy e limiti
- Autonomia, sensori, camera e microfono OFF al primo avvio; nessuna attivazione automatica.
- Solo API astratte `abstractForBehavior()` e `getBehaviorState()`; nessun frame, audio, trascrizione, valore grezzo o invio ambientale a Gemini. Gli astratti per Gemini scadono: sensori/scena oltre 5 secondi non vengono inviati e l'evento sensore oltre 2,5 secondi torna `nessuno`.
- Memoria locale contestuale separata e OFF al primo avvio: il motore riceve solo fattori astratti da `abstractForBehavior()`, mai testi o archivio. Vedi `docs/MEMORIA-LOCALE-CONTESTUALE.md`.
- L'autonomia riguarda il personaggio sullo schermo, non movimento fisico del telefono/robot.
- Stima ambientale/ostacoli euristica, non sistema di sicurezza.
- Galaxy A15 NON TESTATO per questa fase.

## Test
`node tests/autonomy-engine.test.mjs` copre contratti, soglia `center`, scadenze, background/bfcache, lease/priorità, `turnActive`, proprietà/durata coreografie, percorso libero, cautela sociale, fattori/TTL astratti, stop durante gesto/coreografia, fine coreografia, emozioni simulate, proposte Gemini, anteprima esatta e mancata attivazione permessi.


## Overlay e fine turno vocale
- Gli overlay sensori/scena sono ammessi solo senza lease o con lease autonomo e solo entro TTL (sensori/scena 5 secondi); sopra lease utente/Gemini/safety ritornano alla posa base. L'overlay ostacoli è livello safety, ma oltre 2,5 secondi senza frame non mantiene una posa congelata: cancella coreografia/corpo libero, acquisisce safety `obstacle-stale` e imposta `idle`.
- Uno stop ostacolo cancella coreografia e movimento libero e acquisisce lease safety anche con Auto OFF.
- `responseInProgress` si chiude a fine playback, `turnComplete` senza playback, interruzione, Ferma/stop, chiusura socket o timeout (20 s turno silenzioso, 30 s risposta audio). Senza ascolto continuo, un flag separato conserva lo stop del microfono dopo la prima risposta.

## Audio spaziale 3D
- Modulo separato `app/src/avatar/spatial-audio.js`, OFF al primo avvio e solo dopo consenso esplicito.
- Voce Gemini, UI, emozioni, movimenti/coreografie, ostacoli, sensori e ambiente sono sorgenti Web Audio sintetizzate localmente con `PannerNode` HRTF; nessun file audio protetto.
- Volume effetti/ambiente e voce separati; mute effetti lascia la voce udibile. Dettagli in `docs/AUDIO-SPAZIALE-3D.md`.

## Cinque ambienti 3D
- Salotto, giardino, spiaggia, biblioteca e spazio sono ambienti procedurali completi selezionabili da UI o voce silenziosa, con mobili/oggetti toccabili, luci/ombre, animazioni e profili audio spaziale coerenti.
- Robottino resta grande in primo piano; mobili principali dietro o ai lati, senza attraversarlo. Dettagli in `docs/AMBIENTI-3D.md`.
