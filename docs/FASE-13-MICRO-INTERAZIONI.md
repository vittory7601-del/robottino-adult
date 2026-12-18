# Fase 13 — Micro-interazioni lotti A+B+C+D+E+F (158 stati + archivio)

Data: 18 dicembre 2026  
Versione locale: 0.17.0  
Stato: lavoro locale sulla copia Fase 11/12A. Nessuna pubblicazione GitHub,
nessun merge, `main` non toccato. Telefono reale **NON TESTATO**.

## Obiettivo

Trasformare gli atlanti 001–1000 forniti da Betty in un motore compositivo
leggero, senza creare 1.000 animazioni separate e senza ridisegnare il
personaggio approvato.

Ogni micro-interazione combina:

`espressione + movimento esistente + posa leggera + bagliore petto + simbolo discreto + tono`

Il personaggio resta quello vincolante: testa bianco-perla grande e
arrotondata, maschera blu notte incastonata, occhi piccoli ravvicinati
ciano, nessuna bocca nella Classica, corpo corto a pera, simbolo `>-`,
braccia corte, mani con pollice separato, gambe piccole, proporzioni
peluche. Dagli atlanti sono state prese pose e situazioni, non cuffie
permanenti o proporzioni diverse.

## IMPLEMENTATO

Registro puro e testabile:
`app/src/assistant/micro-interactions.ts`.

Ogni stato dichiara id stabile, categoria, riferimento atlante
approssimativo, nome italiano, descrizione, espressione, movimento, posa,
simbolo petto, simbolo fluttuante, simbolo emozione esistente, durata,
ripetizione, tono, comandi italiani, circostanza, priorità, interrompibilità
e stato `IMPLEMENTATO`.

### Ascolto e IA — 8

1. Ascolto attivo
2. Ascolto continuo
3. Pensiero breve
4. Pensiero profondo
5. Ricerca e analisi
6. Risposta pronta
7. Non ho capito
8. IA non disponibile / offline

### Espressioni e petto — 8

9. Felice `^^`
10. Concentrato
11. Sorpreso
12. Curioso
13. Timido
14. Sonnolento
15. Petto pulsante
16. Petto bagliore successo

### Micro-gesti — 8

17. Inclina testa
18. Guarda di lato
19. Si stiracchia
20. Sbadiglia
21. Si rannicchia
22. Dorme seduto
23. Dorme sdraiato
24. Pollice in su

### Assistenza e sistema — 6

25. Timer in corso
26. Timer scaduto
27. Promemoria
28. Obiettivo raggiunto
29. Aggiornamento pronto
30. Errore recuperabile

## Interfaccia e comandi

- **Movimenti → Archivio micro-interazioni (lotto F)**: 158 stati con filtri
  categoria/lotto A-E, ricerca, conteggi, comando vocale e stato
  IMPLEMENTATO su ogni card, preferiti/recenti locali e anteprima immediata
  a pannello chiuso. Rendering a blocchi da 60 per non appesantire il
  Galaxy A15; pannello discreto, scorrevole internamente e a scomparsa.
- Chat: esempi rapidi aggiornati con “Inclina la testa”, “Pensa
  profondamente” e “Dormi sdraiato”.
- Comandi voce/testo esempi:
  - “Fai l'ascolto attivo”, “Mostra ascolto continuo”
  - “Pensa”, “Pensa profondamente”, “Cerca”
  - “Non ho capito” come stato demo, “Mostra offline”
  - “Fai felice/concentrato/sorpreso/curioso/timido/sonnolento”
  - “Petto pulsante”, “Bagliore successo”
  - “Inclina la testa”, “Guarda di lato”, “Stiracchiati”, “Sbadiglia”
  - “Rannicchiati”, “Dormi seduto”, “Dormi sdraiato”, “Pollice in su”
  - “Mostra timer”, “Mostra timer scaduto”, “Mostra promemoria”
  - “Obiettivo raggiunto”, “Mostra aggiornamento”, “Mostra errore”
- Negazioni rispettate: “Non dormi sdraiato” non esegue.
- Ambiguità sicura: “Dormi” chiede “seduto o sdraiato?”.
- Sequenze Fase 12A compatibili, per esempio:
  “Tuta rossa, inclina la testa e balla”. Se una parte non è capita, non
  viene eseguita nessuna parte in silenzio.

