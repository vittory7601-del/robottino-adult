# Sessione 1 — Proposte di decisione e MVP (BOZZA)

**Stato:** proposta della coordinatrice, non approvata dal proprietario  
**Origine:** revisione indipendente Grok — Issue #2  
**Branch:** docs/session-01-review-proposals

Questo documento trasforma i rilievi della revisione in decisioni candidate. Non costituisce autorizzazione allo sviluppo né certifica verifiche tecniche o di sicurezza.

## 1. Decisioni candidate

| ID | Tema | Proposta per la prima versione | Stato |
|---|---|---|---|
| ADR-001 | Client | PWA React + TypeScript responsive; capacità rilevate a runtime e fallback espliciti | Da approvare |
| ADR-002 | Persistenza | IndexedDB su un solo dispositivo; schema versionato e migrazioni; export/import manuale | Da approvare |
| ADR-003 | Memoria | Record tipizzati con provenienza, data, confidenza, stato di conferma e revisione | Da approvare |
| ADR-004 | IA e segreti | Nessuna chiave provider nel client; chiamate remote solo tramite gateway da definire; niente provider remoto finché il flusso di consenso non è definito | Da approvare |
| ADR-005 | Privacy locale | Minimizzare i dati; blocco applicativo opzionale da valutare; non dichiarare cifratura locale o end-to-end finché implementazione e gestione chiavi non sono state progettate e testate | Da approvare |
| ADR-006 | Offline | Funzioni locali essenziali offline; generazione IA solo online o con modello locale esplicitamente installato e valutato | Da approvare |
| ADR-007 | Avatar | GLB/glTF come formato iniziale; un avatar semplice e un set minimo di animazioni; VRM, retargeting avanzato e morph target rinviati | Da approvare |
| ADR-008 | Voce | Microfono on-demand e TTS/STT solo se supportati dal browser; input testuale sempre disponibile; wake word esclusa dalla PWA MVP | Da approvare |
| ADR-009 | Sincronizzazione | Fuori dall'MVP; un solo dispositivo con esportazione/importazione manuale | Da approvare |
| ADR-010 | Ambito | MVP limitato a conversazione, memoria personale controllabile, obiettivi semplici e avatar essenziale | Da approvare |

## 2. MVP proposto

### Incluso
- PWA responsive installabile dove supportato.
- Interfaccia testuale con stati chiari e gestione errori.
- Memoria locale minima, consultabile, modificabile ed eliminabile.
- Obiettivi e attività semplici, gestiti localmente.
- Avatar GLB opzionale/essenziale con fallback UI se il dispositivo non regge il 3D.
- Export e import manuale in formato documentato.
- Centro permessi essenziale: provider remoto disattivato finché non autorizzato.

### Escluso dalla prima versione
- Wake word e ascolto in background.
- Conversazione generativa offline senza un modello locale esplicitamente fornito.
- Sincronizzazione cloud e multi-dispositivo.
- Integrazioni con calendario, email, messaggistica, banche o altri account.
- Pagamenti, acquisti e azioni esterne automatiche.
- Finanze, salute e relazioni come moduli automatizzati.
- Laboratorio creativo per codice, grafica e documenti.
- Avatar VRM avanzato, retargeting generalizzato e lip-sync sofisticato.

## 3. Schema preliminare della memoria

Lo schema è una proposta logica indipendente dal database fisico. I campi sensibili devono essere minimizzati e non raccolti per impostazione predefinita.

| Campo | Tipo proposto | Significato |
|---|---|---|
| id | string/UUID | Identificatore casuale |
| kind | enum | dichiarazione, evento, osservazione, ipotesi |
| category | string | preferenza, obiettivo, evento, abitudine, progetto, altro |
| content | string | Contenuto minimo necessario |
| source | enum/string | utente, conversazione, importazione, sistema |
| created_at | timestamp | Data di creazione |
| updated_at | timestamp | Ultima modifica |
| confidence | number/null | Confidenza solo per osservazioni/ipotesi; non equivale a verità |
| confirmation_status | enum | da_confermare, confermato, rifiutato, non_richiesto |
| sensitivity | enum | ordinaria, sensibile |
| retention | enum | finché_utile, data_scadenza, manuale |
| expires_at | timestamp/null | Scadenza, se prevista |
| supersedes_id | string/null | Record precedente sostituito |
| schema_version | integer | Versione del record |

### Regole di comportamento della memoria
1. Le dichiarazioni esplicite dell'utente non vanno confuse con inferenze del sistema.
2. Osservazioni e ipotesi restano etichettate e non diventano fatti automaticamente.
3. Per contenuti sensibili o ambigui chiedere consenso esplicito prima del salvataggio.
4. L'utente deve poter vedere, correggere, esportare ed eliminare ogni elemento.
5. La cancellazione deve essere verificabile nell'archivio locale; eventuali copie esportate sono fuori dal controllo dell'app.
6. La memoria personale e la cronologia delle conversazioni restano entità separate.
7. Non introdurre analisi cliniche o inferenze su categorie sensibili.

## 4. Confini di fiducia e dati

- **Client PWA:** non contiene segreti API; non è considerato un ambiente sicuro per custodire credenziali privilegiate.
- **IndexedDB:** archivio locale soggetto ai rischi del dispositivo e del profilo browser; non definirlo cifrato senza un progetto e test specifici.
- **Gateway futuro:** unico punto server-side per segreti provider; autenticazione, autorizzazione, limiti d'uso, validazione input/output e minimizzazione.
- **Provider IA:** riceve solo il contesto strettamente necessario dopo una scelta informata dell'utente; output non attendibile e mai eseguito direttamente.
- **GitHub:** contiene codice e documentazione, non dati personali reali o esportazioni della memoria.
- **Log:** per default solo eventi tecnici minimali; mai prompt, contenuti memoria, token o dati sensibili.

## 5. Contratti minimi tra moduli

Per evitare dipendenze circolari, i moduli dovranno comunicare tramite interfacce tipizzate:
- MemoryRepository: create, read, update, delete, search, export, import.
- ConsentService: verifica consenso per finalità, categoria dati e provider.
- AIProvider: generate(request) con input/output strutturati, timeout ed errori espliciti.
- GoalRepository: create, update, complete, list.
- ExportService: esportazione versionata e validazione in importazione.

Questi sono contratti concettuali, non API implementate.

## 6. Criteri documentali di accettazione della Sessione 1

- MVP incluso/escluso approvato dal proprietario.
- Ogni decisione ADR da 001 a 010 marcata approvata, rifiutata o rinviata con motivazione.
- Schema memoria preliminare e regole di conferma/retention approvati.
- Diagramma architetturale coerente con MVP e confini di fiducia.
- Tabella offline senza promesse non supportate.
- Requisiti principali collegati a un componente e a un criterio di accettazione.
- Nessuna funzione dichiarata testata se non è stato eseguito un test reale.

## 7. Questioni ancora da decidere prima dell'implementazione

1. Il primo MVP deve funzionare completamente senza account e senza backend?
2. Quale provider IA, se presente, sarà il primo e quali dati potrà ricevere?
3. Quale modello di protezione locale è richiesto per i dispositivi condivisi o smarriti?
4. L'avatar 3D deve essere obbligatorio nell'MVP o può essere sostituito da un'interfaccia 2D nei dispositivi meno performanti?
5. Quali categorie di memoria sono ammesse inizialmente e quali devono essere escluse?

## 8. Stato

Tutte le voci di questo documento sono proposte in attesa di approvazione. Nessuna decisione tecnica è considerata definitiva. Nessun codice applicativo è autorizzato da questa bozza.
