import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
import { mkdtempSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';

const dir = mkdtempSync(join(tmpdir(), 'robottino-vision-test-'));
const entry = join(dir, 'entry.ts');
const bundle = join(dir, 'bundle.mjs');
writeFileSync(entry, `
export * from ${JSON.stringify(join(process.cwd(), 'app/src/assistant/vision.ts'))};
`);
execFileSync('./node_modules/.bin/esbuild', [
  entry, '--bundle', '--format=esm', `--outfile=${bundle}`,
], { stdio: 'inherit' });
const mod = await import(bundle);

let passed = 0;
const check = (name, fn) => {
  fn();
  passed += 1;
  console.log('PASS', name);
};

check('parseVisionCommand riconosce varianti di cosa vedi', () => {
  const phrases = [
    'cosa vedi',
    'Cosa vedi?',
    'che cosa vedi',
    'che cosa vedi?',
    'cosa c\'è',
    'cosa c’è?',
    'cosa c e',
    'dimmi cosa vedi',
    'dimmi che cosa vedi ora',
    'dimmi cosa c\'è qui',
    'guarda',
    'analizza la foto',
  ];
  for (const phrase of phrases) {
    assert.deepEqual(mod.parseVisionCommand(phrase), { type: 'analyze' }, phrase);
  }
});

check('parseVisionCommand non attiva la fotocamera da comandi testo', () => {
  assert.deepEqual(mod.parseVisionCommand('fotocamera davanti'), { type: 'facing', facing: 'user' });
  assert.deepEqual(mod.parseVisionCommand('apri fotocamera'), { type: 'open' });
  assert.deepEqual(mod.parseVisionCommand('scatta una foto'), { type: 'capture-request' });
  assert.deepEqual(mod.parseVisionCommand('cancella foto'), { type: 'delete' });
});

check('describeSceneSimple restituisce frase naturale senza numeri ne percentuali', () => {
  const width = 20;
  const height = 20;
  const data = new Uint8ClampedArray(width * height * 4);
  for (let i = 0; i < width * height; i += 1) {
    const o = i * 4;
    // Giallo caldo e vivace
    data[o] = 240;
    data[o + 1] = 200;
    data[o + 2] = 40;
    data[o + 3] = 255;
  }
  const analysis = mod.analyzePixels(data, width, height);
  const simple = mod.describeSceneSimple(analysis);
  assert.ok(simple.startsWith('Vedo una luce '), simple);
  assert.ok(!/\d/.test(simple), `Non deve contenere numeri: ${simple}`);
  assert.ok(!simple.includes('%'), `Non deve contenere percentuali: ${simple}`);
  assert.ok(!simple.includes('#'), `Non deve contenere hex: ${simple}`);
  assert.match(simple, /non oggetti o persone/i);
});

check('describeAnalysis mantiene i dettagli numerici per il cassetto Modifica', () => {
  const width = 16;
  const height = 16;
  const data = new Uint8ClampedArray(width * height * 4);
  for (let i = 0; i < width * height; i += 1) {
    const o = i * 4;
    data[o] = 45;
    data[o + 1] = 85;
    data[o + 2] = 200;
    data[o + 3] = 255;
  }
  const analysis = mod.analyzePixels(data, width, height);
  const detailed = mod.describeAnalysis(analysis);
  assert.match(detailed, /%/);
  assert.match(detailed, /blu/i);
});

console.log(`vision tests: ${passed}/${passed} PASS`);
