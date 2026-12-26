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

Tutti i **nuovi export** usano formato `@2`, Argon2id versione 19 tramite modulo WASM `hash-wasm` 4.13.0 (MIT) incorporato in `contextual-memory.js`, senza CDN, e AES-GCM-256. Parametri: memoria **32.768 KiB (32 MiB)**, **3 iterazioni**, parallelismo 1, chiave 32 byte, salt casuale 16 byte e IV casuale 12 byte. Formato, KDF, parametri, salt e IV sono autenticati come AAD AES-GCM. Se WASM/Argon2id non è disponibile l'export viene annullato: **nessun fallback PBKDF2**.

PBKDF2-SHA256 (150.000 iterazioni) resta esclusivamente per **leggere** i vecchi export `@1`; anche lo schema `@2` locale precedente (19.456 KiB, 2 iterazioni) è leggibile in sola importazione. Una successiva riesportazione produce sempre il nuovo `@2` Argon2id 32 MiB/t=3. L'import rifiuta payload oltre 4 MiB, ciphertext oltre 2 MiB, salt/IV fuori misura e parametri Argon2id fuori dai limiti 7.168–131.072 KiB, 1–10 iterazioni, parallelismo 1–4, versione 19 o pavimento memoria×iterazioni <35.840 KiB, prima di avviare la derivazione. Valida inoltre categorie, testi sensibili, ID duplicati e scadenze entro 730 giorni prima di sostituire la memoria locale.

Durante export/import la derivazione Argon2id avviene normalmente in un **Web Worker dedicato** creato da Blob con lo stesso codice WASM: interfaccia e animazione restano libere, passphrase/area trasferimento/pulsanti export/import/cancella sono disabilitati e lo stato mostra l'operazione in corso. A fine operazione il worker viene terminato e il Blob URL revocato, liberando la memoria lineare WASM. Timeout worker: 60 secondi, poi errore esplicito e memoria invariata. Se Worker/Blob è bloccato (per esempio CSP), il fallback dichiarato è Argon2id sul thread principale dopo aver lasciato dipingere lo stato: in quel caso il calcolo WASM sincrono può fermare temporaneamente l'interfaccia, ma non viene mai sostituito da PBKDF2.

Misure reali sulla VM di sviluppo (Node 24 x64, **non Galaxy A15**): derivazione pura 32 MiB/t=3 mediana 231 ms; memoria esterna circa +32,5 MiB e RSS al picco circa +37,8 MiB in processo fresco. Operazione completa con 50 ricordi/payload 16.817 byte in Worker: export mediana 319 ms, import mediana 298 ms, con 7–9 tick UI da 16 ms durante l'operazione (interfaccia libera). Fallback thread principale: export mediana 256 ms, import mediana 254 ms, circa 0 tick utili durante il calcolo. Il Worker costa circa 60 ms di avvio/compilazione WASM, accettati per UI libera e memoria liberata alla terminazione.

Compatibilità Android attesa ma **NON TESTATA su Galaxy A15**: Chrome Android moderno in contesto sicuro HTTPS/localhost supporta WebAssembly, Worker da Blob e WebCrypto AES-GCM. Se in futuro viene aggiunta una CSP servono `script-src 'wasm-unsafe-eval'` e `worker-src blob:`; senza `worker-src blob:` scatta il fallback main-thread, senza `wasm-unsafe-eval` Argon2id fallisce con errore esplicito. Da misurare sul telefono: tempo export, tempo import, memoria massima/chiusura scheda, fluidità UI/animazione, comportamento PWA/iframe e ripetizione export/import.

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
`node tests/contextual-memory.test.mjs` copre OFF/consenso, candidato non persistente prima del consenso, perso a nuova sessione, export senza pending, testi selezionati/query TTL, Dimentica generico/multiplo protetto, sensibili rifiutati, rilevanza Gemini, fattori Behavior senza testi, categorie/singoli disattivabili, modifica, scadenza, cancellazione, nuovo export `@2` Argon2id 32 MiB/t=3 senza PBKDF2, passphrase errata, parametri manomessi/eccessivi/deboli rifiutati, downgrade PBKDF2 rifiutato, lettura schema locale `@2` 19 MiB/t=2 e legacy `@1` PBKDF2, riesportazione sempre 32 MiB/t=3.

Galaxy A15 NON TESTATO per UI memoria, comandi vocali reali, compatibilità WASM/browser Android, tempi/memoria/fluidità ed export/import sul telefono.
