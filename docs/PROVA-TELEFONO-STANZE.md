# Prova telefono — Stanze Robottino (9 stanze, 17 azioni)

Data: 24 dicembre 2026.
Ramo: `unificazione` (commit `cf6fce2`).
Documento di riferimento: `docs/STANZE-ROBOTTINO.md`.

Checklist pratica per Betty: si può fare sul telefono o sul computer, segnando
ogni voce **OK**, **NO** oppure **NON TESTATO**. Non serve provare tutto in
una volta.

## 1. Preparare l'anteprima

Nel terminale, nella cartella del progetto (ramo `unificazione`):

```bash
npm ci
npm run build
npm run preview -- --host 0.0.0.0 --port 4173
```

Lasciare il terminale aperto. Poi:

- **Sul computer:** `http://localhost:4173/`
- **Sul telefono (stessa rete Wi-Fi del computer):** `http://192.168.1.59:4173/`
  (l'indirizzo `192.168.1.59` è quello del computer al momento della stesura;
  se non si apre, controllare l'IP attuale del computer: su Mac
  `ipconfig getifaddr en0`, su Linux `hostname -I`, oppure Impostazioni →
  Wi-Fi → Dettagli. Se il telefono non si collega, verificare che il firewall
  del computer lasci passare Node).

Nota: aprendo da telefono con `http://192.168.1.59:4173` l'app funziona, ma
il service worker per l'offline non si registra (i browser lo permettono solo
su HTTPS o su `localhost`). Per la prova offline vedere la sezione 7.

## 2. Aprire Studio → Stanze

- [ ] L'app si apre in modalità **Insieme** (se compare **Adulti**, toccare il
      pulsante in alto per passare a Insieme; in Adulti serve il PIN).
- [ ] Toccare **Studio** (dentro **Altro**, se non è nella barra in basso).
- [ ] Nel pannello Studio toccare la scheda **Stanze**.
- [ ] Si vedono i 9 pulsanti delle stanze in una sola riga scorrevole:
      Cucina, Sala giochi, Bagno, Camera, Giardino, Biblioteca, Officina,
      Spiaggia, Spazio (le ultime si raggiungono scorrendo la riga).
- [ ] Il pannello Stanze è compatto (circa 2/5 dello schermo in verticale):
      gli oggetti della stanza e **Torna al centro** / **Ferma azione** si
      vedono senza dover scorrere il pannello.
- [ ] La scena 3D mostra una stanza vera (non schermo vuoto o nero), con
      Robottino in piedi sul pavimento, **piccolo e proporzionato ai mobili**
      (circa un terzo della scala piena: poco più alto del tavolo, più basso del
      lavandino; in Personalizza/Ambienti è più grande).
- [ ] Nel messaggio sotto le schede compare la frase della stanza scelta
      (es. «Siamo in cucina: tocca il piatto…»).

## 3. Giro delle 9 stanze

Toccare ogni stanza e segnare:

- [ ] Cucina: mobili e oggetti visibili, Robottino appoggiato a terra.
- [ ] Sala giochi: scaffale, palla, torre di blocchi visibili.
- [ ] Bagno: vasca, lavandino, specchio e gabinetto visibili.
- [ ] Camera: letto toccabile visibile.
- [ ] Giardino: albero di mele, annaffiatoio, prato visibili.
- [ ] Biblioteca: libri e scaffale visibili.
- [ ] Officina: piccolo robot, tavolo da pittura, attrezzi visibili.
- [ ] Spiaggia: sabbia, barchetta, mare visibili.
- [ ] Spazio: pianeta, alieno, stelle visibili.
- [ ] Scorrendo le stanze, Robottino resta visibile e i pulsanti non lo
      coprono; la scena risponde senza scatti evidenti.

Se una stanza appare vuota o nera, segnare **NO** e scrivere quale stanza.

## 4. Oggetti e azioni (una alla volta)

