# Robottino Behavior Engine

## Scopo
Motore comportamentale locale, piccolo e separato dal codice della scheda 3D. Decide iniziative semplici usando regole deterministiche e stati interni: curioso, socievole, giocoso, attento, calmo e riposo. Non sostituisce Gemini e non richiede Internet per le decisioni locali.

## Integrazione
- Sorgente: `app/src/avatar/behavior-engine.js`.
- `AvatarFrame.tsx` importa il motore come testo e lo inietta solo nella vista Gemini dell'iframe.
- La logica di animazione, maschera, corpo e validazione resta nella scheda originale.
- L'API `window.__robottinoBehaviorEngine` espone start/stop/toggle/getState.
- `window.__robottinoAutonomy` resta come alias di compatibilità con il controllo introdotto nel ramo precedente.

## Comportamento
- Parte sempre OFF e non pianifica azioni finché l'utente non tocca "Auto OFF".
- Alterna iniziative brevi evitando di ripetere troppo spesso lo stesso gesto.
- Se la scena già attivata rileva una persona con confidenza sufficiente, può salutarla con cooldown.
- Se i sensori già attivati segnalano energia bassa, sceglie azioni tranquille.
- Se la scena indica spazio ristretto o la camera ostacoli segnala cautela, riduce l'iniziativa.
- Gli ostacoli sono letti dal contratto astratto `{ enabled, action, center }`; se indicano stop, interrompe la coreografia e ferma l'avatar.
- Gli eventi dei sensori includono un'età: il motore ignora eventi più vecchi di 2,5 secondi.
- Il lease temporaneo dei comandi locali Gemini prevale sulle iniziative autonome.
- Le coreografie autonome rispettano la durata prevista di circa 20 secondi; se prende priorità la voce, la coreografia autonoma viene cancellata.
- Può richiamare la banca di coreografie locali, escludendo dai pattern autonomi salto, calcio e rotazione.
- Durante ascolto, collegamento o risposta vocale Gemini sospende le proprie iniziative.
- In background sospende il timer; al ritorno riprende solo se l'utente aveva attivato l'autonomia.

## Privacy e limiti
- Non chiama mai enable() per sensori, camera, FaceDetector o microfono.
- Usa esclusivamente `abstractForBehavior()` per sensori, ostacoli e scena e `getBehaviorState()` per la priorità vocale; non legge gli oggetti completi di stato.
- Riceve soltanto evento/energia, azione e settore centrale, stanza/spazio libero/etichette-confidenza e stato microfono/comando. Nessun valore grezzo, frame, stream, immagine o trascrizione; non invia dati a Gemini.
- L'autonomia riguarda il personaggio sullo schermo: non fa muovere fisicamente il telefono o un robot nel mondo reale.
- La stima ambientale e degli ostacoli resta euristica e non è un sistema di sicurezza.
- Test sul Galaxy A15 e giudizio visivo dell'utente restano da eseguire.

## Test
`node tests/autonomy-engine.test.mjs` controlla avvio esplicito, stop, reazione contestuale, priorità voce, stop per ostacolo e mancata attivazione automatica dei permessi.
