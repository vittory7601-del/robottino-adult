# Robottino Adult — Checklist di accettazione Fase 4

Data: 17 dicembre 2026  
Branch di lavoro: `fase-4-assistente`  
PR: #4 aperta, senza merge  
Decisione finale: Betty, dopo prova su smartphone e computer.

Per ogni voce scrivi una sola risposta: **OK**, **NO** oppure **NON TESTATO**.
Se scrivi NO, aggiungi in poche parole che cosa hai visto.

## Prima di iniziare

- Apri il link fresco dell'anteprima Fase 4 che ti viene inviato.
- Se vedi una versione vecchia, chiudi la pagina e riaprila dal link nuovo.
- I test automatici sono Chrome headless con WebGL software e voce mock:
  non sostituiscono telefono, microfono e voce reali.
- Non inserire password, codici o dati sensibili nella chat/memoria.

## Smartphone — apertura e primo piano

- [ ] All'apertura si vede solo Robottino grande, a figura intera e in primo piano: OK / NO / NON TESTATO
- [ ] In basso ci sono Animazioni, Personalizza, Movimenti, Chat, tutti visibili e facili da toccare: OK / NO / NON TESTATO
- [ ] Aprendo Movimenti o Chat Robottino non diventa piccolo e non viene coperto: OK / NO / NON TESTATO
- [ ] Ruotando il telefono Robottino resta visibile, intero e utilizzabile: OK / NO / NON TESTATO

## Smartphone — animazioni e movimenti

- [ ] Animazioni si apre e le categorie sono utilizzabili: OK / NO / NON TESTATO
- [ ] Movimenti → Saluta: palmo verso di te, pollice lato corretto, mano non tocca la testa: OK / NO / NON TESTATO
- [ ] Movimenti → Balla parte ed è fluido: OK / NO / NON TESTATO
- [ ] Movimenti → Salta parte e atterra senza scatti: OK / NO / NON TESTATO
- [ ] Movimenti → Abbraccio parte e ritorna senza scatti: OK / NO / NON TESTATO

## Smartphone — Personalizza, sfondi, stanza, fumetto

- [ ] Personalizza mostra Nome, Colori, Maschera, Aspetto, Accessori, Personalità, Sfondo, Fumetto, Salva: OK / NO / NON TESTATO
- [ ] Nome, colori, maschera e accessori si applicano e restano dopo riapertura: OK / NO / NON TESTATO
- [ ] Galleria Sfondo mostra 12 ambienti con anteprime e nomi: OK / NO / NON TESTATO
- [ ] Spiaggia: Robottino proporzionato, piedi sulla sabbia, non fluttua: OK / NO / NON TESTATO
- [ ] Biblioteca/salotto: Robottino proporzionato, piedi sul pavimento/tappeto: OK / NO / NON TESTATO
- [ ] Stanza 3D Giorno/Notte e Azzurra/Rosa: mobili separati, piedi sul tappeto: OK / NO / NON TESTATO
- [ ] Sfondo originale: Robottino torna grandezza normale: OK / NO / NON TESTATO
- [ ] Grandezza in scena Automatica/Grande/Media/Piccola mantiene piedi appoggiati: OK / NO / NON TESTATO
- [ ] Immagine personale: selettore si apre, immagine si applica, Cover/Intera funzionano: OK / NO / NON TESTATO
- [ ] Fumetto Robottino/utente e simboli non coprono volto/corpo/piedi/pulsanti: OK / NO / NON TESTATO
- [ ] Configurazione: salva, richiama, duplica, rinomina, esporta, importa, elimina con conferma: OK / NO / NON TESTATO

## Smartphone — chat locale e comandi

- [ ] Chat apre tastiera reale; campo, Invia e Robottino restano visibili: OK / NO / NON TESTATO
- [ ] Scrivo `Ciao` e Robottino risponde in italiano: OK / NO / NON TESTATO
- [ ] Scrivo `Balla` e balla: OK / NO / NON TESTATO
- [ ] Scrivo `Metti la spiaggia` e cambia sfondo con piedi a terra: OK / NO / NON TESTATO
- [ ] Scrivo `Stanza rosa di notte` e appare la stanza rosa/notte: OK / NO / NON TESTATO
- [ ] In stanza scrivo `Salta` e `Abbracciami`: entrambi partono: OK / NO / NON TESTATO
- [ ] Scrivo `Nascondi simbolo`: nasconde il simbolo, non risponde “Sì”: OK / NO / NON TESTATO
- [ ] Scrivo `Sfondo originale`: torna sfondo e grandezza normali: OK / NO / NON TESTATO
- [ ] Domanda sconosciuta: dichiara onestamente il limite e propone comandi: OK / NO / NON TESTATO