## Circostanze reali collegate

- **Parla** e ascolto continuo mostrano gli stati di ascolto; mentre
  Robottino parla il microfono resta in pausa anti-eco.
- Pensiero breve all'inizio dell'elaborazione; pensiero profondo solo dopo
  circa 3,5 secondi reali di attesa.
- Ricerca/analisi solo durante una richiesta reale al modello locale o come
  anteprima esplicitamente richiesta con “Cerca”.
- Risposta pronta/completamento con bagliore successo breve.
- Comando non capito o ambiguo: stato “Non ho capito” e tono incoraggiante.
- IA locale non raggiungibile o browser offline: stato offline onesto.
- Timer creato/in corso, timer scaduto e promemoria scaduto.
- Elemento completato: obiettivo raggiunto.
- Aggiornamento PWA pronto: stato aggiornamento, senza attivarlo da solo;
  resta il pulsante scelto da Betty.
- Errore recuperabile: stato errore e tono incoraggiante.
- Sonnolento/dormire solo su comando o contesto già previsto: nessuna
  routine non richiesta nel saluto o nell'aiuto.
- Priorità: timer/promemoria, errore e non-capito vincono su stati deboli;
  Ferma voce/ascolto e nuovo comando interrompono. Gli stati temporanei
  tornano a idle/espressione precedente.
- Durante la voce le finestre spariscono; una posa richiesta o un avviso
  possono restare visibili con simbolo piccolo, senza coprire faccia/corpo.
  Ascolto/pensiero invece terminano quando Robottino parla.

Nessuna rilevazione di umore da fotocamera o microfono. Gli stati dipendono
solo da eventi oggettivi dell'app o da scelte esplicite di Betty.

## Tecnica e prestazioni

- Nessuna scheda avatar riscritta e nessun asset pesante aggiunto.
- Bridge allowlist verso la scheda esistente: solo posa, simbolo e tipo di
  bagliore petto da liste chiuse; nessun selettore dal testo utente.
- Movimenti ed espressioni esistenti riutilizzati; pose nuove con
  trasformazioni CSS leggere sul canvas personaggio.
- Simboli testuali/SVG discreti in alto a destra, senza coprire il volto.
- `prefers-reduced-motion`: micro-movimenti e transizioni rimossi, simbolo
  statico ancora visibile.
- Nessuna nuova dipendenza, rete, storage o dato personale.
- Precache misurata nella build locale: vedi report di verifica.

Limite onesto: il bagliore petto è un effetto luminoso leggero sull'intero
canvas, non una modifica diretta del materiale interno `coreGlow`, perché le
schede avatar approvate non sono state riscritte. “Dorme sdraiato” ruota
temporaneamente l'intero personaggio mantenendo le proporzioni; nella stanza
3D la rotazione del canvas può coinvolgere anche la stanza e va giudicata sul
telefono.

## TESTATO

- `npm test`: tono, controllo vocale, micro-interazioni 29/29 e IA locale/indicatore; conteggi esatti nel report di verifica lotto E/F.
- `npm run typecheck`: PASS.
- `npm run build`: PASS; service worker e precache riportati nel report.
- Headless mobile/desktop con mock voce/sintesi: vedi
  `check-micro30-18dic/headless.json` e screenshot/contact sheet.
- Fotocamera e microfono reali non attivati nei test automatici.

## DA SVILUPPARE / NON TESTATO

- Telefono Samsung Galaxy A15 reale: **NON TESTATO** — fluidità, pose,
  simbolo, microfono/eco, silenzio lungo, batteria/calore e tastiera.
- Varianti atlante residue oltre i 158 stati compositivi: archivio futuro,
  non 1.000 animazioni separate.
- Fasi 12B–12E del controllo vocale totale restano separate.
- Gemini/OpenAI e cloud privato Mac M4 non sono parte di questo incremento.
- Nessuna pubblicazione GitHub e nessun merge in questo incremento.

## Checklist telefono Betty

Rispondere **OK / NO / NON TESTATO** per ciascun punto:

