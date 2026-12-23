# Verifica, Studio e ambienti interattivi — 19 dicembre 2026

Lavoro autorizzato da Betty il 19 dicembre 2026 (avvio ore 04:00).
Branch dedicato separato, PR separata, nessun merge, main invariata,
nessuna spesa, Robottino originale invariato.

## Stato verificato prima di iniziare

- `main` = `c26737e` (Fasi 1–9, merge PR #9 autorizzato il 18 dic).
- PR aperte: #10 Fase 10 IA locale, #11 Fase 11 snello/moderno (include
  12A, tono, ascolto continuo, 158 micro-interazioni), #12 draft costumi
  (vecchio prototipo), #13 personaggi-prototipo verso Fase 11.
- Anteprima pubblicata: dock Chat/Movimenti/Personalizza/Altro, badge IA.
- Prototipo personaggi pubblicato ancora vecchio rispetto alle correzioni
  Betty del 19 dic: corpo bianco, maschera incassata, movimenti
  Fermo/Saluta/Balla/Salta/Sì/No/Abbraccio (mancano Cammina, Inchino,
  Seduto, Bravo). La correzione locale (corpo in tinta con la maschera,
  maschera in avanti al livello del viso, niente bordo, pancia pulita,
  11 movimenti) esisteva già in locale con headless 261/261 e matrice
  10 personaggi × 11 movimenti: va pubblicata e provata da Betty.

## Inventario (Fase A, da codice + screenshot headless)

Funziona: finestre a scomparsa (14 s pannello, 6 s dock+maniglia, tocco
fuori, spariscono mentre parla con Ferma voce, bozza conservata, non
chiude mentre scrive/conferma), Salta presente in Movimenti, badge IA,
camera/microfono solo su tocco, backup con anteprima/conferma, nessuna
richiesta esterna nel codice (solo loopback IA locale; la sintesi/
riconoscimento vocale del browser può usare i server del browser).

Problemi trovati e corretti in questa fase:

1. **Bloccante**: auto-chiusura e tocco-fuori bloccati per sempre con
   `<details>` aperti o pulsanti `.danger` in pannelli nascosti. Ora
   bloccano solo conferme vere nel pannello visibile (pulsanti `.danger`
   di conferma cancellazione, `alertdialog`, anteprima import) e
   scrittura: mai chiudere mentre Betty conferma.
2. **Salta poco visibile**: movimenti base in riga scorrevole senza
   indicatore dentro pannello con gergo tecnico. Ora griglia sempre
   visibile con tutti gli 11 movimenti e le 6 espressioni, titolo
   semplice «Altri movimenti e gesti».
3. Mentre parla, il badge IA restava toccabile e apriva Chat invisibile:
   ora visibile ma inerte; toccabile resta solo Ferma voce.
4. Cancellazione personalizzazione lasciava testi fumetto e snapshot
   Studio moderno: ora rimossi insieme.
5. Risposta IA locale senza tetto dimensione: ora ignorata oltre
   256.000 caratteri con errore onesto.

Problemi noti non corretti qui (da decidere/provare con Betty):
pannelli alti che coprono gambe mentre sono aperti (auto-chiusura li
ritira), Chat sovraccarica, quattro sedi export/import, gergo tecnico
residuo (IndexedDB/JSON/Termux), target piccoli residui, fotocamera mai
auto-chiusa per non fermare la camera senza volerlo, Three.js duplicato
nelle due schede avatar (~608 kB ciascuna), galleria sfondi a piena
risoluzione, rendering 3D senza cap FPS in idle.

## Novità (Fasi D–E)

Sezione **Studio** in Altro → «Studio: storie e aiuto» (anche a voce:
«apri studio storie»), pannello lazy a scomparsa, personaggio in primo
piano, contenuti originali locali, nessuna cronologia salvata:

- **Ambienti interattivi** (uno alla volta, sfondi galleria esistenti,
  nessun asset nuovo): Biblioteca (Libro→storia, Lavagna→quiz,
  Lampada→luce giorno/sera, Scrivania→studia), Giardino, Cucina,
  Spiaggia, Osservatorio, Aula creativa. Tocco oggetto = movimento +
  espressione + frase breve. Scelta ambiente reversibile con «annulla».
