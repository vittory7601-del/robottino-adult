# Robottino — Memoria locale contestuale

## Principio
La memoria è distinta dalle emozioni simulate: le emozioni cambiano durante l'interazione; la memoria conserva solo informazioni selezionate e autorizzate. Non è sorveglianza e non conserva conversazioni intere.

Architettura:

`interazione -> filtro -> validatore -> memoria locale -> comportamento`

## Consenso e categorie
- OFF al primo avvio; nessun ricordo attivo viene salvato o usato prima dell'attivazione nella scheda **Memoria** o del comando esplicito “Attiva memoria”. Un candidato esplicito può restare **solo nella sessione corrente** finché Betty lo conferma; non viene scritto in `localStorage` né esportato prima del consenso e si perde a reload/nuova sessione.
- Categorie disattivabili separatamente: preferenze, progetti, abitudini dichiarate, impostazioni.
- Ogni ricordo ha testo breve, categoria, origine, certezza, data di creazione/modifica, scadenza e interruttore singolo.
- Scadenze predefinite: preferenze 180 giorni, progetti/abitudini 90 giorni, impostazioni 365 giorni; modificabili da 1 a 730 giorni. Gli scaduti vengono rimossi.

## Filtro e validatore
- Solo comandi espliciti “Ricorda che…” con memoria attiva, inserimento UI o candidato Gemini confermato da Betty.
- Gemini può proporre `propose_memory_candidate`, ma non salva direttamente né su disco: il candidato resta solo in sessione in attesa di conferma/rifiuto nella scheda Memoria, scade dopo 7 giorni se la sessione resta aperta e si perde a reload. Pending persistenti di versioni precedenti vengono scartati al caricamento.
- Rifiutati dati sensibili o identificativi: password, chiavi/token/codici, dati finanziari, salute, documenti, email/telefono, indirizzi precisi e coordinate.
- Nessuna trascrizione integrale, audio, immagine, frame camera o valore grezzo sensore viene memorizzato.

## Controllo utente
Scheda **Memoria**: attiva/disattiva, categorie, aggiungi, modifica, attiva/disattiva singolo ricordo, cancella singolo o tutto, conferma/rifiuta candidati, export/import cifrato.

Export/import usa passphrase scelta da Betty, PBKDF2-SHA256 (150.000 iterazioni) e AES-GCM-256. L'import valida formato, categorie, testi sensibili e scadenze prima di sostituire la memoria locale.

## Gemini e Behavior Engine
- Gemini riceve al massimo tre **testi brevi selezionati** (`kind: 'testo-breve-selezionato'`, campo `text`) rilevanti per la trascrizione del turno corrente nei risultati tool; non sono astrazioni. La query di turno scade dopo 15 secondi e viene cancellata a fine turno/interruzione/stop/socket. Nessun archivio completo e nessun ricordo irrilevante.
- Il Behavior Engine riceve solo fattori astratti (calma, gioco, socialità, quiete, focus progetto, iniziativa/socievolezza/espressività), mai i testi dei ricordi.
- La memoria adatta cadenza iniziative, saluto sociale e scelta mood/comportamento; non modifica direttamente le emozioni simulate e non scavalca safety, utente o voce.
- Dati solo `localStorage` sul dispositivo, esclusi dai backup dell'app; l'unico export è quello cifrato esplicito.

## Integrazione
- Sorgente: `app/src/avatar/contextual-memory.js`.
- `AvatarFrame.tsx` lo inietta prima di `behavior-engine.js` nella vista Gemini.
- `anteprima-behavior-engine.html` incorpora scheda originale più gli stessi identici moduli memoria e Behavior Engine.
- Comandi vocali silenziosi: “Attiva/disattiva memoria”, “Ricorda che…”, “Dimentica <testo specifico>”, “Conferma dimentica”, “Cancella tutta la memoria”, “Cosa ricordi?”. “Dimentica” senza oggetto, con punteggiatura o con parole generiche non cancella nulla; più corrispondenze richiedono “Conferma dimentica” entro 60 secondi e cancellano solo gli ID mostrati/pendenti.

## Test e limiti
`node tests/contextual-memory.test.mjs` copre OFF/consenso, candidato non persistente prima del consenso, perso a nuova sessione, export senza pending, testi selezionati/query TTL, Dimentica generico/multiplo protetto, sensibili rifiutati, rilevanza Gemini, fattori Behavior senza testi, categorie/singoli disattivabili, modifica, scadenza, export/import cifrato e cancellazione.

Galaxy A15 NON TESTATO per UI memoria, comandi vocali reali ed export/import sul telefono.