1. Movimenti → Micro-interazioni: catalogo leggibile, Robottino non coperto.
2. Inclina la testa, Guarda di lato, Pollice in su.
3. Stiracchiati, Sbadiglia, Rannicchiati.
4. Dormi seduto e Dormi sdraiato: intero, dentro schermo, proporzioni ok.
5. Fai felice, Fai curioso, Fai timido, Petto pulsante.
6. Pensa, Pensa profondamente, Non ho capito.
7. Tuta rossa, inclina la testa e balla; poi Annulla.
8. Ascolto continuo: stato visibile, pausa mentre parla, ripresa, Ferma ascolto.
9. Timer breve: stato in corso e scadenza chiara.
10. Studio moderno con una micro-interazione: intero sul tappeto, non coperto.
11. Voce: niente finestre sopra Robottino mentre parla.
12. Fluidità generale sul Galaxy A15.


## Connessione veloce IA locale nello stesso incremento

Pulsante **Connetti IA locale** in Chat/accesso rapido, comando voce/testo sicuro e guida/script Termux:Widget Home sono documentati in `CONNETTI-IA-LOCALE-WIDGET.md`. Il controllo usa solo `GET /health` loopback; widget/telefono NON TESTATO.


Indicatore 0.13.1: badge sempre visibile 🟢 connessa solo con controllo recente, 🔴 spenta, 🟡 controllo, ⚪ non attiva/da verificare; tocco apre Chat e ricontrolla; polling `/health` ogni 25 s solo dopo primo controllo esplicito, IA attiva e pagina visibile. Telefono NON TESTATO.


## Lotto B — Scrivania, oggetti, corpo e cooperazione (32 nuovi, totale 62)

Betty ha detto “Ok continu con i restanti movimenti”. Il lotto B aggiunge
32 stati compositivi senza ridisegnare il personaggio e senza asset pesanti:
oggetti SVG 2D leggeri a lato, mai sopra faccia/corpo, maschera Classica
senza bocca, Robottino intero in primo piano.

### Scrivania e oggetti — 18

Idea, Messaggi, Musica, Calendario, Lettura con libro, Scrittura sul
quaderno, Penna, Tazza di caffè, Laptop, Tastiera, Mouse, Nota post-it,
Pianta, Lampada, Pausa caffè, Concentrazione alla scrivania, Mostra oggetto,
Lavoro insieme.

### Corpo e cooperazione — 14

Passettini, Indica, Piegamento, Tre quarti, Guarda indietro, Seduto sul
bordo, Testa tra le mani, Rotolamento, Rialzarsi, Cinque, Carezza,
Abbraccio affetto, Annuisce piano, Scusa.

Comandi esempi: “Leggi un libro”, “Scrivi sul quaderno”, “Tazza di caffè”,
“Pausa caffè”, “Mostra laptop”, “Lavoriamo insieme”, “Fai passettini”,
“Guarda indietro”, “Fai un rotolamento”, “Dammi il cinque”, “Fai una
carezza”, “Annuisci piano”, “Chiedi scusa”. Negazioni rispettate;
ambiguità sicure per “Scrivi”, “Caffè”, “Leggi” e “Abbracciami”.
Sequenze fino a 3 azioni e annulla restano quelle Fase 12A.

Circostanze: messaggi, musica, calendario, lettura/scrittura e oggetti sono
anteprime esplicite o stati di comando; non fingono messaggi/eventi reali e
non introducono routine non richiesta. Cinque/carezza sono anteprima/comando
senza mani umane realistiche sopra il corpo; non è stata aggiunta
interazione tap sul personaggio per evitare conflitti con dock, pannelli e
voce. Indicatore IA locale, finestre a scomparsa e
`prefers-reduced-motion` sono conservati.

Telefono Galaxy A15 reale: **NON TESTATO** per pose, oggetti, fluidità,
leggibilità e comandi vocali del lotto B.

## Lotto C — Visiera/petto e routine scelta/assistenza (32 nuovi, totale 94)