- **Stanze 3D e oggetti veri** (21 dic 2026): tutti gli ambienti Studio,
  più Officina, Salotto musicale, Camera relax, Castello fantasy e la
  Scrivania rapida, hanno geometria 3D generata senza asset nuovi.
  Le icone/illustrazioni sovrapposte al personaggio sono state rimosse:
  gli oggetti si toccano direttamente nella scena e riusano le stesse
  azioni dei pulsanti del pannello. Nessuna finestra nuova, nessun dato
  salvato.
- **Tocco libero nelle stanze 3D** (23 dic 2026): toccare un punto
  libero della stanza o dello sfondo fa camminare Robottino fin lì,
  girato verso la direzione di marcia e seguito dalla telecamera
  (stesso spostamento in verticale, 40% in orizzontale). Il tocco sugli
  oggetti ha la priorità; il tocco su Robottino non lo muove; durante
  un'azione il tocco libero è ignorato. Il pannello Studio resta aperto
  (niente finestre nuove) e la stanza non scompare al primo tocco; il
  punto d'arrivo è sempre dentro i bordi calpestabili (x ±1,95,
  z −2,25…0,65). Se il raggio non tocca il pavimento (pareti, sfondo in
  verticale) si usa il muro di fondo, così anche in verticale si può
  indicare destra/sinistra/indietro. Cambiando stanza Robottino torna al
  centro; «Torna al centro» lo riporta camminando.
- **Storie**: 7 storie originali per adulti, parte per parte
  (Racconta/Continua/Ripeti/Finale diverso/Fermati), espressione e
  movimento coerenti.
- **Studia**: 7 argomenti con spiegazione semplice, esempio, punti
  chiave, domande di verifica una alla volta con correzione gentile.
  Niente salvato senza richiesta esplicita.
- **Quiz**: 20 domande facile/media, punteggio solo di sessione.
- **Leggi**: testo incollato letto a blocchi e riassunto locale onesto
  (prime frasi, limite dichiarato; nessun salvataggio; sintesi vocale
  del browser dichiarata). Letture lunghe a parti con «Continua a
  leggere»: la sintesi taglia a 500 caratteri, mai troncare in silenzio.
  Lampada Biblioteca: stanza di notte / ritorno in biblioteca, reversibile.
- **Parole**: 24 vocaboli italiano–inglese con frasi esempio.
- Link anteprima `?pannello=studio|movimenti|altro`.

## Prestazioni prima/dopo (locale, build)

- Precache: 1.543.246 → 1.590.006 byte (16 URL): +45.799 per includere
  StudioPanel, così Studio funziona offline dalla prima apertura.
- Chunk principale: 587.919 → ~589.000 byte; StudioPanel lazy 42.217
  byte (gzip ~13,6 kB), caricato solo all'apertura.
- Nessuna richiesta esterna aggiunta; nessun asset nuovo.

## Test

- `npm test`: 105 PASS (tono, controllo vocale, micro-interazioni,
  IA locale, personaggi 18/18, Studio, stanze 3D e oggetti toccabili).
- Typecheck e build: superati.
- Headless locale (412×915 e 915×412): Studio verticale/orizzontale e
  Movimenti con Salta in griglia verificati a vista; viso/torso/simbolo
  visibili con pannello aperto, gambe coperte finché il pannello è
  aperto (si ritira da solo).
- Prototipo personaggi: headless 261/261, matrice 10×11, contact sheet
  Salta (lavoro locale precedente, da pubblicare).
- **NON TESTATO su Galaxy A15**: tutto quanto sopra (voce, fluidità,
  tastiera, personaggi corretti, Studio). Serve la prova di Betty:
  OK / NO / NON TESTATO per: personaggi corretti, Salta visibile,
  Studio ambienti, storia, studia, quiz, lettura, finestre a scomparsa.