Nella stanza scelta compaiono gli oggetti toccabili sia nella scena 3D sia
nell'elenco sotto. Toccare ad esempio **Piatto** in Cucina (o **Libro** in
Biblioteca, **Letto** in Camera):

- [ ] Robottino è piccolo rispetto ai mobili e mentre cammina verso l'oggetto (o verso
      un punto toccato) **non attraversa** gli altri oggetti: si ferma davanti.
- [ ] Cammina fino all'oggetto, fa il gesto (es. legge, dorme, mangia) e torna
      al centro senza attraversare gli oggetti.
- [ ] Compare **Ferma azione** mentre l'azione è in corso.
- [ ] Mentre l'azione è in corso, toccare un altro oggetto o un punto libero
      del pavimento: il tocco viene ignorato e l'azione arriva alla fine.
- [ ] **Ferma azione** interrompe subito l'azione e Robottino torna al centro.
- [ ] A Robottino fermo compare **Torna al centro**; dopo un tocco libero
      riporta Robottino al centro.
- [ ] Provare almeno un oggetto per ciascuna stanza della tabella in
      `docs/STANZE-ROBOTTINO.md` (17 oggetti, 17 azioni) e segnare qui sotto
      solo quelli che non funzionano:

| Oggetto | Azione | Esito |
| --- | --- | --- |
| Piatto (Cucina) | Mangiare | OK / NO / NON TESTATO |
| Bicchiere (Cucina) | Bere | OK / NO / NON TESTATO |
| Palla (Sala giochi) | Giocare | OK / NO / NON TESTATO |
| Blocchi (Sala giochi) | Costruire | OK / NO / NON TESTATO |
| Gabinetto (Bagno) | Fare il bagno | OK / NO / NON TESTATO |
| Lavandino (Bagno) | Lavarsi | OK / NO / NON TESTATO |
| Letto (Camera) | Dormire | OK / NO / NON TESTATO |
| Annaffiatoio (Giardino) | Annaffiare | OK / NO / NON TESTATO |
| Albero di mele (Giardino) | Raccogliere | OK / NO / NON TESTATO |
| Libro (Biblioteca) | Leggere | OK / NO / NON TESTATO |
| Scaffale (Biblioteca) | Ordinare | OK / NO / NON TESTATO |
| Piccolo robot (Officina) | Riparare | OK / NO / NON TESTATO |
| Tavolo da pittura (Officina) | Dipingere | OK / NO / NON TESTATO |
| Sabbia (Spiaggia) | Fare il castello | OK / NO / NON TESTATO |
| Barchetta (Spiaggia) | Navigare | OK / NO / NON TESTATO |
| Pianeta (Spazio) | Esplorare | OK / NO / NON TESTATO |
| Alieno (Spazio) | Salutare gli alieni | OK / NO / NON TESTATO |

## 5. Tocco libero e pavimento

- [ ] A Robottino fermo, toccare un punto vuoto del pavimento o dello sfondo
      (ad esempio in Giardino o Spiaggia): Robottino cammina fino a quel punto
      e si ferma lì.
- [ ] Toccare un angolo lontano: Robottino non esce dalla stanza e non
      scivola fuori schermo.
- [ ] Toccare un punto subito dietro un oggetto (es. oltre il piatto in
      Cucina o oltre il letto in Camera): Robottino si ferma davanti
      all'oggetto e non lo attraversa.
- [ ] Toccare un oggetto mentre Robottino sta camminando verso un punto:
      parte l'azione dell'oggetto (e Robottino non attraversa gli oggetti
      lungo la strada).
- [ ] Trascinare il dito sulla scena: la visuale ruota; se c'era un'azione in
      corso, si ferma.
- [ ] Con l'azione in corso, un tocco sul pavimento non sposta Robottino.

## 6. Comandi in Chat

Aprire **Chat** (o il pannello Chat) e scrivere i comandi uno alla volta,
aspettando la risposta. I comandi delle stanze aprono da soli Studio sulla
scheda Stanze.

