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
      '#app{bottom:148px!important}',
      '#app canvas{transform:scale(.84);transform-origin:50% 56%;transition:none}',
      // Coniglietto: bounds includono orecchie lunghe. Portrait appena più
      // piccolo; landscape/desktop scala 0.70 con origine bassa (64%) così
      // punte orecchie entrano nel viewport senza sollevare troppo i piedi.
      'body[data-character="coniglietto"] #app canvas{transform:scale(.80);transform-origin:50% 60%}',
      '@media (min-aspect-ratio:1/1){body[data-character="coniglietto"] #app canvas{transform:scale(.84);transform-origin:50% 56%}}',
      '@media (orientation:landscape) and (max-height:540px){body[data-character="coniglietto"] #app canvas{transform:scale(.80);transform-origin:50% 56%}}',
      'body.panel-open #app{bottom:148px!important}',
      '#characterPrototype{position:fixed;left:0;right:0;bottom:0;z-index:20;padding:8px 10px calc(8px + env(safe-area-inset-bottom));background:rgba(7,18,36,.78);backdrop-filter:blur(10px);border-top:1px solid rgba(148,197,255,.28);color:#eef6ff}',
      '#characterPrototype .row{display:flex;gap:6px;overflow-x:auto;scrollbar-width:none;padding:3px 0}',
      '#characterPrototype .row::-webkit-scrollbar{display:none}',
      '#characterPrototype button{flex:1 0 auto;min-height:38px;padding:8px 11px;background:rgba(255,255,255,.10);border:1px solid rgba(255,255,255,.16)}',
      '#characterPrototype button.on{background:#7dd3fc;color:#082f49;font-weight:800}',
      '#characterPrototype button:disabled{opacity:.42}',
      '#characterStatus{position:fixed;top:calc(10px + env(safe-area-inset-top));left:12px;right:12px;z-index:20;text-align:center;font-weight:800;text-shadow:0 2px 8px rgba(0,0,0,.55);pointer-events:none}',
      '#characterStatus small{display:block;margin-top:3px;font-size:12px;font-weight:600;opacity:.9}',
      '@media (max-width:520px){#app{bottom:154px!important}#characterPrototype button{font-size:13px;padding:8px 9px}}',
      '@media (orientation:landscape) and (max-height:540px){#app{bottom:112px!important}#characterPrototype{padding-top:4px}#characterPrototype button{min-height:32px;padding:5px 9px}#characterStatus{font-size:14px}}',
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
      originalAccessories.forEach(function (entry) {
        // Cuoricino petto: conserva la scelta originale anche nei personaggi;
        // outfit spostati sui fianchi lo lasciano libero insieme al simbolo.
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
      var scale = landscape ? framing.landscapeScale : framing.portraitScale;
      if (landscape && window.innerHeight <= 540 && definition.id === 'coniglietto') scale = 0.80;
      // Bounds camera reali: in landscape la scheda avvicina la camera
      // (z 5,2) e le orecchie lunghe uscivano dal frustum prima del CSS.
      // FOV più largo solo per Coniglietto include punte e piedi nel canvas.
      camera.fov = landscape
        ? (window.innerHeight <= 540 && definition.id === 'coniglietto'
          ? 40 : (framing.cameraFovLandscape || 30))
        : 30;
      camera.updateProjectionMatrix();
      renderer.domElement.style.transform = 'scale(' + scale + ')';
      renderer.domElement.style.transformOrigin = '50% ' + framing.originY + '%';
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
      heartVisible: function () { return heartGroup.visible; }
    };
    setPrototypeCharacter('robottino');
    markOn('[data-prototype-motion]', 'idle');
    markOn('[data-prototype-expression]', custom.expression || 'felice');
    document.body.dataset.prototypeMotion = 'idle';
    document.body.dataset.prototypeExpression = custom.expression || 'felice';
    window.dispatchEvent(new CustomEvent('robottino-characters-ready'));
`;

const generated = sheet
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
