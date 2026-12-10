# ROBOTTINO AI MANAGER — Specifica tecnica preliminare

**Versione:** 0.1  
**Stato:** bozza da revisionare; non autorizza implementazione, spese o collegamenti esterni.  
**Repository:** `vittory7601-del/robottino-adult`  
**Branch:** `ai-manager/specification-v0.1`  
**Scopo:** progettare un coordinatore che permetta a più IA di collaborare tramite un registro condiviso, riducendo al minimo gli interventi manuali del proprietario.

## 1. Obiettivo e confini

AI Manager è un sistema di coordinamento separato dai moduli applicativi del coach Robottino Adult. In prima fase gestisce incarichi, consegne, revisioni, test, decisioni e notifiche usando GitHub come registro ufficiale.

Non è un modello IA e non rende automaticamente interoperabili le chat consumer. Ogni provider deve offrire un'interfaccia automatizzabile (API, GitHub App o connettore supportato) e autorizzazioni adeguate. La semplice possibilità di aprire o leggere un repository non implica capacità di creare commit, branch o Pull Request.

**Obiettivo operativo:** il proprietario assegna un obiettivo una volta; il sistema coordina le fasi automatizzabili e lo coinvolge solo per approvazioni, scelte sostanziali, autorizzazioni mancanti o blocchi.

## 2. Ruoli proposti

Questa è la distribuzione di lavoro proposta per la revisione; non certifica che i collegamenti siano già attivi.

| Partecipante | Ruolo | Compito |
|---|---|---|
| ChatGPT | Coordinatore/architetto | Scompone obiettivi, prepara specifiche, supervisiona coerenza e integrazione |
| Claude | Revisore tecnico | Analizza architettura, codice, contratti e Pull Request |
| Meta Muse | Sviluppatore operativo | Implementa incarichi circoscritti quando il collegamento e i permessi sono verificati |
| Gemini | Collaudatore | Prepara/esegue test dove gli strumenti lo consentono e riporta difetti riproducibili |
| Grok | Revisore critico indipendente | Cerca contraddizioni, casi limite, rischi e difetti non rilevati |
| GitHub | Registro condiviso | Issues, branch, PR, documenti, esiti e cronologia |
| Proprietario | Responsabile finale | Approva requisiti sostanziali, autorizzazioni, merge e rilasci |

Un agente non può approvare il proprio contributo come revisore indipendente. Se il ruolo o l'accesso di un servizio non è verificato, l'incarico resta non assegnato automaticamente.

## 3. Principi architetturali

1. **GitHub come fonte ufficiale:** ogni incarico e risultato rilevante deve avere un riferimento GitHub.
2. **Event-driven:** il coordinatore si attiva su eventi (Issue, commento con comando autorizzato, PR, workflow), non tramite polling continuo non necessario.
3. **Provider-agnostic:** interfaccia comune per modelli diversi; nessun provider deve essere indispensabile.
4. **Least privilege:** ogni integrazione riceve solo i permessi strettamente necessari.
5. **Human approval:** nessun merge su `main`, rilascio, modifica di permessi, spesa o azione esterna senza approvazione umana.
6. **Branch isolation:** ogni incarico di sviluppo opera su branch dedicato; mai scritture automatiche dirette su `main`.
7. **Tracciabilità:** registrare agente, modello/versione quando disponibile, input di lavoro, file toccati, esiti e limiti, senza salvare segreti o dati personali non necessari.
8. **Output non attendibile:** risposte, codice e contenuti recuperati da IA sono dati non fidati; validare schema, contenuto e comandi prima dell'esecuzione.
9. **Costo zero per default:** nessun servizio a pagamento o consumo API senza consenso esplicito e budget autorizzato.
10. **Fail closed:** se credenziali, provider, test o approvazioni mancano, fermare il flusso e registrare il blocco.

## 4. Componenti logici

