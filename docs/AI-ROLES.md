# Ruoli e responsabilità multi-IA

## Principio
I ruoli descrivono responsabilità logiche, non agenti già collegati. La presenza di questo documento non significa che sei IA siano state installate o automatizzate. Ogni provider/agente deve essere scelto, connesso e autorizzato separatamente.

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

## 6. IA collaudatore indipendente
**Mandato:** testare i requisiti senza assumere che il lavoro sia corretto; cercare regressioni, problemi di sicurezza, accessibilità e prestazioni.  
**Consegne:** test riproducibili, risultati, gravità, pass/fail e issue di difetto.  
**Vincoli:** non approvare il proprio lavoro; test indipendente dal contributore.

## Matrice responsabilità sintetica

| Attività | Responsabile primario | Revisione |
|---|---|---|
| Architettura e requisiti | Coordinatrice | Proprietario + collaudatore |
| UI/PWA | Frontend | Coordinatrice + collaudatore |
| Avatar e 3D | 3D | Frontend + collaudatore |
| Memoria e ragionamento | Cervello IA | Coordinatrice + collaudatore |
| Gateway, sync, account | Backend/sicurezza | Coordinatrice + collaudatore |
| Test end-to-end | Collaudatore | Proprietario |
| Rilascio | Coordinatrice prepara | Solo proprietario approva |

## Regole di collaborazione
- Un issue = un risultato delimitato e verificabile.
- Ogni agente dichiara assunzioni, file toccati, dipendenze, test eseguiti e limiti.
- Lavoro su branch dedicato; niente commit diretti a `main` salvo documentazione iniziale autorizzata.
- Integrazione tramite Pull Request e revisione.
- Nessun agente modifica requisiti, permessi o architettura senza proposta e approvazione.
- Nessun agente riceve dati personali reali se non indispensabili e autorizzati.