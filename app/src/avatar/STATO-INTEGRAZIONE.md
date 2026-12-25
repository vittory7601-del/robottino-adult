# Stato integrazione – nuovo personaggio

## API del prototipo
- `createRobottinoCharacter(THREE, options)` crea il gruppo 3D e restituisce `update`, `play`, `setExpression`, `parts` e `getState`.
- I nomi di movimento già usati dall'app sono accettati: `walking`, `yes`, `bravo`, `hug`, `sitting`; sono inoltre disponibili `idle`, `wave`, `dance`, `jump`, `no`, `bow`.
- Le espressioni italiane dell'app vengono mappate: `felice`, `calmo`, `sorpreso`, `triste`, `ascolta`, `parla`.
- Aggiunti battito di ciglia automatico e risposta visiva per sorpresa, sonno e tristezza.

## Verifica eseguita
- Controllo sintattico JavaScript con `node --check`: superato.
- Non ancora eseguiti build Vite/TypeScript, test applicativi o prova Android.
- Il prototipo resta isolato: `AvatarFrame.tsx` e il personaggio principale non sono stati modificati.
- La pagina demo usa Three.js da CDN; non è quindi ancora una prova offline.

## Passo successivo
Collegare il renderer e il ciclo di vita React in `AvatarFrame.tsx`, mantenendo selezionabile il personaggio originale come fallback, poi installare Three.js come dipendenza locale e aggiornare lockfile/service worker.

## Selezione tra i due personaggi
- Aggiunta la vista `nuovo` ad `AvatarView`.
- In `Altro` è disponibile il comando `Nuovo personaggio (prova)`.
- La vista originale resta disponibile tramite `Animazioni` e `Personalizza`.
- Il prototipo viene caricato come scheda separata; non sostituisce le schede originali né modifica il personaggio predefinito.
- La scheda demo è stata copiata in `app/src/avatar/nuovo-personaggio.html` per l'import raw di Vite.
- La demo continua a caricare Three.js da CDN: non è ancora garantito il funzionamento offline.
- Build, test completi e prova su Android ancora da eseguire.