### 4.1 GitHub Event Adapter
Riceve eventi GitHub (Issue aperta/etichettata, commento autorizzato, PR aperta/aggiornata, workflow completato) e li normalizza. Verifica repository, evento, attore e idempotenza.

### 4.2 Orchestrator
È il motore a stati. Legge l'incarico, verifica i criteri di avvio, sceglie il prossimo ruolo in base alla matrice di responsabilità e crea un'attività tracciabile. Non sceglie provider non configurati.

### 4.3 Agent Registry
Registro dichiarativo dei provider/agenti con:
- identificativo e ruolo;
- modalità d'invocazione supportata (API, GitHub App, altro connettore verificato);
- capacità e limiti noti;
- permessi richiesti;
- stato connessione (non configurato, disponibile, sospeso, errore);
- limiti di costo/rate;
- policy dati e retention da verificare.

Non memorizzare token nel registro.

### 4.4 Provider Adapters
Un adattatore per ogni provider automatizzabile. Traduce un incarico in richiesta del provider e normalizza la risposta in un formato comune. Non deve simulare accesso a una chat consumer né aggirare limiti del servizio.

### 4.5 Work Queue e State Store
Per il prototipo, lo stato minimo può essere conservato in GitHub Issues/Projects (se disponibile) e nei workflow run. Evitare un database esterno finché non è dimostrata la necessità. Gli eventi devono essere idempotenti per evitare doppie esecuzioni.

### 4.6 Quality Gate
Controlla completezza della consegna, criteri di accettazione, esiti dei test e presenza della revisione indipendente. Distingue:
- test eseguito e superato;
- test eseguito e fallito;
- test non eseguibile;
- test soltanto proposto.

### 4.7 Approval Gate
Blocca merge, pubblicazione, modifica di permessi, accesso a dati sensibili e qualunque spesa finché non arriva una decisione esplicita del proprietario.

### 4.8 Notification Adapter
Invia notifiche solo tramite canali autorizzati e configurati. In assenza di un canale, lascia un riepilogo nell'Issue e nel workflow.

## 5. Flusso di lavoro

1. Il proprietario apre un'Issue usando il modello di incarico o assegna un'etichetta/azione autorizzata.
2. L'Event Adapter valida evento e repository.
3. L'Orchestrator controlla che l'Issue abbia obiettivo, ambito, criteri di accettazione, privacy, responsabile e revisore.
4. Agent Registry individua un agente disponibile e compatibile.
5. L'adattatore invia solo il contesto minimo necessario.
6. L'agente restituisce un rapporto strutturato e, se autorizzato, una modifica su branch dedicato/PR.
7. Il revisore indipendente valuta la consegna e registra osservazioni.
8. Il Quality Gate valuta test e criteri; in caso di difetti crea un ciclo di correzione con limite configurato.
9. In caso di disaccordo, il coordinatore raccoglie motivazioni e prove; può richiedere un parere ulteriore a un terzo agente disponibile.
10. Il sistema produce un riepilogo con raccomandazione e punti da decidere.
11. Il proprietario approva o rifiuta. Solo dopo l'approvazione prevista è consentito il merge o il rilascio.

## 6. Macchina a stati dell'incarico

`DRAFT → READY → QUEUED → RUNNING → REVIEW → TESTING → AWAITING_OWNER → APPROVED → MERGED/CLOSED`

Stati alternativi:
- `BLOCKED`: dipendenza, permesso o servizio mancante;
- `CHANGES_REQUESTED`: revisione negativa con motivazioni;
- `FAILED`: errore tecnico o test falliti non risolti;
- `CANCELLED`: annullato dal proprietario.

Ogni transizione deve avere autore, timestamp, motivazione e riferimento all'esecuzione. Non saltare `AWAITING_OWNER` per operazioni protette.

## 7. Gestione dei disaccordi

