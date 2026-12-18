# Fase 11 — Interfaccia snella, veloce, moderna e matura

Stato: branch separato `fase-11-snello-moderno` derivato da Fase 10
(`fase-10-ia-locale`, testa `93cc8fd`), PR #11 aperta e **nessun merge**;
`main` (`c26737e`) intoccato. Versione pacchetto `0.11.2` con ascolto
continuo facoltativo e tono circostanziale. La Fase 12A locale successiva
(versione `0.12.0`, controllo vocale) è documentata in
`docs/FASE-12A-CONTROLLO-VOCALE.md` e non è stata pubblicata in quell'incremento.

## Interfaccia

- Robottino resta grande, intero e in primo piano; avatar, proporzioni,
  espressioni e movimenti non sono stati ridisegnati. Il pixel ratio delle
  schede era già limitato (1,25 compatto / 1,5) e non è stato toccato.
- Vista iniziale quasi solo Robottino. Dock inferiore compatta con 4 azioni:
  **Chat, Movimenti, Personalizza, Altro**.
- **Altro** raggruppa senza cancellare: Animazioni, Organizza, Benessere,
  Fotocamera, Dati, preset Studio moderno/Ripristina precedente e
  stato/installazione PWA.
- Titolo/stato Online/Installa nascosti: compaiono solo offline, con
  aggiornamento pronto o dentro Altro.
- Grafica adulta blu notte/grafite: superfici vetro scure discrete, bordi
  sottili, ombre leggere, tipografia di sistema pulita, niente blur
  costoso sui pannelli, `prefers-reduced-motion` rispettato.

## Finestre a scomparsa

- Una finestra alla volta, bottom sheet discreta in basso.
- Chiusura toccando fuori (anche toccando Robottino, tramite ponte iframe)
  e auto-chiusura dopo 14 s di inattività.
- La dock si ritira dopo 6 s lasciando una piccola maniglia in basso.
- Nessuna auto-chiusura mentre Betty scrive o un campo ha focus, durante
  conferme/modifiche/sezioni aperte, con fotocamera aperta, voce/ascolto,
  risposta in corso o avviso promemoria.
- Durante la voce sparisce tutto salvo **Ferma voce**; a fine voce pannello
  e dock si ripristinano. Bozza e stato dei pannelli già aperti si conservano
  (restano montati ma nascosti).

## Prestazioni misurate (build locale)

| Misura | Fase 10 | Fase 11 |
|---|---:|---:|
| JS principale `index-*.js` | 435.170 B | 395.185 B (−9.2%) |
| Carico iniziale HTML+CSS+JS+scheda Animazioni | 1.213.836 B | 1.178.659 B |
| Precache PWA | 35 URL / 4.880.179 B | 15 URL / 1.342.915 B (−72.5%) |

- Chat, Organizza, Benessere, Fotocamera e Dati sono chunk lazy caricati
  alla prima apertura.
- Precache essenziale: shell, manifest, icone installazione, JS/CSS
  principali, scheda Animazioni (avatar base) e chunk Chat. Avatar base e
  chat locale restano offline dopo la prima apertura online.
- Personalizzazione, sfondi (incluso Studio moderno) e pannelli secondari
  sono in cache runtime alla prima apertura: **la prima apertura di un
  elemento mai usato può richiedere la connessione**. La cache runtime è
  conservata tra aggiornamenti del service worker.

## Preset Studio moderno (reversibile)

Sfondo originale verticale ottimizzato `backgrounds/studio-moderno.webp`
(720×1280, circa 74 KB): loft premium al crepuscolo, blu notte/grafite,
luci calde, tappeto circolare libero al centro.

Valori esatti, solo controlli esistenti:

- Sfondo: galleria `studio-moderno`, fit cover, grandezza in scena
  **Piccola = scala 0,76**, piedi/ombra sul tappeto.
- Maschera Classica blu notte `#07182e`, occhi ciano `#22d3ee`, bordo
  maschera grafite `#334155`, corpo bianco perla/azzurro ghiaccio `#e8f1fb`.
- Nessun accessorio (cuffie incluse: scartate per non coprire testa/faccia).
- Proporzioni sottili: testa 1,00, corpo 0,98, braccia 0,96, gambe 1,00,
  larghezza gambe 0,98, piedi 0,96. Niente allungamento/umanizzazione.

Come provarlo: **Altro → Studio moderno**, oppure **Personalizza → Sfondo
→ Prova Studio moderno**, oppure link anteprima con `?preset=studio-moderno`
(applicato una volta per sessione). Prima dell'applicazione viene salvato
uno snapshot esatto di scelte correnti e sfondo; le configurazioni nominate
non vengono toccate. Per tornare indietro: **Altro → Ripristina precedente**
o lo stesso pulsante in Personalizza → Sfondo. Lo snapshot viene cancellato
dopo il ripristino.

Limite dichiarato: lo sfondo galleria vive nella vista Personalizzazione
(come gli altri sfondi). Con il preset attivo, Chat e Movimenti della dock
restano utilizzabili sopra quella vista; la scheda Animazioni separata non
mostra lo sfondo galleria.

## Limiti / NON TESTATO

- Fluidità, tastiera, voce/microfono, fotocamera e installazione sul
  Samsung Galaxy A15 reale: **NON TESTATI** in questo incremento.
- Nessuna chiave Gemini/OpenAI in questa fase. IA locale Fase 10, comandi
  locali prioritari, privacy e routine fuori dal saluto invariati.


