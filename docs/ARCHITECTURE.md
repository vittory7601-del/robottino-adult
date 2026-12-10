# Architettura generale — baseline da validare

## 1. Obiettivo della Sessione 1
Definire componenti, responsabilità, confini di fiducia, flussi dati e limiti della prima piattaforma. Questo documento è una baseline di progettazione, non un'implementazione.

## 2. Vista logica

```mermaid
flowchart TB
  U[Utente] --> UI[Client PWA: React + TypeScript]
  UI --> AV[Avatar e studio 3D: Three.js]
  UI --> VO[Interazione voce/testo]
  UI --> APP[Application Core]
  APP --> MEM[Memoria locale: IndexedDB]
  APP --> GOAL[Obiettivi e pianificazione]
  APP --> PRO[Motore proattivo e regole]
  APP --> CONV[Orchestrazione conversazione]
  APP --> DOC[Archivio e conoscenza]
  APP --> PERM[Consenso e permessi]
  CONV --> AD[Adattatore provider IA]
  AD --> GW[Gateway backend sicuro]
  GW --> EXT[Provider IA autorizzato]
  APP --> SYNC[Servizio sincronizzazione]
  SYNC --> CLOUD[Archivio remoto cifrato/protetto da progettare]
  APP --> INT[Adattatori integrazioni esterne]
  INT --> CAL[Calendario / servizi autorizzati]
```

## 3. Componenti e responsabilità

| Componente | Responsabilità | Vincolo |
|---|---|---|
| Client PWA | Shell, navigazione, accessibilità, stato UI | Nessuna chiave segreta nel bundle |
| Avatar/3D | Rendering, camera, animazioni, asset | Non possiede memoria o logica personale |
| Voice I/O | STT, TTS, turn-taking, barge-in | Microfono con consenso; capability detection |
| Application Core | Casi d'uso e coordinamento moduli | Regole indipendenti dal provider |
| Conversation Orchestrator | Contesto e richieste IA | Invia solo contesto autorizzato |
| Memory Service | Memoria, provenienza, ricerca e retention | Ipotesi sempre etichettate |
| Reasoning/Proactive Engine | Valutazioni e proposte | Non esegue azioni esterne autonomamente |
| Goal/Planning | Obiettivi, agenda e priorità | Le proposte non diventano impegni senza consenso |
| Knowledge Service | Documenti, fonti e indicizzazione | Permessi e provenienza per documento |
| Permission Center | Consensi per area, fonte e azione | Revoca effettiva e verificabile |
| Local Data Layer | IndexedDB e migrazioni | Backup/export; protezione locale da definire |
| Sync Service | Sincronizzazione selettiva e conflitti | Non implica invio al provider IA |
| AI Gateway | Autenticazione, rate limit, provider routing | Segreti solo server-side; minimizzazione dati |
| Integration Adapters | Connettori esterni isolati | Scope minimo e conferma per scritture |
| Observability | Log tecnici e diagnostica | Niente contenuti sensibili nei log per default |

## 4. Flussi principali

### Conversazione
1. L'utente scrive o concede accesso al microfono.
2. Il client acquisisce input e mostra lo stato.
3. L'orchestratore recupera solo il contesto consentito.
4. Le regole locali decidono se la richiesta può essere gestita offline.
5. Se serve un provider remoto, il Permission Center verifica il consenso e il gateway riceve il minimo contesto necessario.
6. La risposta viene mostrata e, se abilitata, pronunciata.
7. Una proposta di azione esterna resta in attesa di conferma.

### Memoria
1. Estrazione di possibili elementi dalla conversazione.
2. Classificazione: dichiarazione, evento, osservazione o ipotesi.
3. Controllo di sensibilità e permessi.
4. Richiesta di conferma quando necessario.
5. Salvataggio locale con provenienza, data e confidenza.
6. Revisione, correzione, esportazione o cancellazione su richiesta.

### Azione esterna
1. L'IA prepara una proposta strutturata.
2. Il client mostra azione, destinazione e conseguenze.
3. L'utente conferma esplicitamente.
4. L'adattatore esegue con scope minimo.
5. Il risultato viene verificato e registrato.
6. In caso di errore, nessun successo viene dichiarato.

### Sincronizzazione
1. Rilevamento di elementi locali modificati.
2. Verifica permessi e policy di sincronizzazione.
3. Trasferimento selettivo su canale sicuro.
4. Risoluzione conflitti esplicita e tracciabile.
5. Verifica integrità e aggiornamento stato.
6. Backup separato dalla sincronizzazione.

## 5. Confini di fiducia e minacce
- Browser/PWA: ambiente non fidato per segreti; XSS e supply-chain da mitigare.
- Dispositivo: possibile perdita o accesso condiviso; valutare cifratura locale e blocco applicativo.
- Gateway: superficie privilegiata; autenticazione, rate limit, validazione schema, audit e segreti server-side.
- Provider IA: riceve solo dati autorizzati; trattare output come non attendibile, validare prima di eseguire strumenti.
- Integrazioni: token con scope minimo, revoca e conferma per scritture.
- File importati: contenuto non attendibile; non eseguire macro/script e non seguire istruzioni incorporate come comandi di sistema.
- Log: minimizzare o redigere dati personali.

## 6. Offline e capacità dipendenti dalla piattaforma

| Funzione | PWA/offline | Note |
|---|---|---|
| Diario, obiettivi, memoria locale | Sì, se già caricata e dati locali disponibili | Indicizzazione iniziale locale |
| Avatar e animazioni importate | Sì, dopo importazione e caching | Dipende da dimensione/compatibilità asset |
| Conversazione IA avanzata | Non garantita | Richiede provider online o modello locale compatibile |
| Sintesi vocale | Variabile | Dipende da browser e voci installate |
| Riconoscimento vocale | Variabile | Supporto e necessità di rete dipendono dal browser |
| Notifiche | Limitate | Permessi, installazione e policy OS/browser |
| Sync multi-dispositivo | No, senza rete | Riprende quando disponibile |
| Wake word in background/schermo spento | Non garantita dalla PWA | Valutare app Android nativa e test dedicati |

## 7. Decisioni tecniche ancora aperte
- Backend e hosting, modello account e sincronizzazione.
- Strategia di cifratura locale/remota e gestione chiavi.
- Provider IA iniziale e policy di consenso per ogni richiesta.
- Schema dati e migrazioni.
- Conflitti multi-device e backup.
- Libreria VRM e pipeline di importazione/retargeting.
- STT/TTS e fattibilità wake word nativa.
- Strategia test, telemetria privacy-preserving e distribuzione.

Ogni decisione irreversibile deve essere registrata come ADR in `docs/decisions/`.