- Non decidere in base al numero di IA favorevoli.
- Confrontare affermazioni, fonti, test e assunzioni.
- Etichettare ogni punto come fatto verificato, ipotesi, opinione tecnica o informazione non verificata.
- Richiedere un terzo parere solo quando può aggiungere evidenza indipendente.
- Se il conflitto resta aperto o riguarda requisiti, privacy, costi o architettura irreversibile, sottoporre una decisione sintetica al proprietario.
- Conservare nel registro sia la posizione minoritaria sia la decisione finale e la sua motivazione.

## 8. Strategia gratuita e limiti reali

La prima versione deve essere progettata per minimizzare i costi, ma **non si può garantire una collaborazione completamente automatica e gratuita tra tutte le chat consumer**.

- GitHub Actions può eseguire workflow entro quote e condizioni del piano GitHub; limiti e disponibilità vanno verificati prima dell'uso.
- Le API dei provider possono richiedere fatturazione separata dagli abbonamenti o dalle chat gratuite.
- Un'app GitHub può consentire alcune operazioni sul repository senza esporre un'API conversazionale generale.
- Se un provider non offre un canale automatizzabile gratuito, resterà disattivato nell'orchestrazione automatica; non si deve chiedere al proprietario di fare da ponte manuale come soluzione ordinaria.
- Possibile fallback: il sistema prosegue con gli agenti realmente collegati e segnala che la revisione opzionale non è disponibile. Per le attività ad alto rischio, invece, si ferma se manca il revisore obbligatorio.

Prima di attivare qualsiasi provider verificare prezzo, quote, uso dei dati, retention, regione, termini, permessi e possibilità di revoca. Non inviare contenuti riservati a un servizio finché tali condizioni non sono state valutate.

## 9. Sicurezza e protezione del repository

- Non inserire token, chiavi API o password in file, Issues, commit, log o output.
- Usare GitHub Actions Secrets o credenziali brevi/federate quando supportate; accesso limitato al repository e all'ambiente necessario.
- Non stampare segreti nei log; redigere input/output sensibili.
- Per un repository pubblico, non inserire dati personali, conversazioni private, documenti sensibili o configurazioni segrete.
- Considerare ogni Issue, file importato e risposta IA come contenuto non attendibile (prompt injection inclusa).
- Nessun comando shell generato da un modello viene eseguito senza allowlist e validazione.
- Workflow con permessi minimi; preferire `contents: read` e concedere `contents: write` solo al job che ne ha bisogno.
- Richiedere approvazione per ambienti protetti e operazioni di scrittura.
- Proteggere `main` con regole di branch protection/rulesets, review e controlli obbligatori, da configurare e verificare.
- Conservare audit essenziale senza duplicare contenuti sensibili.

## 10. MVP proposto

### MVP-0 — Progettazione e verifica accessi
- Mappare esattamente i canali reali di ChatGPT, Claude, Muse, Gemini e Grok.
- Distinguere accesso di lettura, commento, scrittura su branch e invocazione API.
- Verificare quote gratuite, condizioni e privacy.
- Nessun workflow attivo e nessun segreto configurato.

### MVP-1 — Registro e flusso GitHub senza IA esterne
- Template Issue e stati.
- Workflow di validazione e riepilogo.
- Nessuna chiamata a provider e nessuna modifica automatica al codice.
- Test con Issue sintetiche.

### MVP-2 — Un solo provider automatizzato
- Integrare il primo provider solo dopo verifica documentata di API, costo, privacy e permessi.
- Eseguire un incarico non sensibile e non modificante.
- Limiti di richieste, timeout, retry e spesa.

### MVP-3 — Revisione e test multi-agente
- Aggiungere un secondo provider indipendente.
- Confronto delle revisioni e Quality Gate.
- PR su branch separato; nessun merge automatico.

### MVP-4 — Operatività controllata
- Notifiche autorizzate.
- Monitoraggio errori, audit, sospensione immediata e revoca credenziali.
- Valutazione di ulteriori provider e costi.

## 11. Criteri di accettazione del coordinatore

