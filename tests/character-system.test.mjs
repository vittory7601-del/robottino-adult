import assert from 'node:assert/strict';

await import('../app/src/avatar/character-system.js');
const system = globalThis.RobottinoCharacterSystem;

let passed = 0;
function check(name, fn) {
  fn();
  passed += 1;
  console.log(`PASS ${name}`);
}

class Vector {
  constructor(x = 0, y = 0, z = 0) { this.x = x; this.y = y; this.z = z; }
  set(x, y, z) { this.x = x; this.y = y; this.z = z; return this; }
}
class Object3D {
  constructor() {
    this.children = [];
    this.parent = null;
    this.position = new Vector();
    this.scale = new Vector(1, 1, 1);
    this.rotation = new Vector();
    this.userData = {};
    this.name = '';
  }
  add(child) { child.parent = this; this.children.push(child); return this; }
  remove(child) {
    this.children = this.children.filter((item) => item !== child);
    child.parent = null;
    return this;
  }
  traverse(fn) {
    fn(this);
    [...this.children].forEach((child) => child.traverse(fn));
  }
}
class Group extends Object3D {}
class Mesh extends Object3D {
  constructor(geometry, material) {
    super();
    this.isMesh = true;
    this.geometry = geometry;
    this.material = material;
  }
}
class Geometry {
  constructor(...args) { this.args = args; this.disposed = false; }
  dispose() { this.disposed = true; }
}
class Material {
  constructor(params) { Object.assign(this, params); this.disposed = false; }
  dispose() { this.disposed = true; }
}
class Color {
  constructor(value) { this.value = value; }
}
class Curve {
  constructor(points) { this.points = points; }
}
const THREE = {
  Group,
  Mesh,
  Color,
  Vector3: Vector,
  CatmullRomCurve3: Curve,
  SphereGeometry: Geometry,
  CapsuleGeometry: Geometry,
  ConeGeometry: Geometry,
  BoxGeometry: Geometry,
  CylinderGeometry: Geometry,
  TorusGeometry: Geometry,
  TubeGeometry: Geometry,
  MeshStandardMaterial: Material
};

function fakeRig() {
  return {
    root: new Group(),
    head: new Group(),
    torso: new Group(),
    leftElbow: new Group(),
    rightElbow: new Group()
  };
}

check('definizioni valide e original presente', () => {
  assert.deepEqual(system.validateCharacterDefinitions(system.CHARACTER_DEFINITIONS), []);
  assert.deepEqual(
    system.CHARACTER_DEFINITIONS.map((item) => item.id),
    ['robottino', 'gattino', 'orsetto', 'coniglietto']
  );
});

check('ogni personaggio dichiara tutti gli slot', () => {
  for (const definition of system.CHARACTER_DEFINITIONS) {
    assert.deepEqual(Object.keys(definition.slots).sort(), [...system.CHARACTER_SLOTS].sort());
  }
});

check('attach points testa torso gomito', () => {
  assert.equal(system.ATTACH_POINTS.mask, 'head');
  assert.equal(system.ATTACH_POINTS.ears, 'head');
  assert.equal(system.ATTACH_POINTS.tail, 'torso');
  assert.equal(system.ATTACH_POINTS.outfit, 'torso');
  assert.equal(system.ATTACH_POINTS.accessory, 'rightElbow');
});

check('cambio ripetuto senza duplicati e dispose', () => {
  const rig = fakeRig();
  const palettes = [];
  const manager = system.createCharacterManager({
    THREE,
    rig,
    originalPalette: { body: '#7babfb', mask: '#1447c8', border: '#7babfb', eyes: '#22d3ee' },
    applyPalette: (palette, definition) => palettes.push([definition.id, palette.body])
  });

  for (const id of ['gattino', 'orsetto', 'coniglietto', 'gattino', 'robottino', 'coniglietto']) {
    assert.equal(manager.setCharacter(id).ok, true);
    const stats = manager.stats();
    const expected = id === 'robottino' ? 0 : 1;
    for (const slot of system.CHARACTER_SLOTS) assert.equal(stats.slotCounts[slot], expected, `${id}:${slot}`);
    if (id !== 'robottino') assert.ok(stats.meshCount >= 8, `${id} mesh ${stats.meshCount}`);
  }
  assert.ok(manager.stats().disposedGeometryCount > 20);
  assert.equal(palettes.at(-1)[0], 'coniglietto');
});

