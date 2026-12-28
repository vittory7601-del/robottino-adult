#!/usr/bin/env node
/*
 * Genera il prototipo isolato personaggi 3D senza riscrivere le schede.
 *
 * Perché generazione e non pagina separata che carica la scheda in iframe?
 * Il rig (root/torso/head/braccia) vive nella closure init() della scheda:
 * da fuori non è accessibile, quindi un overlay/iframe non potrebbe agganciare
 * orecchie/code/vestiti ai gruppi animati. Qui iniettiamo character-system.js
 * nello stesso scope, subito dopo applyAllToUI(), e produciamo un unico HTML
 * autonomo con Three.js già incorporato nella scheda sorgente. La scheda su
 * disco resta byte-identica; il prototipo è un artefatto generato e separato
 * dal prototipo gh-pages prototipi/personaggi-costumi-3d.html di altra IA.
 */
import { mkdir, readFile, writeFile } from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { generaCatalogoStanze } from './genera-catalogo-stanze.mjs';
import { generaMotoreStanza } from './genera-motore-stanze.mjs';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const sheetPath = path.join(root, 'app/src/avatar/scheda-animazioni-v4.html');
const systemPath = path.join(root, 'app/src/avatar/character-system.js');
const outPath = path.join(root, 'app/public/prototipi/personaggi-3d.html');
// La stessa generazione alimenta la scheda Animazioni realmente caricata
// dall'app: stanze 3D e movimenti extra non devono restare in un file morto.
const appSheetPath = path.join(root, 'app/src/avatar/prototipo-personaggi-3d.html');

// Ordine di generazione: prima il catalogo (che il motore legge per le
// azioni), poi il motore booleano del personaggio, poi il prototipo.
const catalogo = await generaCatalogoStanze();
const motore = await generaMotoreStanza();
const [sheet, system] = await Promise.all([
  readFile(sheetPath, 'utf8'),
  readFile(systemPath, 'utf8')
]);
const catalogoJs = catalogo.js;
if (motore.includes('</script')) throw new Error('motore-stanze.js contiene </script');
if (catalogoJs.includes('</script')) throw new Error('catalogo Stanze generato contiene </script');

const marker = [
  '    applyAllToUI();',
  '    rememberColorsEnabled = true;',
  '    saveNow(false);',
  "    if (!storageOK) setStatus('⚠ Questo telefono non memorizza da solo: usa il codice nella scheda Salva');"
].join('\n');
const occurrences = sheet.split(marker).length - 1;
if (occurrences !== 1) {
  throw new Error(`Marker iniezione personaggi atteso 1 volta, trovato ${occurrences}`);
}
if (system.includes('</script')) throw new Error('character-system.js contiene </script');
// Catalogo unico e motore booleano del personaggio: script classici inseriti
// prima dello script principale della scena (stesso schema di character-system).
const sceneScriptMarker = '<script>\n(function(){\n  "use strict";';
if (sheet.split(sceneScriptMarker).length - 1 !== 1) {
  throw new Error('Punto di iniezione catalogo/motore nella scheda non trovato una sola volta');
}

/*
 * Bootstrap read-only del prototipo (correzione collaudo 18 dic):
 * la scheda originale, all'apertura, sonda localStorage con set/remove e
 * chiama saveNow(false) dopo il caricamento, riscrivendo/normalizzando la
 * personalizzazione (un campo extra andava perso). Nel SOLO file generato:
 * - sonda storage in sola lettura (getItem);
 * - suppressAutosave=true fin dalla dichiarazione, prima del load;
 * - saveNow() esce subito se suppressAutosave è attivo (la scheda originale
 *   controllava il flag solo in scheduleAutosave);
 * - storeSet/storeRemove diventano no-op: nessun percorso del prototipo,
 *   clic inclusi, può scrivere o cancellare la personalizzazione.
 * Le schede su disco restano byte-identiche; ogni sostituzione è verificata
 * a occorrenza unica, altrimenti la generazione fallisce.
 */
