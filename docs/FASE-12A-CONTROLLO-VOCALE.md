# Fase 12A — Controllo vocale: registro azioni, navigazione e personalizzazione

Stato: lavoro locale sulla copia Fase 11, versione pacchetto `0.12.0`.
Branch pubblicato di partenza `fase-11-snello-moderno`
(`d1bfa710a21d8d2ba90db872a995431bda4dfdc6`), PR #11 aperta e **nessun
merge**; `main` (`c26737e`) intoccato. In questo incremento non è stata
fatta alcuna pubblicazione GitHub.

## IMPLEMENTATO

- `app/src/assistant/action-registry.ts`: registro unico tipizzato con id
  stabili, parametri/valori consentiti, rischio `safe` / `confirm` /
  `touch`, reversibilità, descrizione ed esempi. Validazione pura di singole
  azioni e sequenze (massimo 3), pronta per una futura IA che propone JSON:
  l'IA non potrà eseguire codice né selettori arbitrari, dovrà proporre
  azioni del registro e l'app le validerà.
- Parser italiano puro e testabile per navigazione, personalizzazione,
  contesto e sequenze semplici. Sinonimi e refusi ragionevoli, negazioni,
  ambiguità con domanda breve, nessuna esecuzione parziale in silenzio.
- Navigazione voce/testo: Chat, Movimenti, Personalizza e sezioni
  Nome/Colori/Maschera/Aspetto/Accessori/Personalità/Sfondo/Fumetto/Salva,
  Altro, Animazioni, Organizza, Benessere, Fotocamera (solo
  apertura/preparazione, mai attivazione), Dati, chiudi, torna indietro,
  home/mostra solo Robottino, “cosa posso dire qui?” contestuale.
- Personalizzazione reale tramite bridge allowlist verso la scheda
  esistente, senza riscrivere l'avatar e senza selettori dal testo utente:
  colore tuta/corpo, maschera, bordo, occhi, pelle; accessori
  fiocco/cappellino/occhiali/stellina/cuoricino/cuffie/sciarpa on/off e
  colore separato, “solo …”, “togli tutti”; maschera
  Classica/Con viso/Dolce, occhi tondi/felici, iride, capelli, bocca,
  espressioni; proporzioni testa/corpo/braccia/gambe/larghezza
  gambe/piedi in percentuale o più/meno entro i limiti esistenti, con
  compensazione piedi a terra della scheda; tutti gli ambienti incluso
  Studio moderno, stanza giorno/notte azzurra/rosa, preset, originale,
  grandezza in scena, fumetto/simboli.
- Colori italiani nominati e varianti (rosso corallo, blu notte, azzurro
  ghiaccio, verde salvia, rosa pastello, viola lavanda, giallo sole,
  arancione, marrone, grafite, nero, bianco perla, oro, argento e altri)
  mappati a hex reali; la risposta dichiara il colore applicato.
- Look coordinati reversibili con soli controlli esistenti: elegante,
  sportivo, notturno, pastello, Studio moderno.
- Configurazioni nominate a voce/testo: salva (con conferma se il nome
  esiste già), richiama, duplica, rinomina, elimina con conferma seria.
  Storage validato esistente (IndexedDB/fallback), nessuna cancellazione
  senza conferma.
- Contesto breve e annulla: snapshot precedente di scelte/sfondo/fumetto e
  vista per ultima modifica personalizzazione/navigazione/look;
  “annulla”, “torna come prima”, “colore precedente”, “più
  chiaro/scuro/saturo”, “ancora” per movimenti/regolazioni/proporzioni
  ripetibili, correzioni “no, intendevo blu”. Annulla non tocca
  cancellazioni o dati.
- Sequenze semplici fino a 3 azioni sicure in una frase, con conferma
  finale unica. Se una parte è ambigua o non capita, non viene eseguita
  nessuna parte e Robottino spiega/chiede.
- Tono circostanziale integrato: successo personalizzazione/completamento
  allegro breve, errore incoraggiante, conferme serie, navigazione neutra.
  Nessuna rilevazione dello stato d'animo. L'aiuto non parla di routine se
  non richiesta.