check('elementi agganciati ai gruppi rig corretti', () => {
  const rig = fakeRig();
  const manager = system.createCharacterManager({ THREE, rig });
  manager.setCharacter('gattino');
  assert.equal(rig.head.children.filter((child) => child.userData.characterSlot).length, 2);
  assert.equal(rig.torso.children.filter((child) => child.userData.characterSlot).length, 2);
  assert.equal(rig.rightElbow.children.filter((child) => child.userData.characterSlot).length, 1);
  assert.equal(rig.leftElbow.children.length, 0);
});

check('id sconosciuto non cambia personaggio', () => {
  const manager = system.createCharacterManager({ THREE, rig: fakeRig() });
  manager.setCharacter('orsetto');
  const result = manager.setCharacter('drago');
  assert.equal(result.ok, false);
  assert.equal(manager.getActiveId(), 'orsetto');
});

check('validazione rifiuta duplicati e slot mancanti', () => {
  const broken = structuredClone(system.CHARACTER_DEFINITIONS);
  broken.push(structuredClone(broken[1]));
  delete broken[2].slots.tail;
  const errors = system.validateCharacterDefinitions(broken);
  assert.ok(errors.includes('duplicate-id:gattino'));
  assert.ok(errors.includes('missing-slot:orsetto:tail'));
});


check('framing coniglietto include orecchie lunghe', () => {
  const rabbit = system.CHARACTER_DEFINITIONS.find((item) => item.id === 'coniglietto');
  assert.ok(rabbit.framing.cameraFovLandscape >= 38);
  assert.ok(rabbit.framing.portraitScale >= 0.78 && rabbit.framing.portraitScale < 0.84);
  assert.equal(rabbit.framing.landscapeScale, 0.84);
  for (const id of ['robottino', 'gattino', 'orsetto']) {
    const definition = system.CHARACTER_DEFINITIONS.find((item) => item.id === id);
    assert.equal(definition.framing.landscapeScale, 0.84, id);
  }
});

check('outfit fuori da simbolo e cuore petto', () => {
  const zone = system.CHEST_SAFE_ZONE;
  for (const id of ['gattino', 'orsetto', 'coniglietto']) {
    const rig = fakeRig();
    const manager = system.createCharacterManager({ THREE, rig });
    manager.setCharacter(id);
    const outfit = rig.torso.children.find((child) => child.userData.characterSlot === 'outfit');
    assert.ok(outfit, id);
    outfit.traverse((mesh) => {
      if (!mesh.isMesh) return;
      const isTorus = /Collar|Scarf$|SweaterBand|SweaterStripe/.test(mesh.name);
      const isCapsule = /Slot$/.test(mesh.name);
      const halfX = isTorus ? 0.44 : isCapsule ? 0.04 : Math.abs(mesh.scale.x);
      const halfY = isTorus ? 0.09 : isCapsule ? 0.03 : Math.abs(mesh.scale.y);
      const frontZ = mesh.position.z + (isTorus ? 0.44 : isCapsule ? 0.02 : Math.abs(mesh.scale.z));
      const overlapsXY =
        mesh.position.x + halfX > zone.minX && mesh.position.x - halfX < zone.maxX &&
        mesh.position.y + halfY > zone.minY && mesh.position.y - halfY < zone.maxY;
      // Collari/sciarpa al collo e bande basse possono circondare il torso,
      // ma nessun pannello frontale deve stare davanti a simbolo/cuore
      // (z simbolo circa 0,375-0,415; cuore z circa 0,40-0,45).
      if (overlapsXY) {
        assert.ok(frontZ < 0.34, `${id}:${mesh.name} frontZ=${frontZ}`);
      }
    });
  }
});

console.log(`Character system: ${passed}/9 PASS`);
