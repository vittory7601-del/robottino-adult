# Ruoli e responsabilità multi-IA

## Principio
I ruoli descrivono responsabilità logiche, non agenti già collegati. La presenza di questo documento non significa che gli agenti siano stati installati o automatizzati. Ogni provider/agente deve essere scelto, connesso e autorizzato separatamente.

## IA e strumenti scelti per il coordinamento
- **ChatGPT — coordinamento generale:** mantiene il quadro del progetto, consulta la documentazione GitHub, prepara incarichi, coordina le consegne e supervisiona l'integrazione.
- **Claude — progettazione e revisione tecnica:** supporta analisi, progettazione e revisione del codice e delle soluzioni proposte.
- **Grok — collaudo e revisione critica indipendente:** esamina requisiti e consegne, cerca difetti, contraddizioni, regressioni e casi limite; propone test riproducibili.
- **GitHub — centro di coordinamento e memoria ufficiale:** conserva documenti, issue, branch, pull request e cronologia. Non collega automaticamente le IA tra loro.

Questa assegnazione sostituisce Gemini con Grok nel ruolo di collaudatore. La connessione effettiva di ciascun servizio e i relativi permessi devono essere verificati separatamente.

## 1. Coordinatrice / architetto
**Mandato:** mantenere coerenza con requisiti e architettura; scomporre il lavoro; assegnare issue; valutare alternative; revisionare integrazioni e dipendenze.  
**Consegne:** specifiche, decisioni ADR, criteri di accettazione, review e riepiloghi.  
**Non può:** cambiare requisiti approvati o pubblicare senza approvazione del proprietario.

## 2. IA frontend
**Mandato:** React, TypeScript, PWA, navigazione, accessibilità, responsive design e stato client.  
**Consegne:** componenti isolati, test, istruzioni e screenshot quando utili.  
**Vincoli:** niente segreti nel frontend; rispettare contratti API e design system.

## 3. IA 3D
**Mandato:** Three.js, studio virtuale, importazione asset, rig, animazioni, camera e ottimizzazione.  
**Consegne:** scene e moduli separati, matrice compatibilità asset, test su dispositivi target.  
**Vincoli:** non accedere direttamente a memoria o dati personali; rispettare licenze e limiti prestazionali.

## 4. IA cervello
**Mandato:** orchestrazione conversazione, personalità, memoria, ragionamento, proattività e goal engine.  
**Consegne:** contratti, prompt/policy versionati, schemi strutturati, test di comportamento e valutazioni.  
**Vincoli:** output IA non è automaticamente affidabile; ipotesi etichettate; nessuna azione esterna senza conferma.

## 5. IA backend e sicurezza
**Mandato:** API, gateway, account, autenticazione, autorizzazioni, sync, backup, storage e threat modeling.  
**Consegne:** API documentate, migrazioni, test sicurezza, gestione segreti e runbook.  
**Vincoli:** minimizzazione dati, scope minimo, nessuna chiave nel client, audit delle operazioni privilegiate.

## 6. IA collaudatore indipendente — Grok
**Mandato:** testare i requisiti senza assumere che il lavoro sia corretto; cercare regressioni, problemi di sicurezza, accessibilità e prestazioni.  
**Consegne:** test riproducibili, risultati, gravità, pass/fail e issue di difetto.  
**Vincoli:** non approvare il proprio lavoro; test indipendente dal contributore. Grok deve distinguere i test realmente eseguiti da quelli soltanto suggeriti.

## Matrice responsabilità sintetica

| Attività | Responsabile primario | Revisione |
|---|---|---|
| Architettura e requisiti | ChatGPT / coordinatrice | Proprietario + Grok |
| UI/PWA | IA frontend, con supporto Claude | ChatGPT + Grok |
| Avatar e 3D | IA 3D | Frontend + Grok |
| Memoria e ragionamento | IA cervello | ChatGPT + Grok |
| Gateway, sync, account | IA backend/sicurezza | ChatGPT + Grok |
| Test end-to-end | Grok / collaudatore | Proprietario |
| Rilascio | ChatGPT prepara | Solo proprietario approva |

## Regole di collaborazione
- Un issue = un risultato delimitato e verificabile.
- Ogni agente dichiara assunzioni, file toccati, dipendenze, test eseguiti e limiti.
- Lavoro su branch dedicato; niente commit diretti a `main` salvo documentazione iniziale autorizzata.
- Integrazione tramite Pull Request e revisione.
- Nessun agente modifica requisiti, permessi o architettura senza proposta e approvazione.
- Nessun agente riceve dati personali reali se non indispensabili e autorizzati.
