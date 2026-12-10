# ROBOTTINO ADULT — Documento master

**Versione:** 1.0 — baseline funzionale approvata  
**Stato:** progettazione tecnica; non autorizza da sola l'avvio dello sviluppo applicativo.

## 1. Visione
Robottino Adult è un coach personale a 360°, non un semplice diario o promemoria. Deve conoscere progressivamente la persona, accompagnare obiettivi e progetti, comprendere abitudini, aiutare nell'organizzazione e proporre iniziative utili. Personalità amichevole, empatica, equilibrata e schietta: incoraggia, ma segnala anche contraddizioni e obiettivi trascurati senza giudicare.

Non formula diagnosi mediche o psicologiche e non sostituisce professionisti.

## 2. Principi non negoziabili
1. **Controllo umano:** il coach propone; l'utente decide. Le azioni esterne richiedono conferma.
2. **Privacy e minimizzazione:** raccogliere e usare solo dati autorizzati e necessari.
3. **Locale-first:** funzioni essenziali e memoria disponibili localmente; servizi online facoltativi.
4. **Separazione:** personaggio, cervello, memoria, voce e interfaccia sono moduli indipendenti.
5. **Trasparenza:** distinguere fatti dichiarati, eventi, osservazioni e ipotesi.
6. **Reversibilità:** versioni, backup, esportazione, ripristino e revoca delle autorizzazioni.
7. **Verificabilità:** ogni funzione deve avere criteri e test; nessuna dichiarazione non verificata.
8. **Nessuna regressione ai vecchi progetti:** Robottino Adult è un repository autonomo.

## 3. Autonomia e comportamento
- Coach proattivo: rileva schemi, segue progressi e propone iniziative.
- Livello operativo: pianificatore. Può analizzare e preparare piani, ma chiede conferma per applicarli.
- Priorità equilibrate: urgenza, importanza, benessere, disponibilità e continuità.
- Accompagnamento equilibrato; verifiche adattive, non controllo continuo.
- Stile: prima ascolta, poi comprende e chiarisce; propone soluzioni quando opportuno.
- Carattere amichevole ed equilibrato, empatia intelligente, motivazione adattiva e dissenso rispettoso.
- Non effettua pagamenti o acquisti. Messaggi, email, appuntamenti e modifiche a servizi esterni richiedono conferma.

## 4. Personaggio e studio 3D
- Un personaggio 3D scelto e importato dall'utente, stile cartoon; può essere umano, robot, animale o fantasia.
- Personaggio sostituibile senza perdere memoria o dati.
- Formato primario GLB/glTF; valutare VRM per avatar umanoidi. FBX/BVH solo tramite pipeline di conversione compatibile.
- Verificare mesh, rig, animazioni, morph targets, licenza e provenienza degli asset.
- Retargeting solo quando scheletri e mapping sono compatibili; movimenti procedurali come fallback.
- Studio virtuale unico e minimalista, grafite/antracite con dettagli turchesi, luci morbide.
- Personaggio sempre visibile nella schermata principale.
- Camera ibrida: inquadratura automatica durante la conversazione, controlli manuali per ruotare/zoomare/panoramica e ritorno morbido all'automatico.
- Animazioni: riposo, ascolto, elaborazione, conversazione, felicità, empatia, incoraggiamento, saluto e interazione; transizioni fluide.
- Espressioni, occhi, bocca e lip-sync dipendono anche dalle capacità dell'asset importato e dal motore vocale.
- Ottimizzazione Android: texture compresse, LOD, caricamento selettivo, un avatar attivo e qualità configurabile.

## 5. Voce e interazione
- Interazione vocale e testuale; voce naturale, calda, configurabile e indipendente dall'avatar.
- Italiano iniziale; velocità, volume e voce selezionabili se disponibili sul dispositivo/provider.
- Modalità desiderate: pulsante microfono, turn-taking continuo, parola di attivazione configurabile e uso combinato voce/testo.
- Interruzione della voce dell'assistente da parte dell'utente (barge-in).
- Stato visibile: ascolto, elaborazione, risposta.
- Microfono solo con consenso esplicito; niente registrazione automatica o ascolto implicito.
- **Limite da progettare chiaramente:** una PWA non garantisce wake word sempre attiva in background o a schermo spento. Per questa funzione può servire un componente Android nativo, con permessi, indicatore microfono, gestione batteria e controlli privacy. Non promettere disponibilità finché non testata.

## 6. Cervello IA
- Architettura ibrida e provider intercambiabili.
- Memoria e funzioni essenziali locali; IA online facoltativa, autorizzata e con invio minimo di dati.
- Chiavi API mai inserite nel frontend: eventuale gateway backend sicuro.
- Moduli logici: conversazione, personalità, memoria, ragionamento, motore proattivo, permessi e strumenti.
- Offline: diario, memoria, obiettivi, regole e funzioni locali essenziali; capacità generative avanzate possono richiedere rete o modello locale dedicato.

## 7. Memoria e apprendimento
Memoria automatica ma trasparente e controllabile. Richiedere consenso per contenuti sensibili o ambigui.

Cinque livelli:
1. Identità e preferenze dichiarate.
2. Storia ed eventi.
3. Obiettivi, progetti e progressi.
4. Abitudini e ricorrenze.
5. Apprendimento: strategie efficaci e ipotesi da verificare.

Ogni elemento deve conservare provenienza (dichiarazione, evento, osservazione, ipotesi), data, confidenza, conferma e revisione. Non trasformare inferenze in fatti. Memoria consultabile, modificabile, cancellabile, ricercabile, esportabile e ripristinabile. Archivio conversazioni e memoria personale restano separati: cancellare una chat non cancella automaticamente i ricordi e viceversa.

