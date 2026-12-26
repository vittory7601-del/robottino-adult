import assert from 'node:assert/strict';
import fs from 'node:fs';
import vm from 'node:vm';

const source = fs.readFileSync(new URL('../app/src/avatar/environments-3d.js', import.meta.url), 'utf8');
const sheet = fs.readFileSync(new URL('../app/src/avatar/scheda-gemini-voce-libera.html', import.meta.url), 'utf8');
const frame = fs.readFileSync(new URL('../app/src/avatar/AvatarFrame.tsx', import.meta.url), 'utf8');
const audio = fs.readFileSync(new URL('../app/src/avatar/spatial-audio.js', import.meta.url), 'utf8');
const preview = fs.readFileSync(new URL('../anteprima-behavior-engine.html', import.meta.url), 'utf8');

assert.ok(frame.includes("environments-3d.js?raw"), 'app importa ambienti 3D');
assert.ok(frame.includes('robottinoEnvironments3DV1'), 'app inietta ambienti 3D');
assert.ok(preview.includes(source), 'anteprima incorpora esattamente environments-3d.js');
assert.ok(sheet.includes('__robottinoEnvironmentScene'), 'scheda espone scena reale');
assert.ok(sheet.includes('__robottinoEnvironments3D.update(elapsed, dt)'), 'animazioni ambienti nel loop reale');
for (const id of ['salotto', 'giardino', 'spiaggia', 'biblioteca', 'spazio']) {
  assert.ok(sheet.includes(`data-environment-3d="${id}"`), `UI ${id}`);
  assert.ok(sheet.includes(`'${id}'`), `stato ${id}`);
}
assert.match(sheet, /COMMAND_ENVIRONMENTS_3D/);
assert.match(sheet, /mode: 'ambiente3d'/);
assert.match(sheet, /environment3d: \['salotto', 'giardino', 'spiaggia', 'biblioteca', 'spazio'\]/);
assert.match(audio, /environment3dAudio/);
assert.match(audio, /salotto: 'salotto-moderno'/);
assert.match(audio, /spazio: 'ambiente-spaziale'/);
assert.ok(!sheet.includes('b.dataset.environment3d'), 'dataset data-environment-3d letto con getAttribute');
assert.ok(!audio.includes('element.dataset.environment3d'), 'audio legge data-environment-3d con getAttribute');
assert.ok(!/https?:\/\/|\.(?:glb|gltf|obj|png|jpg|webp)\b/.test(source),
  'ambienti procedurali senza asset esterni');