L’elenco nominato per il lotto C contiene 12 stati visiera/petto + 20 routine/
assistenza = 32 nuovi stati; il totale reale è quindi 94, non circa 92.
Nessun duplicato è stato aggiunto: concentrazione profonda è distinta da
pensiero profondo e concentrazione alla scrivania; calendario oggi/appuntamento
vicino sono anteprime esplicite distinte dal calendario generico; attività/lista
completata sono distinte dall’obiettivo generico.

### Visiera e petto — 12

Occhi ammiccanti, Occhi socchiusi rilassati, Occhi scintillanti, Occhi sonno
`--`, Occhi preoccupati, Occhi determinati, Petto caricamento, Petto allerta
dolce, Petto luce calda, Petto onde, Petto cuore, Petto pausa.

Limite onesto: le schede avatar approvate non sono state riscritte e la
maschera Classica resta senza bocca e con i suoi occhi piccoli ciano. Gli stati
occhi sono compositivi: espressione esistente + simbolo occhi discreto a lato +
posa/bagliore. Il bagliore petto resta un effetto luminoso leggero sul canvas,
non una modifica diretta del materiale interno `coreGlow`.

### Routine scelta e assistenza quotidiana — 20

Risveglio, Buongiorno scelto, Standby notturno, Ricarica / riposo energia,
Pausa occhi, Pausa movimento, Focus / non disturbare, Concentrazione profonda,
Promemoria acqua scelto, Promemoria postura scelto, Inizio attività, Attività
completata, Lista completata, Calendario oggi anteprima, Appuntamento vicino
anteprima, Sera calma, Buonanotte scelto, Respirazione guidata posa,
Meditazione, Gratitudine.

Regole rispettate:

- nessuna routine non richiesta in saluto o aiuto; “Buongiorno” e
  “Buonanotte” nudi restano conversazione, servono comandi espliciti come
  “Mostra buongiorno” / “Mostra buonanotte”;
- nessuna diagnosi, nessun umore rilevato, nessun controllo del corpo;
- acqua/movimento solo anteprima esplicita o promemoria opt-in realmente
  scaduto; postura solo su richiesta;
- focus/non disturbare è una posa/anteprima e non cambia notifiche del
  telefono; standby/ricarica non spengono app/telefono e non inventano
  percentuale batteria;
- calendario oggi solo su richiesta reale dell’agenda o anteprima, senza
  inventare eventi; appuntamento vicino solo anteprima esplicita o evento
  reale fornito dall’app;
- attività/lista completata collegate a completamenti reali in Organizza;
  respirazione/pausa occhi/pausa movimento collegate agli esercizi reali
  avviati da Betty in Benessere;
- oggetti/simboli SVG leggeri a lato, mai sopra faccia/corpo; catalogo con
  ricerca e anteprima a pannello chiuso; comandi voce/testo, negazioni,
  ambiguità sicure, sequenze fino a 3 azioni e annulla Fase 12A;
- indicatore IA locale, finestre a scomparsa, Robottino intero/primo piano e
  `prefers-reduced-motion` conservati.

Comandi esempi: “Occhi scintillanti”, “Occhi sonno”, “Petto luce calda”,
“Petto cuore”, “Mostra risveglio”, “Mostra pausa occhi”, “Mostra non
disturbare”, “Concentrazione profonda”, “Mostra promemoria acqua”, “Anteprima
calendario oggi”, “Mostra sera calma”, “Posa respirazione guidata”, “Mostra
meditazione”, “Mostra gratitudine”. Ambiguità sicure per “Pausa”,
“Concentrazione”, “Occhi” e “Petto”.

Telefono Galaxy A15 reale: **NON TESTATO** per pose, simboli, fluidità,
leggibilità, comandi vocali e circostanze reali del lotto C.

## Lotto D — Interazione IA/voce e tocco/cooperazione (32 nuovi, totale 126)

Il lotto D usa gli atlanti 101–250 e 701–850 senza duplicare gli stati già
presenti: onde audio sono legate alla trascrizione intermedia reale, cinque
alto/carezza lenta/post-it insieme/indica insieme/lavoro di squadra sono
varianti distinte da cinque/carezza/post-it/indica/lavoro insieme dei lotti
precedenti. Simboli SVG astratti stanno a lato; nessuna mano umana realistica
sopra faccia o corpo, maschera Classica e proporzioni invariate.