Apprendimento progressivo su motivazioni, ostacoli, organizzazione, decisioni, stile di supporto ed efficacia delle strategie. Nessuna diagnosi o profilazione clinica.

## 8. Aree personali
Aree previste, con autorizzazioni separate:
- Organizzazione e calendario.
- Produttività e concentrazione.
- Benessere e abitudini.
- Apprendimento e competenze.
- Relazioni e comunicazione.
- Finanze personali.
- Progetti e idee.

Livelli per area: disattivata, manuale, apprendimento automatico, integrazione esterna. Salute e finanze richiedono protezioni e permessi specifici. Le integrazioni esterne non autorizzano l'accesso indiscriminato a tutti i dati.

## 9. Pianificazione, notifiche e fonti
- Calendario personale separato dal calendario intelligente di proposte.
- Nessuna proposta diventa appuntamento definitivo senza consenso.
- Notifiche combinate: pianificate, contestuali e importanti; inizialmente disattivate finché non autorizzate.
- Limite iniziale suggerito: massimo tre notifiche ordinarie al giorno, modificabile; avvisi importanti separati.
- Fasce di silenzio, pausa, concentrazione e controllo della frequenza; evitare ripetizioni insistenti.
- Ogni notifica deve spiegare perché viene proposta.
- Integrazioni progressive, una alla volta, revocabili. Scheda per fonte con permessi, dati accessibili, finalità e ultima sincronizzazione.
- Sincronizzazione adattiva, rispettando rete, batteria e limiti Android; sincronizzare non significa inviare dati all'IA online.

## 10. Progetti, documenti e ricerca
- Gestione intelligente di progetti, attività, decisioni, versioni, problemi e prossimi passi.
- Incubatore idee: raccoglie e valuta, ma non trasforma idee in impegni senza consenso.
- Centro di conoscenza personale: comprensione di PDF, documenti, immagini e appunti; ricerca e collegamenti tra fonti e progetti; confronto versioni e recupero decisioni.
- Ricerca monitorata solo su argomenti autorizzati; distinguere fatti, opinioni e ipotesi, con fonti e livelli di attendibilità.
- Laboratorio creativo: documenti, presentazioni, grafica, codice e app; collaboratore supervisionato, lavora su copie/branch e attende approvazione per modifiche definitive e pubblicazioni.

## 11. Interfaccia
- Schermata principale centrata sul personaggio 3D.
- Menu laterale discreto: conversazioni, obiettivi, calendario, progetti, memoria, bilanci, aree personali, personaggio/animazioni, voce/impostazioni e privacy.
- Finestre fluttuanti, ridimensionabili e chiudibili senza interrompere il dialogo.
- Layout adattivo per smartphone, tablet e computer.

## 12. Dispositivi, account e sicurezza
- Continuità tra smartphone, tablet e computer; dati locali e sincronizzazione facoltativa.
- Passkey quando supportate, gestione dispositivi e revoca device smarriti.
- HTTPS/TLS, controllo accessi, protezione dati locali, backup, esportazione e ripristino.
- Non dichiarare cifratura end-to-end: non è inclusa nella baseline.
- Conservazione controllata: l'utente decide mantenimento, archiviazione, esportazione e cancellazione; il coach può segnalare dati superati, non eliminarli autonomamente.
- Backup automatico configurabile e manuale; verifica integrità e protezione dalla propagazione accidentale di cancellazioni.
- Centro privacy per memoria, archivio, dispositivi, permessi, connessioni e backup.

## 13. Stack tecnico preliminare
Da validare nella Sessione 1:
- React + TypeScript per interfaccia.
- PWA responsive come primo client.
- Three.js per ambiente e avatar 3D.
- GLB/glTF come formato principale; VRM da verificare.
- IndexedDB per dati locali strutturati.
- Gateway backend sicuro per provider IA e sincronizzazione, quando necessario.
- Architettura provider-agnostic e API modulari.
- Eventuale componente Android nativo solo se necessario per capacità non garantite dalla PWA.

Questo stack è una proposta di baseline, non una scelta irreversibile: ogni decisione tecnica deve essere motivata e registrata.

## 14. Multi-IA e responsabilità
GitHub è il centro di coordinamento e la memoria ufficiale del progetto: ospita documenti, issue, branch, pull request e cronologia. Non collega automaticamente agenti diversi; ogni agente/provider deve essere connesso e autorizzato separatamente.

Assegnazione operativa attuale:
1. **ChatGPT:** coordinamento generale, lettura della documentazione, preparazione degli incarichi, supervisione e integrazione.
2. **Claude:** supporto alla progettazione tecnica, analisi e revisione del codice.
3. **Grok:** collaudo indipendente, analisi critica, ricerca di difetti, regressioni e casi limite.
4. **GitHub:** archivio centrale, tracciabilità e protocollo comune di collaborazione.

Grok sostituisce Gemini nel ruolo di collaudatore. La disponibilità di collegamenti diretti e permessi GitHub per ciascun servizio deve essere verificata; non si presume che un semplice URL garantisca accesso o possibilità di scrittura.

Il proprietario del progetto approva visione, cambiamenti sostanziali e rilasci.

## 15. Stato e prossime decisioni
- Visione funzionale approvata.
- Repository creato/riutilizzato e rinominato.
- Sessione corrente: 1 — Architettura generale.
- Da completare: diagramma componenti e flussi dati, confini di fiducia, modalità offline, API/contratti tra moduli, gestione dati e rischi, decisioni ADR.
- Nessuna sessione di sviluppo applicativo è dichiarata completata.
