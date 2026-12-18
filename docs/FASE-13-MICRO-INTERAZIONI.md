# Fase 13 — Micro-interazioni lotti A+B (62 stati)

Data: 18 dicembre 2026  
Versione locale: 0.14.0  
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

- **Movimenti → Micro-interazioni**: catalogo con 62 pulsanti raggruppati,
  ricerca leggera e anteprima immediata. Il pannello è discreto, scorrevole
  internamente e a scomparsa come gli altri.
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

- `npm test`: tono 12/12, controllo vocale 16/16, micro-interazioni 14/14.
- `npm run typecheck`: PASS.
- `npm run build`: PASS; service worker e precache riportati nel report.
- Headless mobile/desktop con mock voce/sintesi: vedi
  `check-micro30-18dic/headless.json` e screenshot/contact sheet.
- Fotocamera e microfono reali non attivati nei test automatici.

## DA SVILUPPARE / NON TESTATO

- Telefono Samsung Galaxy A15 reale: **NON TESTATO** — fluidità, pose,
  simbolo, microfono/eco, silenzio lungo, batteria/calore e tastiera.
- Lotti successivi atlante: oggetti scrivania, routine scelta, tocco/
  cooperazione, diagnostica completa e archivio consultabile esteso.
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

### Lotti restanti

- **C — Routine scelta da Betty:** risveglio, pausa, focus, sera, ricarica.
- **D — Tocco e cooperazione avanzata:** tocco mano/testa/petto solo se
  sicuro e disattivabile.
- **E — Diagnostica:** batteria/sensori solo se il browser fornisce dati reali.
- **F — Archivio completo:** catalogo esteso per famiglie atlante.

Telefono Galaxy A15 reale: **NON TESTATO** per pose, oggetti, fluidità,
leggibilità e comandi vocali del lotto B.
