# Connetti IA locale — pulsante in Robottino e widget Home

Data: 18 dicembre 2026  
Stato: implementato localmente con le prime 30 micro-interazioni, versione
0.13.1. Nessuna pubblicazione GitHub, nessun merge. Telefono reale
**NON TESTATO** finché Betty non prova pulsante e widget.

Betty ha scelto **entrambi** i pulsanti di connessione veloce:

1. **Dentro Robottino:** Chat → **Connetti IA locale** (anche accesso rapido
   compatto nella barra Chat e comando voce/testo “Connetti IA locale”).
2. **Nella Home del telefono:** widget Termux:Widget **Robottino IA**, che
   avvia il modello se serve e apre Robottino.

## 1. Pulsante dentro Robottino

## Indicatore sempre visibile (0.13.1)

In basso a sinistra, sopra la dock e senza coprire faccia/corpo, una pillola
testuale mostra sempre lo stato: 🟢 **IA locale connessa** solo dopo
`/health` o risposta del modello riusciti negli ultimi 60 secondi;
🔴 **IA locale spenta** se non raggiungibile; 🟡 **Controllo IA locale…**
durante la verifica; ⚪ **IA locale non attiva** se l'interruttore è spento
oppure ⚪ **IA locale da verificare** se non è ancora stata controllata o
l'ultimo controllo è vecchio. Toccare la pillola apre Chat e avvia un nuovo
controllo. Dopo il primo controllo esplicito, con IA attiva e pagina visibile,
Robottino ripete solo `GET /health` loopback ogni 25 secondi, senza dati;
il polling si ferma con pagina nascosta, controllo in corso o risposta in corso.
Con pannello aperto la pillola sale in alto a sinistra; mentre Robottino parla
resta piccola in basso a sinistra, con **Ferma voce** a destra.

Con un tocco **Connetti IA locale**:

- accende **Usa IA locale** nelle impostazioni salvate sul dispositivo;
- prova solo `GET /health` sull'indirizzo loopback salvato o predefinito
  `http://127.0.0.1:8080`;
- non invia messaggi, memoria, cronologia, foto o altri dati nel controllo;
- non chiama nessuna rete esterna e non usa API key;
- mostra **Connesso** oppure **Non raggiungibile** con istruzioni brevi;
- durante il controllo mostra **Ferma controllo**; timeout 6 secondi;
- se il server è spento dichiara onestamente che dal browser non può avviare
  Termux e indica widget Home oppure Termux → `robottino`.

Comando voce/testo sicuro: **“Connetti IA locale”** (anche “Collega l'IA
locale”). È nel registro azioni Fase 12A come `local-ai.connect`, rischio
`safe`, validato senza parametri arbitrari. La negazione “Non connettere IA
locale” non esegue nulla.

## 2. Widget Home con Termux:Widget

Script pronto: `docs/termux-widget/robottino-ia.sh`.

Comportamento:

- se `http://127.0.0.1:8080/health` risponde già, apre subito Robottino;
- altrimenti, se esiste il comando personale `robottino`, lo richiama;
- se quel comando non esiste, avvia `llama-server` con modello
  `~/llama.cpp/modello-small.gguf`, solo su `127.0.0.1:8080`, CORS limitato
  a `https://vittory7601-del.github.io`, aspetta `/health` e apre
  l'anteprima Robottino;
- lascia Termux aperto: per fermare il modello, **CTRL + C**;
- nessuna porta aperta sul router, nessun accesso da Internet.

### Installazione gratuita, un passo alla volta

1. Installa **Termux:Widget** gratis da **F-Droid**, dalla stessa origine da
   cui è stato installato Termux. Non mescolare versioni Play Store/F-Droid:
   i plugin Termux devono avere la stessa firma/origine.
2. Apri Termux e crea la cartella scorciatoie:

   ```bash
   mkdir -p ~/.shortcuts
   ```

3. Copia lo script `robottino-ia.sh` in `~/.shortcuts/robottino-ia.sh`.
   Se il file è in Download, per esempio:

   ```bash
   cp ~/storage/downloads/robottino-ia.sh ~/.shortcuts/robottino-ia.sh
   chmod +x ~/.shortcuts/robottino-ia.sh
   ```

   Se `~/storage` non esiste, prima in Termux: `termux-setup-storage` e
   concedi il permesso solo se Betty è d'accordo.
4. Controlla che il modello esista:

   ```bash
   ls -lh ~/llama.cpp/modello-small.gguf
   ```

   Se il modello è in un altro posto, il comando personale `robottino` già
   esistente ha la precedenza; in alternativa modifica `ROBOTTINO_MODEL`
   nello script. Non scaricare un altro modello senza scelta di Betty.
5. Nella Home Android: tocco lungo su uno spazio vuoto → **Widget** →
   **Termux:Widget** → scegli la scorciatoia `robottino-ia.sh` e mettila
   nella Home. Se Android lo chiede, consenti a Termux:Widget di eseguire
   scorciatoie / aprire Termux.
6. Tocca il widget: deve aprirsi Termux, partire il modello se spento e poi
   aprirsi Robottino. In Robottino tocca **Chat → Connetti IA locale**:
   il badge deve diventare 🟢 **IA locale connessa**.
7. Per fermare: torna in Termux e premi **CTRL + C**. Il pulsante dentro
   Robottino da solo non può spegnere né accendere Termux.

Permessi possibili: accesso storage per copiare lo script/modello, permesso
Chrome di accesso alla rete locale/loopback, eventuale permesso Android per
il widget. Nessun pagamento, nessun account nuovo, nessuna API key.

## TESTATO / NON TESTATO

- Unit test mock `/health` successo/fallimento, endpoint remoto rifiutato,
  comando vocale e negazione: vedi report verifica.
- Headless con mock rete locale: pulsante Connetti, stato Connesso/Non
  raggiungibile e screenshot.
- **NON TESTATO sul telefono:** widget Home reale, Termux:Widget, avvio
  modello da widget, permesso Chrome loopback, batteria/calore Galaxy A15.

Checklist Betty, **OK / NO / NON TESTATO**:

1. Badge/Chat → Connetti IA locale con Termux acceso: badge 🟢 IA locale connessa.
2. Con Termux spento: badge 🔴 IA locale spenta e istruzioni widget/Termux.
3. Comando voce “Connetti IA locale”.
4. Widget Home Robottino IA avvia/apre.
5. CTRL + C in Termux ferma il modello.
6. Robottino resta intero e in primo piano, finestre a scomparsa.
