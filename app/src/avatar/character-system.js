/*
 * Robottino Adult — sistema modulare personaggi 3D (prototipo isolato).
 *
 * Questo file non importa Three.js e non tocca le schede esistenti: riceve
 * THREE + rig già costruito dalla scheda e aggancia gruppi Three.js reali ai
 * gruppi del rig (testa, torso, gomiti). Niente overlay 2D: orecchie,
 * maschera, coda, vestiti e accessori sono figli dei gruppi animati, quindi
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

  // Zona petto da lasciare libera in coordinate locali torso: simbolo >-
  // (x -0,165..0,185, y -0,49..-0,23) e cuoricino esistente
  // (centro x 0,27 y -0,28, circa x 0,11..0,43, y -0,39..-0,14).
  // Gli outfit possono stare al collo, ai fianchi o sotto y -0,62, ma i
  // pannelli frontali non devono entrare in questo rettangolo.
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
      description: 'Orecchie triangolari, strisce albicocca, baffi luminosi, coda curva, collare ottanio e gilet corallo.',
      palette: { body: '#f4f7ff', mask: '#07182e', border: '#334155', eyes: '#65e8ff' },
      framing: { portraitScale: 0.84, landscapeScale: 0.84, originY: 56, cameraFovLandscape: 30, landscapeSmallScale: 1.06, landscapeSmallOriginY: 63, landscapeSmallFov: 36 },
      maskShape: { x: 0.96, y: 0.86 },
      colors: {
        fur: '#e9a45b', furDark: '#c46a2d', inner: '#fff0d6', cream: '#fff0d6',
        accent: '#17879a', accentDark: '#f08a68', gold: '#e8b84b', line: '#65e8ff'
      },
      slots: { mask: 'cat-mask', ears: 'cat-ears', tail: 'cat-tail', outfit: 'cat-collar', accessory: 'cat-paw-pad' }
    },
    {
      id: 'orsetto',
      label: 'Orsetto',
      description: 'Orecchie tonde, muso crema, sopracciglia miele, coda corta, sciarpa salvia e salopette.',
      palette: { body: '#f4f7ff', mask: '#07182e', border: '#334155', eyes: '#65e8ff' },
      framing: { portraitScale: 0.84, landscapeScale: 0.84, originY: 56, cameraFovLandscape: 30, landscapeSmallScale: 1.06, landscapeSmallOriginY: 63, landscapeSmallFov: 35 },
      maskShape: { x: 0.99, y: 0.97 },
      colors: {
        fur: '#c98a45', furDark: '#8a5a33', inner: '#fff0d6', cream: '#fff0d6',
        accent: '#9dba96', accentDark: '#c98a45', gold: '#e8b84b', line: '#8a5a33'
      },
      slots: { mask: 'bear-mask', ears: 'bear-ears', tail: 'bear-tail', outfit: 'bear-scarf-sweater', accessory: 'bear-paw-pad' }
    },
    {
      id: 'coniglietto',
      label: 'Coniglietto',
      description: 'Orecchie lunghe con punta piegata, ciuffo lavanda, ponpon, fiocco menta e gilet.',
      palette: { body: '#f4f7ff', mask: '#07182e', border: '#334155', eyes: '#65e8ff' },
      framing: { portraitScale: 0.80, landscapeScale: 0.84, originY: 56, cameraFovLandscape: 38, landscapeSmallScale: 1.06, landscapeSmallOriginY: 63, landscapeSmallFov: 39 },
      maskShape: { x: 0.90, y: 1 },
      colors: {
        fur: '#b9a7e6', furDark: '#9d8bd0', inner: '#f4a9c0', cream: '#ffffff',
        accent: '#b9a7e6', accentDark: '#a8ddd0', gold: '#e8b84b', line: '#f4a9c0'
      },
      slots: { mask: 'rabbit-mask', ears: 'rabbit-ears', tail: 'rabbit-tail', outfit: 'rabbit-vest-bow', accessory: 'rabbit-paw-pad' }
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
        capsule(group, material(c.furDark), 'CatStripe' + index,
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
        ellipsoid(group, material(c.inner, { transparent: true, opacity: 0.72 }),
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

    function buildCatOutfit(definition) {
      var group = slotGroup(definition, 'outfit');
      var c = definition.colors;
      torus(group, material(c.accent), 'CatCollar', [0, 0.13, 0.02], 0.34, 0.055,
        [Math.PI / 2, 0, 0], [1, 0.82, 1]);
      // Campanella piccola e spostata a sinistra: simbolo e cuore liberi.
      ellipsoid(group, material(c.gold, { metalness: 0.45, roughness: 0.35 }), 'CatBell',
        [-0.29, -0.015, 0.36], [0.068, 0.068, 0.058]);
      capsule(group, material(c.accentDark), 'CatBellSlot', [-0.29, -0.032, 0.425],
        0.008, 0.042, [0, 0, Math.PI / 2]);
      // Bordi tutina sui fianchi, stretti e più indietro: fuori dalla
      // CHEST_SAFE_ZONE frontale (simbolo >- e cuoricino).
      [-1, 1].forEach(function (side) {
        ellipsoid(group, material(c.accentDark), side < 0 ? 'CatSuitLeft' : 'CatSuitRight',
          [side * 0.45, -0.54, 0.15], [0.085, 0.29, 0.09], [0, side * 0.38, side * -0.08]);
      });
      return group;
    }

    function buildBearOutfit(definition) {
      var group = slotGroup(definition, 'outfit');
      var c = definition.colors;
      torus(group, material(c.accent), 'BearScarf', [0, 0.14, 0.02], 0.35, 0.085,
        [Math.PI / 2, 0, 0], [1, 0.82, 1]);
      // Lembo sciarpa sul fianco destro, stretto: non copre cuore/simbolo.
      ellipsoid(group, material(c.accent), 'BearScarfTail', [0.45, -0.18, 0.20],
        [0.075, 0.20, 0.05], [0.12, 0.35, -0.12]);
      torus(group, material(c.accentDark), 'BearSweaterBand', [0, -0.70, 0.01], 0.43, 0.075,
        [Math.PI / 2, 0, 0], [1, 0.78, 1]);
      torus(group, material(c.cream), 'BearSweaterStripe', [0, -0.79, 0.01], 0.44, 0.028,
        [Math.PI / 2, 0, 0], [1, 0.78, 1]);
      return group;
    }

    function buildRabbitOutfit(definition) {
      var group = slotGroup(definition, 'outfit');
      var c = definition.colors;
      [-1, 1].forEach(function (side) {
        ellipsoid(group, material(c.accent), side < 0 ? 'RabbitVestLeft' : 'RabbitVestRight',
          [side * 0.44, -0.52, 0.16], [0.09, 0.31, 0.085], [0, side * 0.40, side * -0.06]);
        ellipsoid(group, material(c.gold, { metalness: 0.35, roughness: 0.4 }),
          side < 0 ? 'RabbitButtonLeft' : 'RabbitButtonRight',
          [side * 0.40, -0.66, 0.30], [0.030, 0.030, 0.022]);
      });
      // Fiocco al collo, spostato a lato per non coprire il simbolo.
      ellipsoid(group, material(c.accentDark), 'RabbitBowLeft', [-0.38, 0.12, 0.34],
        [0.105, 0.062, 0.04], [0, 0, 0.45]);
      ellipsoid(group, material(c.accentDark), 'RabbitBowRight', [-0.19, 0.12, 0.35],
        [0.105, 0.062, 0.04], [0, 0, -0.45]);
      ellipsoid(group, material(c.accent), 'RabbitBowKnot', [-0.285, 0.12, 0.38],
        [0.046, 0.046, 0.04]);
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
      'cat-collar': buildCatOutfit,
      'bear-scarf-sweater': buildBearOutfit,
      'rabbit-vest-bow': buildRabbitOutfit,
      'cat-paw-pad': buildCatAccessory,
      'bear-paw-pad': buildBearAccessory,
      'rabbit-paw-pad': buildRabbitAccessory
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
