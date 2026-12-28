// Catalogo unico delle Stanze (28 dicembre 2026).
// Sorgente: app/src/assistant/stanze.ts. Da lì nascono:
// - il catalogo iniettato nella scena 3D (app/src/avatar/catalogo-stanze.generato.js)
// - i prototipi generati (app/src/avatar/prototipo-personaggi-3d.html e app/public/prototipi/personaggi-3d.html)
// - le liste ammesse del ponte (AvatarFrame.tsx, derivato a runtime).
// Solo logica pura: nessun browser, nessuna rete, nessun dato personale.
import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
import { mkdtempSync, readFileSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { costruisciCatalogo, generaCatalogoStanze } from '../scripts/genera-catalogo-stanze.mjs';

const dir = mkdtempSync(join(tmpdir(), 'robottino-catalogo-test-'));
const entry = join(dir, 'entry.ts');
const bundle = join(dir, 'bundle.mjs');
writeFileSync(entry, `export * from ${JSON.stringify(join(process.cwd(), 'app/src/assistant/stanze.ts'))};`);
execFileSync('./node_modules/.bin/esbuild', [entry, '--bundle', '--format=esm', `--outfile=${bundle}`], { stdio: 'inherit' });
const mod = await import(bundle);
const { js: catalogoFresco } = await generaCatalogoStanze();

let passed = 0;
const check = (name, fn) => {
  fn();
  passed += 1;
  console.log('PASS', name);
};

const catalogoJs = readFileSync(join(process.cwd(), 'app/src/avatar/catalogo-stanze.generato.js'), 'utf8');
const catalogo = JSON.parse(catalogoJs.slice(catalogoJs.indexOf('= ') + 2).replace(/;\s*$/, ''));
const html = readFileSync(join(process.cwd(), 'app/src/avatar/scheda-animazioni-v4.html'), 'utf8');
const bridge = readFileSync(join(process.cwd(), 'app/src/avatar/AvatarFrame.tsx'), 'utf8');

check('catalogo unico: 9 stanze, 17 oggetti, 17 azioni con id unici', () => {
  assert.equal(catalogo.sorgente, 'app/src/assistant/stanze.ts');
  assert.equal(catalogo.stanze.length, 9);
  assert.equal(catalogo.oggetti.length, 17);
  const stanze = new Set(catalogo.stanze.map((s) => s.id));
  const sceneId = new Set();
  const oggetti = new Set();
  const azioni = new Set();
  for (const s of catalogo.stanze) {
    assert.ok(s.label && s.sceneId && Array.isArray(s.parole) && s.parole.length > 0, `stanza ${s.id}`);
    assert.equal(sceneId.has(s.sceneId), false, `sceneId univoco per ${s.id} (la scena cerca per sceneId)`);
    sceneId.add(s.sceneId);
    assert.ok(s.oggetti.length > 0, `stanza ${s.id} con oggetti`);
  }
  for (const o of catalogo.oggetti) {
    assert.equal(oggetti.has(o.id), false, `oggetto duplicato ${o.id}`);
    oggetti.add(o.id);
    assert.ok(stanze.has(o.stanza), `stanza valida per ${o.id}`);
    assert.ok(o.nome, `nome per ${o.id}`);
    assert.ok(o.tocco && ['x', 'y', 'z', 'w', 'h', 'd'].every((k) => typeof o.tocco[k] === 'number' && Number.isFinite(o.tocco[k])), `tocco valido per ${o.id}`);
    assert.ok(o.tocco.w > 0 && o.tocco.h > 0 && o.tocco.d > 0, `volume tocco positivo per ${o.id}`);
    assert.ok(Number.isFinite(o.punto.x) && Number.isFinite(o.punto.z), `punto valido per ${o.id}`);
    assert.ok(o.punto.x >= -1.95 && o.punto.x <= 1.95 && o.punto.z >= -2.25 && o.punto.z <= 0.65, `punto di ${o.id} nel pavimento`);
    assert.ok(['disegno', 'box'].includes(o.disegno), `geometria di ${o.id}`);
    assert.equal(typeof o.ostacolo, 'boolean');
    assert.equal(typeof o.sguardo, 'boolean');
    assert.ok(o.azione, `azione di ${o.id}`);
    assert.equal(azioni.has(o.azione.id), false, `azione duplicata ${o.azione.id}`);
    azioni.add(o.azione.id);
    assert.ok(o.azione.etichetta && o.azione.frase.length > 10, `testi di ${o.azione.id}`);
    assert.ok(o.azione.durataMs >= 1800 && o.azione.durataMs <= 3000, `durata di ${o.azione.id} (1,8-3,0 s)`);
    assert.ok(o.azione.parole.length > 0, `parole di ${o.azione.id}`);
  }
  assert.equal(azioni.size, 17);
  assert.equal(catalogo.oggetti.filter((o) => o.disegno === 'disegno').length, 17, 'i 17 esistenti restano disegnati dalla stanza');
});

check('catalogo generato allineato a stanze.ts e ai prototipi', () => {
  // La generazione è deterministica: lo stesso sorgente produce gli stessi byte.
  assert.equal(catalogoFresco, catalogoJs, 'app/src/avatar/catalogo-stanze.generato.js aggiornato (npm run build:characters)');
  const prototipi = [
    readFileSync(join(process.cwd(), 'app/src/avatar/prototipo-personaggi-3d.html'), 'utf8'),
    readFileSync(join(process.cwd(), 'app/public/prototipi/personaggi-3d.html'), 'utf8'),
  ];
  assert.equal(prototipi[0], prototipi[1], 'i due prototipi sono identici');
  for (const proto of prototipi) {
    const iCatalogo = proto.indexOf('globalThis.__ROBOTTINO_CATALOGO_STANZE__ = ');
    const iMotore = proto.indexOf('var RobottinoMotoreStanza = ');
    const iScena = proto.indexOf('<script>\n(function(){\n  "use strict";');
    assert.ok(iCatalogo > 0, 'catalogo iniettato nel prototipo');
    assert.ok(iMotore > iCatalogo, 'motore dopo il catalogo');
    assert.ok(iScena > iMotore, 'scena dopo il motore');
    assert.ok(proto.includes('"id":"gabinetto"') && proto.includes('"id":"salutare_aliene"'), 'oggetti e azioni nel prototipo');
    assert.ok(proto.includes('RobottinoMotoreStanza.riduci') || proto.includes('riduci:'), 'motore nel prototipo');
  }
  // La scheda sorgente non contiene il catalogo: lo riceve solo iniettato.
  assert.equal(html.includes('globalThis.__ROBOTTINO_CATALOGO_STANZE__ = {'), false);
});

check("generatore: i nuovi oggetti 'box' nascono già dal catalogo, senza toccare la scena", () => {
  const esempio = {
    AZIONI_STANZA: [{ id: 'annusare', label: 'Annusare', frase: 'Che bel profumo!', espressione: 'felice', movimento: 'think', durataMs: 1800 }],
    PAROLE_AZIONE: { annusare: ['annusa'] },
    PAROLE_STANZA: { cucina: ['cucina'] },
    STANZE: [{
      id: 'cucina', label: 'Cucina', sceneId: 'cucina-stanze',
      oggetti: [{ id: 'fiore-nuovo', label: 'Fiore', azioneId: 'annusare', tocco: { x: 0.2, y: -0.5, z: -1.7, w: 0.4, h: 0.7, d: 0.4 }, disegno: 'box', colore: '#e879f9' }],
    }],
  };
  const c = costruisciCatalogo(esempio);
  assert.equal(c.oggetti.length, 1);
  const o = c.oggetti[0];
  assert.equal(o.id, 'fiore-nuovo');
  assert.equal(o.stanza, 'cucina');
  assert.equal(o.disegno, 'box');
  assert.equal(o.colore, '#e879f9');
  assert.deepEqual(o.punto, { x: 0.2, z: -1.7 }, 'senza punto esplicito si usa il centro del tocco');
  assert.equal(o.ostacolo, true);
  assert.equal(o.sguardo, true);
  assert.equal(o.azione.id, 'annusare');
  assert.ok(o.azione.parole.includes('annusa') && o.azione.parole.includes('cucina'));
  // La scena disegna il riquadro colorato e registra il bersaglio per ogni
  // oggetto 'box' della stanza attiva, senza id scritti a mano.
  assert.match(html, /if \(o\.disegno === 'box'\) \{\s*studioBox\(studioMat\(o\.colore \|\| '#9ca3af'\), o\.tocco\.w, o\.tocco\.h, o\.tocco\.d, o\.tocco\.x, o\.tocco\.y, o\.tocco\.z\);\s*\}/);
  assert.match(html, /if \(o\.azione\) \{\s*var def = STANZA_AZIONI\[o\.azione\.id\]/);
  // Un oggetto di un'altra stanza non entra negli ostacoli della stanza attiva.
  const altro = costruisciCatalogo({
    ...esempio,
    STANZE: [
      { id: 'cucina', label: 'Cucina', sceneId: 'cucina-stanze', oggetti: [esempio.STANZE[0].oggetti[0]] },
      { id: 'bagno', label: 'Bagno', sceneId: 'bagno', oggetti: [{ id: 'gabinetto', label: 'Gabinetto', azioneId: 'annusare', tocco: { x: 0.1, y: -0.6, z: -2.0, w: 0.5, h: 0.8, d: 0.5 } }] },
    ],
  });
  const ostacoliCucina = altro.oggetti.filter((o) => o.stanza === 'cucina' && o.ostacolo).map((o) => o.id);
  assert.deepEqual(ostacoliCucina, ['fiore-nuovo']);
  assert.match(html, /if \(o\.stanza !== stanza\.id\) return;\s*STANZA_TAP\[o\.id\] = \{ x: o\.punto\.x, z: o\.punto\.z \};/);
});

check('ponte e scena leggono la stessa sorgente: niente liste scritte a mano', () => {
  // Ponte: importa STANZE e AZIONI_STANZA, costruisce le mappe ammesse.
  assert.match(bridge, /import \{ AZIONI_STANZA, STANZE \} from '\.\.\/assistant\/stanze';/);
  assert.doesNotMatch(bridge, /piatto\s*:\s*1\s*,\s*bicchiere\s*:\s*1/);
  assert.doesNotMatch(bridge, /mangiare\s*:\s*1\s*,\s*bere\s*:\s*1/);
  // Scena: nessuna lista di oggetti o azioni, solo catalogo e motore.
  assert.doesNotMatch(html, /STANZA_AZIONI = \{\s*mangiare:/);
  assert.doesNotMatch(html, /STANZA_TAP = \{\s*piatto:/);
  assert.doesNotMatch(html, /STANZA_OSTACOLI = \[\s*\{\s*id:\s*'piatto'/);
  for (const stanza of mod.STANZE) {
    for (const oggetto of stanza.oggetti) {
      assert.ok(catalogo.oggetti.some((o) => o.id === oggetto.id && o.stanza === stanza.id), `oggetto ${oggetto.id} nel catalogo della stanza ${stanza.id}`);
    }
  }
});

console.log(`\n${passed} test del catalogo Stanze superati.`);
