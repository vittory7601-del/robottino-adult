# Stanze Robottino — analisi tecnica e piano d'integrazione

## Stato di questa PR

Questa è una **PR preparatoria in bozza**. Contiene l'analisi del branch di partenza e il piano modulare. Non contiene ancora l'integrazione funzionale delle quattro stanze: il file sorgente robottino-stanze.html è indicato nell'artifact Claude, ma non è presente nel repository e il collegamento all'artifact non è leggibile dagli strumenti disponibili in questa sessione. Non è corretto ricostruirlo a memoria o dichiarare di averlo integrato.

Branch creato da fase-8-visione; nessuna modifica a main, alle PR #2–#8 o ad altri branch. Nessun merge.

## Base verificata

- Branch base: fase-8-visione
- Commit base: b2071a46b896452eebaf7afeec903b2ab68b4129
- Commit main indicato nel README: 732e3ca; non modificato.
- Le due schede avatar sono importate come HTML raw e caricate una alla volta in AvatarFrame.tsx.
- AvatarFrame.tsx usa un bridge postMessage con allowlist per movimenti, espressioni, sfondi, stanza, dimensione e fumetto.
- Il personaggio è procedurale: createArticulatedRobot(scene); le pose sono calcolate in computePose(). Non è un modello GLTF/FBX importato.
- Le schede includono Three.js r147 incorporato nel file, non r128 da CDN.
- Dimensioni sorgenti: scheda-animazioni-v4.html circa 746 KB; scheda-personalizzazione-v23.html circa 838 KB.
- Entrambe inizializzano WebGLRenderer con antialiasing e alpha, ombre PCF soft, pixel ratio massimo 1.25 su viewport compatta e 1.5 su desktop e un ciclo requestAnimationFrame continuo.
- app/src/assistant/intents.ts contiene già il parser deterministico dei comandi testuali e le azioni dell'assistente.
- app/src/assistant/speech.ts usa le API browser SpeechRecognition/webkitSpeechRecognition per il riconoscimento. Non garantisce elaborazione locale/offline. La sintesi vocale usa speechSynthesis del browser.

## Architettura proposta

Mantenere le schede originali intatte e aggiungere un modulo autonomo:

- app/src/stanze/StanzeView.tsx — ingresso React e ciclo di vita della vista
- app/src/stanze/scene/createRoomScene.ts — renderer, camera, stanze e oggetti
- app/src/stanze/scene/roomDefinitions.ts — cucina, gioco, bagno, camera
- app/src/stanze/actions/actionMachine.ts — stato idle/running, una sola azione per volta
- app/src/stanze/actions/actionDefinitions.ts — destinazioni, durata, animazioni ed effetti
- app/src/stanze/commands/parseRoomCommand.ts — parole chiave e sinonimi, senza dipendenze cloud
- app/src/stanze/bridge/roomMessages.ts — messaggi tipizzati e allowlist
- app/src/stanze/types.ts

La vista Stanze deve essere caricata solo quando richiesta e deve rilasciare renderer, geometrie, materiali, listener e frame loop quando viene chiusa. Il ponte con React deve validare mittente e payload, usare tipi chiusi per le sei azioni e restituire lo stato corrente.

### Personaggio e scena

Non clonare alla cieca la libreria Three.js. Prima va esaminato il prototipo e verificato se la scena può usare la versione r147 già incorporata. Il punto delicato è il riuso del rig: le schede attuali vivono in iframe srcDoc, quindi un oggetto Three.js non può essere trasferito direttamente tra contesti/renderer. La soluzione va scelta dopo aver visto il prototipo:
- Preferita: un'unica scena dedicata alla vista Stanze con avatar e ambiente nello stesso renderer.
- Mantenere le schede esistenti inalterate e isolare la nuova vista, senza modificare il personaggio principale fino alla verifica.
- Evitare un secondo renderer sempre attivo o due animazioni continue sovrapposte.

## Macchina a stati delle azioni

Stati minimi: idle, running(actionId).

- Un comando azione è accettato solo in idle.
- Durante running, una seconda azione viene rifiutata con un messaggio che dichiara l'azione corrente.
- Un input di movimento manuale annulla l'azione corrente e riporta a idle.
- Fine, annullamento, errore WebGL e uscita dalla vista devono sempre ripristinare lo stato.
- Le destinazioni e le animazioni sono dati, non logica sparsa nei componenti.

## Comando vocale locale

Il riconoscimento attuale in speech.ts è Web Speech API e non soddisfa il requisito offline. Non va riutilizzato per questa funzione.

Prima scelta da valutare: motore on-device integrabile senza cloud (ad esempio sherpa-onnx WASM/browser o Vosk in un wrapper nativo Android). La scelta dipende dal modello italiano, licenza, dimensione del modello, supporto browser e latenza. Nessuna libreria o modello va aggiunto prima di una prova misurata.

Sul Samsung Galaxy A15 (versione di test da confermare) il riconoscimento locale può consumare RAM, CPU e batteria; modello, precisione e latenza non sono ancora misurati. Per la prima integrazione: push-to-talk, frase singola, modello compatto/quantizzato, nessun ascolto continuo, comando testuale sempre disponibile e motore vocale caricato solo su richiesta. Nessuna promessa di prestazioni finché non viene provato sul dispositivo reale.

## Rischi e controlli

1. Schermo scuro: distinguere fallimento CDN, WebGL non disponibile, errore di contesto, canvas con dimensioni zero e errore durante init(). Il prototipo r128 da CDN può fallire offline; le schede attuali non dipendono da CDN per Three.js perché includono r147.
2. Prestazioni mobile: antialiasing, ombre dinamiche, materiali fisici/bump e frame loop continuo sono i costi principali. Testare con pixel ratio 1, ombre disattivabili o baked/contact shadow, frame cap e pausa su pagina nascosta.
3. Memoria GPU: ogni renderer/canvas aggiuntivo aumenta il rischio di pressione sulla GPU; chiamare dispose() sulle risorse e renderer.dispose() alla chiusura.
4. Compatibilità versioni: r128 e r147 hanno differenze API; non condividere codice senza test.
5. Comandi: sinonimi e normalizzazione italiana devono essere coperti da test unitari; nessuna azione multipla o ambigua.
6. Accessibilità/touch: i controlli devono rimanere usabili con tastiera, touch breve e trascinamento; gestire pointercancel, orientamento e resize.
7. Privacy voce: microfono solo su gesto esplicito, indicatore attivo, stop visibile; audio non salvato né trasmesso.

## Verifiche

- Ispezione statica dei file e del bridge: eseguita.
- Build, typecheck, unit test: non eseguiti in questa sessione.
- Prototipo Claude: non letto; file sorgente non disponibile nel repository.
- Prova WebGL e caricamento su telefono: non eseguita.
- Galaxy A15: non testato.
- Riconoscimento vocale locale: non implementato e non testato.

## Blocco per completare l'integrazione

Per procedere con la parte funzionale serve il file originale robottino-stanze.html caricato direttamente in questa conversazione o aggiunto al repository (per esempio in prototipi/robottino-stanze.html). Dopo averlo ricevuto si potrà portare il prototipo nel modulo, aggiungere test per le sei azioni e aprire una PR aggiornata con diff e verifiche reali.

**Nessuna integrazione in main e nessun merge senza autorizzazione esplicita di Betty.**
