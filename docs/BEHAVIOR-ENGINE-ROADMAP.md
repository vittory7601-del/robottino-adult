# Roadmap — evoluzione del Behavior Engine

Stato: **Fase 0 verificata/corretta, Fase 1 e memoria contestuale implementate sul branch; correzioni gravità alta audit in verifica locale; Galaxy A15 NON TESTATO.**
Branch di riferimento: `feat/robottino-behavior-engine`.

## Obiettivo

Evolvere il Behavior Engine da selettore locale di iniziative semplici a un'architettura comportamentale modulare: decisioni contestuali, stati emotivi simulati, personalità configurabile, memoria locale limitata e creatività assistita da Gemini.

L'ispirazione è concettuale: robot interattivi espressivi come Eilik, macchine a stati finiti (FSM), Behavior Tree e sistemi reattivi. Non si copiano codice, asset, animazioni o identità di altri prodotti.

## Principi non negoziabili

- Autonomia sempre **OFF** al primo avvio; attivazione solo con azione esplicita dell'utente.
- Nessun modulo comportamentale può attivare microfono, fotocamera, sensori, FaceDetector o permessi.
- Nessun frame, audio, trascrizione o dato grezzo nella memoria comportamentale o inviato a Gemini.
- Dati locali minimizzati; memoria disattivabile e cancellabile dall'utente.
- Gemini può proporre idee, ma il runtime locale valida ogni proposta con limiti, permessi e controlli di sicurezza.
- La voce e l'interazione diretta hanno priorità sulle iniziative autonome.
- Nessuna animazione deve violare i vincoli fisici del personaggio e della maschera.
- Nessun test su Galaxy A15 o altro dispositivo va dichiarato superato senza prova reale.
- Nessuna modifica a `main`, pubblicazione o merge senza autorizzazione esplicita.

## Fasi

### Fase 0 — Consolidamento del motore attuale ✅
- Verificare API pubblica, ciclo start/stop, timer, gestione background e priorità della voce.
- Eseguire la suite reale del progetto, build e controlli statici.
- Aggiungere test per ripresa dopo background, errori dei bridge, ripetizioni e stop immediato.
- Verificare che il pulsante Auto sia chiaro e che lo stato OFF sia persistente al reload.

**Criterio di completamento:** suite e build reali verdi; nessuna attivazione implicita di permessi; anteprima del modello originale verificata.

### Fase 1 — Architettura decisionale ibrida (FSM + Behavior Tree) ✅
- Mantenere la FSM per gli stati globali del personaggio.
- Introdurre nodi Behavior Tree per priorità: sicurezza/stop, interazione vocale, contesto, iniziativa, riposo.
- Separare sensori astratti, valutazione del contesto, selezione dell'azione ed esecuzione del movimento.
- Rendere le decisioni tracciabili con motivazioni sintetiche e non sensibili.

**Criterio di completamento:** test deterministici sulle priorità; stop e voce vincono sempre sulle iniziative; nodi isolabili e testabili.

### Fase 2 — Modello emozionale ispirato ai robot espressivi
- Definire stati simulati (per esempio curiosità, allegria, calma, attenzione, sorpresa e stanchezza).
- Definire intensità, durata, decadimento e transizioni graduali.
- Collegare gli stati a tono vocale, espressioni della maschera e movimenti compatibili.
- Evitare cambi d'umore casuali e transizioni brusche; spiegare che sono stati computazionali, non sentimenti reali.

**Criterio di completamento:** matrice emozione → espressione/movimento validata; test su transizioni, durata, conflitti e reset.

### Fase 3 — Personalità configurabile e adattamento
- Definire parametri regolabili (espressività, iniziativa, socievolezza, energia).
- Adattare gradualmente la frequenza delle iniziative alle interazioni, senza profilazione sensibile.
- Offrire preset e ripristino dei valori iniziali.
- Non dedurre caratteristiche personali o stati di salute dell'utente.

**Criterio di completamento:** impostazioni visibili, modificabili e reversibili; comportamento stabile e non invadente.

### Fase 4 — Memoria contestuale locale ✅ implementata, prova telefono pendente
- Memorizzare soltanto preferenze/progetti/abitudini/impostazioni esplicitamente autorizzati; candidati solo in sessione prima del consenso. A Gemini al massimo tre testi brevi selezionati per il turno corrente; al Behavior Engine solo fattori astratti.
- Definire scadenza, dimensione massima, ispezione, disattivazione e cancellazione.
- Non memorizzare audio, immagini, trascrizioni o dati grezzi dei sensori.
- Prevedere modalità senza memoria con funzionamento equivalente del resto del motore.

**Criterio di completamento:** test di minimizzazione, scadenza, cancellazione e modalità memoria OFF.

### Fase 5 — Creatività assistita da Gemini
- Consentire a Gemini di suggerire emozioni, gesti, micro-coreografie e variazioni contestuali.
- Usare un formato strutturato con durata, intensità, animazioni richieste e motivazione.
- Validare localmente ogni proposta contro catalogo/bridge disponibili, limiti fisici, priorità e condizioni ambientali.
- Rifiutare proposte non valide e ricadere su comportamenti locali sicuri.
- Nessun invio automatico di dati ambientali o personali a Gemini; trasmettere solo il minimo contesto astratto necessario e solo secondo le impostazioni/consensi previsti.

**Criterio di completamento:** test con risposte valide, malformate, fuori limite e indisponibilità rete; Gemini non può bypassare i controlli locali.

### Fase 6 — Verifica integrata e rilascio
- Test automatici unitari e d'integrazione.
- Verifica visiva sul modello 3D originale: maschera, occhi, bocca, sopracciglia, corpo e transizioni.
- Test browser Android e prova reale su Galaxy A15, se disponibile.
- Misurare consumo, fluidità, stabilità e comportamento in background.
- Preparare una preview separata; nessun rilascio su PWA principale senza approvazione.

**Criterio di completamento:** report con test realmente eseguiti, limiti noti e approvazione visiva dell'utente.

## Dipendenze e ordine

Ordine consigliato: Fase 0 → Fase 1 → Fase 2 → Fase 3 → Fase 4 → Fase 5 → Fase 6.
La Fase 5 dipende dai controlli e dal formato di validazione definiti nelle fasi precedenti; non deve essere anticipata come autonomia senza limiti.

## Fuori ambito

- Controllo di hardware o movimento fisico del telefono/robot.
- Attivazione autonoma di sensori o permessi.
- Copia di software, animazioni, modelli o proprietà intellettuali di prodotti terzi.
- Dichiarare completate fasi che hanno soltanto una specifica o una simulazione.

## Stato iniziale

Il Behavior Engine copre Fase 0 e Fase 1: contratti astratti con scadenza, polling safety/voce, FSM, Behavior Tree, lease corpo/viso, emozioni simulate tramite contratto Lab e proposte Gemini validate dai bridge esistenti. Memoria contestuale è implementata; restano da completare/verificare integrazione personalità/impostazioni, creatività Gemini reale, verifica integrata e prova Galaxy A15.