function replaceOnce(source, from, to, label) {
  const occurrences = source.split(from).length - 1;
  if (occurrences !== 1) {
    throw new Error(`Trasformazione read-only ${label}: atteso 1, trovato ${occurrences}`);
  }
  return source.replace(from, to);
}
let readOnlySheet = sheet;
readOnlySheet = replaceOnce(readOnlySheet,
  "      localStorage.setItem(storageKey + '-test', '1');\n      localStorage.removeItem(storageKey + '-test');",
  "      localStorage.getItem(storageKey); // prototipo read-only: sonda senza scrittura",
  'sonda storage');
readOnlySheet = replaceOnce(readOnlySheet,
  '    var suppressAutosave = false, autosaveTimer = null;',
  '    var suppressAutosave = true, autosaveTimer = null; // prototipo read-only: attivo prima del load',
  'suppressAutosave iniziale');
readOnlySheet = replaceOnce(readOnlySheet,
  '    function saveNow(showMsg){\n      custom.roundEyes = roundEyes;',
  '    function saveNow(showMsg){\n      if (suppressAutosave) return false; // prototipo read-only\n      custom.roundEyes = roundEyes;',
  'guardia saveNow');
readOnlySheet = replaceOnce(readOnlySheet,
  `    function storeSet(k, v){
      if (storageOK) { try { localStorage.setItem(k, v); return true; } catch (e) { storageOK = false; } }
      memoryStore[k] = v; return false;
    }`,
  `    function storeSet(k, v){
      return false; // prototipo read-only: nessuna scrittura storage
    }`,
  'storeSet no-op');
readOnlySheet = replaceOnce(readOnlySheet,
  `    function storeRemove(k){
      if (storageOK) { try { localStorage.removeItem(k); } catch (e) {} }
      delete memoryStore[k];
    }`,
  `    function storeRemove(k){
      // prototipo read-only: nessuna cancellazione storage
    }`,
  'storeRemove no-op');