La prima versione non sarà considerata pronta finché non dimostra, su repository e dati di prova:
1. ricezione di un evento GitHub una sola volta (idempotenza);
2. validazione di un'Issue incompleta e rifiuto motivato;
3. assegnazione solo a un agente configurato e disponibile;
4. registrazione integrale dello stato e degli errori senza segreti;
5. blocco di scritture su `main`;
6. creazione di un branch/PR solo con permessi esplicitamente previsti;
7. distinzione tra test eseguiti e test suggeriti;
8. blocco del merge in attesa dell'approvazione umana;
9. rispetto del budget zero se non autorizzato;
10. arresto sicuro se un provider non risponde o supera i limiti;
11. possibilità di sospendere l'orchestratore e revocare ogni integrazione;
12. prova che nessun dato riservato è inviato a provider non approvati.

## 12. Decisioni ancora aperte

Da risolvere con ricerca e ADR prima dell'implementazione:
- GitHub Actions soltanto o servizio orchestratore separato?
- Disponibilità e costo effettivo delle API dei provider selezionati.
- Modello di autenticazione GitHub App vs token/azione ufficiale per ogni provider.
- Canale di notifica preferito e relativo consenso.
- Politica di conservazione di prompt, risposte e log.
- Requisiti di privacy e trattamento dei dati per ciascun provider.
- Configurazione di branch protection e ambienti protetti.
- Se e quando rendere privato il repository prima di aggiungere workflow, configurazioni o codice.

## 13. Regola di rilascio

Questa specifica è una proposta tecnica. La sua presenza nel repository non equivale ad approvazione dell'architettura definitiva né autorizza codice, attivazione di Actions, connessione di provider, creazione di segreti, spese, merge o pubblicazione. Tali passaggi richiedono revisione e approvazione esplicita del proprietario.


## 14. Regola iniziale dei permessi GitHub (decisione del proprietario)

**Stato attuale dichiarato dal proprietario:** ChatGPT è l'unica IA autorizzata a scrivere nel repository. Claude, Meta Muse, Gemini e Grok non devono ricevere permessi di scrittura per questa fase.

Conseguenze operative:
- ChatGPT può creare/aggiornare documenti, Issues e branch tramite l'integrazione autorizzata.
- Gli altri modelli sono destinati alla revisione in sola lettura. Il proprietario riferisce che Grok riesce a leggere il repository e ritiene possibile che anche Claude e Meta Muse possano farlo; l'accesso di ciascuno va verificato concretamente prima di considerarlo operativo.
- I loro rapporti devono essere restituiti attraverso un canale supportato; non presumere che possano pubblicare commenti o file su GitHub.
- La capacità di leggere il repository non equivale alla possibilità di essere invocato automaticamente. Per ogni modello vanno verificati separatamente accesso in lettura, modalità di invocazione e possibilità di restituire un rapporto. Se manca un'invocazione automatica ufficiale, il suo stato nel registro è `MANUAL/READ_ONLY` o `NOT_CONNECTED`.
- Nessun agente diverso da ChatGPT riceve token, GitHub App write permission o credenziali di scrittura.
- Questa regola resta in vigore fino a una modifica esplicita del proprietario.

**Limite importante:** la sola scrittura di ChatGPT non rende possibile, da sola, una collaborazione asincrona autonoma tra tutti i modelli. Per automatizzare la loro partecipazione occorrono canali ufficiali di invocazione e condizioni d'uso compatibili. Fino a quando non sono verificati, il coordinatore può automatizzare registro, pianificazione e controlli locali, ma non deve fingere di aver interrogato gli altri modelli.

## 15. Stato di implementazione

Alla versione 0.1:
- specifica documentale: presente;
- branch separato: presente;
- coordinatore eseguibile: non realizzato;
- workflow GitHub Actions: non creati né attivati;
- provider API: non configurate;
- segreti: non creati;
- notifiche automatiche: non configurate;
- collaborazione asincrona tra i cinque modelli: non disponibile/verificata.

Questa sezione registra il modello di permessi iniziale e non autorizza alcuna implementazione o collegamento.