- [ ] `vai in giardino` → si apre Giardino, Robottino risponde e entra nella
      stanza.
- [ ] `stanza, leggi` → si apre la Biblioteca e parte l'azione Leggere (se si è
      in un'altra stanza, cambia stanza da solo).
- [ ] Durante l'azione, `stanza, ferma` → Robottino si ferma e torna al
      centro (risposta: «Robottino si ferma e torna al centro.»).
- [ ] `dormi` da solo → **non** deve aprire le Stanze né avviare l'azione
      Dormire: deve restare la micro-interazione già esistente.
- [ ] `stanza di notte` → resta la personalizzazione della stanza (non apre
      Stanze né avvia azioni).
- [ ] `stanza, dormi` → si apre la Camera e parte l'azione Dormire.
- [ ] `dormi nel letto` (senza prefisso) → si apre la Camera e parte
      l'azione Dormire.
- [ ] `mangia in cucina` (senza prefisso) → si apre la Cucina e parte
      l'azione Mangiare.
- [ ] `fai il bagno` (senza prefisso) → si apre il Bagno, Robottino va al
      gabinetto e fa l'azione «Fare il bagno».
- [ ] `vai nel gabinetto` → come sopra (azione «Fare il bagno»).
- [ ] `vai in bagno` → apre il Bagno e basta, senza avviare azioni.
- [ ] `vai in camera da letto` → apre Camera e basta, senza far dormire
      Robottino.
- [ ] Provare anche `vai in biblioteca`, `vai nello spazio`,
      `stanza, saluta gli alieni`, `stanza, castello di sabbia`.
- [ ] Con l'azione in corso, bloccare lo schermo o uscire dall'app e
      rientrare: l'azione è stata annullata e Robottino è fermo al centro
      (pulsante **Torna al centro** visibile).
- [ ] Con la voce attiva, dire «vai in giardino» o «stanza, leggi»: stessa
      risposta della Chat (il riconoscimento vocale del browser può chiedere
      rete; segnare **NO** solo se il microfono non riconosce, non per la
      mancanza di connessione).

## 7. Prova offline

Il service worker funziona solo su HTTPS o su `localhost`: da telefono, con
il solo indirizzo `http://192.168.1.59:4173`, non si può verificare l'offline
completo. Per la prova vera usare l'anteprima online HTTPS (link con versione)
oppure `http://localhost:4173` sullo stesso computer.

- [ ] Aprire l'app online, entrare in Studio → Stanze e toccare una stanza
      (serve almeno una visita con la versione nuova perché la cache si
      aggiorni; se l'app propone un aggiornamento, accettarlo).
- [ ] Attivare la **modalità aereo** (o spegnere Wi-Fi e dati).
- [ ] Chiudere e riaprire l'app (da Home se installata, oppure ricaricare la
      pagina su `localhost`).
- [ ] L'app si apre ancora; Studio → Stanze mostra le 9 stanze e gli oggetti.
- [ ] Le stanze 3D si caricano e i 17 oggetti/azioni rispondono al tocco.
- [ ] In Chat `vai in giardino`, `stanza, leggi` e `stanza, ferma` funzionano
      offline (il parser è locale).
- [ ] La voce, offline, può non riconoscere: segnare a parte, non è un errore
      delle Stanze.
- [ ] Compilare la sezione offline di `docs/FASE-9-CHECKLIST-TELEFONO.md` con
      lo stesso esito.

## 8. Da riportare

Scrivere a OpenBot:

1. quale telefono/browser (es. Samsung Galaxy A15, Chrome; iPhone, Safari);
2. le voci marcate **NO** con la stanza o il comando preciso;
3. se una stanza non si vede, se un oggetto non è toccabile o se un'azione
   viene interrotta da un tocco;
4. la fluidità percepita (scatti, attese, ritardo del tocco).