### Interazione IA e voce — 16

Onde audio ascolto, Elaborazione dati, Analisi grafico, Attesa dati,
Sincronizzazione anteprima, Traduzione, Riassunto, Checklist pronta,
Risposta in corso, Prompt ricevuto, Debug dolce anteprima, Connessione IA
riuscita, IA pensa con simbolo, Voce pronta, Microfono spento posa,
Altoparlante e voce.

Circostanze reali collegate:

- trascrizione intermedia reale → onde audio;
- controllo esplicito IA locale → attesa dati, poi connessione IA riuscita
  solo dopo `/health` ok, oppure stato offline onesto se fallisce;
- domanda davvero inviata al modello locale → prompt ricevuto, poi
  elaborazione dati e IA pensa con simbolo se l’attesa si allunga;
- richiesta reale al modello locale con “traduci”, “riassumi” o “grafico” →
  stato traduzione/riassunto/analisi grafico durante la richiesta;
- risposta del modello locale arrivata → risposta in corso; altoparlante e
  voce solo mentre parla davvero e senza sostituire una posa scelta;
- voce accesa da Betty → voce pronta; stop esplicito ascolto → microfono
  spento posa;
- routine/checklist chiesta esplicitamente → checklist pronta.
- sincronizzazione e debug sono **solo anteprime esplicite**: non sincronizzano
  dati, non eseguono diagnosi e non inventano errori o attività.

### Tocco e cooperazione — 16

Tocco testa anteprima, Tocco mano anteprima, Tocco petto anteprima, Carezza
lenta, Cinque alto, Stretta di mano simbolica, Abbraccio laterale,
Sollevamento delicato posa, Post-it insieme, Indica insieme, Lavoro di
squadra, Passa oggetto, Riceve oggetto, Applauso insieme, Incoraggiamento,
Conforto.

Interazione tap valutata e **non aggiunta sul corpo**: la posizione reale di
testa/mano/petto cambia con scena, pannelli, Studio moderno e voce; zone
trasparenti sopra l’iframe rischierebbero conflitti con dock, pannelli,
personalizzazione, chiusura toccando fuori e Ferma voce. Gli stati si provano
con pulsanti del catalogo (anteprima a pannello chiuso) o comandi voce/testo.
Nessuna mano umana realistica: anelli, cuori, stelle, frecce e simboli
astratti a lato.

Comandi esempi: “Mostra onde audio”, “Mostra elaborazione dati”, “Anteprima
sincronizzazione”, “Mostra traduzione”, “Mostra checklist pronta”, “Mostra
connessione IA riuscita”, “Mostra microfono spento”, “Tocco testa”, “Carezza
lenta”, “Cinque alto”, “Stretta di mano simbolica”, “Abbraccio laterale”,
“Post-it insieme”, “Lavoro di squadra”, “Passa oggetto”, “Applauso insieme”,
“Mostra conforto”. Ambiguità sicure per “Tocco”, “Cinque”, “Carezza”,
“Sincronizzazione”, “Debug”, “Voce”, “Microfono” e “Insieme”. Sequenze fino
a 3 azioni, negazioni e annulla restano quelli Fase 12A. Indicatore IA
locale, finestre a scomparsa, Robottino intero/primo piano e
`prefers-reduced-motion` sono conservati.

Telefono Galaxy A15 reale: **NON TESTATO** per pose, simboli, fluidità,
leggibilità, comandi vocali, microfono/eco, IA locale/Termux e circostanze
reali del lotto D.

## Lotto E — Diagnostica e sistema (32 nuovi, totale 158)

Atlante 851–1000, categoria `diagnostica-sistema`, lotto E. Elenco finale:
Online; Offline posa; Wi-Fi debole anteprima; Connessione tornata;
Aggiornamento in corso; Aggiornamento completato; Riavvio posa;
Manutenzione anteprima; Controllo sistema; Sensori anteprima; Fotocamera
pronta posa; Microfono permesso negato posa; Batteria anteprima;
Risparmio energia posa; Memoria locale; Backup pronto; Importazione;
Esportazione; Spazio dati; Errore rete; Errore voce; Riprova; Recupero
completato; Modalità aereo anteprima; Installazione app posa;
Sincronizzazione locale; Protezione privacy; Chiave sicura posa; Accesso
negato dolce; Caricamento lungo; Attesa paziente; Sistema pronto.

