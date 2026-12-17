# Fase 7 — Personalità e benessere (locale)

Copia locale derivata da Fase 6 (`fase-6-assistente`). Nessuna azione su
GitHub, `main` o merge in questa fase di lavoro locale. Spesa zero,
nessuna API key, nessun servizio esterno: tutto funziona offline dopo il
primo caricamento (Fase 5), tranne il riconoscimento vocale del browser
che può richiedere Internet.

## Personalità regolabile

- Pulsante **Benessere → Personalità**: tono **Dolce / Allegro / Calmo /
  Professionale** e quantità di battute (nessuna / poche / normali /
  tante). In chat/voce: “tono allegro”, “poche battute”, “niente battute”.
- Saluto in base all'ora del dispositivo, al nome ricordato in Memoria
  (solo se Betty lo ha salvato) e a routine/agenda del giorno.
- Risposte variate senza ripetere subito la stessa battuta/storia/
  risposta di fallback; battute aggiuntive occasionali secondo il livello
  scelto (mai in tono Professionale, mai se spente).
- Contesto dell'ultimo argomento nella sessione: “e poi?”, “continua”,
  “altro” proseguono battute/storie/routine/giochi/benessere/organizza.

## Routine e abitudini

- **Benessere → Routine**: liste mattina/sera personalizzabili
  (aggiungi/rimuovi, massimo 20 voci ciascuna), checklist giornaliera con
  spunte che si azzerano automaticamente al cambio di data, serie di
  giorni consecutivi completati e totale giorni completati.
- In chat: “routine mattina”, “routine sera”, “aggiungi X alla routine
  mattina”, “togli X dalla routine”. “Cosa devo fare oggi?” include il
  progresso routine.
- Promemoria **acqua** e **movimento** solo opt-in (interruttori in
  Personalità o comandi “ricordami di bere ogni 60 minuti” /
  “disattiva promemoria acqua”): entrano in Organizza come promemoria
  locali e si rinnovano finché attivi. Nessun dato sensibile duplicato.
  Notifiche di sistema solo con il permesso già previsto da Organizza;
  consegna a PWA/browser chiusi non garantita.

## Benessere

- **Respirazione guidata**: cerchio visivo Inspira 4s / Trattieni 4s /
  Espira 6s per 4 cicli, guida vocale opzionale se la voce è accesa,
  pulsante **Ferma** sempre disponibile; espressione calma, simbolo
  pensiero e fumetto sincronizzati.
- **Pausa occhi**: conto alla rovescia di 20 secondi guardando lontano.
- **Mini stretching dolce**: passi guidati con Avanti/Ferma.
- Avviso visibile: benessere generale e rilassamento, **non è un
  consiglio medico**; fermarsi in caso di dolori/vertigini/malessere.
- **Diario umore facoltativo** (Benessere → Diario): scala 1–5, nota
  breve opzionale con rifiuto dati sensibili evidenti, massimo 365
  registrazioni, cancellazione singola/diario, export/import JSON.
  In chat: “mi sento bene”, “registra umore 4”, “come è il mio umore?”.

## Giochi e storie locali

- **Indovina numero** 1–100 con più alto/più basso e miglior punteggio.
- **Quiz cultura generale italiano**: 12 domande locali, partite da 5,
  risposte A/B/C o testo, spiegazione breve.
- **Parola misteriosa**: 8 parole con indizio, lettere o parola intera.
- Storie brevi e barzellette originali locali; punteggi salvati solo sul
  dispositivo (“punteggi” in chat).
- UI **Benessere → Giochi** e comandi testo/voce; “basta gioco” esce.
  Espressioni/simboli/fumetto/movimenti coerenti (vittoria: Bravo).

## Dati, privacy, export

- IndexedDB separato `robottino-adult-benessere` (store `stato`) con
  fallback `localStorage` dichiarato in UI. Non tocca memoria,
  organizzatore, personalizzazione o sfondi.
- Export/import JSON validato (massimo 512 KB): import con dati sensibili
  evidenti annulla tutto; l'import sostituisce solo i dati Benessere.
- Cancellazione separata: solo diario oppure tutti i dati Benessere
  (rimuove anche i promemoria acqua/movimento opt-in da Organizza).

## Limiti da provare sul telefono di Betty

Fluidità 3D con pannello Benessere, tastiera, rotazione, voce/microfono
reali nella respirazione e nei giochi, installazione Home, modalità
aereo reale, notifiche reali a PWA chiusa. I test headless usano WebGL
software e mock voce: verificano logica/UI/offline simulato, non audio,
microfono o notifiche reali.
