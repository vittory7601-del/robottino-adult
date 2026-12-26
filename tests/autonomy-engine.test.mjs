import assert from 'node:assert/strict';
import fs from 'node:fs';
import vm from 'node:vm';

const source = fs.readFileSync(new URL('../app/src/avatar/behavior-engine.js', import.meta.url), 'utf8');
const frame = fs.readFileSync(new URL('../app/src/avatar/AvatarFrame.tsx', import.meta.url), 'utf8');
const html = fs.readFileSync(new URL('../app/src/avatar/scheda-gemini-voce-libera.html', import.meta.url), 'utf8');

assert.match(frame, /behavior-engine\.js\?raw/);
assert.match(frame, /withBehaviorEngine\(html\)/);
assert.doesNotMatch(source, /\.getState\(/, 'il motore non legge gli stati grezzi completi');
assert.doesNotMatch(html, /robottinoAutonomyEngineV1/);
assert.match(html, /geminiVoiceDock/);
assert.match(html, /eventAgeMs/);
assert.match(html, /localCommandPriority:Date\.now\(\) < localCommandPriorityUntil/);
assert.match(html, /sensorApi\.abstractForBehavior/);
assert.match(source, /schedule\(500\); \/\/ controlla spesso voce e stop/);
assert.match(source, /choreographyUntil = Date\.now\(\) \+ choreographyDuration/);
assert.match(source, /Number\(plan\.durationSeconds\)[\s\S]*Number\(plan\.loopCount\)/);
assert.doesNotMatch(source, /voice\.state === 'listening'/, 'micActive/ascolto non sono un lease');

const listeners = {};
const timers = new Map();
let timerId = 0;
const calls = [];
let sensorState = { enabled: false, event: 'nessuno', eventAgeMs: 999999, energy: 0.65 };
let obstacleState = { enabled: false, action: 'nessuna', center: 0 };
let sceneState = { enabled: false, room: 'incerta', roomConfidence: 0, freeSpace: 0.5, objects: [] };
let voiceState = { state: 'idle', micActive: false, silentCommandTurn: false, localCommandPriority: false };
let sensorEnableCalls = 0;
let cameraEnableCalls = 0;

function element(id = '') {
  return {
    id, textContent: '', attributes: {}, children: [], style: {},
    setAttribute(k, v) { this.attributes[k] = v; },
    addEventListener(k, fn) { this['on' + k] = fn; },
    appendChild(child) { this.children.push(child); }
  };
}
const dock = element('geminiVoiceDock');
const document = {
  hidden: false,
  body: { dataset: {} },
  head: element('head'),
  getElementById(id) { return id === 'geminiVoiceDock' ? dock : null; },
  createElement(tag) { return element(tag); },
  addEventListener(name, fn) { listeners[name] = fn; }
};
const window = {
  addEventListener(name, fn) { listeners['window:' + name] = fn; },
  __robottinoSetMotion(name) { calls.push(name); return true; },
  __robottinoGenerateChoreography() { return { durationSeconds: 10, loopCount: 2, transitionSeconds: 0.6, tracks: [{ pattern: 'dance' }] }; },
  __robottinoSetChoreography() { calls.push('set-choreography'); return { ok: true }; },
  __robottinoClearChoreography() { calls.push('clear-choreography'); },
  __robottinoClearFreeBodyMotion() { calls.push('clear-free-body'); },
  __robottinoSensors: {
    enable() { sensorEnableCalls++; },
    abstractForBehavior() { return sensorState; }
  },
  __robottinoObstacles: {
    enable() { cameraEnableCalls++; },
    abstractForBehavior() { return obstacleState; }
  },
  __robottinoScene: {
    enable() { cameraEnableCalls++; },
    abstractForBehavior() { return sceneState; }
  },
  __robottinoGeminiVoice: { getBehaviorState() { return voiceState; } }
};
const context = {
  window, document, Math: Object.create(Math), Date,
  setTimeout(fn, ms) { const id = ++timerId; timers.set(id, { fn, ms }); return id; },
  clearTimeout(id) { timers.delete(id); },
  console
};
context.Math.random = () => 0;
vm.runInNewContext(source, context, { timeout: 1000 });

const engine = window.__robottinoBehaviorEngine;
assert.ok(engine, 'motore comportamentale esposto');
assert.equal(engine.getState().enabled, false, 'OFF iniziale');
assert.equal(dock.children.length, 1, 'controllo aggiunto al dock Gemini');
assert.equal(dock.children[0].children[0].textContent, 'Auto OFF');
assert.equal(timers.size, 0, 'nessuna attività pianificata prima del tocco');

dock.children[0].children[0].onclick();
assert.equal(engine.getState().enabled, true, 'avvio solo dopo tocco');
assert.equal(timers.size, 1, 'ciclo pianificato dopo il tocco');

sceneState = {
  enabled: true, room: 'soggiorno', roomConfidence: 0.8, freeSpace: 0.8,
  objects: [{ label: 'persona', confidence: 0.9 }]
};
engine._test.tick();
assert.equal(engine.getState().mood, 'socievole', 'stato sociale in presenza rilevata');
assert.ok(calls.includes('wave'), 'saluto alla persona rilevata');

calls.length = 0;
voiceState = { state: 'idle', micActive: true, silentCommandTurn: false, localCommandPriority: false };
assert.equal(engine._test.voiceHasPriority(), false, 'micActive da solo non blocca l’autonomia');
voiceState = { state: 'speaking', micActive: true, silentCommandTurn: false, localCommandPriority: false };
assert.equal(engine._test.voiceHasPriority(), true, 'il parlato Gemini protegge il corpo');
engine._test.tick();
assert.equal(calls.length, 0, 'nessun nuovo gesto durante il parlato');
voiceState = { state: 'idle', micActive: false, silentCommandTurn: false };
voiceState = { state: 'idle', micActive: false, silentCommandTurn: false, localCommandPriority: true };
assert.equal(engine._test.voiceHasPriority(), true, 'il lease del comando locale protegge il gesto');
voiceState = { state: 'idle', micActive: false, silentCommandTurn: false, localCommandPriority: false };


calls.length = 0;
obstacleState = { enabled: true, action: 'stop', center: 0.95 };
engine._test.tick();
assert.ok(calls.includes('clear-choreography'), 'ostacolo critico interrompe coreografia');
assert.ok(calls.includes('idle'), 'ostacolo critico ferma il personaggio');
obstacleState = { enabled: false, action: 'nessuna', center: 0 };

obstacleState = { enabled: true, action: 'nessuna', center: 0.93 };
assert.equal(engine._test.decide(engine._test.readWorld()).stop, true, 'la soglia center usa il contratto reale');
obstacleState = { enabled: true, action: 'nessuna', center: 0.6 };
assert.equal(engine._test.readWorld().obstacleCenter, 0.6, 'legge center direttamente');
obstacleState = { enabled: false, action: 'nessuna', center: 0 };

sensorState = { enabled: true, event: 'caduta', eventAgeMs: 3000, energy: 0.65 };
assert.equal(engine._test.readWorld().sensorEvent, 'nessuno', 'evento scaduto ignorato');
sensorState = { enabled: true, event: 'caduta', eventAgeMs: 500, energy: 0.65 };
assert.equal(engine._test.decide(engine._test.readWorld()).action, 'crouch', 'evento recente produce il riflesso');

calls.length = 0;
sensorState = { enabled: true, event: 'nessuno', eventAgeMs: 999999, energy: 0.2 };
engine._test.tick();
assert.equal(engine.getState().mood, 'riposo', 'energia bassa porta a comportamento calmo');
sensorState = { enabled: false, event: 'nessuno', energy: 0.65 };
sceneState = { enabled: false, room: 'incerta', roomConfidence: 0, freeSpace: 0.5, objects: [] };
voiceState = { state: 'idle', micActive: false, silentCommandTurn: false, localCommandPriority: false };
engine._test.tick(); // porta il contatore al ciclo giocoso successivo
calls.length = 0;
engine._test.tick();
assert.ok(calls.includes('set-choreography'), 'la coreografia viene avviata nel ciclo giocoso');
calls.length = 0;
engine._test.tick();
assert.equal(calls.length, 0, 'il polling non interrompe la coreografia');
voiceState = { state: 'speaking', micActive: true, silentCommandTurn: false, localCommandPriority: false };
engine._test.tick();
assert.ok(calls.includes('clear-choreography'), 'il parlato interrompe la coreografia autonoma');
assert.ok(!calls.some(name => name !== 'clear-choreography' && name !== 'clear-free-body'), 'nessun nuovo gesto sopra il parlato');
voiceState = { state: 'idle', micActive: false, silentCommandTurn: false, localCommandPriority: false };

engine.stop();
assert.equal(engine.getState().enabled, false, 'arresto manuale');
assert.ok(calls.includes('idle'), 'arresto riporta a Fermo');
assert.equal(document.body.dataset.robottinoBehavior, 'off');
assert.equal(sensorEnableCalls, 0, 'il motore non abilita sensori');
assert.equal(cameraEnableCalls, 0, 'il motore non abilita camera');
assert.equal(window.__robottinoAutonomy, engine, 'alias di compatibilità');
console.log('behavior-engine: OK');
