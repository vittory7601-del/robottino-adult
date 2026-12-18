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

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const sheetPath = path.join(root, 'app/src/avatar/scheda-animazioni-v4.html');
const systemPath = path.join(root, 'app/src/avatar/character-system.js');
const outPath = path.join(root, 'app/public/prototipi/personaggi-3d.html');

const [sheet, system] = await Promise.all([
  readFile(sheetPath, 'utf8'),
  readFile(systemPath, 'utf8')
]);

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
      '#app{bottom:200px!important}',
      '#app canvas{transform:scale(.84);transform-origin:50% 56%;transition:none}',
      // Coniglietto: bounds includono orecchie lunghe. Portrait appena più
      // piccolo; landscape/desktop scala 0.70 con origine bassa (64%) così
      // punte orecchie entrano nel viewport senza sollevare troppo i piedi.
      'body[data-character="coniglietto"] #app canvas{transform:scale(.80);transform-origin:50% 60%}',
      '@media (min-aspect-ratio:1/1){body[data-character="coniglietto"] #app canvas{transform:scale(.84);transform-origin:50% 56%}}',
      'body.panel-open #app{bottom:200px!important}',
      '#characterPrototype{position:fixed;left:0;right:0;bottom:0;z-index:20;padding:8px 10px calc(8px + env(safe-area-inset-bottom));background:rgba(7,18,36,.78);backdrop-filter:blur(10px);border-top:1px solid rgba(148,197,255,.28);color:#eef6ff}',
      '#characterPrototype .row{display:flex;gap:6px;overflow-x:auto;scrollbar-width:none;padding:3px 0}',
      '#characterPrototype .row:first-child{display:grid;grid-template-columns:repeat(5,minmax(0,1fr));overflow:visible}',
      '#characterPrototype .row:first-child button{min-width:0;padding:8px 4px;font-size:12.5px;white-space:nowrap}',
      '#characterPrototype .row::-webkit-scrollbar{display:none}',
      '#characterPrototype button{flex:1 0 auto;min-height:38px;padding:8px 11px;background:rgba(255,255,255,.10);border:1px solid rgba(255,255,255,.16)}',
      '#characterPrototype button.on{background:#7dd3fc;color:#082f49;font-weight:800}',
      '#characterPrototype button:disabled{opacity:.42}',
      '#characterStatus{position:fixed;top:calc(10px + env(safe-area-inset-top));left:12px;right:12px;z-index:20;text-align:center;font-weight:800;text-shadow:0 2px 8px rgba(0,0,0,.55);pointer-events:none}',
      '#characterStatus small{display:block;margin-top:3px;font-size:12px;font-weight:600;opacity:.9}',
      '@media (max-width:520px){#app{bottom:200px!important}#characterPrototype button{font-size:12.5px;padding:8px 6px}#characterPrototype .row:first-child button{font-size:11.5px;padding:8px 2px}}',
      // Landscape mobile (es. 844x390): pannello compatto su due righe
      // (personaggi+movimenti, poi espressioni), personaggio grande e
      // intero sopra, stato a sinistra senza coprire orecchie/testa.
      '@media (orientation:landscape) and (max-height:540px){#app{bottom:80px!important}body.panel-open #app{bottom:80px!important}#characterPrototype{display:flex;flex-wrap:wrap;gap:4px;padding:5px 8px calc(5px + env(safe-area-inset-bottom))}#characterPrototype .row{flex:1 1 auto;padding:0;gap:4px}#characterPrototype .row:nth-child(1){flex-basis:100%;display:grid;grid-template-columns:repeat(10,minmax(0,1fr));gap:4px}#characterPrototype .row:nth-child(2){flex-basis:53%}#characterPrototype .row:nth-child(3){flex-basis:45%}#characterPrototype button{min-height:30px;padding:4px 3px;font-size:11px;min-width:0;white-space:nowrap}#characterStatus{left:12px;right:auto;max-width:34%;text-align:left;font-size:14px}#characterStatus small{display:none}}',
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
    [['idle','Fermo'],['wave','Saluta'],['dance','Balla'],['jump','Salta'],
     ['yes','Sì'],['no','No'],['hug','Abbraccio']].forEach(function (entry) {
      var button = makeButton(motionRow, entry[1], 'prototypeMotion', entry[0]);
      if (reducedMotion && entry[0] !== 'idle') button.disabled = true;
      button.addEventListener('click', function () {
        var target = document.querySelector('[data-motion="' + entry[0] + '"]');
        if (target) target.click();
        markOn('[data-prototype-motion]', entry[0]);
        document.body.dataset.prototypeMotion = entry[0];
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
      // Landscape mobile: scala canvas 1,06 con origine 63% e FOV
      // per personaggio calcolato sulle altezze reali (orecchie incluse):
      // personaggio grande/intero sopra il pannello compatto da ~80px.
      // Portrait e desktop restano come prima.
      var scale = landscapeSmall
        ? (framing.landscapeSmallScale || 1)
        : landscape ? framing.landscapeScale : framing.portraitScale;
      camera.fov = landscapeSmall
        ? (framing.landscapeSmallFov || framing.cameraFovLandscape || 30)
        : landscape ? (framing.cameraFovLandscape || 30) : 30;
      camera.updateProjectionMatrix();
      renderer.domElement.style.transform = 'scale(' + scale + ')';
      renderer.domElement.style.transformOrigin = '50% ' +
        (landscapeSmall ? (framing.landscapeSmallOriginY || framing.originY) : framing.originY) + '%';
      document.body.dataset.framingScale = String(scale);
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
      facePlateScale: function () {
        var plate = rig.head.getObjectByName('FacePlate');
        return plate ? { x: plate.scale.x, y: plate.scale.y } : null;
      }
    };
    setPrototypeCharacter('robottino');
    markOn('[data-prototype-motion]', 'idle');
    markOn('[data-prototype-expression]', custom.expression || 'felice');
    document.body.dataset.prototypeMotion = 'idle';
    document.body.dataset.prototypeExpression = custom.expression || 'felice';
    window.dispatchEvent(new CustomEvent('robottino-characters-ready'));
`;

const generated = readOnlySheet
  .replace(marker, marker + '\n' + bootstrap)
  .replace(
    '<title>Robottino Adult — scheda animazioni v4 — gambe personalizzabili</title>',
    '<title>Robottino Adult — Prototipo personaggi 3D</title>'
  );

if (!generated.includes('RobottinoCharacterSystem.createCharacterManager')) {
  throw new Error('Iniezione character system non riuscita');
}
if (/<script[^>]+src=/i.test(generated) || /<link[^>]+href=["']https?:/i.test(generated)) {
  throw new Error('Il prototipo contiene risorse esterne');
}

await mkdir(path.dirname(outPath), { recursive: true });
await writeFile(outPath, generated);
console.log(`Prototipo personaggi generato: ${path.relative(root, outPath)} (${Buffer.byteLength(generated)} byte)`);
