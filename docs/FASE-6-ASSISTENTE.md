# Fase 6 — Assistente locale utile

Stato: copia locale derivata da Fase 5 offline. Nessuna azione GitHub,
nessun merge e nessuna modifica a `main` in questo incremento locale.

## Funzioni

- **Organizza**: pannello discreto in basso con sezioni Oggi, Promemoria,
  Liste, Note, Timer e Tutti. Robottino sale come con la Chat e resta grande
  in primo piano.
- **Promemoria** con data/ora, modifica, completamento, cancellazione con
  conferma e rimando di 10 minuti dall'avviso.
- **Note** locali.
- **Liste/compiti/spesa**: aggiunta, completamento/riapertura, modifica,
  cancellazione con conferma; liste personalizzate per i compiti.
- **Timer**: avvio, conto alla rovescia, pausa/ripresa, modifica,
  completamento e cancellazione con conferma.
- **Export/import JSON** validato: duplicati e oltre-limite saltati e
  conteggiati, nessuna sovrascrittura silenziosa, file invalido o con dati
  sensibili evidenti annulla tutto.
- **Comandi testo/voce italiani**, per esempio:
  - `Ricordami domani alle 9 di chiamare Marco`
  - `Tra 10 minuti controlla il forno`
  - `Aggiungi latte alla lista spesa`
  - `Nota: le chiavi di riserva sono nel cassetto`
  - `Cosa devo fare oggi?`
  - `Timer pasta 8 minuti`
  - `Ho comprato il latte`
  - `Cancella il latte` (chiede conferma; se ambiguo chiede il nome esatto)
- **Conversazione locale più ricca e onesta**: calcoli sicuri senza
  valutazione di codice, percentuali e radice quadrata; conversioni di
  lunghezza, peso, volume, tempo e temperatura; giorni tra date; spiegazioni
  base predefinite; suggerimenti da organizzatore e memoria confermata.
  Non è un LLM generale, non usa Internet e dichiara quando non sa.

## Dati e privacy

- Archivio separato IndexedDB `robottino-adult-organizzatore`
  (`elementi`, `impostazioni`) con fallback `localStorage` dichiarato in UI.
- Separato da memoria assistente, personalizzazione, sfondi e configurazioni:
  cancellare elementi dell'organizzatore non tocca gli altri dati.
- Massimo 200 elementi, testo massimo 240 caratteri, import massimo 512 KB.
- Password, PIN, OTP, API key, token, IBAN, carta/CVV, codice fiscale e altri
  dati sensibili evidenti vengono rifiutati. Il filtro è una rete di
  sicurezza, non una garanzia assoluta: non inserirli mai.
- Nessun account, API key, analytics o servizio a pagamento. Dopo il primo
  caricamento online, organizzatore e comandi locali funzionano offline con
  la PWA Fase 5. Il riconoscimento vocale del browser può richiedere rete.

## Notifiche: permesso e limiti reali

- Le notifiche di sistema partono **solo** dopo tocco esplicito su
  **Attiva notifiche** in Organizza e permesso concesso dal browser/sistema.
- Senza permesso, con permesso negato o browser non compatibile, l'app mostra
  sempre un avviso interno con espressione/simbolo/fumetto e, se la voce è
  accesa, lettura vocale.
- Limite importante: una PWA/browser chiusi non garantiscono consegna puntuale
  su tutti i telefoni. Sistema operativo, risparmio batteria, permessi e
  browser possono ritardare o bloccare la notifica. Al ritorno nell'app,
  promemoria/timer scaduti e non ancora avvisati mostrano l'avviso interno.
- La prova reale su telefono Android/iPhone, icona Home, modalità aereo,
  permesso notifiche e comportamento a PWA chiusa resta pending con Betty.

## Prova suggerita

1. Aprire il link fresco Fase 6 e toccare **Organizza**.
2. Creare promemoria tra 2 minuti, nota, elemento spesa e timer 1 minuto;
   modificare, completare, riaprire e cancellare con conferma.
3. In Chat scrivere o dire: `Ricordami domani alle 9 di provare Robottino`,
   `Aggiungi pane alla lista spesa`, `Cosa devo fare oggi?`,
   `Quanto fa (12 + 3) × 4?`, `Converti 10 km in miglia`.
4. Esportare JSON, importarlo di nuovo e verificare duplicati saltati.
5. Toccare **Attiva notifiche** solo se si vuole concedere il permesso;
   provare anche il rifiuto e l'avviso interno.
6. Riaprire offline dopo il primo caricamento e verificare Organizza,
   promemoria, liste, note e timer.
