import assert from 'node:assert/strict';
import fs from 'node:fs';
import vm from 'node:vm';

const source = fs.readFileSync(new URL('../app/src/avatar/contextual-memory.js', import.meta.url), 'utf8');
const behavior = fs.readFileSync(new URL('../app/src/avatar/behavior-engine.js', import.meta.url), 'utf8');
const frame = fs.readFileSync(new URL('../app/src/avatar/AvatarFrame.tsx', import.meta.url), 'utf8');
const html = fs.readFileSync(new URL('../app/src/avatar/scheda-gemini-voce-libera.html', import.meta.url), 'utf8');
const preview = fs.readFileSync(new URL('../anteprima-behavior-engine.html', import.meta.url), 'utf8');

assert.ok(frame.includes("contextual-memory.js?raw"), 'app importa memoria contestuale');
assert.ok(frame.indexOf('<script id="robottinoContextualMemoryV1">') < frame.indexOf('<script id="robottinoBehaviorEngineV1">'),
  'memoria iniettata prima del Behavior Engine');
assert.ok(preview.includes(source), 'anteprima incorpora esattamente contextual-memory.js');
assert.ok(preview.includes(behavior), 'anteprima incorpora esattamente behavior-engine.js');
assert.ok(preview.startsWith(html.slice(0, 1000)), 'anteprima parte dalla scheda originale');
assert.ok(html.includes('propose_memory_candidate'), 'tool candidato Gemini presente');
assert.ok(html.includes('handleExplicitCommand'), 'comandi memoria espliciti prioritari');
assert.ok(html.includes('memoryAbstract'), 'Gemini riceve solo astratto rilevante');

const store = new Map();
const window = {
  localStorage: {
    getItem: (key) => store.has(key) ? store.get(key) : null,
    setItem: (key, value) => store.set(key, String(value)),
    removeItem: (key) => store.delete(key)
  },
  crypto: globalThis.crypto,
  addEventListener() {}
};
const document = {
  hidden: false,
  head: { appendChild() {} },
  body: { dataset: {}, classList: { toggle() {} } },
  addEventListener() {},
  getElementById() { return null; },
  querySelector() { return null; },
  querySelectorAll() { return []; },
  createElement() { throw new Error('UI non montata nel test logico'); }
};
const context = vm.createContext({
  window, document, console, Date, Math, JSON, Object, Array, String, Number,
  Boolean, RegExp, Promise, Error, Uint8Array, TextEncoder, TextDecoder,
  btoa: globalThis.btoa, atob: globalThis.atob, crypto: globalThis.crypto,
  setTimeout, clearTimeout
});
window.window = window;
vm.runInContext(source, context);
const memory = window.__robottinoContextualMemory;
assert.ok(memory, 'API memoria esposta');
assert.equal(memory.getState().enabled, false, 'OFF al primo avvio');
assert.equal(memory.add({ text: 'Preferisco risposte brevi' }).ok, false,
  'nessun salvataggio senza consenso');

let result = memory.handleExplicitCommand('Ricorda che preferisco risposte brevi e movimenti calmi');
assert.equal(result.action, 'memory-pending-consent');
assert.equal(memory.getState().items.length, 0, 'candidato non salvato senza consenso');
assert.equal(memory.getState().pending.length, 1);
memory.setEnabled(true);
result = memory.confirmCandidate(memory.getState().pending[0].id);
assert.equal(result.ok, true, 'conferma UI salva candidato');
assert.equal(memory.getState().items[0].origin, 'gemini-candidato-confermato');
assert.ok(memory.getState().items[0].expiresAt > Date.now(), 'scadenza presente');
assert.ok(memory.getState().items[0].confidence <= 0.75, 'certezza candidato limitata');

assert.equal(memory.add({ text: 'La mia password è segreta' }).ok, false,
  'dato sensibile rifiutato');
assert.equal(memory.add({ text: 'Scrivimi a betty@example.com' }).ok, false,
  'email rifiutata');
assert.equal(memory.proposeCandidate({ category: 'progetti', text: 'Sto lavorando a Robottino Lab' }).ok, true);
assert.equal(memory.getState().items.some((item) => item.text.includes('Robottino Lab')), false,
  'Gemini non salva direttamente');
memory.rejectCandidate(memory.getState().pending[0].id);

result = memory.handleExplicitCommand('Ricorda che sto lavorando al progetto Robottino Lab');
assert.equal(result.ok, true, 'ricordo esplicito salvato con consenso');
assert.equal(memory.relevantFor('come va il progetto Robottino Lab?').length, 1,
  'solo ricordo rilevante per Gemini');
assert.equal(memory.abstractForGemini('parliamo del meteo'), null,
  'nessun ricordo irrilevante inviato');
const behaviorAbstract = memory.abstractForBehavior();
assert.equal(behaviorAbstract.calm, true);
assert.equal(behaviorAbstract.projectFocus, true);
assert.equal(JSON.stringify(behaviorAbstract).includes('risposte brevi'), false,
  'Behavior riceve fattori, non testi');

memory.setCategoryEnabled('progetti', false);
assert.equal(memory.relevantFor('progetto Robottino Lab').length, 0,
  'categoria disattivata non usata');
memory.setCategoryEnabled('progetti', true);
const project = memory.getState().items.find((item) => item.category === 'progetti');
memory.setItemEnabled(project.id, false);
assert.equal(memory.relevantFor('progetto Robottino Lab').length, 0,
  'singolo ricordo disattivabile');
memory.setItemEnabled(project.id, true);
assert.equal(memory.update(project.id, {
  category: 'progetti', text: 'Sto lavorando a Robottino Adult', expiresInDays: 30
}).ok, true, 'ricordo correggibile');

const exported = await memory.exportEncrypted('passphrase-test-123');
assert.equal(exported.includes('Robottino Adult'), false, 'export non contiene testo in chiaro');
await assert.rejects(() => memory.importEncrypted(exported, 'passphrase-sbagliata'));
memory.clearAll();
assert.equal(memory.getState().items.length, 0, 'cancellazione totale');
await memory.importEncrypted(exported, 'passphrase-test-123');
assert.ok(memory.getState().items.length >= 2, 'import cifrato validato');

memory._test.prune(Date.now() + 400 * 86400000);
assert.equal(memory.getState().items.length, 0, 'ricordi scaduti rimossi');
memory.handleExplicitCommand('Ricorda che mi piace ballare');
assert.equal(memory.handleExplicitCommand('Dimentica che mi piace ballare').removed, 1);
memory.handleExplicitCommand('Disattiva memoria');
assert.equal(memory.getState().enabled, false);

console.log('contextual-memory: PASS');