## Smartphone — voce e microfono reali

- [ ] Attivo **Voce**, scrivo `Ciao`: sento una voce italiana comprensibile: OK / NO / NON TESTATO
- [ ] Velocità/tono e scelta voce italiana, se presenti, funzionano: OK / NO / NON TESTATO
- [ ] **Ferma voce** interrompe subito la frase: OK / NO / NON TESTATO
- [ ] Mentre Robottino parla il microfono non parte e non crea eco: OK / NO / NON TESTATO
- [ ] Tocco **Parla**, concedo permesso e dico `Balla`: capisce ed esegue: OK / NO / NON TESTATO
- [ ] Frase incerta: la mostra nel campo e chiede conferma prima di inviare: OK / NO / NON TESTATO
- [ ] Permesso microfono negato: messaggio italiano chiaro e tastiera utilizzabile: OK / NO / NON TESTATO
- [ ] Avviso privacy chiaro: riconoscimento browser può essere online, audio non salvato: OK / NO / NON TESTATO

## Smartphone — memoria controllabile

- [ ] Chat → Memoria: cronologia è spenta all'inizio e capisco come attivarla: OK / NO / NON TESTATO
- [ ] Scrivo `Chiamami Betty`: chiede conferma prima di salvare: OK / NO / NON TESTATO
- [ ] Confermo **Salva ricordo**, chiedo `Come mi chiamo?`: risponde Betty: OK / NO / NON TESTATO
- [ ] `Ricorda che mi piace il mare` + conferma; `Cosa ricordi di me?` lo elenca: OK / NO / NON TESTATO
- [ ] Modifica e cancella singolo ricordo funzionano con conferma dove prevista: OK / NO / NON TESTATO
- [ ] Esporta JSON scarica il file; Importa JSON aggiunge senza sovrascrivere: OK / NO / NON TESTATO
- [ ] Cancella cronologia conserva ricordi, personalizzazione e sfondi: OK / NO / NON TESTATO
- [ ] Dimentica tutto chiede conferma e cancella solo memoria assistente: OK / NO / NON TESTATO
- [ ] Chiudo e riapro: ricordi e impostazioni restano sul telefono: OK / NO / NON TESTATO

## Computer

- [ ] Apertura solo Robottino con quattro pulsanti: OK / NO / NON TESTATO
- [ ] Personalizza, galleria 12, stanza, fumetto e configurazioni utilizzabili: OK / NO / NON TESTATO
- [ ] Movimenti Saluta/Balla/Salta/Abbraccio partono: OK / NO / NON TESTATO
- [ ] Chat comandi `Ciao`, `Balla`, `Metti la spiaggia`, `Stanza rosa di notte` funzionano: OK / NO / NON TESTATO
- [ ] Voce italiana e microfono, se supportati dal browser, funzionano o dichiarano il limite: OK / NO / NON TESTATO
- [ ] Memoria salva/richiama/export/import/cancella funziona: OK / NO / NON TESTATO
- [ ] Ricaricando la pagina scelte, configurazioni e ricordi restano: OK / NO / NON TESTATO

## Stato dichiarato

### Implementato

- Fase 1 avatar in `main`; Fase 2 animazioni; Fase 3 personalizzazione;
  integrazione pose Fase 2 in Personalizza; Fase 4 chat locale, voce browser
  e memoria controllabile su branch separato/PR aperta.
- Spesa zero, nessuna API key, nessun servizio AI esterno, dati locali.

### Testato automaticamente in chiusura

- Build TypeScript/Vite.
- Regressione Chrome headless mobile 390×844 DPR 2 e desktop 1280×720:
  apertura/foreground, Animazioni, Saluta/Balla/Salta/Abbraccio, Personalizza,
  configurazioni, galleria 12, stanza, fumetto/scena, chat comandi, voce mock,
  memoria IndexedDB, accessibilità base e nessuna richiesta esterna.
- Conteggi esatti e screenshot sono nel report di chiusura fornito con la build.

### Non testato / da decidere

- Telefono/computer reali di Betty: fluidità, tastiera, rotazione, foto/file,
  download, voce italiana reale, permesso/eco/riconoscimento microfono.
- Offline PWA completo: non presente service worker/manifest.
- Merge: non autorizzato da questa checklist; decisione esplicita di Betty.
