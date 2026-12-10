# Protocollo di lavoro GitHub e multi-IA

## 1. GitHub come registro condiviso
GitHub ospita documenti, decisioni, issue, branch, pull request e cronologia. Non orchestra automaticamente agenti esterni: gli agenti devono essere collegati separatamente. Issues e PR sono il protocollo comune di coordinamento.

## 2. Flusso standard
1. **Definizione:** coordinatrice apre un issue con obiettivo, contesto e criteri di accettazione.
2. **Assegnazione:** indica ruolo IA responsabile, revisore e dipendenze.
3. **Analisi:** l'agente propone un piano breve prima di modifiche ampie.
4. **Esecuzione:** lavora su branch separato e modifica solo l'ambito assegnato.
5. **Verifica:** esegue test e riporta risultati reali, inclusi test falliti/non eseguiti.
6. **Consegna:** apre PR con riepilogo, file modificati, rischi, test e istruzioni.
7. **Revisione:** collaudatore e coordinatrice controllano; il proprietario approva cambiamenti sostanziali.
8. **Integrazione:** merge solo dopo review e approvazione.
9. **Chiusura:** issue aggiornata con risultato, versione e prossimi passi.

## 3. Regole Git
- `main` deve rappresentare lo stato documentato e verificato.
- Usare branch descrittivi: `docs/session-01-architecture`, `feat/memory-model`, `fix/voice-state`.
- Non forzare push su branch condivisi.
- Non sovrascrivere file esistenti senza leggerli e confrontare il contenuto.
- PR piccole e focalizzate; collegare issue con `Closes #N` quando appropriato.
- Tag/versioni per baseline approvate e rilasci.
- Backup prima di migrazioni o modifiche strutturali.

## 4. Definition of Ready
Un incarico è pronto quando contiene:
- obiettivo e motivazione;
- ambito incluso/escluso;
- contesto e documenti di riferimento;
- dipendenze;
- criteri di accettazione misurabili;
- requisiti privacy/sicurezza;
- responsabile e revisore.

## 5. Definition of Done
Un incarico è completato solo quando:
- criteri di accettazione verificati;
- test e risultati documentati;
- nessun difetto bloccante noto;
- documentazione aggiornata;
- limiti e rischi dichiarati;
- revisione completata;
- approvazione richiesta ottenuta.

## 6. Regole di sicurezza e privacy
- Non inserire token, password, chiavi API o dati personali reali in issue, commit o log.
- Usare GitHub Secrets solo quando workflow automatizzati saranno progettati e autorizzati.
- Nessun dato sensibile nei test; usare fixture sintetiche.
- Nessuna chiamata a servizi esterni o scrittura su account utente senza consenso specifico.
- Validare output IA prima di usarlo come input operativo.
- Richiedere conferma esplicita per invio, modifica o cancellazione esterna.

## 7. Protocollo di fine sessione
Ogni sessione deve terminare con:
- obiettivo;
- attività svolte;
- file/issue/PR/versione interessati;
- verifiche effettuate e risultati;
- problemi aperti;
- decisioni approvate e da approvare;
- prossimo passo.
Non segnare una sessione come completata se i criteri non sono stati verificati.