# Fase 9 — Consolidamento finale, dati e privacy

Copia locale derivata da Fase 8. Questa implementazione non ha eseguito
azioni GitHub, non ha modificato `main` e non ha fatto merge. Pubblicazione
su branch/PR e merge restano decisioni esplicite di Betty.

## Pannello Dati

Il pulsante **Dati** apre **Dati e privacy** senza coprire Robottino:
inventario locale con conteggi, spazio strutturato stimato e archivio usato
per memoria, Organizza, Benessere, personalizzazione, immagine personale,
foto di sessione e impostazioni voce. La cache offline dell'app è separata
dai dati personali e non viene conteggiata come dato dell'utente.

Comandi testo/voce come “Dati e privacy”, “backup unico” o “privacy”
aprono solo il pannello. Esportazione, importazione e cancellazioni
richiedono sempre tocco e, dove previsto, conferma nel pannello.

## Backup unico

**Esporta backup unico** scarica un JSON versionato
`backup-unico-locale` v1 con:

- ricordi e impostazione cronologia;
- elementi e impostazione notifiche di Organizza;
- personalità, routine/checklist/serie, diario umore e punteggi;
- impostazioni voce;
- scelte attuali di personalizzazione e configurazioni con nome,
  inclusi riferimenti a preset/galleria/stanza/fumetto.

Esclude sempre:

- foto della fotocamera, che esiste solo in memoria di sessione;
- immagine personale di sfondo;
- testi delle nuvolette;
- cronologia chat;
- audio;
- permessi di fotocamera, microfono e notifiche.

Il riferimento `backgroundMode: personale` può restare nelle scelte, ma
l'immagine non viene inclusa: su un altro dispositivo va scelta di nuovo.

## Importazione

Massimo 2 MB. Prima di scrivere, l'app valida formato, sezioni, limiti,
tipi, colori/valori personalizzazione, testi sensibili evidenti e assenza di
campi immagine/audio o dati incorporati. Un file invalido o sensibile
annulla tutto.

L'anteprima mostra conteggi nel file, elementi da aggiungere, duplicati o
limiti saltati e configurazioni rinominate. Solo dopo **Conferma
importazione**:

- ricordi ed elementi Organizza vengono aggiunti senza duplicati;
- routine e diario vengono uniti senza duplicati, punteggi/serie conservano
  il valore migliore;
- configurazioni uguali vengono saltate, nomi in conflitto rinominati
  “(importata)”;
- impostazioni memoria/notifiche/voce, personalità e scelte attuali di
  personalizzazione del file vengono applicate, come dichiarato in anteprima;
- il permesso notifiche del browser non viene concesso dal file.

Gli archivi locali sono separati, quindi non esiste una transazione unica
del browser tra tutti. L'app valida tutto prima, conserva uno snapshot e, se
una scrittura fallisce, prova a ripristinare lo stato precedente; il
messaggio finale dichiara l'esito invece di fingere atomicità assoluta.

## Cancellazioni isolate

Con conferma separata si possono cancellare: ricordi, cronologia, Organizza,
Benessere (con promemoria acqua/movimento), personalizzazione/configurazioni,
immagine personale, impostazioni voce e foto in sessione. Ogni azione
riguarda solo la categoria scelta, salvo il legame dichiarato tra Benessere
e i suoi promemoria opt-in in Organizza.

## Audit privacy e sicurezza

- Nessuna API, account, analytics, endpoint AI o richiesta esterna nel
  codice applicativo; le risorse sono file locali della build e 12 sfondi.
- Nessuna API key o segreto nel sorgente applicativo.
- Fotocamera solo da pulsante esplicito, audio disattivato, scatto singolo,
  stop automatico; foto solo object URL di sessione.
- Microfono solo da **Parla**, una frase; riconoscimento browser potenzialmente
  online e dichiarato in UI. Audio non salvato dall'app.
- Notifiche solo dopo **Attiva notifiche** e permesso browser; fallback in app.
- Service worker: solo GET same-origin nello scope dell'app, precache dei file
  inclusi, aggiornamento manuale; foto/immagini personali/dati IndexedDB non
  passano dal service worker.
- Filtro sensibile per password/PIN/OTP/token/IBAN/carta/documenti evidenti:
  rete di sicurezza, non garanzia assoluta.
- Testo utente non viene eseguito come codice; ponte avatar a valori in lista
  chiusa.

## Accessibilità e performance

- `lang="it"`, etichette/aria, `aria-pressed`, stati `aria-live`, focus
  visibile, titolo Dati focalizzabile all'apertura e target principali
  almeno 44 px.
- Barra inferiore scorrevole con otto controlli, così **Dati** non schiaccia
  le etichette sul telefono; Robottino sale senza ridursi quando un pannello
  è aperto.
- `prefers-reduced-motion` riduce transizioni/animazioni dell'app React.
  Le animazioni 3D richieste esplicitamente restano comandate dall'utente.
- Schede avatar e pannello Dati sono lazy; resta il warning noto per le due
  schede Three.js incorporate sopra 500 kB. Primo caricamento e cambio vista
  possono essere lenti su telefoni deboli.

## Stato PR e limiti reali

`main` resta Fase 1. Le PR delle fasi precedenti restano aperte e non
mergiate finché Betty non autorizza esplicitamente pubblicazione/merge.
La checklist telefono è in `docs/FASE-9-CHECKLIST-TELEFONO.md`.

Restano da provare sul telefono reale di Betty: fluidità 3D e pannelli,
tastiera/rotazione, voce/microfono/eco, permesso e qualità fotocamera,
torcia/zoom, selettore file/foto, posizione download backup, notifiche con
app chiusa, installazione Home, modalità aereo e aggiornamento PWA.
I test automatici usano browser headless, WebGL software e mock hardware:
verificano logica/UI, non il dispositivo reale.