Duplicati evitati: Offline posa è il sistema/browser, distinta da IA non
disponibile/offline; Aggiornamento in corso/completato sono distinti da
Aggiornamento pronto; Sincronizzazione locale è distinta dall’anteprima
sincronizzazione IA e riguarda solo import/backup locale completato;
Microfono permesso negato è distinto da Microfono spento posa; Caricamento
lungo è distinto da Petto caricamento e Attesa dati.

Circostanze reali collegate:

- browser online/offline e passaggio offline → online;
- aggiornamento PWA pronto, attivazione scelta da Betty e completamento
  dopo il riavvio reale della PWA;
- fotocamera pronta solo dopo stream reale avviato dal tocco di Betty;
  comando/anteprima non attiva mai fotocamera;
- permesso microfono negato, altri permessi negati, errore rete del
  riconoscimento e errore voce reale;
- ricordo confermato salvato localmente, backup unico esportato,
  importazioni/esportazioni locali riuscite, sincronizzazione locale dopo
  import backup completato, inventario Spazio dati aperto in Dati;
- installazione PWA disponibile/completata, recupero IA locale dopo
  irraggiungibilità, caricamento lungo dopo attesa reale prolungata.

Solo anteprima/posa scelta, senza valori o azioni inventate: Wi-Fi debole,
riavvio, manutenzione, sensori, batteria (nessuna percentuale), risparmio
energia (non cambia impostazioni), modalità aereo (non cambia il telefono),
protezione privacy, chiave sicura (non crea/legge/salva chiavi), attesa
paziente e controllo sistema descrittivo. Importazione/esportazione/backup
da comando mostrano solo la posa: file, permessi e conferme restano tocco.

Comandi esempi: “Mostra online”, “Mostra offline sistema”, “Wi-Fi debole
anteprima”, “Mostra connessione tornata”, “Mostra aggiornamento in corso”,
“Mostra controllo sistema”, “Batteria anteprima”, “Mostra backup pronto”,
“Mostra errore rete”, “Mostra recupero completato”, “Mostra protezione
privacy”, “Mostra sistema pronto”. Ambiguità sicure per aggiornamento,
batteria/Wi-Fi/sensori/manutenzione/riavvio, backup/import/export, errore,
installazione e privacy/chiave. Sequenze fino a 3 azioni, negazioni e
annulla restano quelli Fase 12A.

## Lotto F — Archivio consultabile

Movimenti contiene ora l’archivio completo dei 158 stati implementati:

- filtri per vista Tutti/Preferiti/Recenti, lotto A-E e categoria, con
  conteggi totali e per lotto/categoria;
- ricerca su nome, descrizione, comandi, categoria, lotto, riferimento
  atlante e stato;
- ogni card mostra nome, lotto, categoria, primo comando vocale/testo e
  stato IMPLEMENTATO; descrizione completa nel titolo/accessibilità;
- anteprima immediata con pannello che si chiude, Robottino intero;
- preferiti con stella e recenti (ultimi 12 anteprime/comandi scelti)
  salvati solo in `localStorage` locale, validati contro il registro;
- rendering iniziale/filtrato a blocchi da 60 con “Mostra altri”, per
  ridurre DOM e lavoro sul Galaxy A15; nessuna rete o asset pesante;
- comandi “Apri archivio movimenti”, “Filtra diagnostica”, “Mostra lotto
  E”, “Mostra preferiti movimenti”, “Mostra recenti movimenti”, anche in
  sequenza; annulla ripristina pannello e filtri precedenti.

I lotti A-F sono completati come **motore compositivo + archivio**, non come
1.000 animazioni separate. Le molte varianti residue degli atlanti restano
materiale d’archivio futuro da aggiungere solo se utili e leggere.

Telefono Galaxy A15 reale: **NON TESTATO** per pose/simboli E, leggibilità e
fluidità archivio F, filtri/preferiti/recenti, comandi vocali, permessi,
online/offline, aggiornamento/installazione PWA e backup/import reali.
