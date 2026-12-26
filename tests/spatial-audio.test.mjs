import assert from 'node:assert/strict';
import fs from 'node:fs';
import vm from 'node:vm';

const source = fs.readFileSync(new URL('../app/src/avatar/spatial-audio.js', import.meta.url), 'utf8');
const sheet = fs.readFileSync(new URL('../app/src/avatar/scheda-gemini-voce-libera.html', import.meta.url), 'utf8');
const frame = fs.readFileSync(new URL('../app/src/avatar/AvatarFrame.tsx', import.meta.url), 'utf8');
const preview = fs.readFileSync(new URL('../anteprima-behavior-engine.html', import.meta.url), 'utf8');

assert.ok(frame.includes("spatial-audio.js?raw"), 'app importa audio spaziale');
assert.ok(frame.includes('robottinoSpatialAudioV1'), 'app inietta audio spaziale');
assert.ok(preview.includes(source), 'anteprima incorpora esattamente spatial-audio.js');
assert.ok(sheet.includes('spatial.connectVoice(audioCtx, source)'), 'voce Gemini instradata nel PannerNode');
assert.ok(sheet.includes('spatial.ensureContext()'), 'contesto audio condiviso');
assert.ok(!/new Audio\(|\.mp3|\.wav|\.ogg/.test(source), 'nessun file audio protetto o esterno');
assert.match(source, /panningModel = 'HRTF'/);
assert.match(source, /enabled: false/);

class Param {
  constructor(value = 0) { this.value = value; }
  setValueAtTime(value) { this.value = value; }
  linearRampToValueAtTime(value) { this.value = value; }
  exponentialRampToValueAtTime(value) { this.value = value; }
}
class AudioNodeMock {
  constructor(kind) {
    this.kind = kind;
    this.connections = [];
    this.gain = new Param(1);
    this.frequency = new Param(440);
    this.detune = new Param(0);
    this.playbackRate = new Param(1);
    this.Q = new Param(1);
    this.threshold = new Param(0);
    this.knee = new Param(0);
    this.ratio = new Param(1);
    this.attack = new Param(0);
    this.release = new Param(0);
    this.positionX = new Param(0); this.positionY = new Param(0); this.positionZ = new Param(0);
    this.orientationX = new Param(0); this.orientationY = new Param(0); this.orientationZ = new Param(1);
    this.started = 0; this.stopped = 0;
  }
  connect(node) { this.connections.push(node); return node; }
  disconnect() { this.connections = []; }
  start() { this.started++; }
  stop() { this.stopped++; if (this.onended) this.onended(); }
}
let contextsCreated = 0;
class AudioContextMock {
  constructor() {
    contextsCreated++;
    this.currentTime = 10;
    this.sampleRate = 44100;
    this.state = 'suspended';
    this.destination = new AudioNodeMock('destination');
    this.listener = new AudioNodeMock('listener');
    this.listener.forwardX = new Param(0); this.listener.forwardY = new Param(0); this.listener.forwardZ = new Param(-1);
    this.listener.upX = new Param(0); this.listener.upY = new Param(1); this.listener.upZ = new Param(0);
    this.created = [];
  }
  make(kind) { const node = new AudioNodeMock(kind); this.created.push(node); return node; }
  createGain() { return this.make('gain'); }
  createDynamicsCompressor() { return this.make('compressor'); }
  createConvolver() { return this.make('convolver'); }
  createPanner() { return this.make('panner'); }
  createOscillator() { return this.make('oscillator'); }
  createBufferSource() { return this.make('buffer-source'); }
  createBiquadFilter() { return this.make('filter'); }
  createBuffer(channels, length) {
    return { numberOfChannels: channels, length,
      getChannelData: () => new Float32Array(length) };
  }
  async resume() { this.state = 'running'; }
}

class ElementMock {
  constructor(tag) {
    this.tagName = tag.toUpperCase();
    this.children = [];
    this.dataset = {};
    this.style = {};
    this.className = '';
    this.textContent = '';
    this.type = '';
    this.checked = false;
    this.value = '';
    this.disabled = false;
    this.listeners = {};
    this.classList = {
      values: new Set(),
      add: (name) => this.classList.values.add(name),
      remove: (name) => this.classList.values.delete(name),
      toggle: (name, force) => force ? this.classList.values.add(name) : this.classList.values.delete(name),
      contains: (name) => this.classList.values.has(name)
    };
  }
  appendChild(child) { this.children.push(child); return child; }
  addEventListener(name, fn) { this.listeners[name] = fn; }
  setAttribute(name, value) { this[name] = value; }
  querySelectorAll() { return []; }
  closest() { return null; }
  getBoundingClientRect() { return { left: 10, top: 10, width: 80, height: 40 }; }
}
const main = new ElementMock('main');
const tabs = new ElementMock('nav');
const body = new ElementMock('body');
body.dataset = {
  currentMotion: 'idle',
  poseChannels: JSON.stringify({ rootX: 0.1, rootY: 0.2, rootZ: 0, rootYaw: 0.2, headYaw: 0.1 })
};
const storage = new Map();
const intervals = [];
const sandbox = {
  console, Promise, Math, Date, JSON, Object, Array, String, Number, Boolean,
  setTimeout, clearTimeout,
  setInterval: (fn, ms) => { intervals.push({ fn, ms }); return intervals.length; },
  clearInterval: () => {},
  localStorage: {
    getItem: (key) => storage.get(key) || null,
    setItem: (key, value) => storage.set(key, value)
  },
  navigator: {},
  innerWidth: 412,
  innerHeight: 915,
  AudioContext: AudioContextMock,
  document: {
    hidden: false,
    body,
    head: new ElementMock('head'),
    createElement: (tag) => new ElementMock(tag),
    createTextNode: (text) => ({ textContent: text }),
    querySelector: (selector) => selector.includes('main') ? main : null,
    querySelectorAll: () => [],
    getElementById: (id) => id === 'tabs' ? tabs : null,
    addEventListener: () => {}
  }
};
sandbox.window = sandbox;
sandbox.window.localStorage = sandbox.localStorage;
sandbox.window.AudioContext = AudioContextMock;
vm.createContext(sandbox);
vm.runInContext(source, sandbox);

const audio = sandbox.window.__robottinoSpatialAudio;
assert.ok(audio, 'API audio spaziale esposta');
assert.equal(audio.getState().enabled, false, 'OFF al primo avvio');
assert.equal(contextsCreated, 0, 'nessun AudioContext prima del consenso');
assert.equal(audio.play('ui-tap'), false, 'nessun suono da spento');
assert.ok(main.children.some((node) => node.id === 'panel-suoni-3d'), 'pannello Suoni 3D montato');
assert.ok(tabs.children.some((node) => node.dataset.panel === 'panel-suoni-3d'), 'tab Suoni 3D montata');
assert.ok(audio.catalog.length >= 90, 'catalogo suoni completo');
for (const sound of Object.values(audio.emotionSounds)) {
  assert.ok(audio.catalog.includes(sound) || sound === 'speaking-cue', `emozione ${sound} nel catalogo`);
}
for (const sound of Object.values(audio.movementSounds)) {
  assert.ok(audio.catalog.includes(sound), `movimento ${sound} nel catalogo`);
}
for (const sound of Object.values(audio.patternSounds)) {
  assert.ok(audio.catalog.includes(sound), `pattern ${sound} nel catalogo`);
}
for (const environment of ['salotto-moderno', 'giardino-parco', 'spiaggia-tropicale',
  'ambiente-spaziale', 'castello-fantasy', 'cucina', 'bagno', 'esterno', 'ufficio']) {
  assert.ok(audio.environments.includes(environment), `ambiente ${environment}`);
}

const enabled = await audio.enable();
assert.equal(enabled.ok, true);
assert.equal(contextsCreated, 1, 'un solo contesto condiviso');
assert.equal(audio.getState().contextState, 'running');
assert.equal(audio.getState().panningModel, 'HRTF');
assert.equal(audio.getState().ambienceActive, true, 'ambiente attivo dopo consenso');
const graph = audio._test.graph();
assert.ok(graph.voicePanner.panningModel === 'HRTF');
assert.ok(graph.voicePanner.positionZ.value < 0, 'voce davanti all ascoltatore');
assert.ok(graph.reverb.buffer, 'riverbero generato localmente');

for (const sound of audio.catalog) {
  assert.equal(audio.play(sound, { force: true }), true, `suono ${sound} sintetizzato`);
}
const panners = audio._test.context().created.filter((node) => node.kind === 'panner');
assert.ok(panners.length > 80, 'sorgenti 3D create per il catalogo');
assert.ok(panners.every((node) => node.panningModel === 'HRTF'), 'tutti i panner HRTF');
assert.ok(panners.some((node) => node.positionX.value < -1), 'sorgenti a sinistra');
assert.ok(panners.some((node) => node.positionX.value > 1), 'sorgenti a destra');
assert.ok(panners.some((node) => node.positionY.value > 0.7), 'sorgenti in alto');
assert.ok(panners.some((node) => node.positionY.value < -0.6), 'sorgenti in basso');

assert.equal(audio.playEmotion('gioia'), true);
assert.equal(audio.playEmotion('parla'), false, 'nessun cue seconda voce mentre parla');
assert.equal(audio.playMovement('wave'), true);
body.dataset.currentBodyPatterns = 'clap,spin,step';
assert.equal(audio.playMovement('choreography:test'), true);
audio.setEnvironment('spiaggia-tropicale', 'virtuale');
assert.equal(audio.getState().environment, 'spiaggia-tropicale');
audio.setEnvironment('cucina', 'camera');
assert.equal(audio.getState().environmentSource, 'camera');

sandbox.window.__robottinoObstacles = {
  abstractForBehavior: () => ({ enabled: true, action: 'stop', center: 0.9, ageMs: 10 })
};
sandbox.window.__robottinoSensors = {
  abstractForBehavior: () => ({ enabled: true, event: 'atterraggio', eventAgeMs: 10, ageMs: 10 })
};
body.dataset.currentMotion = 'jump';
const beforePoll = audio._test.context().created.length;
audio._test.pollState();
assert.ok(audio._test.context().created.length > beforePoll, 'movimento/ostacolo/sensore producono suoni 3D');

const voiceSource = new AudioNodeMock('voice-source');
const voiceInput = audio.connectVoice(audio._test.context(), voiceSource);
assert.equal(voiceInput, graph.voiceInput, 'voce collegata al grafo spaziale');
assert.ok(voiceSource.connections.includes(graph.voiceInput));
audio.setVolume(0.35);
assert.ok(Math.abs(graph.master.gain.value - 0.35) < 0.001, 'volume effetti applicato');
audio.setVoiceVolume(0.5);
assert.ok(Math.abs(graph.voiceGain.gain.value - 0.5) < 0.001, 'volume voce applicato');
audio.setMuted(true);
assert.equal(audio.play('ui-tap', { force: true }), false, 'mute effetti');
assert.ok(graph.voiceGain.gain.value > 0, 'voce resta udibile con effetti silenziati');
audio.setMuted(false);
audio.disable();
assert.equal(audio.play('ui-tap', { force: true }), false, 'OFF ferma effetti');
assert.equal(audio.connectVoice(audio._test.context(), new AudioNodeMock('voice')), null,
  'OFF: voce torna diretta/non spaziale');
assert.equal(JSON.parse(storage.get('robottino-spatial-audio-v1')).enabled, false,
  'consenso OFF salvato');

console.log('spatial-audio: PASS');