const bootstrap = String.raw`
    /* ===== Prototipo isolato personaggi 3D (generato) =====
       Iniettato nello scope init(): ha accesso reale a rig.head/torso/gomiti.
       Non salva scelte: suppressAutosave resta attivo nel prototipo. */
    suppressAutosave = true;
    // Piano alleggerimento: pixel ratio prudente e ombra leggera nel prototipo.
    // Il loop esistente resta; niente secondo renderer, personaggi lazy/dispose.
    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 1.25));
    if (key && key.shadow && key.shadow.mapSize) key.shadow.mapSize.set(512, 512);
    document.title = 'Robottino Adult — Prototipo personaggi 3D';
    document.body.classList.add('character-prototype');
    var characterStyle = document.createElement('style');
    characterStyle.textContent = [
      '#previewName,#hint,#sheetLink,#btns,#sheet{display:none!important}',
      '#app{bottom:208px!important;transition:none!important}',
      '#app canvas{transform:scale(.84);transform-origin:50% 56%;transition:none}',
      // Coniglietto: bounds includono orecchie lunghe. Portrait appena più
      // piccolo; landscape/desktop scala 0.70 con origine bassa (64%) così
      // punte orecchie entrano nel viewport senza sollevare troppo i piedi.
      'body[data-character="coniglietto"] #app canvas{transform:scale(.80);transform-origin:50% 60%}',
      '@media (min-aspect-ratio:1/1){body[data-character="coniglietto"] #app canvas{transform:scale(.84);transform-origin:50% 56%}}',
      'body.panel-open #app{bottom:208px!important;transition:none!important}',
      '#characterPrototype{position:fixed;left:0;right:0;bottom:0;z-index:20;padding:7px 10px calc(7px + env(safe-area-inset-bottom));background:rgba(7,18,36,.78);backdrop-filter:blur(10px);border-top:1px solid rgba(148,197,255,.28);color:#eef6ff}',
      // 10 personaggi + 11 movimenti + 6 espressioni sempre visibili:
      // portrait/desktop personaggi 5x2, movimenti 6+5, espressioni 6.
      // Niente scorrimento nascosto; pannello circa 204px, personaggio
      // intero nell'area sopra (app bottom 208px).
      '#characterPrototype .row{display:grid;gap:5px;overflow:visible;padding:0}',
      '#characterPrototype .row + .row{margin-top:5px}',
      '#characterPrototype .row:nth-child(1){grid-template-columns:repeat(5,minmax(0,1fr))}',
      '#characterPrototype .row:nth-child(2){grid-template-columns:repeat(6,minmax(0,1fr))}',
      '#characterPrototype .row:nth-child(3){grid-template-columns:repeat(6,minmax(0,1fr))}',
      '#characterPrototype button{min-width:0;min-height:34px;padding:7px 3px;font-size:12px;white-space:nowrap;background:rgba(255,255,255,.10);border:1px solid rgba(255,255,255,.16)}',
      '#characterPrototype button.on{background:#7dd3fc;color:#082f49;font-weight:800}',
      '#characterPrototype button:disabled{opacity:.42}',
      '#characterStatus{position:fixed;top:calc(10px + env(safe-area-inset-top));left:12px;right:12px;z-index:20;text-align:center;font-weight:800;text-shadow:0 2px 8px rgba(0,0,0,.55);pointer-events:none}',
      '#characterStatus small{display:block;margin-top:3px;font-size:12px;font-weight:600;opacity:.9}',
      '@media (max-width:520px){#app{bottom:208px!important}#characterPrototype button{font-size:11.5px;padding:7px 2px}}',
      // Landscape mobile (es. 844x390): tre righe compatte sempre visibili
      // (10 personaggi, 11 movimenti, 6 espressioni), pannello circa
      // 102px, personaggio intero sopra, stato a sinistra senza coprire
      // orecchie/corona/corno/testa.
      '@media (orientation:landscape) and (max-height:540px){#app{bottom:106px!important;transition:none!important}body.panel-open #app{bottom:106px!important;transition:none!important}#characterPrototype{padding:5px 8px calc(5px + env(safe-area-inset-bottom))}#characterPrototype .row{gap:4px}#characterPrototype .row + .row{margin-top:4px}#characterPrototype .row:nth-child(1){grid-template-columns:repeat(10,minmax(0,1fr))}#characterPrototype .row:nth-child(2){grid-template-columns:repeat(11,minmax(0,1fr))}#characterPrototype .row:nth-child(3){grid-template-columns:repeat(6,minmax(0,1fr))}#characterPrototype button{min-height:28px;padding:3px 2px;font-size:10.5px}#characterStatus{left:12px;right:auto;max-width:34%;text-align:left;font-size:14px}#characterStatus small{display:none}}',
      '@media (prefers-reduced-motion:reduce){#characterPrototype button{transition:none}}'
    ].join('\n');
    document.head.appendChild(characterStyle);

    var originalPalette = {
      body: custom.bodyColor,
      mask: custom.maskColor,
      border: custom.borderColor,
      eyes: custom.eyeColor
    };
    var originalMaskType = custom.maskType || 'classica';
    var originalAccessories = [
      [bowGroup, bowGroup.visible], [capGroup, capGroup.visible],
      [glassesGroup, glassesGroup.visible], [starGroup, starGroup.visible],
      [heartGroup, heartGroup.visible], [headphonesGroup, headphonesGroup.visible],
      [scarfGroup, scarfGroup.visible]
    ];
    // Posizioni originali maschera/occhi: nei personaggi la maschera
    // avanza al livello del viso (Betty 19 dic 01:45), in Robottino
    // tornano esattamente quelle originali incassate con montatura.
    var originalFacePlateZ = rig.head.getObjectByName('FacePlate').position.z;
    var originalEyeZ = rig.eyes.map(function (eye) { return eye.position.z; });
    var CHARACTER_MASK_FORWARD = 0.075;
    function applyCharacterPalette(palette, definition) {
      rig.setPlushColor(palette.body);
      rig.setMaskColor(palette.mask);
      rig.setBorderColor(palette.border);
      var eye = srgbColor(palette.eyes);
      rig.eyeGlow.color.copy(eye).lerp(srgbColor(0xffffff), 0.35);
      rig.eyeGlow.emissive.copy(eye);
      rig.eyeGlow.needsUpdate = true;
      var isOriginal = definition && definition.id === 'robottino';
      rig.setMaskType(isOriginal ? originalMaskType : 'classica');
      // Betty 18 dic 20:45 + 21:05: personaggi senza bordo/montatura maschera.
      // MaskSetting (labbro/cornice) nascosto per tutti i personaggi,
      // ripristinato per Robottino; palette border = mask
      // come ulteriore garanzia anti-anello. FacePlate colorata abbinata
      // al personaggio e appena allargata a riempire l'apertura testa,
      // così non resta una cornice chiara intorno al volto. Proporzioni
      // ancora distinte: Gattino larga, Orsetto quasi tonda, Coniglietto
      // stretta/alta; Robottino 1x1 e montatura originale ripristinati.
      var facePlate = rig.head.getObjectByName('FacePlate');
      if (facePlate) {
        var shape = definition.maskShape || { x: 1, y: 1 };
        facePlate.scale.set(shape.x, shape.y, 1);
        // Fronte maschera originale z circa 0,340, fronte testa 0,409:
        // +0,075 porta la superficie a circa 0,415, allineata/leggermente
        // avanzata rispetto al viso, senza sporgere come scatola staccata.
        // Occhi avanzano della stessa misura; muso/becco/guance/dettagli
        // slot mask erano già a z 0,42-0,50 e restano aderenti.
        facePlate.position.z = originalFacePlateZ +
          (isOriginal ? 0 : CHARACTER_MASK_FORWARD);
        rig.eyes.forEach(function (eye, index) {
          eye.position.z = originalEyeZ[index] +
            (isOriginal ? 0 : CHARACTER_MASK_FORWARD);
        });
      }
      var maskSetting = rig.head.getObjectByName('MaskSetting');
      if (maskSetting) maskSetting.visible = isOriginal;
      originalAccessories.forEach(function (entry) {
        // Cuoricino petto: conserva la scelta originale anche nei personaggi;
        // nessun outfit sul torso, quindi pancia pulita e simbolo/cuore liberi.
        entry[0].visible = (isOriginal || entry[0] === heartGroup) ? entry[1] : false;
      });
    }

${system}

    var characterManager = RobottinoCharacterSystem.createCharacterManager({
      THREE: THREE,
      rig: rig,
      srgbColor: srgbColor,
      originalPalette: originalPalette,
      applyPalette: applyCharacterPalette
    });

    var status = document.createElement('div');
    status.id = 'characterStatus';
    status.setAttribute('aria-live', 'polite');
    document.body.appendChild(status);
    var panel = document.createElement('nav');
    panel.id = 'characterPrototype';
    panel.setAttribute('aria-label', 'Prototipo personaggi 3D');
    document.body.appendChild(panel);

    function makeRow(label) {
      var row = document.createElement('div');
      row.className = 'row';
      row.setAttribute('aria-label', label);
      panel.appendChild(row);
      return row;
    }
    function makeButton(row, text, dataset, value) {
      var button = document.createElement('button');
      button.type = 'button';
      button.textContent = text;
      button.dataset[dataset] = value;
      row.appendChild(button);
      return button;
    }
    function markOn(selector, value) {
      document.querySelectorAll(selector).forEach(function (button) {
        var key = selector.indexOf('character') >= 0 ? 'character'
          : selector.indexOf('motion') >= 0 ? 'prototypeMotion' : 'prototypeExpression';
        button.classList.toggle('on', button.dataset[key] === value);
      });
    }

    var characterRow = makeRow('Personaggi');
    RobottinoCharacterSystem.CHARACTER_DEFINITIONS.forEach(function (definition) {
      var button = makeButton(characterRow, definition.label, 'character', definition.id);
      button.addEventListener('click', function () { setPrototypeCharacter(definition.id); });
    });

    var reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    var motionRow = makeRow('Movimenti');
    // Tutti gli 11 movimenti reali del rig/scheda, stesso ordine della
    // scheda animazioni: i pulsanti nascosti [data-motion] esistono già,
    // qui li esponiamo nel pannello prototipo per tutti i 10 personaggi.
    [['idle','Fermo'],['wave','Saluta'],['walking','Cammina'],['dance','Balla'],
     ['jump','Salta'],['yes','Sì'],['no','No'],['bow','Inchino'],
     ['sitting','Seduto'],['bravo','Bravo'],['hug','Abbraccio']].forEach(function (entry) {
      var button = makeButton(motionRow, entry[1], 'prototypeMotion', entry[0]);
      if (reducedMotion && entry[0] !== 'idle') button.disabled = true;
      button.addEventListener('click', function () {
        var target = document.querySelector('[data-motion="' + entry[0] + '"]');
        if (target) target.click();
        markOn('[data-prototype-motion]', entry[0]);
        document.body.dataset.prototypeMotion = entry[0];
        var definition = RobottinoCharacterSystem.CHARACTER_DEFINITIONS.find(function (item) {
          return item.id === document.body.dataset.character;
        });
        if (definition) applyPrototypeFraming(definition);
      });
    });

    var expressionRow = makeRow('Espressioni');
    [['felice','Felice'],['calmo','Calmo'],['sorpreso','Sorpreso'],
     ['triste','Triste'],['ascolta','Ascolta'],['parla','Parla']].forEach(function (entry) {
      var button = makeButton(expressionRow, entry[1], 'prototypeExpression', entry[0]);
      button.addEventListener('click', function () {
        rig.setExpression(entry[0]);
        markOn('[data-prototype-expression]', entry[0]);
        document.body.dataset.prototypeExpression = entry[0];
      });
    });

    function applyPrototypeFraming(definition) {
      var framing = definition.framing || { portraitScale: 0.84, landscapeScale: 0.84, originY: 56 };
      var landscape = window.innerWidth >= window.innerHeight;
      var landscapeSmall = landscape && window.innerHeight <= 540;
      // Landscape mobile: FOV per personaggio calcolato sulle altezze
      // reali (orecchie incluse). Con 11 movimenti il pannello compatto
      // cresce da ~80 a ~102px: compensazione scala -0,16 e
      // FOV +2 così corona/corno/cresta/orecchie e piedi restano interi
      // sopra il pannello senza rimpicciolire troppo. Portrait/desktop
      // invariati.
      var scale = landscapeSmall
        ? Math.max(0.86, (framing.landscapeSmallScale || 1) - 0.16)
        : landscape ? framing.landscapeScale : framing.portraitScale;
      // Movimenti ampi: piccola riduzione temporanea con transizione CSS,
      // così Salta (braccia in alto/fase aerea), Balla, Saluta e Abbraccio
      // restano interi in portrait senza rimpicciolire gli altri movimenti.
      if (motion === 'sitting') scale *= 0.88;
      else if (motion === 'bow') scale *= 0.96;
      if (!landscape) {
        if (motion === 'jump') scale *= document.body.dataset.character === 'coniglietto' ? 0.80 : 0.85;
        else if (motion === 'dance') scale *= 0.88;
        else if (motion === 'wave') scale *= 0.97;
        else if (motion === 'hug') scale *= 0.96;
      } else if (landscapeSmall && motion === 'jump') {
        scale *= 0.94;
      }
      // Area personaggio sempre sopra il pannello prototipo, anche
      // desktop/landscape: inline per vincere su inset della scheda.
      var appBottom = landscapeSmall ? '106px' : '208px';
      if (host.style.bottom !== appBottom) {
        host.style.top = '0px';
        host.style.bottom = appBottom;
        window.dispatchEvent(new Event('resize'));
      }
      camera.fov = landscapeSmall
        ? (framing.landscapeSmallFov || framing.cameraFovLandscape || 30) + 2
        : landscape ? (framing.cameraFovLandscape || 30) : 30;
      camera.updateProjectionMatrix();
      scale = Math.round(scale * 1000) / 1000;
      renderer.domElement.style.transform = 'scale(' + scale + ')';
      var originY = landscapeSmall ? (framing.landscapeSmallOriginY || framing.originY) : framing.originY;
      if (!landscape && motion === 'jump') originY = Math.max(originY, 62);
      else if (!landscape && motion === 'dance') originY = Math.max(originY, 58);
      renderer.domElement.style.transformOrigin = '50% ' + originY + '%';
      document.body.dataset.framingScale = String(scale);
      document.body.dataset.framingOriginY = String(originY);
      document.body.dataset.cameraFov = String(camera.fov);
    }
    window.addEventListener('resize', function () {
      var definition = RobottinoCharacterSystem.CHARACTER_DEFINITIONS.find(function (item) {
        return item.id === document.body.dataset.character;
      });
      if (definition) applyPrototypeFraming(definition);
    });

    function setPrototypeCharacter(id) {
      var result = characterManager.setCharacter(id);
      if (!result.ok) return result;
      var definition = RobottinoCharacterSystem.CHARACTER_DEFINITIONS.find(function (item) {
        return item.id === id;
      });
      status.innerHTML = '';
      status.appendChild(document.createTextNode(definition.label));
      var small = document.createElement('small');
      small.textContent = definition.description + (reducedMotion ? ' · movimenti ridotti attivi' : '');
      status.appendChild(small);
      markOn('[data-character]', id);
      document.body.dataset.character = id;
      applyPrototypeFraming(definition);
      return result;
    }

    /* Follow-through secondario leggero (19 dic): solo rotazioni piccolissime
       degli slot ears/tail già agganciati a testa/torso, nessuna geometria
       nuova. Attivo in Cammina/Balla/Salta con inviluppo smorzato, così
       code/orecchie/criniera seguono con ritardo senza scatti né oggetti
       sulla pancia. Ampiezze ridotte per corona/corno/cresta/criniera.
       Con prefers-reduced-motion resta a zero. */
    var secondaryAmplitude = 0;
    var secondaryState = { motion: 'idle', amplitude: 0, earsZ: 0, tailZ: 0 };
    var secondaryEarAmp = { gattino: 0.032, orsetto: 0.028, coniglietto: 0.034,
      principessa: 0.012, unicorno: 0.015, dinosauro: 0.015, leoncino: 0.018,
      cagnolino: 0.034, pulcino: 0.016 };
    var secondaryTailAmp = { gattino: 0.055, orsetto: 0.035, coniglietto: 0.035,
      unicorno: 0.055, dinosauro: 0.045, leoncino: 0.055, cagnolino: 0.055,
      pulcino: 0.035 };
    function characterSlotGroup(parent, slot) {
      return parent.children.find(function (child) {
        return child.userData && child.userData.characterSlot === slot;
      }) || null;
    }
    var secondaryLast = performance.now();
    function updateSecondaryMotion(now) {
      requestAnimationFrame(updateSecondaryMotion);
      var dt = Math.min(0.05, Math.max(0, (now - secondaryLast) / 1000));
      secondaryLast = now;
      var active = !reducedMotion &&
        (motion === 'walking' || motion === 'dance' || motion === 'jump');
      var target = active ? 1 : 0;
      secondaryAmplitude += (target - secondaryAmplitude) * Math.min(1, dt * 10);
      if (Math.abs(target - secondaryAmplitude) < 0.001) secondaryAmplitude = target;
      var sway = 0, bounce = 0;
      if (motion === 'walking') {
        sway = Math.sin(elapsed * 5.6 - 0.75);
        bounce = Math.sin(elapsed * 11.2 - 0.75);
      } else if (motion === 'dance') {
        sway = Math.sin(elapsed * 7.0 - 0.85);
        bounce = Math.sin(elapsed * 14.0 - 0.85);
      } else if (motion === 'jump') {
        var jumpPhase = (elapsed - motionStarted) % 1.6;
        var jumpEnv = jumpPhase >= 0.38 && jumpPhase <= 1.25
          ? Math.sin(Math.PI * (jumpPhase - 0.38) / 0.87) : 0;
        sway = Math.sin((jumpPhase - 0.38) * 7.0) * jumpEnv;
        bounce = jumpEnv;
      }
      var id = document.body.dataset.character || 'robottino';
      var ears = characterSlotGroup(rig.head, 'ears');
      var tail = characterSlotGroup(rig.torso, 'tail');
      var earAmp = (secondaryEarAmp[id] || 0) * secondaryAmplitude;
      var tailAmp = (secondaryTailAmp[id] || 0) * secondaryAmplitude;
      if (ears) {
        ears.rotation.z = sway * earAmp;
        ears.rotation.x = bounce * earAmp * 0.45;
      }
      if (tail) {
        tail.rotation.z = -sway * tailAmp;
        tail.rotation.x = bounce * tailAmp * 0.5;
      }
      secondaryState = {
        motion: motion,
        amplitude: secondaryAmplitude,
        earsZ: ears ? ears.rotation.z : 0,
        earsX: ears ? ears.rotation.x : 0,
        tailZ: tail ? tail.rotation.z : 0,
        tailX: tail ? tail.rotation.x : 0
      };
    }
    requestAnimationFrame(updateSecondaryMotion);

    window.__robottinoCharacters = {
      manager: characterManager,
      definitions: RobottinoCharacterSystem.CHARACTER_DEFINITIONS,
      setCharacter: setPrototypeCharacter,
      stats: function () { return characterManager.stats(); },
      chestSafeZone: RobottinoCharacterSystem.CHEST_SAFE_ZONE,
      heartVisible: function () { return heartGroup.visible; },
      maskSettingVisible: function () {
        var setting = rig.head.getObjectByName('MaskSetting');
        return setting ? setting.visible : null;
      },
      torsoCharacterSlots: function () {
        return rig.torso.children
          .filter(function (child) { return child.userData && child.userData.characterSlot; })
          .map(function (child) { return child.userData.characterSlot; });
      },
      readOnlyStorage: true,
      paletteState: function () {
        function meshColor(name) {
          var mesh = rig.root.getObjectByName(name);
          return mesh && mesh.material && mesh.material.color
            ? '#' + mesh.material.color.getHexString() : null;
        }
        var plate = rig.head.getObjectByName('FacePlate');
        var headShell = rig.head.getObjectByName('HeadShell');
        function frontZ(mesh) {
          if (!mesh || !mesh.geometry) return null;
          if (!mesh.geometry.boundingBox) mesh.geometry.computeBoundingBox();
          return mesh.position.z + mesh.geometry.boundingBox.max.z * mesh.scale.z;
        }
        return {
          torso: meshColor('TorsoShell'),
          head: meshColor('HeadShell'),
          arm: meshColor('UpperArm'),
          hand: meshColor('FingerPad'),
          leg: meshColor('ShortLeg'),
          foot: meshColor('RoundedFoot'),
          mask: meshColor('FacePlate'),
          facePlateZ: plate ? plate.position.z : null,
          facePlateFrontZ: frontZ(plate),
          headFrontZ: frontZ(headShell),
          eyeZ: rig.eyes.map(function (eye) { return eye.position.z; }),
          originalFacePlateZ: originalFacePlateZ,
          originalEyeZ: originalEyeZ.slice(),
          maskForward: CHARACTER_MASK_FORWARD
        };
      },
      facePlateScale: function () {
        var plate = rig.head.getObjectByName('FacePlate');
        return plate ? { x: plate.scale.x, y: plate.scale.y } : null;
      },
      motions: ['idle', 'wave', 'walking', 'dance', 'jump', 'yes', 'no',
        'bow', 'sitting', 'bravo', 'hug'],
      currentMotion: function () { return motion; },
      secondaryMotion: function () { return Object.assign({}, secondaryState); },
      // Diagnostica collaudo: ingombro reale personaggio proiettato a
      // schermo (canvas con transform CSS incluso) + altezza mondo rispetto
      // al pavimento della scheda (y=-1,22). Serve a verificare personaggio
      // intero sopra il pannello e piedi/code senza affondare evidenti.
      bounds: function () {
        // Ingombro per singola mesh visibile (non Box3 globale: i suoi
        // angoli profondi proiettati sovrastimano larghezza/altezza).
        var rect = renderer.domElement.getBoundingClientRect();
        var panelRect = panel.getBoundingClientRect();
        var minX = Infinity, minY = Infinity, maxX = -Infinity, maxY = -Infinity;
        var worldMinY = Infinity, worldMaxY = -Infinity;
        rig.root.updateMatrixWorld(true);
        rig.root.traverse(function (mesh) {
          if (!mesh.isMesh || !mesh.geometry) return;
          var node = mesh, visible = true;
          while (node) { if (!node.visible) { visible = false; break; } node = node.parent; }
          if (!visible) return;
          var position = mesh.geometry.attributes && mesh.geometry.attributes.position;
          if (!position) return;
          var step = Math.max(1, Math.ceil(position.count / 700));
          for (var i = 0; i < position.count; i += step) {
            var world = new THREE.Vector3(
              position.getX(i), position.getY(i), position.getZ(i)
            ).applyMatrix4(mesh.matrixWorld);
            worldMinY = Math.min(worldMinY, world.y);
            worldMaxY = Math.max(worldMaxY, world.y);
            var point = world.clone().project(camera);
            var sx = rect.left + (point.x + 1) / 2 * rect.width;
            var sy = rect.top + (1 - point.y) / 2 * rect.height;
            minX = Math.min(minX, sx); maxX = Math.max(maxX, sx);
            minY = Math.min(minY, sy); maxY = Math.max(maxY, sy);
          }
        });
        return {
          left: minX, top: minY, right: maxX, bottom: maxY,
          width: maxX - minX, height: maxY - minY,
          panelTop: panelRect.top, panelHeight: panelRect.height,
          viewportWidth: window.innerWidth, viewportHeight: window.innerHeight,
          worldMinY: worldMinY, worldMaxY: worldMaxY, floorY: -1.22,
          rootY: rig.root.position.y
        };
      },
      motionPhase: function () { return elapsed - motionStarted; },
      // Solo collaudo headless (SwiftShader lento, dt cappato nella scheda):
      // porta la fase del movimento corrente al valore richiesto usando la
      // stessa computePose del rig, senza cambiare personaggio o storage.
      seekMotionPhase: function (seconds) {
        var delta = seconds - (elapsed - motionStarted);
        elapsed += delta;
        motionStarted = elapsed - seconds;
        blendStarted = elapsed - 10;
        pose = computePose(motion, seconds);
        poseVelocity = zeroPose();
        return elapsed - motionStarted;
      }
    };
    setPrototypeCharacter('robottino');
    markOn('[data-prototype-motion]', 'idle');
    markOn('[data-prototype-expression]', custom.expression || 'felice');
    document.body.dataset.prototypeMotion = 'idle';
    document.body.dataset.prototypeExpression = custom.expression || 'felice';
    window.dispatchEvent(new CustomEvent('robottino-characters-ready'));
`;

let generated = readOnlySheet
  .replace(marker, marker + '\n' + bootstrap)
  .replace(
    '<title>Robottino Adult — scheda animazioni v4 — gambe personalizzabili</title>',
    '<title>Robottino Adult — Prototipo personaggi 3D</title>'
  );
// Prima dello script principale: catalogo Stanze e motore del personaggio.
generated = generated.replace(
  sceneScriptMarker,
  `<script>\n${catalogoJs}</script>\n<script>\n${motore}</script>\n${sceneScriptMarker}`
);

if (!generated.includes('RobottinoCharacterSystem.createCharacterManager')) {
  throw new Error('Iniezione character system non riuscita');
}
if (/<script[^>]+src=/i.test(generated) || /<link[^>]+href=["']https?:/i.test(generated)) {
  throw new Error('Il prototipo contiene risorse esterne');
}

await mkdir(path.dirname(outPath), { recursive: true });
await writeFile(outPath, generated);
await writeFile(appSheetPath, generated);
console.log(`Prototipo personaggi generato: ${path.relative(root, outPath)} (${Buffer.byteLength(generated)} byte) · catalogo ${catalogo.catalogo.stanze.length} stanze/${catalogo.catalogo.oggetti.length} oggetti`);