- Conservati: ascolto continuo facoltativo con pausa anti-eco, tono
  circostanziale, IA locale Fase 10 (comandi locali prioritari, parser
  prima del fallback/IA), Studio moderno, finestre a scomparsa, Robottino
  intero/in primo piano, routine fuori dal saluto.
- Correzioni collegate: `studio-moderno` aggiunto a tipi/parser sfondi e
  alla validazione backup (prima una scelta Studio moderno poteva essere
  rifiutata dal backup); aiuto Chat aggiornato con pochi esempi nuovi e
  comandi rapidi Fase 12A, nessun pannello nuovo.

Esempi:

- “Cambia il colore della tuta in rosso corallo”
- “Maschera blu notte, occhi ciano e cappellino nero”
- “Metti tuta rossa, occhiali neri e balla”
- “Vai allo Studio moderno e saluta”
- “Apri Personalizza, sezione Accessori” / “Cosa posso dire qui?”
- “Look elegante”, “Più scuro”, “Annulla”
- “Salva questo look come Sera”, “Richiama configurazione Sera”

## TESTATO localmente

- `npm test`: test tono esistenti 12/12 + nuovi test controllo vocale
  16/16 (registro, validazione, colori, negazioni, ambiguità, sequenze,
  contesto/annulla, configurazioni parser, backup Studio moderno).
- `npm run typecheck` e `npm run build`: riusciti.
- Headless mobile/desktop con mock voce/sintesi: navigazione sezioni,
  tuta rossa, maschera/occhi/accessorio, più scuro, annulla, look,
  configurazioni, Studio moderno vocale, sequenza 3 azioni, negazione,
  ambiguità, aiuto contestuale, regressioni ascolto continuo/tono/Balla/
  timer base, 0 richieste esterne. Screenshot ispezionati con Robottino
  intero e colori visibili. Dettagli nel report di verifica
  dell'incremento.

## DA SVILUPPARE / NON TESTATO

- Telefono/microfono reale Samsung Galaxy A15: **NON TESTATO** (permesso,
  riconoscimento reale, eco, silenzio lungo, batteria, fluidità).
- Fasi successive non implementate qui: 12B timer/Organizza completi
  (pausa/ripresa/restante/multipli), 12C voce/benessere/memoria/
  fotocamera/dati completi, 12D circostanze/proattività opt-in, 12E IA
  come interprete JSON.
- Fotocamera: attivazione, scatto e salvataggio restano tocco di Betty.
  File picker, installazione PWA, permessi browser, chiavi e pagamenti non
  sono aggirabili a voce.
- Nome/persona/saluto personalizzato restano modificabili con il tocco
  nelle sezioni; a voce si aprono le sezioni e si chiede aiuto.

## Checklist telefono Fase 12A (OK / NO / NON TESTATO)

| Caso | Frase di prova | Risultato |
|---|---|---|
| Tuta | “Tuta rosso corallo” | NON TESTATO |
| Multi-colore | “Maschera blu notte, occhi ciano e cappellino nero” | NON TESTATO |
| Sequenza | “Metti tuta rossa, occhiali neri e balla” | NON TESTATO |
| Studio | “Vai allo Studio moderno e saluta” | NON TESTATO |
| Navigazione | “Apri Personalizza, sezione Accessori”, poi “Cosa posso dire qui?” | NON TESTATO |
| Contesto | “Più scuro”, poi “Annulla” | NON TESTATO |
| Look/configurazione | “Look elegante”, “Salva questo look come Sera” | NON TESTATO |
| Negazione/ambiguità | “Non ballare”, “Metti rosso” | NON TESTATO |
| Ascolto continuo | Accenderlo e dire due comandi senza toccare | NON TESTATO |
| Primo piano | Mentre parla, nessuna finestra sopra Robottino | NON TESTATO |


## Estensione successiva

Le prime 30 micro-interazioni sono documentate in `FASE-13-MICRO-INTERAZIONI.md`: usano il registro azioni Fase 12A tramite `micro.play`, senza selettori arbitrari e senza modificare `main`.