class Vec {
  constructor(x = 0, y = 0, z = 0) { this.x = x; this.y = y; this.z = z; }
  set(x, y, z) { this.x = x; this.y = y; this.z = z; return this; }
  clone() { return new Vec(this.x, this.y, this.z); }
  copy(other) { this.x = other.x; this.y = other.y; this.z = other.z; return this; }
}
class Color {
  constructor(value) { this.value = value; }
  copy(other) { this.value = other.value ?? other; return this; }
}
class Object3D {
  constructor() {
    this.children = []; this.parent = null; this.userData = {};
    this.position = new Vec(); this.rotation = new Vec(); this.scale = new Vec(1, 1, 1);
    this.visible = true; this.name = ''; this.castShadow = false; this.receiveShadow = false;
  }
  add(child) { child.parent = this; this.children.push(child); return this; }
  traverse(fn) { fn(this); this.children.forEach((child) => child.traverse(fn)); }
}
class Group extends Object3D {}
class Mesh extends Object3D {
  constructor(geometry, material) { super(); this.geometry = geometry; this.material = material; this.isMesh = true; }
}
class Points extends Object3D {
  constructor(geometry, material) { super(); this.geometry = geometry; this.material = material; this.isPoints = true; }
}
class Light extends Object3D {
  constructor(colorValue, intensity) {
    super(); this.color = new Color(colorValue); this.intensity = intensity; this.isLight = true;
    this.groundColor = new Color('#000');
  }
  positionSet() {}
}
class Geometry { setAttribute() {} }
class Material { constructor(params = {}) { Object.assign(this, params); } }
const THREE = {
  Group, Mesh, Points, Color, Vector2: Vec,
  BoxGeometry: Geometry, SphereGeometry: Geometry, CylinderGeometry: Geometry,
  ConeGeometry: Geometry, TorusGeometry: Geometry, CircleGeometry: Geometry,
  PlaneGeometry: Geometry, BufferGeometry: Geometry,
  BufferAttribute: class { constructor(values, size) { this.values = values; this.size = size; } },
  MeshStandardMaterial: Material, MeshBasicMaterial: Material, PointsMaterial: Material,
  PointLight: Light, Fog: class { constructor(colorValue, near, far) { this.color = colorValue; this.near = near; this.far = far; } },
  Raycaster: class { setFromCamera() {} intersectObjects() { return []; } },
  DoubleSide: 2
};
const scene = new Group(); scene.fog = null;
const canvas = { addEventListener() {}, getBoundingClientRect: () => ({ left: 0, top: 0, width: 412, height: 915 }) };
const lights = {
  hemi: new Light('#fff', 0.55), key: new Light('#fff', 0.95),
  fill: new Light('#fff', 0.45), rim: new Light('#fff', 0.8)
};
const body = { dataset: { backgroundMode: 'ambiente3d', environment3d: 'salotto' } };
const audioCalls = [];
const motions = [];
const sandbox = {
  console, Math, Date, JSON, Object, Array, String, Number, Boolean,
  Float32Array, performance: { now: () => 1000 },
  document: {
    body, hidden: false,
    getElementById: () => ({ textContent: '' }),
    addEventListener() {}
  }
};
sandbox.window = sandbox;
sandbox.window.__robottinoEnvironmentScene = {
  THREE, scene, camera: {}, renderer: { domElement: canvas },
  host: {}, compact: true, srgbColor: (hex) => new Color(hex), lights
};
sandbox.window.__robottinoSetMotion = (motion) => { motions.push(motion); return true; };
sandbox.window.__robottinoSpatialAudio = {
  setEnvironment: (name, sourceName) => audioCalls.push(['environment', name, sourceName]),
  play: (name, options) => audioCalls.push(['play', name, options])
};
vm.runInNewContext(source, sandbox, { filename: 'environments-3d.js' });
const api = sandbox.window.__robottinoEnvironments3D;
assert.deepEqual(api.ids, ['salotto', 'giardino', 'spiaggia', 'biblioteca', 'spazio']);
assert.equal(api.getState().environment, 'salotto', 'selezione salvata applicata al caricamento modulo');
const allStats = api.buildAllForTest();
for (const stats of allStats) {
  assert.ok(stats.meshes >= 45 && stats.meshes <= 230,
    `${stats.id}: geometrie complete ma leggere (${stats.meshes})`);
  assert.ok(stats.interactives >= 5, `${stats.id}: almeno 5 oggetti toccabili`);
  assert.ok(stats.animations >= 5, `${stats.id}: animazioni ambiente`);
  assert.ok(stats.lights >= 1, `${stats.id}: luce locale`);
  assert.ok(stats.shadowCasters <= 55, `${stats.id}: ombre limitate Galaxy (${stats.shadowCasters})`);
}
for (const id of api.ids) {
  assert.equal(api.setEnvironment(id, true), true);
  const state = api.getState();
  assert.equal(state.environment, id);
  assert.equal(body.dataset.environment3d, id);
  assert.ok(state.audioEnvironment, `${id}: profilo audio spaziale`);
  const visible = Object.entries(api._test.groups)
    .filter(([, group]) => group.visible).map(([key]) => key);
  assert.deepEqual(visible, [id], `${id}: un solo ambiente visibile`);
  api.update(2.5, 0.016);
  const first = api._test.interactives[id][0].userData.environmentInteraction;
  assert.equal(api.interact(first.id), true, `${id}: interazione ${first.id}`);
  assert.equal(api.getState().lastInteraction.environment, id);
}
assert.ok(motions.length >= 5, 'oggetti toccabili fanno reagire Robottino');
assert.ok(audioCalls.some((call) => call[0] === 'environment' && call[1] === 'ambiente-spaziale'));
assert.ok(audioCalls.some((call) => call[0] === 'play' && call[2].position),
  'interazioni con sorgente audio 3D posizionata');
assert.equal(api.setEnvironment('spazio', false), true);
assert.equal(api.getState().active, false);
assert.equal(scene.fog, null, 'luci/fog ripristinate fuori ambiente 3D');
console.log('environments-3d: PASS', allStats.map((s) =>
  `${s.id}=${s.meshes} mesh/${s.interactives} interazioni/${s.animations} animazioni`).join(', '));