## Ascolto continuo facoltativo (0.11.1)

- In Chat/Voce, interruttore **Ascolto continuo** spento di default. La
  preferenza può essere ricordata, ma il microfono non parte mai da solo
  all'apertura o al reload: serve sempre il tocco esplicito di Betty e il
  permesso del browser.
- Quando attivo restano visibili indicatore discreto e **Ferma ascolto**,
  anche con pannelli e dock ritirati. Chiudere/auto-chiudere le finestre non
  lo spegne. Durante la voce resta **Ferma voce**.
- Ogni frase finale chiara viene inviata una sola volta; interim solo
  mostrato. Frasi incerte, brevissime o rumore non vengono inviate.
- Pausa automatica mentre Robottino pensa, chiama l'IA locale o parla, per
  evitare eco/auto-ascolto; ripresa automatica dopo risposta, stop voce o
  errore recuperabile. Pausa anche con pagina nascosta, fotocamera attiva e
  conferme importanti in corso.
- Se Chrome Android chiude la sessione per silenzio/timeout, riavvio con
  backoff e limite anti-loop. Permesso negato o servizio non disponibile:
  stop con spiegazione in italiano. `no-speech`/`aborted`/network transitori:
  ripresa controllata senza messaggi ripetuti.
- Comandi “ferma ascolto”, “smetti di ascoltare” e “ascolto continuo off”
  fermano senza risposta parlata inutile; “zitto” ferma la voce. **Parla**
  una-frase resta disponibile quando il continuo è spento.
- Privacy/batteria: microfono acceso finché Betty non lo ferma; il
  riconoscimento del browser può usare internet, può consumare batteria e
  sentire voci/TV vicine. L'app non salva l'audio e non cambia le regole di
  memoria esistenti.
- Test mock/headless verificano logica e UI; permesso, eco, silenzio lungo,
  batteria/calore e fluidità sul Samsung Galaxy A15 reale sono **NON
  TESTATI**.


## Tono di voce circostanziale (0.11.2)

Piano/file:

- `app/src/assistant/tone.ts` — modulo puro, senza React/DOM/storage/rete/log.
- `app/src/assistant/tone-phrases.ts` — 2–3 varianti italiane brevi per tono/tipo.
- `app/src/assistant/speech.ts` — preferenza `adaptiveTone` e parametri utterance.
- `app/src/App.tsx` — classificazione dai flussi reali e integrazione testo/fumetto/voce.
- `app/src/assistant/AssistantPanel.tsx` — interruttore in Chat → Voce.
- `app/src/assistant/backup.ts` — compatibilità backup vecchi senza la preferenza.
- `tests/tone.test.mjs` — test rieseguibili con `npm test`, nessuna nuova dipendenza.

IMPLEMENTATO:

- Toni `neutro`, `allegro`, `calmo`, `incoraggiante`, `serio`, con priorità:
  conferma irreversibile e promemoria/timer scaduto = serio; errore/comando
  non riconosciuto = incoraggiante; respirazione/benessere = calmo; attività
  completata = allegro; saluti/conversazione = allegro 06:00–17:59 e calmo
  18:00–05:59; altro = neutro.
- Parametri velocità/pitch/volume esatti del brief, combinati con velocità e
  pitch scelti da Betty e clampati ai limiti esistenti. Se utterance/voce non
  supporta una proprietà, fallback senza errore e testo comunque parlato.
- Interruttore **Adatta il tono alle circostanze**, attivo di default. Se
  disattivato: sempre neutro e testo non trasformato.
- Testo/fumetto e sintesi coerenti; liste, note, citazioni, dati utente e
  risposte IA lunghe non ricevono prefissi inappropriati.
- Integrazione con ascolto continuo e pausa anti-eco esistenti, senza rimuoverli.

Privacy: il tono usa solo ora, tipo di risposta ed esito oggettivi. Non usa
stato d'animo, fotocamera o microfono per scegliere il tono, non invia dati
online e non salva il tono calcolato in memoria, backup o log. Nel backup può
essere inclusa solo la preferenza on/off, come le altre impostazioni voce.
Non è un'emozione reale: è variazione di parole e parametri.

TESTATO localmente: `npm test` 12/12, typecheck/build e headless
mobile/desktop 28/28 con mock sintesi/riconoscimento; risultati ed evidenze
nel report di verifica dell'incremento. DA SVILUPPARE / NON TESTATO: suono reale delle voci italiane,
permesso/eco/silenzio lungo/batteria e fluidità sul Samsung Galaxy A15.

### Checklist telefono tono circostanziale

| Caso | Frase di prova | Risultato udito | Nota su come suona |
|---|---|---|---|
| Saluto di giorno | Alle 10:00, Voce accesa, scrivere/dire “Ciao” | NON TESTATO |  |
| Saluto di sera | Alle 20:00, Voce accesa, scrivere/dire “Ciao” | NON TESTATO |  |
| Promemoria scaduto | Creare “Timer 10 secondi” e aspettare l'avviso | NON TESTATO |  |
| Errore di comando | Dire/scrivere una frase non riconosciuta | NON TESTATO |  |
| Conferma cancellazione | Creare un elemento di prova e chiedere di cancellarlo; non confermare se non si vuole eliminare | NON TESTATO |  |
| Respirazione | “Respira con me”, poi avviare la respirazione guidata | NON TESTATO |  |
| Impostazione disattivata | Chat → Voce → spegnere “Adatta il tono alle circostanze”, poi “Ciao” | NON TESTATO |  |
