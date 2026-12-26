/* Robottino Adult — cinque ambienti 3D procedurali originali.
 *
 * Nessun asset esterno: geometrie Three.js condivise, materiali colorati,
 * luci/ombre della scena reale e oggetti toccabili. Ogni ambiente viene
 * costruito solo alla prima selezione e poi riusato; uno solo è visibile.
 * Robottino resta al centro in primo piano: mobili e oggetti principali
 * stanno dietro (z <= -1.05) o ai lati, senza attraversarlo.
 */
(function () {
  'use strict';
  if (typeof window === 'undefined' || window.__robottinoEnvironments3D) return;

  var DEFINITIONS = {
    salotto: {
      label: 'Salotto', audio: 'salotto-moderno',
      description: 'Divano, poltrone, libreria, finestra, lampada, pianta e orologio',
      light: { hemi: ['#fff4e6', '#7a5a44', 0.62], key: ['#fff0d6', 1.02],
        fill: ['#bfe3ff', 0.42], rim: ['#ffd9a0', 0.62], fog: null }
    },
    giardino: {
      label: 'Giardino', audio: 'giardino-parco',
      description: 'Alberi, fiori, panchina, staccionata, laghetto, casetta uccelli e farfalla',
      light: { hemi: ['#e8fbff', '#4d8f57', 0.72], key: ['#fff6cf', 1.12],
        fill: ['#aee7ff', 0.50], rim: ['#d9ffd0', 0.55], fog: ['#dff6ff', 7, 15] }
    },
    spiaggia: {
      label: 'Spiaggia', audio: 'spiaggia-tropicale',
      description: 'Mare, onde, palme, ombrellone, barca, palla, secchiello e granchio',
      light: { hemi: ['#eafcff', '#d9b878', 0.76], key: ['#fff8dc', 1.16],
        fill: ['#9fe8ff', 0.55], rim: ['#ffe6a8', 0.58], fog: ['#dff8ff', 8, 16] }
    },
    biblioteca: {
      label: 'Biblioteca', audio: 'biblioteca-elegante',
      description: 'Scaffali, libri, scala, poltrona, tavolo, mappamondo, lampada e orologio',
      light: { hemi: ['#ffeeda', '#4a3428', 0.50], key: ['#ffe2b8', 0.92],
        fill: ['#c9d8ff', 0.34], rim: ['#ffc98a', 0.72], fog: null }
    },
    spazio: {
      label: 'Spazio', audio: 'ambiente-spaziale',
      description: 'Pianeta con anelli, luna, stelle, satellite, razzo, asteroidi e console',
      light: { hemi: ['#bcd7ff', '#111936', 0.42], key: ['#dcecff', 0.86],
        fill: ['#7aa7ff', 0.38], rim: ['#8be9ff', 1.05], fog: ['#07111f', 8, 18] }
    }
  };
  var IDS = Object.keys(DEFINITIONS);
  var context = null;
  var groups = {};
  var animations = {};
  var interactives = {};
  var activeId = null;
  var active = false;
  var built = {};
  var pulse = [];
  var raycaster = null;
  var pointerStart = null;
  var lastInteraction = null;

  function definition(id) { return DEFINITIONS[id] || DEFINITIONS.salotto; }
  function normalize(id) { return DEFINITIONS[id] ? id : 'salotto'; }
  function color(hex) {
    if (context && typeof context.srgbColor === 'function') return context.srgbColor(hex);
    return new context.THREE.Color(hex);
  }

  function Builder(id) {
    this.id = id;
    this.THREE = context.THREE;
    this.group = new this.THREE.Group();
    this.group.name = 'ambiente-3d-' + id;
    this.group.visible = false;
    this.materials = {};
    this.animations = [];
    this.interactives = [];
    this.geometries = {
      box: new this.THREE.BoxGeometry(1, 1, 1),
      sphere: new this.THREE.SphereGeometry(1, 18, 12),
      lowSphere: new this.THREE.SphereGeometry(1, 12, 8),
      cylinder: new this.THREE.CylinderGeometry(1, 1, 1, 18),
      cone: new this.THREE.ConeGeometry(1, 1, 18),
      torus: new this.THREE.TorusGeometry(1, 0.08, 10, 36),
      circle: new this.THREE.CircleGeometry(1, 36),
      plane: new this.THREE.PlaneGeometry(1, 1)
    };
  }
  Builder.prototype.mat = function (hex, options) {
    options = options || {};
    var key = hex + '|' + (options.roughness == null ? 0.86 : options.roughness) +
      '|' + (options.metalness || 0) + '|' + (options.emissive || '') +
      '|' + (options.opacity == null ? 1 : options.opacity);
    if (!this.materials[key]) {
      var params = {
        color: color(hex),
        roughness: options.roughness == null ? 0.86 : options.roughness,
        metalness: options.metalness || 0
      };
      if (options.emissive) {
        params.emissive = color(options.emissive);
        params.emissiveIntensity = options.emissiveIntensity == null ? 0.55 : options.emissiveIntensity;
      }
      if (options.opacity != null && options.opacity < 1) {
        params.transparent = true;
        params.opacity = options.opacity;
        params.depthWrite = false;
      }
      if (options.doubleSide) params.side = this.THREE.DoubleSide;
      this.materials[key] = options.basic
        ? new this.THREE.MeshBasicMaterial(params)
        : new this.THREE.MeshStandardMaterial(params);
    }
    return this.materials[key];
  };
  Builder.prototype.mesh = function (geometry, material, x, y, z, sx, sy, sz, options) {
    options = options || {};
    var mesh = new this.THREE.Mesh(this.geometries[geometry], material);
    mesh.position.set(x, y, z);
    mesh.scale.set(sx, sy, sz);
    if (options.rx) mesh.rotation.x = options.rx;
    if (options.ry) mesh.rotation.y = options.ry;
    if (options.rz) mesh.rotation.z = options.rz;
    mesh.castShadow = !!options.cast;
    mesh.receiveShadow = options.receive !== false;
    mesh.name = options.name || '';
    (options.parent || this.group).add(mesh);
    return mesh;
  };
  Builder.prototype.box = function (hex, x, y, z, w, h, d, options) {
    options = options || {};
    return this.mesh('box', options.material || this.mat(hex, options),
      x, y, z, w, h, d, options);
  };
  Builder.prototype.sphere = function (hex, x, y, z, sx, sy, sz, options) {
    options = options || {};
    return this.mesh(options.low ? 'lowSphere' : 'sphere',
      options.material || this.mat(hex, options), x, y, z, sx, sy, sz, options);
  };
  Builder.prototype.cylinder = function (hex, x, y, z, r, h, options) {
    options = options || {};
    return this.mesh('cylinder', options.material || this.mat(hex, options),
      x, y, z, r, h, options.depthScale ? r * options.depthScale : r, options);
  };
  Builder.prototype.cone = function (hex, x, y, z, r, h, options) {
    options = options || {};
    return this.mesh('cone', options.material || this.mat(hex, options),
      x, y, z, r, h, options.depthScale ? r * options.depthScale : r, options);
  };
  Builder.prototype.circle = function (hex, x, y, z, sx, sy, options) {
    options = options || {};
    return this.mesh('circle', options.material || this.mat(hex, options),
      x, y, z, sx, sy, 1, options);
  };
  Builder.prototype.plane = function (hex, x, y, z, w, h, options) {
    options = options || {};
    return this.mesh('plane', options.material || this.mat(hex, options),
      x, y, z, w, h, 1, options);
  };
  Builder.prototype.floor = function (hex, options) {
    options = options || {};
    var floor = this.plane(hex, 0, -1.245, -0.45, 10, 7.4,
      Object.assign({}, options, { rx: -Math.PI / 2 }));
    floor.receiveShadow = true;
    return floor;
  };
  Builder.prototype.backdrop = function (hex, options) {
    return this.plane(hex, 0, 0.95, -2.82, 10, 5.6, options || {});
  };
  Builder.prototype.animate = function (object, kind, amount, speed, phase) {
    this.animations.push({
      object: object, kind: kind, amount: amount || 0.04,
      speed: speed || 1, phase: phase || 0,
      base: {
        x: object.position.x, y: object.position.y, z: object.position.z,
        rx: object.rotation.x, ry: object.rotation.y, rz: object.rotation.z,
        sx: object.scale.x, sy: object.scale.y, sz: object.scale.z
      }
    });
    return object;
  };
  Builder.prototype.interactive = function (object, id, label, motion, sound) {
    var data = {
      environment: this.id, id: id, label: label, motion: motion,
      sound: sound || 'environment-change',
      position: { x: object.position.x, y: object.position.y, z: object.position.z }
    };
    object.userData.environmentInteraction = data;
    object.traverse(function (child) {
      if (!child.userData.environmentInteraction) child.userData.environmentInteraction = data;
    });
    this.interactives.push(object);
    return object;
  };
  Builder.prototype.subgroup = function (x, y, z, name) {
    var group = new this.THREE.Group();
    group.position.set(x, y, z);
    group.name = name || '';
    this.group.add(group);
    return group;
  };
  Builder.prototype.pointLight = function (hex, intensity, x, y, z, distance) {
    var light = new this.THREE.PointLight(color(hex), intensity, distance || 5, 1.6);
    light.position.set(x, y, z);
    this.group.add(light);
    return light;
  };
  Builder.prototype.plant = function (x, z, scale, potHex) {
    var g = this.subgroup(x, -1.245, z, 'pianta');
    this.cylinder(potHex || '#c96f4a', 0, 0.13 * scale, 0, 0.15 * scale,
      0.26 * scale, { parent: g, cast: true });
    this.cylinder('#5b4632', 0, 0.43 * scale, 0, 0.025 * scale,
      0.42 * scale, { parent: g });
    var self = this;
    [[-0.16, 0.68, -0.55], [0.16, 0.66, 0.55], [0, 0.82, 0],
      [-0.23, 0.55, -0.9], [0.23, 0.53, 0.9]].forEach(function (leaf, i) {
      var mesh = self.sphere(i % 2 ? '#27824d' : '#3fae6a',
        leaf[0] * scale, leaf[1] * scale, 0,
        0.18 * scale, 0.075 * scale, 0.075 * scale,
        { parent: g, rz: leaf[2], cast: true });
      self.animate(mesh, 'sway', 0.035, 1.1, i * 0.7);
    });
    return g;
  };
  Builder.prototype.bookRow = function (x, y, z, count, width, parent) {
    var colors = ['#ef476f', '#ffd166', '#06d6a0', '#118ab2', '#9b5de5',
      '#f15bb5', '#00bbf9', '#fee440', '#fb7185', '#34d399'];
    var cursor = x - width / 2;
    for (var i = 0; i < count; i++) {
      var w = width / count * (0.72 + (i % 3) * 0.08);
      var h = 0.25 + ((i * 2) % 3) * 0.035;
      this.box(colors[i % colors.length], cursor + w / 2, y + h / 2, z,
        w, h, 0.15, { roughness: 0.9, parent: parent });
      cursor += width / count;
    }
  };
  Builder.prototype.cloud = function (x, y, z, scale, hex) {
    var g = this.subgroup(x, y, z, 'nuvola');
    var mat = this.mat(hex || '#ffffff', { basic: true, opacity: 0.92 });
    this.sphere('#ffffff', -0.16 * scale, 0, 0, 0.22 * scale, 0.11 * scale,
      0.05 * scale, { parent: g, material: mat, low: true, receive: false });
    this.sphere('#ffffff', 0.08 * scale, 0.05 * scale, 0, 0.28 * scale,
      0.15 * scale, 0.05 * scale, { parent: g, material: mat, low: true, receive: false });
    this.sphere('#ffffff', 0.30 * scale, -0.01 * scale, 0, 0.18 * scale,
      0.09 * scale, 0.05 * scale, { parent: g, material: mat, low: true, receive: false });
    this.animate(g, 'drift', 0.10, 0.16, x);
    return g;
  };
  Builder.prototype.tree = function (x, z, scale, leafHex) {
    var g = this.subgroup(x, -1.245, z, 'albero');
    this.cylinder('#7a5238', 0, 0.55 * scale, 0, 0.09 * scale,
      1.1 * scale, { parent: g, cast: true });
    this.cylinder('#7a5238', -0.20 * scale, 0.98 * scale, 0, 0.045 * scale,
      0.55 * scale, { parent: g, rz: 0.65, cast: true });
    this.cylinder('#7a5238', 0.20 * scale, 1.02 * scale, 0, 0.045 * scale,
      0.58 * scale, { parent: g, rz: -0.62, cast: true });
    var self = this;
    [[0, 1.48, 0.52], [-0.34, 1.28, 0.38], [0.34, 1.30, 0.40],
      [0, 1.18, 0.42]].forEach(function (crown, i) {
      var mesh = self.sphere(i % 2 ? '#2f9e5f' : (leafHex || '#43b581'),
        crown[0] * scale, crown[1] * scale, 0,
        crown[2] * scale, crown[2] * 0.82 * scale, crown[2] * 0.55 * scale,
        { parent: g, cast: true });
      self.animate(mesh, 'sway', 0.018, 0.8, i + x);
    });
    return g;
  };

  function buildSalotto(b) {
    b.backdrop('#f3dfcf');
    b.plane('#e8cdb8', -3.15, 0.95, -0.35, 5.2, 5.6, { ry: Math.PI / 2 });
    b.plane('#e8cdb8', 3.15, 0.95, -0.35, 5.2, 5.6, { ry: -Math.PI / 2 });
    b.floor('#b9825d');
    [-2.15, -1.55, -0.95, -0.35, 0.25, 0.85, 1.45].forEach(function (z) {
      b.box('#96684a', 0, -1.238, z, 9.6, 0.012, 0.025);
    });
    var rug = b.circle('#7ec8ff', 0, -1.226, -0.55, 1.25, 0.52, { rx: -Math.PI / 2 });
    b.circle('#dff4ff', 0, -1.220, -0.55, 0.92, 0.36, { rx: -Math.PI / 2 });
    rug.receiveShadow = true;

    // Finestra sinistra con tende e vista.
    var windowGroup = b.subgroup(-0.78, 1.28, -2.68, 'finestra');
    b.plane('#bfe6ff', 0, 0, 0, 0.86, 1.18,
      { parent: windowGroup, emissive: '#7cc7ff', emissiveIntensity: 0.28 });
    b.circle('#ffd94d', -0.22, 0.34, 0.012, 0.12, 0.12,
      { parent: windowGroup, basic: true });
    b.circle('#7ed491', -0.18, -0.48, 0.014, 0.34, 0.16, { parent: windowGroup });
    b.circle('#5fbf77', 0.24, -0.50, 0.016, 0.32, 0.15, { parent: windowGroup });
    b.box('#ffffff', 0, 0.62, 0.035, 0.96, 0.07, 0.07, { parent: windowGroup });
    b.box('#ffffff', 0, -0.62, 0.035, 0.96, 0.07, 0.07, { parent: windowGroup });
    b.box('#ffffff', -0.47, 0, 0.035, 0.07, 1.30, 0.07, { parent: windowGroup });
    b.box('#ffffff', 0.47, 0, 0.035, 0.07, 1.30, 0.07, { parent: windowGroup });
    b.box('#ffffff', 0, 0, 0.04, 0.045, 1.18, 0.05, { parent: windowGroup });
    b.box('#ffffff', 0, 0, 0.04, 0.86, 0.045, 0.05, { parent: windowGroup });
    [-0.58, 0.58].forEach(function (x) {
      var curtain = b.cylinder('#5b8fe0', x, 0, 0.08, 0.075, 1.34,
        { parent: windowGroup, depthScale: 0.45, cast: true });
      b.animate(curtain, 'sway', 0.018, 0.7, x);
    });
    b.interactive(windowGroup, 'finestra', 'Finestra del salotto', 'look_up', 'environment-change');

    // Quadro e orologio separati, sopra la zona centrale.
    var art = b.subgroup(0.34, 1.62, -2.70, 'quadro');
    b.box('#7c4a2d', 0, 0, 0, 0.62, 0.48, 0.05, { parent: art });
    b.plane('#e0f2fe', 0, 0, 0.032, 0.52, 0.38, { parent: art });
    b.circle('#38bdf8', -0.10, 0.07, 0.04, 0.11, 0.11, { parent: art });
    b.box('#43b581', 0.02, -0.11, 0.04, 0.40, 0.07, 0.02, { parent: art, rz: -0.08 });
    var clock = b.subgroup(0.84, 1.72, -2.70, 'orologio');
    b.cylinder('#7c4a2d', 0, 0, 0, 0.24, 0.06, { parent: clock, rx: Math.PI / 2 });
    b.cylinder('#fffaf0', 0, 0, 0.035, 0.20, 0.025, { parent: clock, rx: Math.PI / 2 });
    var hourHand = b.box('#334155', 0.035, 0.045, 0.06, 0.025, 0.13, 0.015,
      { parent: clock, rz: -0.7 });
    var minuteHand = b.box('#334155', -0.035, 0.065, 0.065, 0.018, 0.17, 0.015,
      { parent: clock, rz: 0.55 });
    b.animate(hourHand, 'clock-hour', 1, 0.018, 0);
    b.animate(minuteHand, 'clock-minute', 1, 0.22, 0);
    b.interactive(clock, 'orologio', 'Orologio del salotto', 'look_up', 'confirm');

    // Libreria sinistra, divano destro e poltrona: zone distinte.
    var shelf = b.subgroup(-0.84, -1.245, -2.28, 'libreria-salotto');
    b.box('#6b4a2f', 0, 0.86, -0.13, 0.68, 1.72, 0.06, { parent: shelf, cast: true });
    b.box('#6b4a2f', -0.32, 0.86, 0, 0.06, 1.72, 0.30, { parent: shelf, cast: true });
    b.box('#6b4a2f', 0.32, 0.86, 0, 0.06, 1.72, 0.30, { parent: shelf, cast: true });
    [0.04, 0.48, 0.92, 1.36, 1.70].forEach(function (y) {
      b.box('#6b4a2f', 0, y, 0, 0.68, 0.055, 0.30, { parent: shelf });
    });
    [0.08, 0.52, 0.96].forEach(function (y) {
      b.bookRow(0, y, 0, 6, 0.52, shelf);
    });

    function sofa(x, z, scale, hex, name) {
      var g = b.subgroup(x, -1.245, z, name);
      b.box(hex, 0, 0.34 * scale, 0, 1.05 * scale, 0.34 * scale, 0.48 * scale,
        { parent: g, cast: true });
      b.box(hex, 0, 0.72 * scale, -0.22 * scale, 1.05 * scale, 0.62 * scale,
        0.20 * scale, { parent: g, cast: true });
      [-0.58, 0.58].forEach(function (sx) {
        b.box(hex, sx * scale, 0.52 * scale, 0, 0.18 * scale, 0.62 * scale,
          0.52 * scale, { parent: g, cast: true });
      });
      [-0.27, 0.27].forEach(function (sx, i) {
        b.box(i ? '#ffd166' : '#f9a8d4', sx * scale, 0.58 * scale, -0.08 * scale,
          0.34 * scale, 0.34 * scale, 0.13 * scale,
          { parent: g, rz: i ? 0.10 : -0.10, cast: true });
      });
      [-0.42, 0.42].forEach(function (sx) {
        b.cylinder('#5b4632', sx * scale, 0.07 * scale, 0.16 * scale,
          0.035 * scale, 0.14 * scale, { parent: g });
      });
      return g;
    }
    var mainSofa = sofa(0.74, -2.05, 0.72, '#5b8fe0', 'divano');
    b.interactive(mainSofa, 'divano', 'Divano del salotto', 'sitting', 'sit');
    var chair = sofa(-0.80, -1.42, 0.50, '#fb7185', 'poltrona');
    chair.rotation.y = 0.22;
    b.interactive(chair, 'poltrona', 'Poltrona del salotto', 'sitting', 'sit');

    // Tavolino basso centrale, sotto i piedi e senza coprire il corpo.
    var table = b.subgroup(0, -1.245, -1.52, 'tavolino');
    b.cylinder('#8b5e3c', 0, 0.30, 0, 0.42, 0.07,
      { parent: table, depthScale: 0.62, cast: true });
    b.cylinder('#6b4a2f', 0, 0.14, 0, 0.045, 0.28, { parent: table });
    b.box('#ef476f', -0.14, 0.36, 0.02, 0.24, 0.035, 0.17,
      { parent: table, ry: -0.18 });
    b.cylinder('#ffffff', 0.20, 0.39, 0.03, 0.055, 0.10, { parent: table });
    b.interactive(table, 'tavolino', 'Tavolino con libro e tazza', 'think', 'confirm');

    var lamp = b.subgroup(0.94, -1.245, -1.34, 'lampada');
    b.cylinder('#475569', 0, 0.04, 0, 0.16, 0.07, { parent: lamp, cast: true });
    b.cylinder('#475569', 0, 0.68, 0, 0.025, 1.28, { parent: lamp });
    var shade = b.cone('#fff1c2', 0, 1.42, 0, 0.24, 0.34,
      { parent: lamp, emissive: '#ffd166', emissiveIntensity: 0.45, doubleSide: true, cast: true });
    var bulb = b.sphere('#fff7cc', 0, 1.32, 0.03, 0.07, 0.07, 0.07,
      { parent: lamp, emissive: '#ffd166', emissiveIntensity: 1.1 });
    var lampLight = b.pointLight('#ffd9a0', 0.72, 0.94, 0.18, -1.05, 4.5);
    lamp.userData.toggleLight = { light: lampLight, shade: shade, bulb: bulb, on: true };
    b.interactive(lamp, 'lampada', 'Lampada del salotto', 'think', 'toggle-on');
    var plant = b.plant(-0.94, -1.18, 0.62, '#d97757');
    b.interactive(plant, 'pianta', 'Pianta del salotto', 'hug', 'affection');
    b.pointLight('#ffe2b8', 0.38, 0, 1.9, -1.7, 6);
  }

  function buildGiardino(b) {
    b.backdrop('#aee7ff');
    b.circle('#ffd94d', 0.78, 1.78, -2.78, 0.26, 0.26, { basic: true });
    b.cloud(-0.62, 1.72, -2.74, 0.78);
    b.cloud(0.28, 2.02, -2.76, 0.58);
    b.sphere('#7ed491', -0.92, -0.72, -2.72, 0.92, 0.58, 0.08, { low: true });
    b.sphere('#5fbf77', 0.92, -0.78, -2.70, 0.95, 0.62, 0.08, { low: true });
    b.floor('#69c46f');
    [-2.0, -1.35, -0.7, -0.05, 0.6].forEach(function (z, i) {
      b.circle(i % 2 ? '#d9c7a7' : '#e8d8b8', (i % 2 ? 0.08 : -0.08),
        -1.232, z, 0.34, 0.20, { rx: -Math.PI / 2 });
    });
    // Staccionata posteriore, con spazio libero davanti.
    for (var i = 0; i < 11; i++) {
      var x = -1.05 + i * 0.21;
      b.box('#fff7e6', x, -0.72, -2.48, 0.13, 0.78, 0.07, { cast: true });
      b.cone('#fff7e6', x, -0.28, -2.48, 0.10, 0.16, { depthScale: 0.45 });
    }
    b.box('#f2dfc2', 0, -0.62, -2.44, 2.25, 0.09, 0.06);
    b.box('#f2dfc2', 0, -0.98, -2.44, 2.25, 0.09, 0.06);

    var leftTree = b.tree(-0.88, -1.72, 0.72, '#43b581');
    var rightTree = b.tree(0.90, -1.86, 0.64, '#34d399');
    b.interactive(leftTree, 'albero-sinistro', 'Albero del giardino', 'stretch', 'environment-change');
    b.interactive(rightTree, 'albero-destro', 'Albero fiorito del giardino', 'look_up', 'wonder');
    [[-0.84, -1.10], [0.84, -1.08], [-0.62, -2.08], [0.64, -2.12]].forEach(function (p, idx) {
      var bush = b.sphere(idx % 2 ? '#2f9e5f' : '#43b581', p[0], -1.02, p[1],
        0.34, 0.24, 0.24, { cast: true });
      b.animate(bush, 'sway', 0.012, 0.9, idx);
    });
    var flowerColors = ['#ef476f', '#ffd166', '#f15bb5', '#ffffff', '#9b5de5'];
    for (var f = 0; f < 34; f++) {
      var side = f % 2 ? 1 : -1;
      var fx = side * (0.50 + (f % 7) * 0.075);
      var fz = -0.72 - (f % 5) * 0.28;
      b.cylinder('#27824d', fx, -1.13, fz, 0.012, 0.22, { low: true });
      var head = b.sphere(flowerColors[f % flowerColors.length], fx, -0.99, fz,
        0.055, 0.045, 0.045, { low: true, emissive: flowerColors[f % flowerColors.length], emissiveIntensity: 0.08 });
      b.animate(head, 'sway', 0.018, 1.3, f * 0.37);
    }
    var bench = b.subgroup(0.74, -1.245, -1.42, 'panchina'); bench.scale.set(0.78, 0.78, 0.78);
    [-0.42, 0.42].forEach(function (x) {
      b.box('#475569', x, 0.22, 0.10, 0.07, 0.44, 0.07, { parent: bench, cast: true });
      b.box('#475569', x, 0.22, -0.16, 0.07, 0.44, 0.07, { parent: bench, cast: true });
    });
    [0.46, 0.72, 0.94].forEach(function (y, idx) {
      b.box('#a97850', 0, y, idx ? -0.20 : 0, 1.02, 0.09, idx ? 0.07 : 0.42,
        { parent: bench, cast: true });
    });
    b.interactive(bench, 'panchina', 'Panchina del giardino', 'sitting', 'sit');

    var birdhouse = b.subgroup(-0.74, -1.245, -1.38, 'casetta-uccelli'); birdhouse.scale.set(0.82, 0.82, 0.82);
    b.cylinder('#7a5238', 0, 0.55, 0, 0.035, 1.10, { parent: birdhouse, cast: true });
    b.box('#38bdf8', 0, 1.28, 0, 0.42, 0.48, 0.36, { parent: birdhouse, cast: true });
    b.cone('#ef476f', 0, 1.66, 0, 0.38, 0.30, { parent: birdhouse, depthScale: 0.82, cast: true });
    b.cylinder('#10233f', 0, 1.34, 0.19, 0.085, 0.035,
      { parent: birdhouse, rx: Math.PI / 2 });
    b.cylinder('#7a5238', 0, 1.14, 0.25, 0.025, 0.24,
      { parent: birdhouse, rx: Math.PI / 2 });
    b.interactive(birdhouse, 'casetta-uccelli', 'Casetta degli uccelli', 'wave', 'joy');

    var pond = b.circle('#38bdf8', -0.74, -1.226, -0.62, 0.40, 0.22,
      { rx: -Math.PI / 2, roughness: 0.25, metalness: 0.05, emissive: '#0ea5e9', emissiveIntensity: 0.12 });
    b.animate(pond, 'water', 0.025, 1.4, 0);
    b.sphere('#94a3b8', -0.46, -1.16, -0.72, 0.16, 0.09, 0.12, { cast: true });
    b.sphere('#cbd5e1', -0.98, -1.18, -0.50, 0.13, 0.07, 0.10, { cast: true });
    b.interactive(pond, 'laghetto', 'Laghetto del giardino', 'crouch', 'calm');

    var butterfly = b.subgroup(0.58, 0.42, -1.25, 'farfalla');
    b.cylinder('#334155', 0, 0, 0, 0.025, 0.24, { parent: butterfly, rz: Math.PI / 2 });
    var wingL = b.sphere('#f15bb5', -0.13, 0.04, 0, 0.16, 0.10, 0.025,
      { parent: butterfly, rz: 0.45, doubleSide: true });
    var wingR = b.sphere('#9b5de5', 0.13, 0.04, 0, 0.16, 0.10, 0.025,
      { parent: butterfly, rz: -0.45, doubleSide: true });
    b.animate(wingL, 'wing-left', 0.65, 9, 0);
    b.animate(wingR, 'wing-right', 0.65, 9, 0);
    b.animate(butterfly, 'orbit-small', 0.22, 0.55, 0);
    b.interactive(butterfly, 'farfalla', 'Farfalla del giardino', 'spin', 'wonder');
    b.pointLight('#fff3c4', 0.42, 1.2, 1.8, -1.6, 6);
  }

  function buildSpiaggia(b) {
    b.backdrop('#aee7ff');
    b.circle('#ffd94d', -0.78, 1.82, -2.78, 0.27, 0.27, { basic: true });
    b.cloud(0.48, 1.84, -2.74, 0.72);
    b.cloud(-0.12, 2.10, -2.76, 0.52);
    var sea = b.plane('#1597c9', 0, -0.28, -2.72, 10, 1.55,
      { roughness: 0.28, metalness: 0.04, emissive: '#0369a1', emissiveIntensity: 0.16 });
    b.plane('#38bdf8', 0, 0.28, -2.70, 10, 0.42, { opacity: 0.55, basic: true });
    for (var w = 0; w < 5; w++) {
      var wave = b.box('#e0f7ff', -0.92 + w * 0.46, -0.78 - (w % 2) * 0.20,
        -2.62, 0.48, 0.035, 0.035, { basic: true, opacity: 0.88 });
      b.animate(wave, 'wave-line', 0.10, 1.1, w * 0.8);
    }
    b.floor('#f2d49b');
    b.circle('#e8c98f', 0, -1.232, -0.42, 1.55, 0.58, { rx: -Math.PI / 2 });
    var shoreline = b.box('#ffffff', 0, -1.218, -1.72, 4.2, 0.018, 0.16,
      { basic: true, opacity: 0.82 });
    b.animate(shoreline, 'shoreline', 0.08, 0.8, 0);
    b.interactive(sea, 'mare', 'Mare della spiaggia', 'wave', 'environment-change');

    function palm(x, z, lean, scale) {
      var g = b.subgroup(x, -1.245, z, 'palma');
      for (var i = 0; i < 5; i++) {
        b.cylinder('#a97850', lean * i * 0.09 * scale, (0.28 + i * 0.42) * scale, 0,
          (0.085 - i * 0.008) * scale, 0.48 * scale,
          { parent: g, rz: -lean * 0.20, cast: true });
      }
      var topX = lean * 0.48 * scale, topY = 2.28 * scale;
      for (var leaf = 0; leaf < 7; leaf++) {
        var angle = leaf / 7 * Math.PI * 2;
        var mesh = b.sphere(leaf % 2 ? '#2f9e5f' : '#43b581',
          topX + Math.cos(angle) * 0.42 * scale,
          topY + Math.sin(angle) * 0.10 * scale,
          Math.sin(angle) * 0.10 * scale,
          0.48 * scale, 0.075 * scale, 0.10 * scale,
          { parent: g, rz: angle * 0.32, ry: -angle * 0.25, cast: true });
        b.animate(mesh, 'sway', 0.035, 0.9, leaf + x);
      }
      b.sphere('#7a5238', topX - 0.10 * scale, topY - 0.16 * scale, 0.05,
        0.10 * scale, 0.10 * scale, 0.10 * scale, { parent: g, cast: true });
      b.sphere('#7a5238', topX + 0.12 * scale, topY - 0.18 * scale, 0.03,
        0.09 * scale, 0.09 * scale, 0.09 * scale, { parent: g, cast: true });
      return g;
    }
    var palmL = palm(-0.90, -1.72, 1, 0.68);
    var palmR = palm(0.92, -1.92, -1, 0.60);
    b.interactive(palmL, 'palma-sinistra', 'Palma della spiaggia', 'stretch', 'environment-change');
    b.interactive(palmR, 'palma-destra', 'Palma piccola della spiaggia', 'look_up', 'wonder');

    var umbrella = b.subgroup(0.74, -1.245, -1.30, 'ombrellone'); umbrella.scale.set(0.86, 0.86, 0.86);
    b.cylinder('#ffffff', 0, 0.72, 0, 0.025, 1.44, { parent: umbrella, rz: -0.10, cast: true });
    var canopy = b.cone('#ef476f', 0.08, 1.50, 0, 0.72, 0.34,
      { parent: umbrella, depthScale: 0.62, doubleSide: true, cast: true });
    b.cone('#ffffff', 0.08, 1.52, 0.012, 0.46, 0.30,
      { parent: umbrella, depthScale: 0.62, doubleSide: true });
    b.animate(canopy, 'sway', 0.018, 0.8, 0);
    b.interactive(umbrella, 'ombrellone', 'Ombrellone della spiaggia', 'umbrella', 'confirm');
    b.box('#38bdf8', 0.64, -1.225, -0.82, 0.72, 0.025, 0.42, { ry: -0.12 });
    b.box('#ffffff', 0.64, -1.208, -0.82, 0.72, 0.012, 0.10, { ry: -0.12 });

    var bucket = b.subgroup(-0.70, -1.245, -0.92, 'secchiello');
    b.cylinder('#ffd166', 0, 0.18, 0, 0.20, 0.36, { parent: bucket, cast: true });
    b.cylinder('#f2d49b', 0, 0.38, 0, 0.17, 0.05, { parent: bucket });
    b.box('#ef476f', 0.28, 0.16, 0.05, 0.08, 0.34, 0.04, { parent: bucket, rz: -0.45 });
    b.box('#ef476f', 0.40, 0.03, 0.05, 0.20, 0.05, 0.14, { parent: bucket, rz: -0.15 });
    b.interactive(bucket, 'secchiello', 'Secchiello e paletta', 'pick_object', 'grasp');
    var ball = b.sphere('#ffffff', -0.50, -1.02, -0.62, 0.22, 0.22, 0.22, { cast: true });
    b.sphere('#ef476f', -0.56, -0.96, -0.43, 0.10, 0.13, 0.035, { low: true });
    b.sphere('#38bdf8', -0.40, -1.10, -0.43, 0.09, 0.11, 0.035, { low: true });
    b.animate(ball, 'bob', 0.018, 1.2, 0);
    b.interactive(ball, 'palla', 'Palla da spiaggia', 'kick', 'joy');

    var boat = b.subgroup(0.58, -0.48, -2.52, 'barca'); boat.scale.set(0.82, 0.82, 0.82);
    b.box('#ffffff', 0, 0, 0, 0.72, 0.16, 0.20, { parent: boat, cast: true });
    b.box('#ef476f', 0, 0.10, 0.02, 0.62, 0.08, 0.16, { parent: boat });
    b.cylinder('#7a5238', 0, 0.42, 0, 0.025, 0.72, { parent: boat });
    var sail = b.cone('#ffffff', 0.18, 0.48, 0.02, 0.28, 0.62,
      { parent: boat, depthScale: 0.08, rz: -0.18, doubleSide: true });
    b.animate(boat, 'boat', 0.045, 0.9, 0);
    b.animate(sail, 'sway', 0.025, 1.0, 0);
    b.interactive(boat, 'barca', 'Barca sul mare', 'wave', 'environment-change');

    var crab = b.subgroup(-0.84, -1.16, -0.48, 'granchio');
    b.sphere('#fb7185', 0, 0, 0, 0.20, 0.11, 0.14, { parent: crab, cast: true });
    [-1, 1].forEach(function (side) {
      b.sphere('#ef476f', side * 0.25, 0.05, 0.04, 0.11, 0.09, 0.09,
        { parent: crab, cast: true });
      for (var leg = 0; leg < 3; leg++) {
        b.cylinder('#ef476f', side * (0.20 + leg * 0.05), -0.06, -0.05 + leg * 0.06,
          0.018, 0.24, { parent: crab, rz: side * 1.05 });
      }
      b.sphere('#10233f', side * 0.07, 0.13, 0.10, 0.025, 0.025, 0.025,
        { parent: crab, low: true });
    });
    b.animate(crab, 'crab', 0.12, 0.65, 0);
    b.interactive(crab, 'granchio', 'Granchio della spiaggia', 'side_step', 'joy');
    [[-0.30, -0.48], [0.36, -0.58], [0.88, -0.52]].forEach(function (p, i) {
      b.sphere(i % 2 ? '#f9a8d4' : '#ffffff', p[0], -1.19, p[1],
        0.09, 0.045, 0.07, { low: true, rz: i * 0.4 });
    });
    b.pointLight('#fff0c2', 0.42, -1.1, 1.7, -1.5, 6);
  }

  function buildBiblioteca(b) {
    b.backdrop('#5b4032');
    b.plane('#4a3428', -3.15, 0.95, -0.35, 5.2, 5.6, { ry: Math.PI / 2 });
    b.plane('#4a3428', 3.15, 0.95, -0.35, 5.2, 5.6, { ry: -Math.PI / 2 });
    b.floor('#8a5a3b');
    [-2.1, -1.5, -0.9, -0.3, 0.3, 0.9].forEach(function (z) {
      b.box('#6f452c', 0, -1.238, z, 9.6, 0.012, 0.025);
    });
    b.circle('#7f1d3d', 0, -1.226, -0.58, 1.28, 0.54, { rx: -Math.PI / 2 });
    b.circle('#b45309', 0, -1.220, -0.58, 0.94, 0.38, { rx: -Math.PI / 2 });

    function shelfUnit(x, z, width, name) {
      var g = b.subgroup(x, -1.245, z, name);
      b.box('#4a2f22', 0, 1.18, -0.14, width, 2.36, 0.07, { parent: g, cast: true });
      b.box('#5b3a28', -width / 2, 1.18, 0, 0.07, 2.36, 0.34, { parent: g, cast: true });
      b.box('#5b3a28', width / 2, 1.18, 0, 0.07, 2.36, 0.34, { parent: g, cast: true });
      [0.04, 0.58, 1.12, 1.66, 2.20, 2.38].forEach(function (y) {
        b.box('#5b3a28', 0, y, 0, width, 0.06, 0.34, { parent: g });
      });
      [0.09, 0.63, 1.17, 1.71].forEach(function (y) {
        b.bookRow(0, y, 0, Math.max(5, Math.round(width * 8)), width - 0.16, g);
      });
      return g;
    }
    var shelfL = shelfUnit(-0.82, -2.34, 0.68, 'scaffale-sinistro');
    var shelfR = shelfUnit(0.82, -2.34, 0.68, 'scaffale-destro');
    b.interactive(shelfL, 'scaffale-sinistro', 'Scaffale della biblioteca', 'think', 'page');
    b.interactive(shelfR, 'scaffale-destro', 'Scaffale alto della biblioteca', 'look_up', 'page');

    // Finestra centrale ad arco, libera dagli scaffali.
    var win = b.subgroup(0, 1.34, -2.72, 'finestra-biblioteca');
    b.plane('#fde68a', 0, 0, 0, 0.72, 1.18,
      { parent: win, emissive: '#f59e0b', emissiveIntensity: 0.22 });
    b.circle('#fde68a', 0, 0.59, 0.005, 0.36, 0.36,
      { parent: win, emissive: '#f59e0b', emissiveIntensity: 0.22 });
    b.box('#3f2a20', -0.40, 0, 0.04, 0.07, 1.28, 0.07, { parent: win });
    b.box('#3f2a20', 0.40, 0, 0.04, 0.07, 1.28, 0.07, { parent: win });
    b.box('#3f2a20', 0, -0.62, 0.04, 0.86, 0.07, 0.07, { parent: win });
    b.box('#3f2a20', 0, 0, 0.045, 0.045, 1.18, 0.05, { parent: win });
    b.box('#3f2a20', 0, 0.12, 0.045, 0.72, 0.045, 0.05, { parent: win });
    b.interactive(win, 'finestra', 'Finestra della biblioteca', 'look_up', 'environment-change');

    var ladder = b.subgroup(0.58, -1.245, -1.92, 'scala'); ladder.scale.set(0.86, 0.86, 0.86);
    [-0.18, 0.18].forEach(function (x) {
      b.box('#8a5a3b', x, 0.92, 0, 0.055, 1.95, 0.055,
        { parent: ladder, rz: -0.10, cast: true });
    });
    for (var step = 0; step < 6; step++) {
      b.box('#a97850', -0.09 + step * 0.018, 0.28 + step * 0.28, 0.01,
        0.42, 0.045, 0.09, { parent: ladder, cast: true });
    }
    b.interactive(ladder, 'scala', 'Scala della biblioteca', 'stretch', 'wood');

    var chair = b.subgroup(-0.74, -1.245, -1.38, 'poltrona-lettura'); chair.scale.set(0.86, 0.86, 0.86);
    b.box('#7f1d3d', 0, 0.34, 0, 0.72, 0.34, 0.52, { parent: chair, cast: true });
    b.box('#7f1d3d', 0, 0.78, -0.24, 0.72, 0.76, 0.20, { parent: chair, cast: true });
    [-0.42, 0.42].forEach(function (x) {
      b.box('#991b45', x, 0.55, 0, 0.17, 0.62, 0.56, { parent: chair, cast: true });
    });
    b.box('#f59e0b', 0.12, 0.58, -0.10, 0.34, 0.34, 0.12,
      { parent: chair, rz: 0.12, cast: true });
    chair.rotation.y = 0.18;
    b.interactive(chair, 'poltrona', 'Poltrona da lettura', 'sitting', 'sit');

    var table = b.subgroup(0, -1.245, -1.48, 'tavolo-lettura');
    b.box('#5b3a28', 0, 0.42, 0, 0.92, 0.08, 0.46, { parent: table, cast: true });
    [-0.38, 0.38].forEach(function (x) {
      b.box('#4a2f22', x, 0.20, 0.14, 0.07, 0.40, 0.07, { parent: table });
      b.box('#4a2f22', x, 0.20, -0.14, 0.07, 0.40, 0.07, { parent: table });
    });
    var book = b.subgroup(-0.16, 0.50, 0.02, 'libro-aperto');
    table.add(book); book.position.set(-0.16, 0.50, 0.02);
    b.box('#fff7e6', -0.11, 0, 0, 0.24, 0.025, 0.30,
      { parent: book, rz: 0.06, ry: -0.12 });
    b.box('#fff7e6', 0.11, 0, 0, 0.24, 0.025, 0.30,
      { parent: book, rz: -0.06, ry: -0.12 });
    b.box('#7f1d3d', 0, -0.025, -0.01, 0.50, 0.025, 0.33,
      { parent: book, ry: -0.12 });
    b.animate(book, 'sway', 0.012, 0.7, 0);
    b.interactive(book, 'libro', 'Libro aperto della biblioteca', 'think', 'page');
    var lamp = b.subgroup(0.34, 0.46, -0.05, 'lampada-biblioteca');
    table.add(lamp); lamp.position.set(0.34, 0.46, -0.05);
    b.cylinder('#334155', 0, 0.03, 0, 0.11, 0.05, { parent: lamp });
    b.cylinder('#334155', 0, 0.24, 0, 0.018, 0.42, { parent: lamp });
    var shade = b.cone('#f59e0b', 0, 0.52, 0, 0.19, 0.24,
      { parent: lamp, emissive: '#f59e0b', emissiveIntensity: 0.55, doubleSide: true, cast: true });
    var bulb = b.sphere('#fff7cc', 0, 0.45, 0.02, 0.055, 0.055, 0.055,
      { parent: lamp, emissive: '#ffd166', emissiveIntensity: 1.2 });
    var lampLight = b.pointLight('#ffc98a', 0.85, 0.34, -0.28, -1.25, 4.5);
    lamp.userData.toggleLight = { light: lampLight, shade: shade, bulb: bulb, on: true };
    b.animate(bulb, 'pulse', 0.035, 1.6, 0);
    b.interactive(lamp, 'lampada', 'Lampada da lettura', 'think', 'toggle-on');
    b.interactive(table, 'tavolo', 'Tavolo da lettura', 'think', 'page');

    var globe = b.subgroup(0.78, -1.245, -1.28, 'mappamondo'); globe.scale.set(0.88, 0.88, 0.88);
    b.cylinder('#5b3a28', 0, 0.08, 0, 0.24, 0.12, { parent: globe, cast: true });
    b.cylinder('#8a5a3b', 0, 0.38, 0, 0.035, 0.52, { parent: globe });
    var earth = b.sphere('#38bdf8', 0, 0.82, 0, 0.34, 0.34, 0.34,
      { parent: globe, cast: true, roughness: 0.55 });
    [[-0.14, 0.92, 0.28], [0.16, 0.72, 0.28], [0.02, 1.02, 0.27]].forEach(function (p) {
      b.sphere('#43b581', p[0], p[1], p[2], 0.13, 0.09, 0.035,
        { parent: globe, low: true });
    });
    var meridian = b.mesh('torus', b.mat('#d6a85c', { metalness: 0.45, roughness: 0.35 }),
      0, 0.82, 0, 0.38, 0.38, 0.38, { parent: globe, ry: 0.45 });
    b.animate(earth, 'spin-y', 1, 0.35, 0);
    b.animate(meridian, 'spin-y', 1, 0.35, 0);
    b.interactive(globe, 'mappamondo', 'Mappamondo della biblioteca', 'spin', 'wonder');

    var clock = b.subgroup(-0.54, 1.78, -2.70, 'orologio-biblioteca');
    b.cylinder('#3f2a20', 0, 0, 0, 0.22, 0.06, { parent: clock, rx: Math.PI / 2 });
    b.cylinder('#fff7e6', 0, 0, 0.035, 0.18, 0.025, { parent: clock, rx: Math.PI / 2 });
    var bibHour = b.box('#334155', 0.025, 0.035, 0.06, 0.02, 0.10, 0.012,
      { parent: clock, rz: -0.8 });
    var bibMinute = b.box('#334155', -0.03, 0.05, 0.065, 0.015, 0.14, 0.012,
      { parent: clock, rz: 0.6 });
    b.animate(bibHour, 'clock-hour', 1, 0.018, 0);
    b.animate(bibMinute, 'clock-minute', 1, 0.22, 0);
    var pendulum = b.cylinder('#d6a85c', 0, -0.34, 0.02, 0.018, 0.42,
      { parent: clock, metalness: 0.4, roughness: 0.35 });
    b.sphere('#d6a85c', 0, -0.58, 0.02, 0.07, 0.07, 0.035,
      { parent: clock, metalness: 0.4, roughness: 0.35 });
    b.animate(pendulum, 'pendulum', 0.22, 1.5, 0);
    b.interactive(clock, 'orologio', 'Orologio a pendolo', 'look_up', 'clock');
    b.pointLight('#ffd9a0', 0.35, 0, 1.8, -1.7, 6);
  }

  function buildSpazio(b) {
    b.backdrop('#07111f', { basic: true });
    b.floor('#16233f', { roughness: 0.42, metalness: 0.35 });
    var platform = b.circle('#1e3a5f', 0, -1.228, -0.62, 1.45, 0.62,
      { rx: -Math.PI / 2, roughness: 0.35, metalness: 0.45,
        emissive: '#0ea5e9', emissiveIntensity: 0.10 });
    b.mesh('torus', b.mat('#38bdf8', { emissive: '#38bdf8', emissiveIntensity: 0.8, basic: true }),
      0, -1.205, -0.62, 1.08, 0.46, 1, { rx: Math.PI / 2 });
    b.mesh('torus', b.mat('#818cf8', { emissive: '#818cf8', emissiveIntensity: 0.65, basic: true }),
      0, -1.198, -0.62, 0.72, 0.30, 1, { rx: Math.PI / 2 });
    b.interactive(platform, 'piattaforma', 'Piattaforma spaziale', 'jump', 'environment-change');
    [-1.55, -1.05, 1.05, 1.55].forEach(function (x) {
      b.box('#24365f', x, -1.232, -0.62, 0.035, 0.012, 1.35,
        { emissive: '#0ea5e9', emissiveIntensity: 0.22 });
    });
    [-1.62, -1.18, -0.74].forEach(function (z) {
      b.box('#24365f', 0, -1.230, z, 3.35, 0.012, 0.035,
        { emissive: '#818cf8', emissiveIntensity: 0.16 });
    });
    var crate = b.subgroup(-0.90, -1.245, -0.72, 'cassa-spaziale');
    b.box('#334155', 0, 0.20, 0, 0.42, 0.40, 0.34,
      { parent: crate, metalness: 0.35, roughness: 0.45, cast: true });
    b.box('#38bdf8', 0, 0.42, 0.18, 0.34, 0.045, 0.02,
      { parent: crate, emissive: '#38bdf8', emissiveIntensity: 0.55 });
    b.box('#f59e0b', 0.10, 0.20, 0.185, 0.12, 0.12, 0.02, { parent: crate });
    b.interactive(crate, 'cassa', 'Cassa spaziale', 'pick_object', 'grasp');
    var antenna = b.subgroup(0.94, -1.245, -0.78, 'antenna');
    b.cylinder('#475569', 0, 0.42, 0, 0.025, 0.84, { parent: antenna, cast: true });
    b.sphere('#e2e8f0', 0, 0.92, 0, 0.24, 0.24, 0.08,
      { parent: antenna, metalness: 0.35, roughness: 0.4, cast: true });
    var antennaLight = b.sphere('#06d6a0', 0, 1.08, 0.05, 0.045, 0.045, 0.045,
      { parent: antenna, emissive: '#06d6a0', emissiveIntensity: 1.2 });
    b.animate(antennaLight, 'pulse', 0.25, 2.4, 0);
    b.interactive(antenna, 'antenna', 'Antenna spaziale', 'wave', 'beacon');

    // Stelle come Points: molte luci, un solo draw call.
    var starCount = context.compact ? 180 : 280;
    var positions = new Float32Array(starCount * 3);
    var seed = 123456789;
    function rand() {
      seed = (seed * 1664525 + 1013904223) >>> 0;
      return seed / 4294967296;
    }
    for (var i = 0; i < starCount; i++) {
      positions[i * 3] = -3.4 + rand() * 6.8;
      positions[i * 3 + 1] = -0.9 + rand() * 3.8;
      positions[i * 3 + 2] = -2.78 + rand() * 0.08;
    }
    var starGeometry = new b.THREE.BufferGeometry();
    starGeometry.setAttribute('position',
      new b.THREE.BufferAttribute(positions, 3));
    var stars = new b.THREE.Points(starGeometry,
      new b.THREE.PointsMaterial({ color: color('#ffffff'), size: 0.035,
        transparent: true, opacity: 0.92 }));
    stars.name = 'stelle';
    b.group.add(stars);
    b.animate(stars, 'twinkle', 0.16, 1.4, 0);

    var planet = b.subgroup(-0.72, 1.28, -2.48, 'pianeta'); planet.scale.set(0.86, 0.86, 0.86);
    var planetBall = b.sphere('#7c6ff0', 0, 0, 0, 0.52, 0.52, 0.42,
      { parent: planet, roughness: 0.62, emissive: '#4338ca', emissiveIntensity: 0.18 });
    b.sphere('#38bdf8', -0.18, 0.16, 0.39, 0.24, 0.13, 0.035,
      { parent: planet, low: true, opacity: 0.82 });
    b.sphere('#f9a8d4', 0.22, -0.14, 0.39, 0.20, 0.10, 0.035,
      { parent: planet, low: true, opacity: 0.82 });
    var ring = b.mesh('torus', b.mat('#fbbf24', { emissive: '#f59e0b', emissiveIntensity: 0.35 }),
      0, -0.03, 0, 0.78, 0.78, 0.78, { parent: planet, rx: Math.PI / 2.35, rz: -0.18 });
    b.animate(planetBall, 'spin-y', 1, 0.12, 0);
    b.animate(ring, 'ring', 0.035, 0.55, 0);
    b.animate(planet, 'bob', 0.035, 0.45, 0);
    b.interactive(planet, 'pianeta', 'Pianeta con anelli', 'look_up', 'wonder');

    var moon = b.subgroup(0.80, 1.72, -2.58, 'luna');
    b.sphere('#e2e8f0', 0, 0, 0, 0.30, 0.30, 0.24,
      { parent: moon, roughness: 0.95, emissive: '#cbd5e1', emissiveIntensity: 0.10 });
    [[-0.10, 0.08], [0.12, -0.06], [0.02, 0.17]].forEach(function (p) {
      b.circle('#94a3b8', p[0], p[1], 0.235, 0.055, 0.055, { parent: moon, low: true });
    });
    b.animate(moon, 'bob', 0.025, 0.38, 1.4);
    b.interactive(moon, 'luna', 'Luna dello spazio', 'bow', 'calm');

    var rocket = b.subgroup(0.80, -1.245, -1.72, 'razzo'); rocket.scale.set(0.88, 0.88, 0.88);
    b.cylinder('#e2e8f0', 0, 0.78, 0, 0.24, 1.05,
      { parent: rocket, roughness: 0.35, metalness: 0.25, cast: true });
    b.cone('#ef476f', 0, 1.55, 0, 0.25, 0.52, { parent: rocket, cast: true });
    b.cylinder('#38bdf8', 0, 0.98, 0.22, 0.11, 0.045,
      { parent: rocket, rx: Math.PI / 2, emissive: '#38bdf8', emissiveIntensity: 0.45 });
    [-1, 1].forEach(function (side) {
      b.box('#ef476f', side * 0.30, 0.34, 0, 0.16, 0.52, 0.08,
        { parent: rocket, rz: side * -0.18, cast: true });
    });
    var flame = b.cone('#f59e0b', 0, 0.10, 0, 0.16, 0.34,
      { parent: rocket, rx: Math.PI, emissive: '#f97316', emissiveIntensity: 1.0, opacity: 0.9 });
    b.animate(flame, 'flame', 0.18, 7, 0);
    b.animate(rocket, 'bob', 0.018, 1.1, 0);
    b.interactive(rocket, 'razzo', 'Razzo dello spazio', 'jump', 'excited');

    var consoleGroup = b.subgroup(-0.78, -1.245, -1.42, 'console'); consoleGroup.scale.set(0.88, 0.88, 0.88);
    b.box('#1e3a5f', 0, 0.42, 0, 0.78, 0.72, 0.34,
      { parent: consoleGroup, roughness: 0.4, metalness: 0.35, cast: true });
    var screen = b.plane('#0ea5e9', 0, 0.66, 0.185, 0.58, 0.34,
      { parent: consoleGroup, emissive: '#38bdf8', emissiveIntensity: 0.75 });
    b.box('#e0f7ff', -0.12, 0.70, 0.20, 0.28, 0.035, 0.012, { parent: consoleGroup, basic: true });
    b.box('#a5f3fc', 0.08, 0.58, 0.20, 0.34, 0.025, 0.012, { parent: consoleGroup, basic: true });
    ['#ef476f', '#ffd166', '#06d6a0'].forEach(function (hex, idx) {
      var button = b.cylinder(hex, -0.20 + idx * 0.20, 0.28, 0.20, 0.055, 0.035,
        { parent: consoleGroup, rx: Math.PI / 2, emissive: hex, emissiveIntensity: 0.7 });
      b.animate(button, 'pulse', 0.10, 2.2, idx);
    });
    b.animate(screen, 'screen', 0.08, 1.8, 0);
    b.interactive(consoleGroup, 'console', 'Console spaziale', 'think', 'beacon');

    var satellite = b.subgroup(0.42, 1.18, -2.28, 'satellite'); satellite.scale.set(0.82, 0.82, 0.82);
    b.box('#cbd5e1', 0, 0, 0, 0.34, 0.24, 0.24,
      { parent: satellite, metalness: 0.45, roughness: 0.35, cast: true });
    [-0.48, 0.48].forEach(function (x) {
      b.box('#2563eb', x, 0, 0, 0.58, 0.30, 0.035,
        { parent: satellite, metalness: 0.25, roughness: 0.4, cast: true });
      b.box('#93c5fd', x, 0, 0.025, 0.48, 0.035, 0.012, { parent: satellite, basic: true });
    });
    b.cylinder('#94a3b8', 0, -0.28, 0, 0.025, 0.34, { parent: satellite });
    var beacon = b.sphere('#ef476f', 0, -0.48, 0, 0.055, 0.055, 0.055,
      { parent: satellite, emissive: '#ef476f', emissiveIntensity: 1.4 });
    b.animate(satellite, 'orbit-wide', 0.28, 0.32, 0);
    b.animate(beacon, 'pulse', 0.35, 2.6, 0);
    b.interactive(satellite, 'satellite', 'Satellite dello spazio', 'wave', 'beacon');

    [[-0.96, -0.72, -2.05, 0.24], [0.98, -0.86, -2.18, 0.28],
      [-0.72, 1.98, -2.55, 0.16], [0.28, -1.02, -2.30, 0.20]].forEach(function (p, idx) {
      var rock = b.sphere(idx % 2 ? '#64748b' : '#7c8798', p[0], p[1], p[2],
        p[3], p[3] * 0.78, p[3] * 0.72, { low: true, cast: true, roughness: 1 });
      b.animate(rock, 'asteroid', 0.035, 0.45 + idx * 0.08, idx);
    });
    [-0.94, 0.94].forEach(function (x, idx) {
      var pillar = b.subgroup(x, -1.245, -1.08, 'pilastro-luce');
      b.cylinder('#1e3a5f', 0, 0.55, 0, 0.09, 1.10,
        { parent: pillar, metalness: 0.4, roughness: 0.35, cast: true });
      var orb = b.sphere(idx ? '#f472b6' : '#38bdf8', 0, 1.22, 0,
        0.13, 0.13, 0.13, { parent: pillar,
          emissive: idx ? '#ec4899' : '#0ea5e9', emissiveIntensity: 1.1 });
      b.animate(orb, 'pulse', 0.12, 1.8, idx * 1.7);
      b.interactive(pillar, idx ? 'luce-rosa' : 'luce-azzurra',
        idx ? 'Luce rosa spaziale' : 'Luce azzurra spaziale', 'arms_up', 'wonder');
    });
    var comet = b.subgroup(-0.18, 2.05, -2.62, 'cometa');
    b.sphere('#e0f7ff', 0, 0, 0, 0.09, 0.09, 0.09,
      { parent: comet, basic: true });
    b.cone('#7dd3fc', -0.34, -0.10, 0, 0.10, 0.68,
      { parent: comet, rz: Math.PI / 2.25, basic: true, opacity: 0.55 });
    b.animate(comet, 'comet', 0.55, 0.22, 0);
    b.interactive(comet, 'cometa', 'Cometa dello spazio', 'look_up', 'wonder');
    b.pointLight('#8be9ff', 0.65, 0, 1.5, -1.5, 6);
  }

  var BUILDERS = {
    salotto: buildSalotto,
    giardino: buildGiardino,
    spiaggia: buildSpiaggia,
    biblioteca: buildBiblioteca,
    spazio: buildSpazio
  };

  function build(id) {
    id = normalize(id);
    if (groups[id]) return groups[id];
    var builder = new Builder(id);
    BUILDERS[id](builder);
    builder.group.traverse(function (object) {
      if (object.isMesh && object.receiveShadow !== false) object.receiveShadow = true;
    });
    groups[id] = builder.group;
    animations[id] = builder.animations;
    interactives[id] = builder.interactives;
    built[id] = true;
    context.scene.add(builder.group);
    return builder.group;
  }

  function applyLighting(id) {
    if (!context || !context.lights) return;
    var lights = context.lights;
    if (!active) {
      lights.hemi.color.copy(color('#eaf6ff'));
      lights.hemi.groundColor.copy(color('#3a5fa8'));
      lights.hemi.intensity = 0.55;
      lights.key.color.copy(color('#fff6ea')); lights.key.intensity = 0.95;
      lights.fill.color.copy(color('#91c9ff')); lights.fill.intensity = 0.45;
      lights.rim.color.copy(color('#9fd8ff')); lights.rim.intensity = 0.8;
      context.scene.fog = null;
      return;
    }
    var light = definition(id).light;
    lights.hemi.color.copy(color(light.hemi[0]));
    lights.hemi.groundColor.copy(color(light.hemi[1]));
    lights.hemi.intensity = light.hemi[2];
    lights.key.color.copy(color(light.key[0])); lights.key.intensity = light.key[1];
    lights.fill.color.copy(color(light.fill[0])); lights.fill.intensity = light.fill[1];
    lights.rim.color.copy(color(light.rim[0])); lights.rim.intensity = light.rim[1];
    context.scene.fog = light.fog
      ? new context.THREE.Fog(color(light.fog[0]), light.fog[1], light.fog[2])
      : null;
  }

  function setEnvironment(id, isActive) {
    if (!context) return false;
    activeId = normalize(id);
    active = !!isActive;
    IDS.forEach(function (key) {
      if (groups[key]) groups[key].visible = active && key === activeId;
    });
    if (active) build(activeId).visible = true;
    applyLighting(activeId);
    if (document.body) {
      document.body.dataset.environment3d = active ? activeId : '';
      document.body.dataset.environment3dAudio = active ? definition(activeId).audio : '';
      document.body.dataset.environment3dLabel = active ? definition(activeId).label : '';
    }
    if (active && window.__robottinoSpatialAudio &&
        typeof window.__robottinoSpatialAudio.setEnvironment === 'function') {
      window.__robottinoSpatialAudio.setEnvironment(definition(activeId).audio, 'virtuale');
    }
    return true;
  }

  function update(elapsed) {
    if (!active || !activeId || document.hidden) return;
    var list = animations[activeId] || [];
    for (var i = 0; i < list.length; i++) {
      var item = list[i], o = item.object, base = item.base;
      var wave = Math.sin(elapsed * item.speed + item.phase);
      var wave2 = Math.cos(elapsed * item.speed + item.phase);
      switch (item.kind) {
        case 'sway': o.rotation.z = base.rz + wave * item.amount; break;
        case 'drift': o.position.x = base.x + wave * item.amount; break;
        case 'bob': o.position.y = base.y + wave * item.amount; break;
        case 'water':
          o.scale.x = base.sx * (1 + wave * item.amount);
          o.scale.y = base.sy * (1 + wave2 * item.amount);
          break;
        case 'wave-line': o.position.x = base.x + wave * item.amount; break;
        case 'shoreline': o.position.z = base.z + wave * item.amount; break;
        case 'boat':
          o.position.y = base.y + wave * item.amount;
          o.rotation.z = base.rz + wave2 * 0.035;
          break;
        case 'crab': o.position.x = base.x + wave * item.amount; break;
        case 'wing-left': o.rotation.y = base.ry + Math.abs(wave) * item.amount; break;
        case 'wing-right': o.rotation.y = base.ry - Math.abs(wave) * item.amount; break;
        case 'orbit-small':
          o.position.x = base.x + Math.sin(elapsed * item.speed + item.phase) * item.amount;
          o.position.y = base.y + Math.cos(elapsed * item.speed * 1.7 + item.phase) * 0.10;
          break;
        case 'orbit-wide':
          o.position.x = base.x + Math.sin(elapsed * item.speed + item.phase) * item.amount;
          o.position.y = base.y + Math.cos(elapsed * item.speed + item.phase) * 0.08;
          o.rotation.z = base.rz + wave2 * 0.05;
          break;
        case 'clock-hour': o.rotation.z = base.rz - elapsed * item.speed; break;
        case 'clock-minute': o.rotation.z = base.rz - elapsed * item.speed; break;
        case 'pendulum': o.rotation.z = base.rz + wave * item.amount; break;
        case 'spin-y': o.rotation.y = base.ry + elapsed * item.speed; break;
        case 'ring': o.rotation.z = base.rz + wave * item.amount; break;
        case 'asteroid':
          o.position.y = base.y + wave * item.amount;
          o.rotation.y = base.ry + elapsed * item.speed * 0.35;
          o.rotation.z = base.rz + wave2 * 0.04;
          break;
        case 'pulse': {
          var pulseScale = 1 + Math.max(0, wave) * item.amount;
          o.scale.set(base.sx * pulseScale, base.sy * pulseScale, base.sz * pulseScale);
          break;
        }
        case 'flame':
          o.scale.y = base.sy * (1 + wave * item.amount);
          o.scale.x = base.sx * (1 - wave * item.amount * 0.35);
          break;
        case 'screen':
          if (o.material) o.material.emissiveIntensity = 0.75 + wave * item.amount;
          break;
        case 'twinkle':
          if (o.material) o.material.opacity = 0.82 + wave * item.amount;
          break;
        case 'comet':
          o.position.x = base.x + Math.sin(elapsed * item.speed + item.phase) * item.amount;
          o.position.y = base.y + Math.cos(elapsed * item.speed + item.phase) * 0.10;
          break;
      }
    }
    var now = performance.now ? performance.now() : Date.now();
    pulse = pulse.filter(function (entry) {
      var age = (now - entry.started) / 650;
      if (age >= 1) {
        entry.object.scale.copy(entry.baseScale);
        return false;
      }
      var amount = 1 + Math.sin(age * Math.PI) * 0.07;
      entry.object.scale.set(entry.baseScale.x * amount,
        entry.baseScale.y * amount, entry.baseScale.z * amount);
      return true;
    });
  }

  function findInteractiveRoot(object) {
    var current = object;
    while (current) {
      if (current.userData && current.userData.environmentInteraction) return current;
      current = current.parent;
    }
    return null;
  }
  function triggerInteraction(root) {
    if (!root || !root.userData.environmentInteraction) return false;
    var data = root.userData.environmentInteraction;
    lastInteraction = Object.assign({}, data, { at: Date.now() });
    pulse.push({ object: root, baseScale: root.scale.clone(),
      started: performance.now ? performance.now() : Date.now() });
    if (root.userData.toggleLight) {
      var toggle = root.userData.toggleLight;
      toggle.on = !toggle.on;
      toggle.light.intensity = toggle.on ? 0.8 : 0;
      if (toggle.shade.material) toggle.shade.material.emissiveIntensity = toggle.on ? 0.55 : 0.03;
      if (toggle.bulb.material) toggle.bulb.material.emissiveIntensity = toggle.on ? 1.2 : 0.02;
      data = Object.assign({}, data, { sound: toggle.on ? 'toggle-on' : 'toggle-off' });
    }
    if (typeof window.__robottinoSetMotion === 'function') {
      window.__robottinoSetMotion(data.motion);
    }
    if (window.__robottinoSpatialAudio &&
        typeof window.__robottinoSpatialAudio.play === 'function') {
      window.__robottinoSpatialAudio.play(data.sound, {
        category: 'environment', cooldown: 250,
        position: {
          x: data.position.x,
          y: Math.max(-0.8, Math.min(0.9, data.position.y * 0.45)),
          z: -1.8 + Math.max(-0.8, Math.min(0.8, data.position.z * 0.22))
        }
      });
    }
    var status = document.getElementById('backgroundStatus');
    if (status) status.textContent = '✓ ' + data.label + ': Robottino reagisce.';
    if (document.body) {
      document.body.dataset.environment3dInteraction = data.environment + ':' + data.id;
    }
    return true;
  }
  function interact(id) {
    if (!active || !activeId) return false;
    var list = interactives[activeId] || [];
    for (var i = 0; i < list.length; i++) {
      var data = list[i].userData.environmentInteraction;
      if (data && data.id === id) return triggerInteraction(list[i]);
    }
    return false;
  }
  function bindPointer() {
    if (!context || !context.renderer || !context.renderer.domElement) return;
    var canvas = context.renderer.domElement;
    canvas.addEventListener('pointerdown', function (event) {
      pointerStart = { x: event.clientX, y: event.clientY, at: Date.now() };
    }, { passive: true });
    canvas.addEventListener('pointerup', function (event) {
      if (!active || !pointerStart) return;
      var moved = Math.hypot(event.clientX - pointerStart.x,
        event.clientY - pointerStart.y);
      var duration = Date.now() - pointerStart.at;
      pointerStart = null;
      if (moved > 14 || duration > 650) return;
      var rect = canvas.getBoundingClientRect();
      var pointer = new context.THREE.Vector2(
        ((event.clientX - rect.left) / Math.max(1, rect.width)) * 2 - 1,
        -((event.clientY - rect.top) / Math.max(1, rect.height)) * 2 + 1);
      raycaster.setFromCamera(pointer, context.camera);
      var hits = raycaster.intersectObjects(interactives[activeId] || [], true);
      if (hits.length) triggerInteraction(findInteractiveRoot(hits[0].object));
    }, { passive: true });
  }

  function stats(id) {
    id = normalize(id || activeId);
    if (!groups[id]) return { id: id, built: false, meshes: 0, interactives: 0, animations: 0 };
    var meshes = 0, lights = 0, shadowCasters = 0;
    groups[id].traverse(function (object) {
      if (object.isMesh || object.isPoints) meshes++;
      if (object.isLight) lights++;
      if (object.castShadow) shadowCasters++;
    });
    return {
      id: id, built: true, meshes: meshes, lights: lights,
      shadowCasters: shadowCasters,
      interactives: (interactives[id] || []).length,
      animations: (animations[id] || []).length
    };
  }
  function getState() {
    return {
      active: active,
      environment: active ? activeId : null,
      label: active ? definition(activeId).label : null,
      audioEnvironment: active ? definition(activeId).audio : null,
      built: IDS.filter(function (id) { return !!built[id]; }),
      stats: activeId ? stats(activeId) : null,
      lastInteraction: lastInteraction ? Object.assign({}, lastInteraction) : null
    };
  }

  function init() {
    context = window.__robottinoEnvironmentScene || null;
    if (!context || !context.THREE || !context.scene) return false;
    raycaster = new context.THREE.Raycaster();
    bindPointer();
    var mode = document.body && document.body.dataset.backgroundMode;
    var selected = document.body && document.body.dataset.environment3d;
    if (mode === 'ambiente3d' && selected) setEnvironment(selected, true);
    return true;
  }

  window.__robottinoEnvironments3D = {
    definitions: DEFINITIONS,
    ids: IDS.slice(),
    setEnvironment: setEnvironment,
    update: update,
    interact: interact,
    getState: getState,
    stats: stats,
    buildAllForTest: function () {
      IDS.forEach(function (id) { build(id); });
      return IDS.map(stats);
    },
    _test: { init: init, groups: groups, interactives: interactives }
  };
  if (!init()) document.addEventListener('DOMContentLoaded', init, { once: true });
})();
