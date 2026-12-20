import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';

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
    ['robottino', 'gattino', 'orsetto', 'coniglietto', 'principessa', 'unicorno',
     'dinosauro', 'leoncino', 'cagnolino', 'pulcino']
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

  for (const id of ['gattino', 'orsetto', 'coniglietto', 'principessa', 'unicorno', 'dinosauro',
    'leoncino', 'cagnolino', 'pulcino', 'gattino', 'robottino', 'pulcino']) {
    assert.equal(manager.setCharacter(id).ok, true);
    const stats = manager.stats();
    for (const slot of system.CHARACTER_SLOTS) {
      const expected = id === 'robottino' || slot === 'outfit' || (id === 'principessa' && slot === 'tail') ? 0 : 1;
      assert.equal(stats.slotCounts[slot], expected, `${id}:${slot}`);
    }
    if (id !== 'robottino') assert.ok(stats.meshCount >= 8, `${id} mesh ${stats.meshCount}`);
  }
  assert.ok(manager.stats().disposedGeometryCount > 100);
  assert.equal(palettes.at(-1)[0], 'pulcino');
});

check('elementi agganciati ai gruppi rig corretti', () => {
  const rig = fakeRig();
  const manager = system.createCharacterManager({ THREE, rig });
  manager.setCharacter('gattino');
  assert.equal(rig.head.children.filter((child) => child.userData.characterSlot).length, 2);
  assert.equal(rig.torso.children.filter((child) => child.userData.characterSlot).length, 1); // solo coda: pancia pulita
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

check('personaggi senza oggetti su pancia/petto', () => {
  for (const id of ['gattino', 'orsetto', 'coniglietto', 'principessa', 'unicorno', 'dinosauro', 'leoncino', 'cagnolino', 'pulcino']) {
    const definition = system.CHARACTER_DEFINITIONS.find((item) => item.id === id);
    assert.equal(definition.slots.outfit, 'none', id);
    const rig = fakeRig();
    const manager = system.createCharacterManager({ THREE, rig });
    manager.setCharacter(id);
    const torsoSlots = rig.torso.children
      .filter((child) => child.userData.characterSlot)
      .map((child) => child.userData.characterSlot);
    assert.deepEqual(torsoSlots, id === 'principessa' ? [] : ['tail'], `${id}: sul torso solo la coda/ali`);
    assert.equal(manager.stats().slotCounts.outfit, 0, id);
    const names = [];
    rig.torso.traverse((child) => { if (child.name) names.push(child.name); });
    assert.ok(!names.some((name) => /Collar|Bell|Suit|Scarf|Sweater|Vest|Button|Bow|Skirt|Dress|Cape/.test(name)),
      `${id}: nessun collare/campanella/gilet/sciarpa/fiocco/bottoni (${names.join(',')})`);
  }
});

check('maschere personaggi colore abbinato e bordo senza contrasto', () => {
  const expected = { gattino: '#b85c38', orsetto: '#6f421f', coniglietto: '#6d5aa8',
    principessa: '#9b4d86', unicorno: '#7c5cbf', dinosauro: '#3e7d4e',
    leoncino: '#c47a1e', cagnolino: '#7a4a2b', pulcino: '#d99a16' };
  for (const [id, mask] of Object.entries(expected)) {
    const definition = system.CHARACTER_DEFINITIONS.find((item) => item.id === id);
    assert.equal(definition.palette.mask, mask, id);
    assert.equal(definition.palette.body, definition.palette.mask, `${id}: corpo = maschera`);
    assert.equal(definition.palette.border, definition.palette.mask, `${id}: bordo = maschera`);
    assert.equal(definition.palette.eyes, '#7df9ff', `${id}: occhi ciano leggibili`);
  }
  const broken = structuredClone(system.CHARACTER_DEFINITIONS);
  broken[1].palette.border = '#334155';
  broken[2].palette.body = '#f4f7ff';
  broken[3].slots.outfit = 'bear-scarf-sweater';
  const errors = system.validateCharacterDefinitions(broken);
  assert.ok(errors.includes('mask-border-contrast:gattino'));
  assert.ok(errors.includes('body-mask-color-mismatch:orsetto'));
  assert.ok(errors.includes('torso-outfit-not-empty:coniglietto'));
});

check('framing landscape mobile grande per tutti', () => {
  // 844x390: scala canvas 1 (niente riduzione CSS), FOV per altezza reale
  // personaggio incluse orecchie; portrait/desktop invariati.
  const expectedFov = { robottino: 32, gattino: 36, orsetto: 35, coniglietto: 39,
    principessa: 35, unicorno: 38, dinosauro: 34, leoncino: 36, cagnolino: 33, pulcino: 34 };
  for (const definition of system.CHARACTER_DEFINITIONS) {
    assert.equal(definition.framing.landscapeSmallScale, 1.06, definition.id);
    assert.equal(definition.framing.landscapeSmallOriginY, 63, definition.id);
    assert.equal(definition.framing.landscapeSmallFov, expectedFov[definition.id], definition.id);
    assert.equal(definition.framing.landscapeScale, 0.84, definition.id);
  }
  const rabbit = system.CHARACTER_DEFINITIONS.find((item) => item.id === 'coniglietto');
  assert.equal(rabbit.framing.portraitScale, 0.80);
  // Corona/corno/criniera: portrait appena ridotto per restare interi.
  for (const id of ['principessa', 'leoncino']) {
    assert.equal(system.CHARACTER_DEFINITIONS.find((item) => item.id === id).framing.portraitScale, 0.82, id);
  }
  assert.equal(system.CHARACTER_DEFINITIONS.find((item) => item.id === 'unicorno').framing.portraitScale, 0.80);
});

check('forma maschera distinta per proporzioni, originale 1x1', () => {
  const aspect = (id) => {
    const shape = system.CHARACTER_DEFINITIONS.find((item) => item.id === id).maskShape;
    return shape.x / shape.y;
  };
  assert.equal(aspect('robottino'), 1);
  assert.ok(aspect('gattino') > 1.04, 'gattino larga');
  assert.ok(aspect('orsetto') < 1 && aspect('orsetto') > aspect('coniglietto'), 'orsetto quasi tonda');
  assert.ok(aspect('coniglietto') < 0.94, 'coniglietto stretta/alta');
});

check('code orsetto/coniglietto sporgono lateralmente dal torso', () => {
  for (const [id, name] of [['orsetto', 'BearTail'], ['coniglietto', 'RabbitPonpon']]) {
    const rig = fakeRig();
    const manager = system.createCharacterManager({ THREE, rig });
    manager.setCharacter(id);
    const tail = rig.torso.children.find((child) => child.userData.characterSlot === 'tail');
    let mesh = null;
    tail.traverse((child) => { if (child.name === name) mesh = child; });
    assert.ok(mesh, name);
    // Silhouette torso circa x 0,50: la coda deve sporgere oltre, restando
    // agganciata (centro entro raggio torso + raggio coda) e non troppo avanti.
    assert.ok(Math.abs(mesh.position.x) + mesh.scale.x > 0.70, `${name} sporgenza`);
    assert.ok(Math.abs(mesh.position.x) < 0.58, `${name} aggancio`);
    assert.ok(mesh.position.z <= 0.0, `${name} posteriore/laterale`);
  }
});

const generator = await readFile(new URL('../scripts/build-character-prototype.mjs', import.meta.url), 'utf8');
check('bootstrap prototipo read-only nel generatore', () => {
  assert.ok(generator.includes("localStorage.getItem(storageKey); // prototipo read-only"));
  assert.ok(generator.includes('var suppressAutosave = true'));
  assert.ok(generator.includes('if (suppressAutosave) return false; // prototipo read-only'));
  assert.ok(generator.includes('return false; // prototipo read-only: nessuna scrittura storage'));
  assert.ok(generator.includes('// prototipo read-only: nessuna cancellazione storage'));
  assert.ok(generator.includes("rig.head.getObjectByName('MaskSetting')"));
  assert.ok(generator.includes('maskSetting.visible = isOriginal'));
});

check('nuovi personaggi riconoscibili dai dettagli testa', () => {
  const signatures = {
    principessa: ['PrincessCrownBand', 'PrincessCrownGem1', 'PrincessLeftLock'],
    unicorno: ['UnicornHorn', 'UnicornHornRing1', 'UnicornMane1-0'],
    dinosauro: ['DinoHeadPlate1', 'DinoNostril1', 'DinoTailPlate1'],
    leoncino: ['LionMane0', 'LionMane8', 'LionTailTuft'],
    cagnolino: ['DogEyePatch', 'DogLeftEar', 'DogNose'],
    pulcino: ['ChickBeak', 'ChickTuft1', 'ChickLeftWing']
  };
  for (const [id, names] of Object.entries(signatures)) {
    const rig = fakeRig();
    const manager = system.createCharacterManager({ THREE, rig });
    manager.setCharacter(id);
    const found = [];
    for (const parent of [rig.head, rig.torso, rig.rightElbow]) {
      parent.traverse((child) => { if (child.name) found.push(child.name); });
    }
    for (const name of names) assert.ok(found.includes(name), `${id} manca ${name}`);
    // Dettagli testa agganciati a rig.head, coda/ali a rig.torso.
    assert.equal(rig.head.children.filter((child) => child.userData.characterSlot).length, 2, `${id} head slots`);
  }
});

check('undici movimenti rig esposti per tutti i personaggi', () => {
  const motions = ['idle', 'wave', 'walking', 'dance', 'jump', 'yes', 'no',
    'bow', 'sitting', 'bravo', 'hug'];
  for (const motion of motions) {
    assert.ok(generator.includes(`'${motion}'`), `movimento ${motion} nel generatore`);
  }
  for (const label of ['Fermo', 'Saluta', 'Cammina', 'Balla', 'Salta', 'Sì', 'No',
    'Inchino', 'Seduto', 'Bravo', 'Abbraccio']) {
    assert.ok(generator.includes(`'${label}'`), `etichetta ${label}`);
  }
  // UI sempre visibile, niente scorrimento nascosto: personaggi 5x2,
  // movimenti 6+5 portrait/desktop, landscape 10/11/6 su tre righe.
  assert.ok(generator.includes(".row:nth-child(2){grid-template-columns:repeat(6,minmax(0,1fr))}"));
  assert.ok(generator.includes(".row:nth-child(2){grid-template-columns:repeat(11,minmax(0,1fr))}"));
  assert.ok(generator.includes('#app{bottom:208px!important;transition:none!important}'));
  assert.ok(generator.includes('#app{bottom:106px!important;transition:none!important}'));
  // Compensazione landscape per pannello più alto con 11 movimenti.
  assert.ok(generator.includes('(framing.landscapeSmallScale || 1) - 0.16'));
  assert.ok(generator.includes('(framing.landscapeSmallFov || framing.cameraFovLandscape || 30) + 2'));
});

check('follow-through secondario leggero e reduced-motion sicuro', () => {
  assert.ok(generator.includes("motion === 'walking' || motion === 'dance' || motion === 'jump'"));
  assert.ok(generator.includes('!reducedMotion'));
  assert.ok(generator.includes("characterSlotGroup(rig.head, 'ears')"));
  assert.ok(generator.includes("characterSlotGroup(rig.torso, 'tail')"));
  assert.ok(generator.includes('secondaryAmplitude += (target - secondaryAmplitude)'));
  // Ampiezze massime contenute: orecchie <=0,034 rad, code <=0,055 rad.
  const amps = [...generator.matchAll(/secondary(?:Ear|Tail)Amp = \{([^}]*)\}/g)]
    .flatMap((match) => [...match[1].matchAll(/: (0\.\d+)/g)].map((item) => Number(item[1])));
  assert.ok(amps.length >= 17 && Math.max(...amps) <= 0.055, JSON.stringify(amps));
  assert.ok(generator.includes('bounds: function ()'));
  assert.ok(generator.includes('floorY: -1.22'));
});


check('corpo colore maschera e maschera in avanti, originale ripristinato', () => {
  const original = system.CHARACTER_DEFINITIONS.find((item) => item.id === 'robottino');
  assert.equal(original.palette, null, 'Robottino originale senza palette personaggio');
  for (const definition of system.CHARACTER_DEFINITIONS.slice(1)) {
    assert.equal(definition.palette.body, definition.palette.mask, definition.id);
  }
  assert.ok(generator.includes('var CHARACTER_MASK_FORWARD = 0.075'));
  assert.ok(generator.includes('facePlate.position.z = originalFacePlateZ +'));
  assert.ok(generator.includes('(isOriginal ? 0 : CHARACTER_MASK_FORWARD)'));
  assert.ok(generator.includes('eye.position.z = originalEyeZ[index] +'));
  assert.ok(generator.includes('paletteState: function ()'));
});


const animationSheet = await readFile(new URL('../app/src/avatar/scheda-animazioni-v4.html', import.meta.url), 'utf8');
const personalizationSheet = await readFile(new URL('../app/src/avatar/scheda-personalizzazione-v23.html', import.meta.url), 'utf8');
const avatarFrame = await readFile(new URL('../app/src/avatar/AvatarFrame.tsx', import.meta.url), 'utf8');
const appSource = await readFile(new URL('../app/src/App.tsx', import.meta.url), 'utf8');

check('entrambe le schede confermano rig, slot e geometrie prima dell ACK', () => {
  for (const [name, source] of [['Animazioni', animationSheet], ['Personalizzazione', personalizationSheet]]) {
    assert.ok(source.includes('createCharacterManager'), name + ': manager presente');
    assert.ok(source.includes('var stats = characterManager.stats();'), name + ': statistiche scena');
    assert.ok(source.includes("stats.slotCounts[slot] === (definition.slots[slot] === 'none' ? 0 : 1)"),
      name + ': tutti gli slot attesi applicati');
    assert.ok(source.includes("id === 'robottino' || stats.meshCount > 0"),
      name + ': geometria visibile presente per i personaggi');
    assert.ok(source.includes('characterManager.getActiveId() !== id'), name + ': ID attivo verificato');
  }
});

check('selezione React attraversa il bridge e riceve conferma reale', () => {
  assert.ok(avatarFrame.includes('const characterSystem = `<script>${characterSystemSource}</script>`'));
  assert.ok(avatarFrame.includes("postCommand({ type: 'character', value: character })"));
  assert.ok(avatarFrame.includes("if (characterApplied)"));
  assert.ok(avatarFrame.includes("type: 'character-applied'"));
  assert.ok(avatarFrame.includes("if (data.kind === 'character'"));
  assert.ok(appSource.includes('character={selectedCharacter}'));
  assert.ok(appSource.includes('onCharacterResult={({ character, applied })'));
});

check('il ponte nell'iframe non usa la costante CHARACTERS del modulo', () => {
  // Il ponte è codice eseguito dentro l'iframe: la costante CHARACTERS non esiste lì.
  assert.ok(!avatarFrame.includes('CHARACTERS.indexOf(data.value)'), 'riferimento a CHARACTERS dentro il ponte');
  assert.ok(avatarFrame.includes('CHARACTER_IDS.indexOf(data.value)'), 'il ponte usa la lista iniettata');
});

console.log(`Character system: ${passed}/${passed} PASS`);
