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
assert.ok(html.includes('memoryAbstract'), 'tool ricevono contesto memoria selezionato');
assert.ok(source.includes('hash-wasm 4.13.0'), 'libreria Argon2id WASM incorporata con attribuzione');
assert.ok(source.includes('Licenza MIT'), 'licenza libreria dichiarata');
assert.equal(source.includes("kdf: 'PBKDF2"), false, 'nessun nuovo export PBKDF2');
assert.match(html, /currentMemoryQuery\(\)/, 'query memoria solo turno corrente');
assert.doesNotMatch(html, /__robottinoLastFinalTranscript/, 'nessuna trascrizione globale stale');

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
assert.equal(JSON.stringify([...store.values()]).includes('risposte brevi'), false,
  'candidato non persistente prima del consenso');
// Nuova sessione sullo stesso storage: pending non deve ricomparire.
const window2 = { ...window, addEventListener() {} };
delete window2.__robottinoContextualMemory;
const context2 = vm.createContext({ ...context, window: window2 });
window2.window = window2;
vm.runInContext(source, context2);
assert.equal(window2.__robottinoContextualMemory.getState().pending.length, 0,
  'pending perso a reload/nuova sessione');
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
const relevant = memory.relevantFor('come va il progetto Robottino Lab?');
assert.equal(relevant.length, 1, 'solo ricordo rilevante per Gemini');
assert.equal(relevant[0].kind, 'testo-breve-selezionato', 'testo dichiarato, non astratto');
assert.match(relevant[0].text, /Robottino Lab/);
assert.equal('summary' in relevant[0], false);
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

assert.equal(memory.proposeCandidate({ category: 'preferenze', text: 'Preferisco musica jazz tranquilla' }).ok, true);
const exported = await memory.exportEncrypted('passphrase-test-123');
memory.rejectCandidate(memory.getState().pending[0].id);
assert.equal(exported.includes('Robottino Adult'), false, 'export non contiene testo in chiaro');
const exportedParsed = JSON.parse(exported);
assert.equal(exportedParsed.format, 'robottino-contextual-memory-encrypted@2',
  'nuovi export formato @2');
assert.deepEqual(
  [exportedParsed.kdf.name, exportedParsed.kdf.version, exportedParsed.kdf.memoryKiB,
   exportedParsed.kdf.iterations, exportedParsed.kdf.parallelism, exportedParsed.kdf.hashLength],
  ['Argon2id', 19, 32768, 3, 1, 32], 'parametri Argon2id export');
assert.equal(Buffer.from(exportedParsed.salt, 'base64').length, 16, 'salt Argon2id 16 byte');
assert.equal(Buffer.from(exportedParsed.iv, 'base64').length, 12, 'iv AES-GCM 12 byte');
const tamperedParams = JSON.parse(exported);
tamperedParams.kdf.memoryKiB = 19456; tamperedParams.kdf.iterations = 2;
await assert.rejects(
  () => memory.importEncrypted(JSON.stringify(tamperedParams), 'passphrase-test-123'),
  'parametri KDF manomessi rifiutati (AAD)');
const downgrade = JSON.parse(exported);
downgrade.kdf = 'PBKDF2-SHA256-150000';
await assert.rejects(
  () => memory.importEncrypted(JSON.stringify(downgrade), 'passphrase-test-123'),
  'downgrade PBKDF2 in formato @2 rifiutato');
const excessive = JSON.parse(exported);
excessive.kdf.memoryKiB = 262144;
assert.throws(() => memory._test.parseImportEnvelope(JSON.stringify(excessive)),
  'parametri Argon2id eccessivi rifiutati prima della derivazione');
const weak = JSON.parse(exported);
weak.kdf.memoryKiB = 7168; weak.kdf.iterations = 1;
assert.throws(() => memory._test.parseImportEnvelope(JSON.stringify(weak)),
  'parametri Argon2id sotto il pavimento rifiutati');
await assert.rejects(() => memory.importEncrypted(exported, 'passphrase-sbagliata'));
memory.clearAll();
assert.equal(memory.getState().items.length, 0, 'cancellazione totale');
await memory.importEncrypted(exported, 'passphrase-test-123');
assert.ok(memory.getState().items.length >= 2, 'import cifrato validato');
assert.equal(memory.getState().pending.length, 0, 'export/import senza pending non confermati');
assert.equal(memory.getState().items.some((item) => item.text.includes('musica jazz')), false,
  'candidato non esportato prima del consenso');

