import assert from 'node:assert/strict';
import fs from 'node:fs';
import vm from 'node:vm';

const source = fs.readFileSync(new URL('../app/src/avatar/behavior-engine.js', import.meta.url), 'utf8');
const frame = fs.readFileSync(new URL('../app/src/avatar/AvatarFrame.tsx', import.meta.url), 'utf8');
const html = fs.readFileSync(new URL('../app/src/avatar/scheda-gemini-voce-libera.html', import.meta.url), 'utf8');
const preview = fs.readFileSync(new URL('../anteprima-behavior-engine.html', import.meta.url), 'utf8');

assert.match(frame, /behavior-engine\.js\?raw/);
assert.match(frame, /withBehaviorEngine\(html\)/);
assert.doesNotMatch(source, /\.getState\(/, 'il motore non legge gli stati grezzi completi');
assert.doesNotMatch(source, /\.enable\(/, 'il motore non attiva permessi');
assert.doesNotMatch(html, /robottinoAutonomyEngineV1/);
assert.match(html, /geminiVoiceDock/);
assert.match(html, /eventAgeMs/);
assert.match(html, /ageMs:obstacleState\.lastFrameAt/);
assert.match(html, /ageMs:sceneState\.lastFrameAt/);
assert.match(html, /explicitTurn:/);
assert.match(html, /turnActive:turnActive/);
assert.match(html, /turnActive = true;[\s\S]*content\.inputTranscription/);
assert.match(html, /content\.turnComplete[\s\S]*turnActive = false/);
assert.match(html, /factor:obstacleState\.factor/);
assert.match(html, /factor:sceneState\.factor, adaptEnv:/);
assert.doesNotMatch(html, /obstacleState\.enabled\)\?obstacleState\.factor/);
assert.doesNotMatch(html, /sceneState\.adaptEnv\)\?sceneState\.factor/);
assert.match(html, /Date\.now\(\) - sensorState\.updatedAt > 5000/);
assert.match(html, /Date\.now\(\) - sceneState\.lastFrameAt > 5000/);
assert.match(source, /addEventListener\('pageshow', resumeAfterBackground\)/);
assert.match(html, /behaviorLeaseGranted\('user', commandLeaseMs/);
assert.match(html, /behaviorLeaseGranted\('gemini', 30000/);
assert.match(source, /var POLL_MS = 500/);
assert.match(source, /markChoreography\(intent\.owner, granted\.lease\.id, now \+ prepared\.durationMs\)/);
assert.match(source, /Number\(plan\.durationSeconds\)[\s\S]*Number\(plan\.loopCount\)/);
assert.ok(preview.includes(source), 'anteprima incorpora esattamente behavior-engine.js');
assert.ok(preview.startsWith(html.slice(0, 1000)), 'anteprima parte dalla scheda originale');
assert.ok(preview.includes('robottinoBehaviorEngineV1'), 'anteprima usa lo stesso bridge di iniezione');
assert.match(frame, /withBridge\(withBehaviorEngine\(html\)\)/, 'vista Gemini riceve moduli e bridge UI');
assert.match(frame, /allow="microphone; camera; autoplay; accelerometer; gyroscope; magnetometer; ambient-light-sensor"/,
  'iframe dichiara permessi camera e sensori');
assert.match(frame, /function behaviorGate\(activity\)/, 'bridge app usa gate lease');
assert.match(html, /behaviorLeaseGranted\('gemini'/, 'tool Gemini impongono lease');
assert.match(html, /if \(!granted\.ok\)[\s\S]*blockedBy/, 'lease negato blocca azione');
assert.match(html, /canApplyOverlay\(kind\)/, 'overlay passano dall’arbitro');
assert.match(html, /Date\.now\(\) - obstacleState\.lastFrameAt > 2500/, 'overlay ostacolo con TTL');
assert.match(html, /function beginResponse\(timeoutMs\)/, 'response con timeout');
assert.match(html, /content\.turnComplete[\s\S]*if \(!playbackSources\.length\) endResponse\(\)/,
  'response chiusa a fine turno');
assert.match(html, /content\.interrupted[\s\S]*endResponse\(\)/, 'response chiusa a interruzione');
assert.doesNotMatch(html, /__robottinoLastFinalTranscript/, 'nessuna query memoria globale stale');
assert.match(html, /currentTurnTranscriptAt[\s\S]*15000/, 'query memoria turno con TTL');

const listeners = {};
const timers = new Map();
let timerId = 0;
let now = 1_000_000;
const calls = [];
const emotionPayloads = [];
let sensorState = { enabled: false, ageMs: 999999, event: 'nessuno', eventAgeMs: 999999, energy: 0.65 };
let obstacleState = { enabled: false, action: 'nessuna', center: 0, ageMs: 999999 };
let sceneState = { enabled: false, ageMs: 999999, room: 'incerta', roomConfidence: 0, freeSpace: 0.5, objects: [] };
let voiceState = { state: 'idle', micActive: false, silentCommandTurn: false, localCommandPriority: false };
let sensorEnableCalls = 0;
let cameraEnableCalls = 0;
let micEnableCalls = 0;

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
class FakeDate extends Date {
  static now() { return now; }
}
const window = {
  addEventListener(name, fn) { listeners['window:' + name] = fn; },
  __robottinoSetMotion(name) { calls.push(name); return true; },
  __robottinoGenerateChoreography() {
    return { durationSeconds: 10, loopCount: 2, transitionSeconds: 0.6, tracks: [{ pattern: 'dance' }] };
  },
  __robottinoSetChoreography(plan) {
    calls.push('set-choreography');
    return { ok: true, choreography: { duration: plan.durationSeconds, loopCount: plan.loopCount, transition: plan.transitionSeconds, tracks: plan.tracks } };
  },
  __robottinoClearChoreography() { calls.push('clear-choreography'); },
  __robottinoClearFreeBodyMotion() { calls.push('clear-free-body'); },
  __robottinoLab: {
    applyAIContract(payload) { emotionPayloads.push(payload); return { ok: true }; }
  },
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
  __robottinoGeminiVoice: {
    enable() { micEnableCalls++; },
    getBehaviorState() { return voiceState; }
  }
};
const context = {
  window, document, Math: Object.create(Math), Date: FakeDate,
  setTimeout(fn, ms) { const id = ++timerId; timers.set(id, { fn, ms }); return id; },
  clearTimeout(id) { timers.delete(id); },
  console
};
context.Math.random = () => 0;
vm.runInNewContext(source, context, { timeout: 1000 });

const engine = window.__robottinoBehaviorEngine;
assert.ok(engine, 'motore comportamentale esposto');
assert.equal(engine.getState().enabled, false, 'OFF iniziale');
assert.equal(engine.getState().fsm, 'off');
assert.equal(dock.children.length, 1, 'controllo aggiunto al dock Gemini');
assert.equal(dock.children[0].children[0].textContent, 'Auto OFF');
assert.equal(timers.size, 0, 'nessuna attività pianificata prima del tocco');

dock.children[0].children[0].onclick();
assert.equal(engine.getState().enabled, true, 'avvio solo dopo tocco');
assert.equal(timers.size, 1, 'ciclo pianificato dopo il tocco');

sceneState = {
  enabled: true, ageMs: 100, room: 'soggiorno', roomConfidence: 0.8, freeSpace: 0.8,
  objects: [{ label: 'persona', confidence: 0.9 }]
};
engine._test.tick(now += 900);
assert.equal(engine.getState().mood, 'socievole', 'stato sociale in presenza rilevata');
assert.equal(engine.getState().fsm, 'reacting');
assert.equal(engine.getState().lease.owner, 'social');
assert.ok(calls.includes('wave'), 'saluto alla persona rilevata');
assert.ok(emotionPayloads.length >= 1, 'emozione simulata applicata via contratto Lab');
assert.equal(emotionPayloads.at(-1).version, 'robottino-lab/emotion@1');
assert.ok(['gioia', 'sorpresa', 'concentrazione', 'curiosita'].includes(emotionPayloads.at(-1).primary));

calls.length = 0;
voiceState = { state: 'listening', micActive: true, continuousListening: true, explicitTurn: false, silentCommandTurn: false, localCommandPriority: false };
assert.equal(engine._test.voiceHasPriority(), false, 'ascolto continuo da solo non blocca l’autonomia');
voiceState = { state: 'listening', micActive: true, continuousListening: false, explicitTurn: true, silentCommandTurn: false, localCommandPriority: false };
assert.equal(engine._test.voiceOwner(voiceState), 'user', 'turno esplicito Parla ha priorità utente');
voiceState = { state: 'speaking', micActive: true, continuousListening: true, silentCommandTurn: false, responseInProgress: true, localCommandPriority: false };
assert.equal(engine._test.voiceHasPriority(), true, 'il parlato Gemini protegge il corpo');
engine._test.tick(now += 500);
assert.ok(calls.includes('clear-choreography'), 'voce interrompe autonomia in corso');
assert.ok(calls.includes('idle'), 'voce riporta autonomia a Fermo senza nuovo gesto');
assert.equal(engine.getState().fsm, 'engaged');
voiceState = { state: 'idle', micActive: false, silentCommandTurn: false, localCommandPriority: true };
assert.equal(engine._test.voiceOwner(voiceState), 'user', 'lease comando locale è utente');
voiceState = { state: 'idle', micActive: false, silentCommandTurn: true, responseInProgress: true, localCommandPriority: false };
assert.equal(engine._test.voiceOwner(voiceState), 'gemini', 'turno silenzioso è Gemini');
assert.equal(engine._test.voiceOwner({ state: 'listening', continuousListening: true, turnActive: true }), 'gemini',
  'turnActive protegge il turno anche in ascolto continuo');
assert.equal(engine._test.voiceOwner({ state: 'listening', continuousListening: false, explicitTurn: true, turnActive: true }), 'user',
  'turno esplicito utente prevale su turnActive');
voiceState = { state: 'idle', micActive: false, silentCommandTurn: false, localCommandPriority: false };

calls.length = 0;
obstacleState = { enabled: true, action: 'stop', center: 0.95, ageMs: 50 };
engine._test.tick(now += 500);
assert.ok(calls.includes('clear-choreography'), 'ostacolo stop interrompe coreografia/gesto');
assert.ok(calls.includes('idle'), 'ostacolo stop ferma il personaggio');
assert.equal(engine.getState().lease.owner, 'safety');
assert.equal(engine.getState().fsm, 'blocked');

obstacleState = { enabled: true, action: 'nessuna', center: 0.79, ageMs: 50 };
assert.equal(engine._test.decide(engine._test.readWorld()).stop, true, 'soglia center > 0.78 come scheda');
obstacleState = { enabled: true, action: 'nessuna', center: 0.78, ageMs: 50 };
assert.equal(engine._test.decide(engine._test.readWorld()).stop, false, 'center 0.78 non è stop');
obstacleState = { enabled: true, action: 'frena', center: 0.6, ageMs: 50 };
assert.equal(engine._test.readWorld().obstacleCenter, 0.6, 'legge center direttamente');
assert.equal(engine._test.decide(engine._test.readWorld()).owner, 'context', 'cautela sotto soglia stop');
sceneState = { enabled: true, ageMs: 100, room: 'soggiorno', roomConfidence: 0.8, freeSpace: 0.8,
  objects: [{ label: 'persona', confidence: 0.9 }] };
assert.equal(engine._test.decide(engine._test.readWorld()).owner, 'context',
  'cautela sociale: persona non scavalca ostacolo frena');
assert.equal(engine._test.choreographyPathClear(engine._test.readWorld()), false,
  'coreografia vietata con cautela ostacolo');
obstacleState = { enabled: true, action: 'nessuna', center: 0.2, ageMs: 50 };
assert.equal(engine._test.choreographyPathClear(engine._test.readWorld()), true,
  'coreografia consentita con camera ostacoli attiva ma percorso libero');
sceneState = { enabled: false, ageMs: 999999, room: 'incerta', roomConfidence: 0, freeSpace: 0.5, objects: [] };
obstacleState = { enabled: true, action: 'nessuna', center: 0, ageMs: 3000 };
assert.equal(engine._test.readWorld().obstacleStale, true, 'ostacolo scaduto marcato stale');
assert.equal(engine._test.decide(engine._test.readWorld()).reasonCode, 'obstacle-stale');
obstacleState = { enabled: false, action: 'nessuna', center: 0, ageMs: 999999 };

sensorState = { enabled: true, ageMs: 100, event: 'caduta', eventAgeMs: 3000, energy: 0.65 };
assert.equal(engine._test.readWorld().sensorEvent, 'nessuno', 'evento sensore scaduto ignorato');
sensorState = { enabled: true, ageMs: 100, event: 'caduta', eventAgeMs: 500, energy: 0.65 };
assert.equal(engine._test.decide(engine._test.readWorld()).action, 'crouch', 'evento recente produce riflesso');
sensorState = { enabled: true, ageMs: 9000, event: 'caduta', eventAgeMs: 100, energy: 0.1 };
assert.equal(engine._test.readWorld().sensorOn, false, 'sensore stale ignorato');
sceneState = { enabled: true, ageMs: 9000, room: 'esterno', roomConfidence: 0.9, freeSpace: 0.9, objects: [{ label: 'persona', confidence: 1 }] };
assert.equal(engine._test.readWorld().sceneOn, false, 'scena scaduta ignorata');
assert.equal(engine._test.readWorld().objects.length, 0, 'oggetti scena scaduti non reagiscono');

calls.length = 0;
sensorState = { enabled: true, ageMs: 100, event: 'nessuno', eventAgeMs: 999999, energy: 0.2 };
sceneState = { enabled: false, ageMs: 999999, room: 'incerta', roomConfidence: 0, freeSpace: 0.5, objects: [] };
engine._test.tick(now += 12000);
assert.equal(engine.getState().mood, 'riposo', 'energia bassa porta a comportamento calmo');
assert.equal(engine.getState().fsm, 'resting');

sensorState = { enabled: false, ageMs: 999999, event: 'nessuno', eventAgeMs: 999999, energy: 0.65 };
engine._test.tick(now += 12000); // ciclo curioso/personality
calls.length = 0;
engine._test.tick(now += 12000); // ciclo giocoso con coreografia
assert.ok(calls.includes('set-choreography'), 'coreografia avviata nel ciclo giocoso');
assert.equal(engine.getState().lease.activity, 'choreography');
const choreographyLease = engine.getState().lease;
assert.ok(choreographyLease.expiresInMs > 20000 && choreographyLease.expiresInMs <= 20850,
  'lease coreografia = durata reale 10s x2 + transizione');
calls.length = 0;
engine._test.tick(now += 500);
assert.equal(calls.length, 0, 'polling 500ms non interrompe coreografia');
engine._test.tick(now += 21000);
assert.ok(calls.includes('clear-choreography'), 'coreografia scaduta pulita a fine ciclo');
assert.notEqual(engine.getState().lease?.activity, 'choreography', 'coreografia arriva alla fine senza lease residuo');

// Matrice lease: priorità, preemption, scadenza e release proprietario.
engine.stop();
now += 1000;
const initiative = engine._test.acquireLease({ owner: 'personality', ttlMs: 5000, activity: 'gesture' }, now);
assert.equal(initiative.ok, true);
assert.equal(engine._test.acquireLease({ owner: 'initiative', ttlMs: 1000 }, now).ok, false,
  'priorità inferiore non ruba il corpo');
assert.equal(engine._test.acquireLease({ owner: 'reflex', ttlMs: 1000 }, now).ok, true,
  'riflesso scavalca iniziativa');
assert.equal(engine.release('lease-sbagliato'), false, 'release con id errato rifiutata');
const user = engine.acquireExternalLease('user', 7000, 'local-command', 'explicit-user-command');
assert.equal(user.ok, true, 'utente scavalca riflesso');
assert.equal(engine.acquireExternalLease('gemini', 7000, 'tool', 'gemini-tool').ok, false,
  'Gemini non scavalca utente');
assert.equal(engine.acquireExternalLease('safety', 2600, 'stop', 'safety-stop').ok, true,
  'safety scavalca utente');
engine.release('safety');

// Proposte Gemini passano dai validatori/bridge esistenti, safety le blocca.
const proposal = engine.propose({ owner: 'gemini', ttlMs: 1000,
  choreography: { durationSeconds: 2, loopCount: 3, transitionSeconds: 0.5, tracks: [{ pattern: 'dance' }] } });
assert.equal(proposal.ok, true, 'proposta coreografia Gemini valida concessa');
assert.equal(proposal.durationMs, 6750, 'durata propose derivata da durata x loop + transizione');
assert.ok(proposal.lease.expiresInMs >= 6700, 'lease propose copre la coreografia reale');
assert.equal(engine.getState().choreography.owner, 'gemini', 'proprietà coreografia Gemini registrata');
calls.length = 0;
engine.stop();
assert.ok(!calls.includes('clear-choreography'), 'stop autonomia non cancella coreografia Gemini');
engine.start();
voiceState = { state: 'speaking', turnActive: true, responseInProgress: true, continuousListening: true };
engine._test.tick(now += 500);
assert.ok(!calls.includes('clear-choreography'), 'voce non cancella coreografia del proprietario Gemini');
voiceState = { state: 'idle', turnActive: false, responseInProgress: false };
engine.release(proposal.lease.id);
assert.ok(calls.includes('clear-choreography'), 'release proprietario cancella la sua coreografia');
engine.stop();
obstacleState = { enabled: true, action: 'stop', center: 0.95, ageMs: 10 };
assert.equal(engine.propose({ owner: 'gemini', action: 'dance' }).ok, false,
  'safety ostacolo blocca proposta Gemini');
obstacleState = { enabled: false, action: 'nessuna', center: 0, ageMs: 999999 };

// Background: timer fermo, ripresa rivaluta eventi scaduti.
engine.start();
const timersBeforeHidden = timers.size;
document.hidden = true;
listeners.visibilitychange();
assert.equal(timers.size, timersBeforeHidden - 1, 'background sospende timer');
assert.equal(engine.getState().fsm, 'paused-hidden');
document.hidden = false;
sensorState = { enabled: true, ageMs: 100, event: 'caduta', eventAgeMs: 10000, energy: 0.65 };
listeners.visibilitychange();
assert.equal(timers.size, timersBeforeHidden, 'ritorno foreground ripianifica');
// Bfcache: pagehide senza visibilitychange, poi pageshow riprende.
listeners['window:pagehide']();
assert.equal(timers.size, timersBeforeHidden - 1, 'pagehide sospende timer');
assert.equal(engine.getState().fsm, 'paused-hidden');
listeners['window:pageshow']({ persisted: true });
assert.equal(timers.size, timersBeforeHidden, 'pageshow bfcache ripianifica senza visibilitychange');
calls.length = 0;
engine._test.tick(now += 10000);
assert.ok(!calls.includes('crouch'), 'evento scaduto in background non reagisce alla ripresa');

// Gravità alta: lease imposto, safety fresco/stale, effimero e overlay arbitrati.
engine.stop();
voiceState = { state: 'idle', turnActive: false, responseInProgress: false, continuousListening: false };
obstacleState = { enabled: false, action: 'nessuna', center: 0, ageMs: 999999 };
const userLease = engine.acquireExternalLease('user', 7000, 'command', 'explicit-user-command',
  { channels: ['body', 'face'] });
assert.equal(userLease.ok, true);
assert.equal(engine.acquireExternalLease('gemini', 7000, 'tool', 'gemini-tool',
  { channels: ['body', 'face'] }).ok, false, 'Gemini negato durante lease utente');
assert.equal(engine.canApplyOverlay('sensor'), false, 'overlay sensori negato sopra utente');
assert.equal(engine.canApplyOverlay('scene'), false, 'overlay scena negato sopra utente');
assert.equal(engine.canApplyOverlay('obstacle'), true, 'overlay ostacoli safety ammesso');
const ephemeral = engine.acquireExternalLease('user', 1000, 'color', 'explicit-user-command',
  { channels: ['none'] });
assert.equal(ephemeral.ok, true, 'azione non corporea consentita');
assert.equal(engine.getState().lease.id, userLease.lease.id,
  'lease effimero non sostituisce lease corpo');
engine.release(userLease.lease.id);
assert.equal(engine.canApplyOverlay('sensor'), true, 'overlay consentito senza lease');
obstacleState = { enabled: true, action: 'stop', center: 0.95, ageMs: 10 };
assert.equal(engine.acquireExternalLease('user', 7000, 'command', 'explicit-user-command',
  { channels: ['body'] }).ok, false, 'utente corpo negato con stop fresco');
assert.equal(engine.acquireExternalLease('gemini', 7000, 'tool', 'gemini-tool',
  { channels: ['body'] }).ok, false, 'Gemini corpo negato con stop fresco');
assert.equal(engine.acquireExternalLease('user', 1000, 'color', 'explicit-user-command',
  { channels: ['none'] }).ok, true, 'colore non corporeo consentito durante safety');
obstacleState = { enabled: true, action: 'nessuna', center: 0, ageMs: 3000 };
assert.equal(engine.acquireExternalLease('gemini', 7000, 'tool', 'gemini-tool',
  { channels: ['body'] }).ok, false, 'Gemini corpo negato con ostacolo stale');
assert.equal(engine.propose({ owner: 'gemini', action: 'dance' }).ok, false,
  'propose negata con ostacolo stale');
const safetyLease = engine.acquireExternalLease('safety', 2600, 'obstacle-stale', 'safety-stop',
  { channels: ['body', 'face'] });
assert.equal(safetyLease.ok, true);
assert.equal(engine.canApplyOverlay('sensor'), false, 'overlay sensori negato sopra safety');
engine.release(safetyLease.lease.id);
obstacleState = { enabled: false, action: 'nessuna', center: 0, ageMs: 999999 };

// Emozioni simulate: impulso, clamp e decadimento deterministico.
const before = engine.getState().emotions.sorpresa;
engine._test.emotionStep(now, { sorpresa: 200 });
assert.equal(engine.getState().emotions.sorpresa, 100, 'emozione clampata a 100');
engine._test.emotionStep(now += 120000, null);
assert.ok(engine.getState().emotions.sorpresa < 35, 'emozione decade verso baseline');
assert.ok(before >= 0);

engine.stop();
assert.equal(engine.getState().enabled, false, 'arresto manuale');
assert.ok(calls.includes('idle'), 'arresto riporta a Fermo');
assert.equal(document.body.dataset.robottinoBehavior, 'off');
assert.equal(sensorEnableCalls, 0, 'motore non abilita sensori');
assert.equal(cameraEnableCalls, 0, 'motore non abilita camera');
assert.equal(micEnableCalls, 0, 'motore non abilita microfono');
assert.equal(window.__robottinoAutonomy, engine, 'alias di compatibilità');
console.log('behavior-engine: OK');
