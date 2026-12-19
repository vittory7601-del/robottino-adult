/*
 * Robottino Adult — sistema modulare personaggi 3D (prototipo isolato).
 *
 * Questo file non importa Three.js e non tocca le schede esistenti: riceve
 * THREE + rig già costruito dalla scheda e aggancia gruppi Three.js reali ai
 * gruppi del rig (testa, torso, gomiti). Niente overlay 2D: orecchie,
 * maschera, coda e cuscinetto mano sono figli dei gruppi animati, quindi
 * seguono saluta/balla/salta/sì/no/abbraccio.
 *
 * Slot unici: mask, ears, tail, outfit, accessory. Ogni cambio rimuove e
 * dispone prima tutti gli slot precedenti, così non si accumulano duplicati.
 */
(function (global) {
  'use strict';

  var CHARACTER_SLOTS = ['mask', 'ears', 'tail', 'outfit', 'accessory'];
  var ATTACH_POINTS = {
    mask: 'head',
    ears: 'head',
    tail: 'torso',
    outfit: 'torso',
    accessory: 'rightElbow'
  };

  // Zona petto/pancia da lasciare completamente pulita in coordinate
  // locali torso: simbolo >- (x -0,165..0,185, y -0,49..-0,23) e
  // cuoricino esistente (centro x 0,27 y -0,28). Richiesta Betty
  // 18 dic 20:45: nessun outfit/accessorio sul torso degli animaletti,
  // quindi slot outfit = 'none' per tutti i personaggi non originali.
  var CHEST_SAFE_ZONE = { minX: -0.20, maxX: 0.46, minY: -0.54, maxY: -0.10 };

  var CHARACTER_DEFINITIONS = [
    {
      id: 'robottino',
      label: 'Robottino',
      description: 'Originale invariato, senza elementi aggiunti.',
      palette: null,
      framing: { portraitScale: 0.84, landscapeScale: 0.84, originY: 56, cameraFovLandscape: 30, landscapeSmallScale: 1.06, landscapeSmallOriginY: 63, landscapeSmallFov: 32 },
      maskShape: { x: 1, y: 1 },
      slots: { mask: 'none', ears: 'none', tail: 'none', outfit: 'none', accessory: 'none' }
    },
    {
      id: 'gattino',
      label: 'Gattino',
      description: 'Maschera albicocca/corallo senza bordo, orecchie triangolari, strisce, baffi luminosi e coda curva; corpo stesso colore della maschera, maschera in avanti al livello del viso; pancia pulita.',
      palette: { body: '#b85c38', mask: '#b85c38', border: '#b85c38', eyes: '#7df9ff' },
      framing: { portraitScale: 0.84, landscapeScale: 0.84, originY: 56, cameraFovLandscape: 30, landscapeSmallScale: 1.06, landscapeSmallOriginY: 63, landscapeSmallFov: 36 },
      maskShape: { x: 1.08, y: 1.02 },
      colors: {
        fur: '#e9a45b', furDark: '#c46a2d', inner: '#fff0d6', cream: '#fff0d6',
        accent: '#17879a', accentDark: '#f08a68', gold: '#e8b84b', line: '#a5f3fc', stripe: '#5f2c17'
      },
      slots: { mask: 'cat-mask', ears: 'cat-ears', tail: 'cat-tail', outfit: 'none', accessory: 'cat-paw-pad' }
    },
    {
      id: 'orsetto',
      label: 'Orsetto',
      description: 'Maschera miele/marrone senza bordo, orecchie tonde, muso crema, sopracciglia miele e coda corta; corpo stesso colore della maschera, maschera in avanti al livello del viso; pancia pulita.',
      palette: { body: '#6f421f', mask: '#6f421f', border: '#6f421f', eyes: '#7df9ff' },
      framing: { portraitScale: 0.84, landscapeScale: 0.84, originY: 56, cameraFovLandscape: 30, landscapeSmallScale: 1.06, landscapeSmallOriginY: 63, landscapeSmallFov: 35 },
      maskShape: { x: 1.05, y: 1.08 },
      colors: {
        fur: '#c98a45', furDark: '#8a5a33', inner: '#fff0d6', cream: '#fff0d6',
        accent: '#9dba96', accentDark: '#c98a45', gold: '#e8b84b', line: '#3f2412', cheek: '#e9a45b'
      },
      slots: { mask: 'bear-mask', ears: 'bear-ears', tail: 'bear-tail', outfit: 'none', accessory: 'bear-paw-pad' }
    },
    {
      id: 'coniglietto',
      label: 'Coniglietto',
      description: 'Maschera lavanda/rosa senza bordo, orecchie lunghe con punta piegata, ciuffo lavanda e ponpon; corpo stesso colore della maschera, maschera in avanti al livello del viso; pancia pulita.',
      palette: { body: '#6d5aa8', mask: '#6d5aa8', border: '#6d5aa8', eyes: '#7df9ff' },
      framing: { portraitScale: 0.80, landscapeScale: 0.84, originY: 56, cameraFovLandscape: 38, landscapeSmallScale: 1.06, landscapeSmallOriginY: 63, landscapeSmallFov: 39 },
      maskShape: { x: 1.04, y: 1.12 },
      colors: {
        fur: '#b9a7e6', furDark: '#9d8bd0', inner: '#f4a9c0', cream: '#ffffff',
        accent: '#b9a7e6', accentDark: '#a8ddd0', gold: '#e8b84b', line: '#ffd6e7'
      },
      slots: { mask: 'rabbit-mask', ears: 'rabbit-ears', tail: 'rabbit-tail', outfit: 'none', accessory: 'rabbit-paw-pad' }
    }    ,
    {
      id: 'principessa',
      label: 'Principessa',
      description: 'Volto rosa/porpora senza bordo, corona oro aderente, capelli morbidi ai lati e guance rosa; corpo stesso colore della maschera, maschera in avanti al livello del viso; pancia pulita.',
      palette: { body: '#9b4d86', mask: '#9b4d86', border: '#9b4d86', eyes: '#7df9ff' },
      framing: { portraitScale: 0.82, landscapeScale: 0.84, originY: 56, cameraFovLandscape: 32, landscapeSmallScale: 1.06, landscapeSmallOriginY: 63, landscapeSmallFov: 35 },
      maskShape: { x: 1.02, y: 1.10 },
      colors: {
        fur: '#7a4326', furDark: '#5d3018', inner: '#f4a9c0', cream: '#fff0f6',
        accent: '#e8b84b', accentDark: '#c98f1f', gold: '#e8b84b', line: '#ffd6e7', cheek: '#f49ac1'
      },
      slots: { mask: 'princess-mask', ears: 'princess-crown-hair', tail: 'none', outfit: 'none', accessory: 'princess-star-pad' }
    },
    {
      id: 'unicorno',
      label: 'Unicorno',
      description: 'Volto lavanda senza bordo, corno oro spiralato, criniera arcobaleno integrata e coda arcobaleno; corpo stesso colore della maschera, maschera in avanti al livello del viso; pancia pulita.',
      palette: { body: '#7c5cbf', mask: '#7c5cbf', border: '#7c5cbf', eyes: '#7df9ff' },
      framing: { portraitScale: 0.80, landscapeScale: 0.84, originY: 56, cameraFovLandscape: 36, landscapeSmallScale: 1.06, landscapeSmallOriginY: 63, landscapeSmallFov: 38 },
      maskShape: { x: 1.00, y: 1.12 },
      colors: {
        fur: '#f4a9c0', furDark: '#b9a7e6', inner: '#ffd6e7', cream: '#fff7fb',
        accent: '#7dd3fc', accentDark: '#f9a8d4', gold: '#e8b84b', line: '#ffe4f1', cheek: '#f9a8d4'
      },
      slots: { mask: 'unicorn-mask', ears: 'unicorn-horn-mane', tail: 'unicorn-tail', outfit: 'none', accessory: 'unicorn-paw-pad' }
    },
    {
      id: 'dinosauro',
      label: 'Dinosauro',
      description: 'Volto verde senza bordo, placche morbide su testa e coda, musetto chiaro e narici; corpo stesso colore della maschera, maschera in avanti al livello del viso; pancia pulita.',
      palette: { body: '#3e7d4e', mask: '#3e7d4e', border: '#3e7d4e', eyes: '#7df9ff' },
      framing: { portraitScale: 0.84, landscapeScale: 0.84, originY: 56, cameraFovLandscape: 31, landscapeSmallScale: 1.06, landscapeSmallOriginY: 63, landscapeSmallFov: 34 },
      maskShape: { x: 1.10, y: 1.00 },
      colors: {
        fur: '#58a05c', furDark: '#2f6b3a', inner: '#f7e7a1', cream: '#f3f8d8',
        accent: '#a7d97c', accentDark: '#f2c230', gold: '#e8b84b', line: '#173d24', cheek: '#8fce7a'
      },
      slots: { mask: 'dino-mask', ears: 'dino-crest', tail: 'dino-tail', outfit: 'none', accessory: 'dino-paw-pad' }
    },
    {
      id: 'leoncino',
      label: 'Leoncino',
      description: 'Volto miele/arancio senza bordo, criniera folta aderente intorno alla testa, muso crema e coda con ciuffo; corpo stesso colore della maschera, maschera in avanti al livello del viso; pancia pulita.',
      palette: { body: '#c47a1e', mask: '#c47a1e', border: '#c47a1e', eyes: '#7df9ff' },
      framing: { portraitScale: 0.82, landscapeScale: 0.84, originY: 56, cameraFovLandscape: 33, landscapeSmallScale: 1.06, landscapeSmallOriginY: 63, landscapeSmallFov: 36 },
      maskShape: { x: 1.06, y: 1.06 },
      colors: {
        fur: '#d98e32', furDark: '#9a5a1e', inner: '#fff0d6', cream: '#fff0d6',
        accent: '#b96a25', accentDark: '#7c4310', gold: '#e8b84b', line: '#5f3410', cheek: '#e9a45b'
      },
      slots: { mask: 'lion-mask', ears: 'lion-mane', tail: 'lion-tail', outfit: 'none', accessory: 'lion-paw-pad' }
    },
    {
      id: 'cagnolino',
      label: 'Cagnolino',
      description: 'Volto caramello senza bordo, orecchie lunghe cadenti, macchia sull\'occhio, muso crema e coda curva; corpo stesso colore della maschera, maschera in avanti al livello del viso; pancia pulita.',
      palette: { body: '#7a4a2b', mask: '#7a4a2b', border: '#7a4a2b', eyes: '#7df9ff' },
      framing: { portraitScale: 0.84, landscapeScale: 0.84, originY: 56, cameraFovLandscape: 30, landscapeSmallScale: 1.06, landscapeSmallOriginY: 63, landscapeSmallFov: 33 },
      maskShape: { x: 1.08, y: 1.04 },
      colors: {
        fur: '#8a5a33', furDark: '#5d3a1e', inner: '#e8c39a', cream: '#fff0d6',
        accent: '#c98a45', accentDark: '#5d3a1e', gold: '#e8b84b', line: '#2f1c0e', cheek: '#c98a45'
      },
      slots: { mask: 'dog-mask', ears: 'dog-ears', tail: 'dog-tail', outfit: 'none', accessory: 'dog-paw-pad' }
    },
    {
      id: 'pulcino',
      label: 'Pulcino',
      description: 'Volto giallo caldo senza bordo, ciuffo di piume, becco arancio integrato, ali aderenti ai lati e coda di piume; corpo stesso colore della maschera, maschera in avanti al livello del viso; pancia pulita.',
      palette: { body: '#d99a16', mask: '#d99a16', border: '#d99a16', eyes: '#7df9ff' },
      framing: { portraitScale: 0.84, landscapeScale: 0.84, originY: 56, cameraFovLandscape: 31, landscapeSmallScale: 1.06, landscapeSmallOriginY: 63, landscapeSmallFov: 34 },
      maskShape: { x: 1.00, y: 1.08 },
      colors: {
        fur: '#f2c230', furDark: '#e08a1e', inner: '#f49a3c', cream: '#fff6d8',
        accent: '#f08a2e', accentDark: '#c96a12', gold: '#e8b84b', line: '#7a4a08', cheek: '#f49a3c'
      },
      slots: { mask: 'chick-mask', ears: 'chick-tuft', tail: 'chick-tail-wings', outfit: 'none', accessory: 'chick-paw-pad' }
    }
  ];

  function validateCharacterDefinitions(definitions) {
    var errors = [];
    var ids = {};
    if (!Array.isArray(definitions) || !definitions.length) return ['definitions-empty'];
    definitions.forEach(function (definition) {
      if (!definition || !/^[a-z][a-z0-9-]*$/.test(definition.id || '')) {
        errors.push('invalid-id:' + (definition && definition.id));
        return;
      }
      if (ids[definition.id]) errors.push('duplicate-id:' + definition.id);
      ids[definition.id] = true;
      CHARACTER_SLOTS.forEach(function (slot) {
        if (!definition.slots || typeof definition.slots[slot] !== 'string' || !definition.slots[slot]) {
          errors.push('missing-slot:' + definition.id + ':' + slot);
        }
      });
      if (definition.id !== 'robottino') {
        ['body', 'mask', 'border', 'eyes'].forEach(function (key) {
          if (!definition.palette || !/^#[0-9a-f]{6}$/i.test(definition.palette[key] || '')) {
            errors.push('invalid-palette:' + definition.id + ':' + key);
          }
        });
        // Betty 18 dic 20:45: niente bordo maschera in contrasto e
        // niente oggetti su pancia/petto degli animaletti.
        if (definition.palette && definition.palette.border !== definition.palette.mask) {
          errors.push('mask-border-contrast:' + definition.id);
        }
        // Betty 19 dic 01:45: corpo dei personaggi dello stesso colore
        // della maschera (Robottino originale escluso e invariato).
        if (definition.palette && definition.palette.body !== definition.palette.mask) {
          errors.push('body-mask-color-mismatch:' + definition.id);
        }
        if (!definition.slots || definition.slots.outfit !== 'none') {
          errors.push('torso-outfit-not-empty:' + definition.id);
        }
      }
    });
    if (!ids.robottino) errors.push('missing-original');
    return errors;
  }

  function createCharacterManager(options) {
    var THREE = options && options.THREE;
    var rig = options && options.rig;
    var srgbColor = (options && options.srgbColor) || function (value) { return new THREE.Color(value); };
    var applyPalette = (options && options.applyPalette) || function () {};
    var originalPalette = (options && options.originalPalette) || null;
    var definitions = (options && options.definitions) || CHARACTER_DEFINITIONS;
    var errors = validateCharacterDefinitions(definitions);
    if (errors.length) throw new Error('Definizioni personaggi non valide: ' + errors.join(', '));
    if (!THREE || !rig) throw new Error('CharacterManager richiede THREE e rig');

    var attach = {
      head: rig.head,
      torso: rig.torso,
      rightElbow: rig.rightElbow,
      leftElbow: rig.leftElbow
    };
    Object.keys(ATTACH_POINTS).forEach(function (slot) {
      if (!attach[ATTACH_POINTS[slot]]) throw new Error('Attach point mancante: ' + slot);
    });

    var byId = {};
    definitions.forEach(function (definition) { byId[definition.id] = definition; });
    var activeId = 'robottino';
    var activeSlots = {};
    var disposedCount = 0;

    function material(hex, opts) {
      var params = {
        color: srgbColor(hex),
        roughness: 0.92,
        metalness: 0.0
      };
      if (opts) Object.keys(opts).forEach(function (key) { params[key] = opts[key]; });
      return new THREE.MeshStandardMaterial(params);
    }

    function mesh(parent, geometry, mat, name, position, scale, rotation) {
      var item = new THREE.Mesh(geometry, mat);
      item.name = name;
      item.position.set(position[0], position[1], position[2]);
      if (scale) item.scale.set(scale[0], scale[1], scale[2]);
      if (rotation) item.rotation.set(rotation[0], rotation[1], rotation[2]);
      item.castShadow = true;
      item.receiveShadow = true;
      parent.add(item);
      return item;
    }

    function ellipsoid(parent, mat, name, position, scale, rotation) {
      return mesh(parent, new THREE.SphereGeometry(1, 18, 12), mat, name, position, scale, rotation);
    }

    function capsule(parent, mat, name, position, radius, length, rotation, scale) {
      var geometry = THREE.CapsuleGeometry
        ? new THREE.CapsuleGeometry(radius, length, 6, 16)
        : new THREE.SphereGeometry(radius, 20, 14);
      return mesh(parent, geometry, mat, name, position, scale || [1, 1, 1], rotation);
    }

    function tube(parent, mat, name, points, radius) {
      var curve = new THREE.CatmullRomCurve3(points.map(function (point) {
        return new THREE.Vector3(point[0], point[1], point[2]);
      }));
      return mesh(parent, new THREE.TubeGeometry(curve, 36, radius, 10, false), mat, name, [0, 0, 0], [1, 1, 1]);
    }

    function torus(parent, mat, name, position, radius, tubeRadius, rotation, scale) {
      return mesh(
        parent,
        new THREE.TorusGeometry(radius, tubeRadius, 10, 32),
        mat,
        name,
        position,
        scale || [1, 1, 1],
        rotation
      );
    }

    function slotGroup(definition, slot) {
      var group = new THREE.Group();
      group.name = 'CharacterSlot:' + definition.id + ':' + slot;
      group.userData.characterId = definition.id;
      group.userData.characterSlot = slot;
      group.userData.attachPoint = ATTACH_POINTS[slot];
      return group;
    }

    function buildCatMask(definition) {
      var group = slotGroup(definition, 'mask');
      var c = definition.colors;
      var dark = material(c.line, { roughness: 0.65 });
      var cream = material(c.cream);
      var pink = material(c.inner);
      // Strisce sopra la maschera, senza coprire gli occhi (y occhi circa -0.26).
      [-0.24, 0, 0.24].forEach(function (x, index) {
        capsule(group, material(c.stripe || c.furDark), 'CatStripe' + index,
          [x, 0.27 - Math.abs(x) * 0.12, 0.43], 0.026, 0.10,
          [0.15, 0, x * 0.8], [1, 1, 0.55]);
      });
      // Musetto basso e nasino: la maschera Classica resta senza bocca.
      ellipsoid(group, cream, 'CatMuzzle', [0, -0.49, 0.43], [0.24, 0.115, 0.045]);
      ellipsoid(group, pink, 'CatNose', [0, -0.43, 0.49], [0.055, 0.035, 0.025]);
      [-1, 1].forEach(function (side) {
        [-0.035, 0.015, 0.065].forEach(function (dy, index) {
          capsule(group, dark, 'CatWhisker' + side + '-' + index,
            [side * 0.50, -0.48 + dy, 0.47], 0.007, 0.22,
            [0, 0, Math.PI / 2 + side * (dy * 2.2)], [1, 1, 1]);
        });
      });
      return group;
    }

    function buildBearMask(definition) {
      var group = slotGroup(definition, 'mask');
      var c = definition.colors;
      [-1, 1].forEach(function (side) {
        capsule(group, material(c.fur), side < 0 ? 'BearLeftBrow' : 'BearRightBrow',
          [side * 0.30, -0.075, 0.47], 0.030, 0.13, [0, 0, Math.PI / 2 + side * -0.10], [1, 1, 0.55]);
      });
      ellipsoid(group, material(c.cream), 'BearMuzzle', [0, -0.47, 0.43], [0.27, 0.15, 0.055]);
      ellipsoid(group, material(c.line, { roughness: 0.55 }), 'BearNose',
        [0, -0.415, 0.50], [0.075, 0.045, 0.030]);
      capsule(group, material(c.line), 'BearMuzzleLine', [0, -0.53, 0.50],
        0.009, 0.07, [0, 0, 0], [1, 1, 0.6]);
      [-1, 1].forEach(function (side) {
        ellipsoid(group, material(c.cheek || c.inner, { transparent: true, opacity: 0.78 }),
          side < 0 ? 'BearLeftCheek' : 'BearRightCheek',
          [side * 0.47, -0.45, 0.42], [0.10, 0.055, 0.025]);
      });
      return group;
    }

    function buildRabbitMask(definition) {
      var group = slotGroup(definition, 'mask');
      var c = definition.colors;
      [-0.16, 0, 0.16].forEach(function (x, index) {
        ellipsoid(group, material(c.fur), 'RabbitTuft' + index,
          [x, 0.34 - Math.abs(x) * 0.18, 0.22], [0.13, 0.11, 0.10]);
      });
      ellipsoid(group, material(c.cream), 'RabbitMuzzle', [0, -0.48, 0.43], [0.23, 0.12, 0.045]);
      ellipsoid(group, material(c.inner), 'RabbitNose', [0, -0.425, 0.49], [0.052, 0.034, 0.025]);
      [-1, 1].forEach(function (side) {
        // Classica senza bocca e senza denti (design vincolante).
        ellipsoid(group, material(c.inner, { transparent: true, opacity: 0.78 }),
          side < 0 ? 'RabbitLeftCheek' : 'RabbitRightCheek',
          [side * 0.47, -0.44, 0.42], [0.11, 0.06, 0.025]);
        capsule(group, material(c.line), 'RabbitWhisker' + side,
          [side * 0.45, -0.48, 0.46], 0.006, 0.24,
          [0, 0, Math.PI / 2 + side * 0.08], [1, 1, 1]);
      });
      return group;
    }

    function buildCatEars(definition) {
      var group = slotGroup(definition, 'ears');
      var c = definition.colors;
      [-1, 1].forEach(function (side) {
        var ear = mesh(group, new THREE.ConeGeometry(0.24, 0.48, 18), material(c.fur),
          side < 0 ? 'CatLeftEar' : 'CatRightEar',
          [side * 0.48, 0.58, -0.02], [1, 1, 0.58], [0, 0, side * -0.18]);
        ear.castShadow = true;
        mesh(group, new THREE.ConeGeometry(0.13, 0.30, 16), material(c.inner),
          side < 0 ? 'CatLeftInnerEar' : 'CatRightInnerEar',
          [side * 0.48, 0.56, 0.10], [1, 1, 0.35], [0, 0, side * -0.18]);
      });
      return group;
    }

    function buildBearEars(definition) {
      var group = slotGroup(definition, 'ears');
      var c = definition.colors;
      [-1, 1].forEach(function (side) {
        ellipsoid(group, material(c.fur), side < 0 ? 'BearLeftEar' : 'BearRightEar',
          [side * 0.56, 0.43, -0.02], [0.23, 0.23, 0.14]);
        ellipsoid(group, material(c.inner), side < 0 ? 'BearLeftInnerEar' : 'BearRightInnerEar',
          [side * 0.56, 0.43, 0.11], [0.13, 0.13, 0.045]);
      });
      return group;
    }

    function buildRabbitEars(definition) {
      var group = slotGroup(definition, 'ears');
      var c = definition.colors;
      // Sinistra eretta; destra con punta piegata permanente (segno distintivo).
      capsule(group, material(c.fur), 'RabbitLeftEar',
        [-0.34, 0.72, -0.03], 0.145, 0.48, [0.04, 0, 0.13], [1, 1, 0.58]);
      capsule(group, material(c.inner), 'RabbitLeftInnerEar',
        [-0.34, 0.72, 0.075], 0.075, 0.36, [0.04, 0, 0.13], [1, 1, 0.32]);
      capsule(group, material(c.fur), 'RabbitRightEarBase',
        [0.34, 0.62, -0.03], 0.145, 0.32, [0.04, 0, -0.13], [1, 1, 0.58]);
      capsule(group, material(c.inner), 'RabbitRightInnerEarBase',
        [0.34, 0.62, 0.075], 0.075, 0.24, [0.04, 0, -0.13], [1, 1, 0.32]);
      capsule(group, material(c.fur), 'RabbitRightEarBentTip',
        [0.48, 0.90, 0.02], 0.135, 0.28, [0.28, 0, -0.72], [1, 1, 0.58]);
      capsule(group, material(c.inner), 'RabbitRightInnerBentTip',
        [0.48, 0.90, 0.12], 0.068, 0.20, [0.28, 0, -0.72], [1, 1, 0.32]);
      return group;
    }

    function buildCatTail(definition) {
      var group = slotGroup(definition, 'tail');
      var c = definition.colors;
      tube(group, material(c.fur), 'CatTail', [
        [0.34, -0.72, -0.24], [0.62, -0.70, -0.28], [0.78, -0.42, -0.20],
        [0.72, -0.08, -0.10], [0.56, 0.08, -0.02]
      ], 0.075);
      ellipsoid(group, material(c.cream), 'CatTailTip', [0.54, 0.11, -0.01], [0.10, 0.12, 0.09]);
      [0.68, 0.74].forEach(function (x, index) {
        torus(group, material(c.furDark), 'CatTailStripe' + index,
          [x, -0.38 + index * 0.22, -0.17 + index * 0.06], 0.078, 0.018,
          [0.4, 0.2, 0.5]);
      });
      return group;
    }

    function buildBearTail(definition) {
      var group = slotGroup(definition, 'tail');
      ellipsoid(group, material(definition.colors.cream), 'BearTail',
        [-0.52, -0.84, -0.02], [0.24, 0.18, 0.17]);
      return group;
    }

    function buildRabbitTail(definition) {
      var group = slotGroup(definition, 'tail');
      ellipsoid(group, material('#ffffff'), 'RabbitPonpon',
        [-0.54, -0.82, 0.00], [0.24, 0.21, 0.19]);
      ellipsoid(group, material(definition.colors.inner), 'RabbitPonponShade',
        [-0.63, -0.76, 0.08], [0.11, 0.10, 0.07]);
      return group;
    }

    function buildCatAccessory(definition) {
      var group = slotGroup(definition, 'accessory');
      ellipsoid(group, material(definition.colors.cream), 'CatPawPad',
        [0.05, -0.31, 0.18], [0.085, 0.10, 0.035]);
      [-0.055, 0, 0.055].forEach(function (dx, index) {
        ellipsoid(group, material(definition.colors.cream), 'CatToePad' + index,
          [0.05 + dx, -0.20, 0.19], [0.028, 0.035, 0.025]);
      });
      return group;
    }

    function buildBearAccessory(definition) {
      var group = slotGroup(definition, 'accessory');
      ellipsoid(group, material(definition.colors.cream), 'BearPawPad',
        [0.05, -0.31, 0.18], [0.09, 0.105, 0.035]);
      [-0.06, 0, 0.06].forEach(function (dx, index) {
        ellipsoid(group, material(definition.colors.cream), 'BearToePad' + index,
          [0.05 + dx, -0.195, 0.19], [0.030, 0.038, 0.025]);
      });
      return group;
    }

    function buildRabbitAccessory(definition) {
      var group = slotGroup(definition, 'accessory');
      ellipsoid(group, material(definition.colors.inner), 'RabbitPawPad',
        [0.05, -0.31, 0.18], [0.080, 0.10, 0.035]);
      [-0.05, 0, 0.05].forEach(function (dx, index) {
        ellipsoid(group, material(definition.colors.inner), 'RabbitToePad' + index,
          [0.05 + dx, -0.20, 0.19], [0.026, 0.034, 0.025]);
      });
      return group;
    }

    // --- Personaggi restanti (Betty 18 dic 21:05) ---
    // Stesse regole: niente bordo maschera, volto colore abbinato, pancia
    // pulita (outfit 'none'), dettagli aderenti agganciati al rig.
    function cheeks(group, definition, prefix) {
      var c = definition.colors;
      [-1, 1].forEach(function (side) {
        ellipsoid(group, material(c.cheek || c.inner, { transparent: true, opacity: 0.8 }),
          prefix + (side < 0 ? 'LeftCheek' : 'RightCheek'),
          [side * 0.47, -0.44, 0.42], [0.105, 0.058, 0.025]);
      });
    }
    function muzzle(group, definition, prefix, scale) {
      var c = definition.colors;
      ellipsoid(group, material(c.cream), prefix + 'Muzzle',
        [0, -0.48, 0.43], scale || [0.25, 0.125, 0.05]);
    }
    function pawPad(definition, prefix, hex) {
      var group = slotGroup(definition, 'accessory');
      ellipsoid(group, material(hex), prefix + 'PawPad',
        [0.05, -0.31, 0.18], [0.085, 0.10, 0.035]);
      [-0.055, 0, 0.055].forEach(function (dx, index) {
        ellipsoid(group, material(hex), prefix + 'ToePad' + index,
          [0.05 + dx, -0.20, 0.19], [0.028, 0.035, 0.025]);
      });
      return group;
    }

    function buildPrincessMask(definition) {
      var group = slotGroup(definition, 'mask');
      var c = definition.colors;
      // Frangia morbida a festoni sopra gli occhi, aderente alla testa.
      [-0.44, -0.22, 0, 0.22, 0.44].forEach(function (x, index) {
        ellipsoid(group, material(c.fur), 'PrincessFringe' + index,
          [x, 0.17 - Math.abs(x) * 0.10, 0.36], [0.15, 0.13, 0.09]);
      });
      // Ciocche laterali aderenti ai lati della testa, occhi liberi.
      [-1, 1].forEach(function (side) {
        capsule(group, material(c.fur), side < 0 ? 'PrincessLeftLock' : 'PrincessRightLock',
          [side * 0.77, -0.18, 0.18], 0.135, 0.42, [0.05, 0, side * 0.06], [1, 1, 0.78]);
        ellipsoid(group, material(c.furDark), side < 0 ? 'PrincessLeftLockTip' : 'PrincessRightLockTip',
          [side * 0.79, -0.52, 0.20], [0.12, 0.14, 0.09]);
        // Ciglia piccole agli angoli esterni degli occhi.
        capsule(group, material(c.furDark), 'PrincessLash' + side,
          [side * 0.47, -0.17, 0.47], 0.010, 0.07, [0, 0, Math.PI / 2 + side * 0.7], [1, 1, 1]);
      });
      ellipsoid(group, material(c.inner), 'PrincessNose', [0, -0.44, 0.47], [0.040, 0.030, 0.022]);
      cheeks(group, definition, 'Princess');
      return group;
    }

    function buildPrincessCrown(definition) {
      var group = slotGroup(definition, 'ears');
      var c = definition.colors;
      var gold = material(c.gold, { roughness: 0.45, metalness: 0.25 });
      // Fascia corona aderente alla sommità della testa.
      mesh(group, new THREE.CylinderGeometry(0.35, 0.40, 0.17, 24), gold,
        'PrincessCrownBand', [0, 0.50, 0.00], [1.12, 1, 0.78]);
      // Punte corona: centrale più alta, tutte con base nella fascia.
      [[-0.32, 0.66, 0.10, 0.24], [-0.16, 0.71, 0.20, 0.32], [0, 0.75, 0.23, 0.38],
       [0.16, 0.71, 0.20, 0.32], [0.32, 0.66, 0.10, 0.24]].forEach(function (point, index) {
        mesh(group, new THREE.ConeGeometry(0.085, point[3], 14), gold,
          'PrincessCrownPoint' + index, [point[0], point[1], point[2]], [1, 1, 0.72]);
        ellipsoid(group, gold, 'PrincessCrownBall' + index,
          [point[0], point[1] + point[3] / 2 + 0.015, point[2]], [0.038, 0.038, 0.038]);
      });
      // Gemme incastonate nella fascia, fronte.
      [['#f49ac1', -0.24], ['#7dd3fc', 0], ['#c4b5fd', 0.24]].forEach(function (gem, index) {
        ellipsoid(group, material(gem[0], { roughness: 0.35 }), 'PrincessCrownGem' + index,
          [gem[1], 0.50, 0.30 - Math.abs(gem[1]) * 0.22], [0.052, 0.062, 0.030]);
      });
      return group;
    }

    function buildPrincessAccessory(definition) {
      var group = slotGroup(definition, 'accessory');
      var gold = material(definition.colors.gold, { roughness: 0.45, metalness: 0.25 });
      ellipsoid(group, gold, 'PrincessStarPad', [0.05, -0.29, 0.18], [0.075, 0.085, 0.032]);
      [[0, 0.11], [-0.085, 0.02], [0.085, 0.02], [-0.05, -0.09], [0.05, -0.09]].forEach(function (point, index) {
        ellipsoid(group, gold, 'PrincessStarPoint' + index,
          [0.05 + point[0], -0.29 + point[1], 0.18], [0.030, 0.042, 0.026]);
      });
      return group;
    }

    function buildUnicornMask(definition) {
      var group = slotGroup(definition, 'mask');
      var c = definition.colors;
      // Ciuffo arcobaleno a festoni sopra gli occhi.
      var rainbow = ['#f49ac1', '#f9d976', '#a7d97c', '#7dd3fc', '#c4b5fd'];
      [-0.42, -0.21, 0, 0.21, 0.42].forEach(function (x, index) {
        ellipsoid(group, material(rainbow[index]), 'UnicornFringe' + index,
          [x, 0.18 - Math.abs(x) * 0.10, 0.35], [0.145, 0.13, 0.09]);
      });
      [-1, 1].forEach(function (side) {
        capsule(group, material(c.furDark), 'UnicornLash' + side,
          [side * 0.47, -0.17, 0.47], 0.010, 0.07, [0, 0, Math.PI / 2 + side * 0.7], [1, 1, 1]);
      });
      muzzle(group, definition, 'Unicorn', [0.24, 0.12, 0.05]);
      [-1, 1].forEach(function (side) {
        ellipsoid(group, material(c.fur), 'UnicornNostril' + side,
          [side * 0.07, -0.46, 0.49], [0.028, 0.022, 0.018]);
      });
      cheeks(group, definition, 'Unicorn');
      return group;
    }

    function buildUnicornHornMane(definition) {
      var group = slotGroup(definition, 'ears');
      var c = definition.colors;
      var gold = material(c.gold, { roughness: 0.45, metalness: 0.25 });
      // Corno oro centrato, base aderente alla testa, anelli a spirale.
      mesh(group, new THREE.ConeGeometry(0.155, 0.62, 18), gold,
        'UnicornHorn', [0, 0.72, 0.06], [1, 1, 0.82], [-0.06, 0, 0]);
      [[0.52, 0.145], [0.66, 0.115], [0.80, 0.082]].forEach(function (ring, index) {
        torus(group, material(c.accentDark, { roughness: 0.55 }), 'UnicornHornRing' + index,
          [0, ring[0], 0.06 - (ring[0] - 0.52) * 0.06], ring[1], 0.022,
          [Math.PI / 2 - 0.06, 0, 0], [1, 0.82, 1]);
      });
      // Orecchie piccole ai lati del corno.
      [-1, 1].forEach(function (side) {
        mesh(group, new THREE.ConeGeometry(0.13, 0.30, 16), material(c.furDark),
          side < 0 ? 'UnicornLeftEar' : 'UnicornRightEar',
          [side * 0.46, 0.55, -0.02], [1, 1, 0.58], [0, 0, side * -0.22]);
        mesh(group, new THREE.ConeGeometry(0.07, 0.18, 14), material(c.inner),
          side < 0 ? 'UnicornLeftInnerEar' : 'UnicornRightInnerEar',
          [side * 0.46, 0.53, 0.06], [1, 1, 0.35], [0, 0, side * -0.22]);
      });
      // Criniera morbida aderente ai lati/retro testa, volto libero.
      var maneColors = ['#f49ac1', '#c4b5fd', '#7dd3fc'];
      [-1, 1].forEach(function (side) {
        maneColors.forEach(function (hex, index) {
          ellipsoid(group, material(hex),
            'UnicornMane' + side + '-' + index,
            [side * (0.77 - index * 0.03), 0.22 - index * 0.30, 0.08 - index * 0.05],
            [0.15, 0.20, 0.11]);
        });
      });
      return group;
    }

    function buildUnicornTail(definition) {
      var group = slotGroup(definition, 'tail');
      tube(group, material('#f49ac1'), 'UnicornTail', [
        [0.34, -0.72, -0.24], [0.62, -0.70, -0.28], [0.78, -0.44, -0.20],
        [0.74, -0.14, -0.10], [0.60, 0.04, -0.02]
      ], 0.080);
      [['#c4b5fd', 0.74, -0.30], ['#7dd3fc', 0.72, -0.06], ['#f9d976', 0.58, 0.10]].forEach(function (tuft, index) {
        ellipsoid(group, material(tuft[0]), 'UnicornTailTuft' + index,
          [tuft[1], tuft[2], -0.06], [0.11, 0.14, 0.09]);
      });
      return group;
    }

    function buildDinoMask(definition) {
      var group = slotGroup(definition, 'mask');
      var c = definition.colors;
      // Creste sopracciliari morbide sopra gli occhi.
      [-1, 1].forEach(function (side) {
        capsule(group, material(c.furDark), side < 0 ? 'DinoLeftBrow' : 'DinoRightBrow',
          [side * 0.30, -0.06, 0.46], 0.034, 0.14, [0, 0, Math.PI / 2 + side * -0.12], [1, 1, 0.55]);
      });
      muzzle(group, definition, 'Dino', [0.29, 0.14, 0.055]);
      [-1, 1].forEach(function (side) {
        ellipsoid(group, material(c.line), 'DinoNostril' + side,
          [side * 0.08, -0.435, 0.50], [0.030, 0.024, 0.018]);
      });
      cheeks(group, definition, 'Dino');
      return group;
    }

    function buildDinoCrest(definition) {
      var group = slotGroup(definition, 'ears');
      var c = definition.colors;
      // Placche morbide aderenti lungo la sommità testa, fronte-retro.
      [[-0.44, 0.48, 0.02, 0.26], [-0.22, 0.55, 0.12, 0.34], [0, 0.58, 0.16, 0.38],
       [0.22, 0.55, 0.12, 0.34], [0.44, 0.48, 0.02, 0.26]].forEach(function (plate, index) {
        mesh(group, new THREE.ConeGeometry(0.115, plate[3], 14),
          material(index % 2 ? c.accentDark : c.accent),
          'DinoHeadPlate' + index, [plate[0], plate[1], plate[2]], [1, 1, 0.55], [0, 0, plate[0] * -0.55]);
      });
      // Guance laterali piccole, segno dinosauro senza orecchie.
      [-1, 1].forEach(function (side) {
        ellipsoid(group, material(c.fur), side < 0 ? 'DinoLeftCheekFin' : 'DinoRightCheekFin',
          [side * 0.68, 0.18, -0.04], [0.13, 0.18, 0.09]);
      });
      return group;
    }

    function buildDinoTail(definition) {
      var group = slotGroup(definition, 'tail');
      var c = definition.colors;
      tube(group, material(c.fur), 'DinoTail', [
        [0.32, -0.78, -0.26], [0.62, -0.80, -0.30], [0.82, -0.62, -0.24],
        [0.84, -0.36, -0.14], [0.72, -0.16, -0.06]
      ], 0.125);
      [[0.66, -0.66], [0.82, -0.46], [0.78, -0.24]].forEach(function (plate, index) {
        mesh(group, new THREE.ConeGeometry(0.085, 0.22, 12),
          material(index % 2 ? c.accent : c.accentDark),
          'DinoTailPlate' + index, [plate[0], plate[1], -0.16], [0.55, 1, 1], [0, 0, -0.35]);
      });
      ellipsoid(group, material(c.accent), 'DinoTailTip', [0.70, -0.13, -0.05], [0.10, 0.12, 0.09]);
      return group;
    }

    function buildLionMask(definition) {
      var group = slotGroup(definition, 'mask');
      var c = definition.colors;
      [-1, 1].forEach(function (side) {
        capsule(group, material(c.furDark), side < 0 ? 'LionLeftBrow' : 'LionRightBrow',
          [side * 0.30, -0.07, 0.47], 0.030, 0.13, [0, 0, Math.PI / 2 + side * -0.10], [1, 1, 0.55]);
      });
      muzzle(group, definition, 'Lion', [0.27, 0.14, 0.055]);
      ellipsoid(group, material(c.line, { roughness: 0.55 }), 'LionNose',
        [0, -0.42, 0.50], [0.070, 0.045, 0.030]);
      [-1, 1].forEach(function (side) {
        [-0.05, 0.05].forEach(function (dx, index) {
          ellipsoid(group, material(c.line), 'LionWhiskerDot' + side + '-' + index,
            [side * 0.16 + dx, -0.50, 0.49], [0.012, 0.012, 0.010]);
        });
      });
      cheeks(group, definition, 'Lion');
      return group;
    }

    function buildLionMane(definition) {
      var group = slotGroup(definition, 'ears');
      var c = definition.colors;
      // Criniera folta ad anello intorno alla testa, dietro il volto:
      // aderente, non copre occhi/muso, segue rig.head.
      var count = 16;
      for (var i = 0; i < count; i += 1) {
        var angle = (i / count) * Math.PI * 2;
        var x = Math.cos(angle) * 0.79;
        var y = -0.02 + Math.sin(angle) * 0.65;
        ellipsoid(group, material(i % 2 ? c.furDark : c.fur), 'LionMane' + i,
          [x, y, -0.10], [0.225, 0.225, 0.14]);
      }
      // Orecchie tonde davanti alla criniera, in alto ai lati.
      [-1, 1].forEach(function (side) {
        ellipsoid(group, material(c.fur), side < 0 ? 'LionLeftEar' : 'LionRightEar',
          [side * 0.50, 0.46, 0.04], [0.16, 0.16, 0.10]);
        ellipsoid(group, material(c.inner), side < 0 ? 'LionLeftInnerEar' : 'LionRightInnerEar',
          [side * 0.50, 0.46, 0.13], [0.09, 0.09, 0.04]);
      });
      return group;
    }

    function buildLionTail(definition) {
      var group = slotGroup(definition, 'tail');
      var c = definition.colors;
      tube(group, material(c.fur), 'LionTail', [
        [0.34, -0.74, -0.24], [0.62, -0.72, -0.28], [0.78, -0.46, -0.20],
        [0.74, -0.16, -0.10], [0.60, 0.02, -0.02]
      ], 0.062);
      ellipsoid(group, material(c.furDark), 'LionTailTuft', [0.58, 0.08, -0.01], [0.12, 0.16, 0.10]);
      ellipsoid(group, material(c.accent), 'LionTailTuftLight', [0.52, 0.16, 0.03], [0.075, 0.09, 0.06]);
      return group;
    }

    function buildDogMask(definition) {
      var group = slotGroup(definition, 'mask');
      var c = definition.colors;
      // Macchia scura intorno all'occhio destro, dietro l'occhio luminoso.
      ellipsoid(group, material(c.furDark), 'DogEyePatch', [0.31, -0.25, 0.335], [0.20, 0.18, 0.02]);
      [-1, 1].forEach(function (side) {
        capsule(group, material(c.inner), side < 0 ? 'DogLeftBrow' : 'DogRightBrow',
          [side * 0.30, -0.06, 0.47], 0.028, 0.12, [0, 0, Math.PI / 2 + side * -0.08], [1, 1, 0.55]);
      });
      muzzle(group, definition, 'Dog', [0.28, 0.145, 0.055]);
      ellipsoid(group, material(c.line, { roughness: 0.5 }), 'DogNose',
        [0, -0.415, 0.505], [0.080, 0.050, 0.032]);
      [-1, 1].forEach(function (side) {
        [-0.04, 0.04].forEach(function (dx, index) {
          ellipsoid(group, material(c.line), 'DogFreckle' + side + '-' + index,
            [side * 0.17 + dx, -0.51, 0.49], [0.012, 0.012, 0.010]);
        });
      });
      cheeks(group, definition, 'Dog');
      return group;
    }

    function buildDogEars(definition) {
      var group = slotGroup(definition, 'ears');
      var c = definition.colors;
      // Orecchie lunghe cadenti aderenti ai lati della testa.
      [-1, 1].forEach(function (side) {
        capsule(group, material(c.furDark), side < 0 ? 'DogLeftEar' : 'DogRightEar',
          [side * 0.74, 0.02, 0.00], 0.175, 0.48, [0.04, 0, side * -0.10], [1, 1, 0.58]);
        capsule(group, material(c.inner), side < 0 ? 'DogLeftInnerEar' : 'DogRightInnerEar',
          [side * 0.74, 0.00, 0.10], 0.095, 0.34, [0.04, 0, side * -0.10], [1, 1, 0.34]);
      });
      return group;
    }

    function buildDogTail(definition) {
      var group = slotGroup(definition, 'tail');
      var c = definition.colors;
      tube(group, material(c.fur), 'DogTail', [
        [0.34, -0.74, -0.24], [0.60, -0.70, -0.28], [0.74, -0.46, -0.20],
        [0.68, -0.20, -0.10], [0.54, -0.06, -0.02]
      ], 0.070);
      ellipsoid(group, material(c.cream), 'DogTailTip', [0.52, -0.03, -0.01], [0.095, 0.11, 0.085]);
      return group;
    }

    function buildChickMask(definition) {
      var group = slotGroup(definition, 'mask');
      var c = definition.colors;
      [-1, 1].forEach(function (side) {
        capsule(group, material(c.line), 'ChickLash' + side,
          [side * 0.47, -0.17, 0.47], 0.010, 0.07, [0, 0, Math.PI / 2 + side * 0.7], [1, 1, 1]);
      });
      // Becco arancio piccolo e integrato al centro basso del volto:
      // base aderente alla maschera, punta in avanti, non staccato.
      mesh(group, new THREE.ConeGeometry(0.155, 0.30, 18),
        material(c.accent, { roughness: 0.7 }), 'ChickBeak',
        [0, -0.47, 0.50], [1.30, 1, 0.62], [Math.PI / 2, 0, 0]);
      capsule(group, material(c.accentDark), 'ChickBeakLine', [0, -0.50, 0.60],
        0.008, 0.20, [0, 0, Math.PI / 2], [1, 1, 1]);
      cheeks(group, definition, 'Chick');
      return group;
    }

    function buildChickTuft(definition) {
      var group = slotGroup(definition, 'ears');
      var c = definition.colors;
      // Ciuffo di tre piume morbide sulla sommità, basi nella testa.
      [[-0.16, 0.58, 0.30], [0, 0.66, 0], [0.16, 0.58, -0.30]].forEach(function (feather, index) {
        capsule(group, material(index === 1 ? c.fur : c.accentDark), 'ChickTuft' + index,
          [feather[0], feather[1], 0.02], 0.075, 0.22, [0.08, 0, feather[2]], [1, 1, 0.62]);
      });
      return group;
    }

    function buildChickTailWings(definition) {
      var group = slotGroup(definition, 'tail');
      var c = definition.colors;
      // Ali piccole aderenti ai lati del corpo (mai sulla pancia):
      // piatte, laterali/posteriori, simbolo e cuore liberi.
      [-1, 1].forEach(function (side) {
        ellipsoid(group, material(c.accentDark), side < 0 ? 'ChickLeftWing' : 'ChickRightWing',
          [side * 0.61, -0.46, 0.00], [0.165, 0.30, 0.08], [0, 0, side * 0.32]);
        ellipsoid(group, material(c.fur), side < 0 ? 'ChickLeftWingTip' : 'ChickRightWingTip',
          [side * 0.69, -0.66, 0.02], [0.11, 0.16, 0.065], [0, 0, side * 0.32]);
      });
      // Coda di piume corta posteriore, visibile di lato/tre quarti.
      [[-0.14, -0.35], [0, 0], [0.14, 0.35]].forEach(function (feather, index) {
        capsule(group, material(index === 1 ? c.fur : c.accentDark), 'ChickTailFeather' + index,
          [-0.40 + feather[0], -0.80, -0.22], 0.070, 0.18, [0.5, 0, feather[1] + 0.5], [1, 1, 0.62]);
      });
      return group;
    }

    var builders = {
      'cat-mask': buildCatMask,
      'bear-mask': buildBearMask,
      'rabbit-mask': buildRabbitMask,
      'cat-ears': buildCatEars,
      'bear-ears': buildBearEars,
      'rabbit-ears': buildRabbitEars,
      'cat-tail': buildCatTail,
      'bear-tail': buildBearTail,
      'rabbit-tail': buildRabbitTail,
      'cat-paw-pad': buildCatAccessory,
      'bear-paw-pad': buildBearAccessory,
      'rabbit-paw-pad': buildRabbitAccessory,
      'princess-mask': buildPrincessMask,
      'princess-crown-hair': buildPrincessCrown,
      'princess-star-pad': buildPrincessAccessory,
      'unicorn-mask': buildUnicornMask,
      'unicorn-horn-mane': buildUnicornHornMane,
      'unicorn-tail': buildUnicornTail,
      'unicorn-paw-pad': function (definition) { return pawPad(definition, 'Unicorn', definition.colors.inner); },
      'dino-mask': buildDinoMask,
      'dino-crest': buildDinoCrest,
      'dino-tail': buildDinoTail,
      'dino-paw-pad': function (definition) { return pawPad(definition, 'Dino', definition.colors.cream); },
      'lion-mask': buildLionMask,
      'lion-mane': buildLionMane,
      'lion-tail': buildLionTail,
      'lion-paw-pad': function (definition) { return pawPad(definition, 'Lion', definition.colors.cream); },
      'dog-mask': buildDogMask,
      'dog-ears': buildDogEars,
      'dog-tail': buildDogTail,
      'dog-paw-pad': function (definition) { return pawPad(definition, 'Dog', definition.colors.cream); },
      'chick-mask': buildChickMask,
      'chick-tuft': buildChickTuft,
      'chick-tail-wings': buildChickTailWings,
      'chick-paw-pad': function (definition) { return pawPad(definition, 'Chick', definition.colors.accent); }
    };

    function disposeObject(object) {
      object.traverse(function (child) {
        if (child.geometry && child.geometry.dispose) {
          child.geometry.dispose();
          disposedCount += 1;
        }
        var materials = Array.isArray(child.material) ? child.material : [child.material];
        materials.forEach(function (mat) {
          if (mat && mat.dispose) mat.dispose();
        });
      });
    }

    function clearSlots() {
      CHARACTER_SLOTS.forEach(function (slot) {
        var group = activeSlots[slot];
        if (!group) return;
        if (group.parent) group.parent.remove(group);
        disposeObject(group);
        delete activeSlots[slot];
      });
    }

    function setCharacter(id) {
      var definition = byId[id];
      if (!definition) return { ok: false, error: 'unknown-character', id: id, activeId: activeId };
      clearSlots();
      activeId = id;
      if (id === 'robottino') {
        if (originalPalette) applyPalette(originalPalette, definition);
      } else {
        applyPalette(definition.palette, definition);
        CHARACTER_SLOTS.forEach(function (slot) {
          var builderName = definition.slots[slot];
          if (builderName === 'none') return; // slot intenzionalmente vuoto (outfit animaletti)
          var builder = builders[builderName];
          if (!builder) throw new Error('Builder mancante: ' + builderName);
          var group = builder(definition);
          attach[ATTACH_POINTS[slot]].add(group);
          activeSlots[slot] = group;
        });
      }
      return { ok: true, id: activeId, slots: Object.keys(activeSlots) };
    }

    function countSceneSlots() {
      var counts = {};
      CHARACTER_SLOTS.forEach(function (slot) { counts[slot] = 0; });
      [attach.head, attach.torso, attach.rightElbow, attach.leftElbow].forEach(function (parent) {
        if (!parent || !parent.children) return;
        parent.children.forEach(function (child) {
          if (child.userData && child.userData.characterSlot) {
            counts[child.userData.characterSlot] += 1;
          }
        });
      });
      return counts;
    }

    function stats() {
      var meshes = 0;
      Object.keys(activeSlots).forEach(function (slot) {
        activeSlots[slot].traverse(function (child) { if (child.isMesh) meshes += 1; });
      });
      return {
        activeId: activeId,
        slotCounts: countSceneSlots(),
        activeSlotNames: Object.keys(activeSlots).sort(),
        meshCount: meshes,
        disposedGeometryCount: disposedCount
      };
    }

    return {
      definitions: definitions,
      setCharacter: setCharacter,
      clear: function () { return setCharacter('robottino'); },
      getActiveId: function () { return activeId; },
      stats: stats
    };
  }

  var api = {
    CHARACTER_SLOTS: CHARACTER_SLOTS,
    ATTACH_POINTS: ATTACH_POINTS,
    CHARACTER_DEFINITIONS: CHARACTER_DEFINITIONS,
    CHEST_SAFE_ZONE: CHEST_SAFE_ZONE,
    validateCharacterDefinitions: validateCharacterDefinitions,
    createCharacterManager: createCharacterManager
  };

  global.RobottinoCharacterSystem = api;
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
})(typeof window !== 'undefined' ? window : globalThis);
