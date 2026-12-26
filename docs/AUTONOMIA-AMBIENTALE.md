# Autonomia ambientale di Robottino

Questa modifica aggiunge un motore comportamentale locale e opzionale alla scheda Gemini voce libera.

## Uso
- Il controllo **Autonomia: OFF** è aggiunto al dock voce già esistente.
- Rimane OFF a ogni apertura; parte solo con un tocco esplicito.
- Un secondo tocco ferma il motore, cancella la coreografia e riporta il personaggio a Fermo.
- Quando la pagina passa in background, il ciclo si sospende; riprende solo se l'autonomia era stata attivata dall'utente.

## Decisioni locali
Il motore alterna curiosità, attenzione, saluto, gioco e riposo. Se la comprensione ambiente è già stata attivata dall'utente, usa solo etichette e confidenze locali per scegliere reazioni contestuali. Se i sensori sono già attivi, usa soltanto eventi/energia astratti. Se gli ostacoli camera sono già attivi e segnalano uno stop, interrompe la coreografia e resta fermo.

Il motore non abilita mai microfono, sensori o camera. Non legge né invia frame, immagini o valori grezzi. Durante ascolto/comandi vocali dà priorità a Gemini e sospende le proprie iniziative. Le azioni usano il catalogo di movimenti esistente e il validatore già presente.

## Limiti
È autonomia comportamentale dell'avatar sullo schermo: non trasforma il telefono in un robot fisico e non permette spostamenti reali nello spazio. La percezione ambientale resta quella euristica già documentata; non è navigazione autonoma né sistema di sicurezza. Test su Galaxy A15 e giudizio visivo dell'utente restano da eseguire.

## Verifiche previste
`node tests/autonomy-engine.test.mjs` controlla avvio OFF, attivazione/stop manuale e mancata attivazione automatica dei sensori/camera.