// Schema @2 locale precedente (19 MiB, t=2): sola lettura, mai più esportato.
{
  const oldParams = { memoryKiB: 19456, iterations: 2, parallelism: 1, hashLength: 32 };
  const oldSalt = crypto.getRandomValues(new Uint8Array(16));
  const oldIv = crypto.getRandomValues(new Uint8Array(12));
  const oldSaltB64 = Buffer.from(oldSalt).toString('base64');
  const oldIvB64 = Buffer.from(oldIv).toString('base64');
  const oldKeyBytes = await memory._test.deriveArgon2idBytes(
    'passphrase-locale-123', oldSalt, oldParams);
  const oldKey = await crypto.subtle.importKey(
    'raw', oldKeyBytes, { name: 'AES-GCM' }, false, ['encrypt']);
  const oldAad = new TextEncoder().encode(JSON.stringify({
    format: 'robottino-contextual-memory-encrypted@2', kdf: 'Argon2id',
    kdfParams: oldParams, cipher: 'AES-GCM-256',
    salt: oldSaltB64, iv: oldIvB64
  }));
  const oldPlain = JSON.stringify({
    version: 1, enabled: true, consentedAt: Date.now(),
    categories: { preferenze: true, progetti: true, abitudini: true, impostazioni: true },
    items: [{
      id: 'mem-locale-19mib', category: 'preferenze',
      text: 'Preferisco luce calda la sera', origin: 'ui', confidence: 1,
      enabled: true, createdAt: Date.now(), updatedAt: Date.now(),
      expiresAt: Date.now() + 90 * 86400000
    }], pending: []
  });
  const oldCipher = await crypto.subtle.encrypt(
    { name: 'AES-GCM', iv: oldIv, additionalData: oldAad }, oldKey,
    new TextEncoder().encode(oldPlain));
  await memory.importEncrypted(JSON.stringify({
    format: 'robottino-contextual-memory-encrypted@2', kdf: 'Argon2id',
    kdfParams: oldParams, cipher: 'AES-GCM-256', salt: oldSaltB64,
    iv: oldIvB64, data: Buffer.from(new Uint8Array(oldCipher)).toString('base64')
  }), 'passphrase-locale-123');
  assert.equal(memory.getState().items[0].text, 'Preferisco luce calda la sera',
    'vecchio schema locale @2 19 MiB ancora leggibile');
  const migrated = JSON.parse(await memory.exportEncrypted('passphrase-locale-123'));
  assert.deepEqual(
    [migrated.kdf.memoryKiB, migrated.kdf.iterations], [32768, 3],
    'riesportazione migra a 32 MiB, t=3');
}

// Legacy @1 PBKDF2: solo lettura, poi il nuovo export torna Argon2id @2.
{
  const legacyState = {
    version: 1, enabled: true, consentedAt: Date.now(),
    categories: { preferenze: true, progetti: true, abitudini: true, impostazioni: true },
    items: [{
      id: 'mem-legacy-1', category: 'preferenze', text: 'Preferisco il tè la sera',
      origin: 'ui', confidence: 1, enabled: true,
      createdAt: Date.now(), updatedAt: Date.now(),
      expiresAt: Date.now() + 90 * 86400000
    }],
    pending: []
  };
  const legacySalt = crypto.getRandomValues(new Uint8Array(16));
  const legacyIv = crypto.getRandomValues(new Uint8Array(12));
  const material = await crypto.subtle.importKey('raw',
    new TextEncoder().encode('passphrase-vecchia-123'), 'PBKDF2', false, ['deriveKey']);
  const legacyKey = await crypto.subtle.deriveKey(
    { name: 'PBKDF2', salt: legacySalt, iterations: 150000, hash: 'SHA-256' },
    material, { name: 'AES-GCM', length: 256 }, false, ['encrypt', 'decrypt']);
  const legacyCipher = await crypto.subtle.encrypt(
    { name: 'AES-GCM', iv: legacyIv }, legacyKey,
    new TextEncoder().encode(JSON.stringify(legacyState)));
  const legacy = JSON.stringify({
    format: 'robottino-contextual-memory-encrypted@1',
    kdf: 'PBKDF2-SHA256-150000', cipher: 'AES-GCM-256',
    salt: Buffer.from(legacySalt).toString('base64'),
    iv: Buffer.from(legacyIv).toString('base64'),
    data: Buffer.from(new Uint8Array(legacyCipher)).toString('base64')
  });
  await memory.importEncrypted(legacy, 'passphrase-vecchia-123');
  assert.equal(memory.getState().items[0].text, 'Preferisco il tè la sera',
    'vecchio export PBKDF2 ancora leggibile');
  const badLegacy = JSON.parse(legacy);
  badLegacy.kdf = 'PBKDF2-SHA256-1000';
  await assert.rejects(
    () => memory.importEncrypted(JSON.stringify(badLegacy), 'passphrase-vecchia-123'),
    'legacy con iterazioni diverse rifiutato');
  const reExported = JSON.parse(await memory.exportEncrypted('passphrase-vecchia-123'));
  assert.equal(reExported.format, 'robottino-contextual-memory-encrypted@2',
    'dopo import legacy nuovo export Argon2id');
}

memory._test.prune(Date.now() + 400 * 86400000);
assert.equal(memory.getState().items.length, 0, 'ricordi scaduti rimossi');
memory.handleExplicitCommand('Ricorda che mi piace ballare');
const beforeForget = memory.getState().items.length;
assert.equal(memory.handleExplicitCommand('Dimentica!!!').removed, 0,
  'Dimentica generico non cancella');
assert.equal(memory.handleExplicitCommand('Dimentica tutto').removed, 0,
  'needle generico non cancella');
assert.equal(memory.getState().items.length, beforeForget);
memory.handleExplicitCommand('Ricorda che mi piace ballare la salsa');
const multiForget = memory.handleExplicitCommand('Dimentica ballare');
assert.equal(multiForget.removed, 0, 'match multipli non cancellano subito');
assert.equal(multiForget.requiresConfirmation, true);
assert.equal(memory.handleExplicitCommand('Conferma dimentica').removed, 2,
  'conferma cancella solo match pendenti');
memory.handleExplicitCommand('Disattiva memoria');
assert.equal(memory.getState().enabled, false);

console.log('contextual-memory: PASS');
