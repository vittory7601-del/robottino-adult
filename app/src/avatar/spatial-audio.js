/* Robottino Adult — Audio spaziale 3D originale.
 *
 * Tutti i suoni sono sintetizzati localmente con Web Audio: nessun file
 * audio, campione, melodia o effetto protetto. Il modulo è OFF al primo
 * avvio e crea/riprende AudioContext solo dopo il consenso esplicito di
 * Betty o dopo un suo gesto per Parla. La voce Gemini può passare da un
 * PannerNode HRTF che segue la testa 3D; effetti, emozioni, movimenti,
 * ostacoli e ambienti hanno sorgenti 3D proprie.
 */
(function () {
  'use strict';
  if (typeof window === 'undefined' || window.__robottinoSpatialAudio) return;

  var STORAGE_KEY = 'robottino-spatial-audio-v1';
  var DEFAULTS = {
    enabled: false,
    muted: false,
    volume: 0.72,
    voiceVolume: 0.92,
    voiceSpatial: true,
    ui: true,
    emotions: true,
    movements: true,
    environment: true,
    safety: true
  };

  var EMOTION_SOUNDS = {
    neutro: 'calm', felice: 'happy', felicita: 'happy', gioia: 'joy',
    entusiasmo: 'excited', allegria: 'joy', attenzione: 'focus', stanchezza: 'sleepy', calmo: 'calm', calma: 'calm', tenerezza: 'tender',
    affetto: 'affection', triste: 'sad', tristezza: 'sad', delusione: 'disappointed',
    rabbia: 'angry', frustrazione: 'frustrated', paura: 'fear',
    preoccupazione: 'worried', sorpreso: 'surprise', sorpresa: 'surprise',
    meraviglia: 'wonder', curiosita: 'curious', interesse: 'interested',
    confusione: 'confused', dubbio: 'doubt', concentrazione: 'focus',
    pensiero: 'thinking', noia: 'bored', sonnolenza: 'sleepy', sonno: 'sleepy',
    orgoglio: 'proud', soddisfazione: 'satisfied', imbarazzo: 'shy',
    timidezza: 'shy', ascolta: 'listening', parla: 'speaking-cue'
  };

  var MOVEMENT_SOUNDS = {
    idle: 'breathe', wave: 'wave', wave_both: 'wave-both', clap: 'clap',
    jump: 'jump', hop: 'hop', dance: 'dance', walking: 'steps', march: 'march',
    run: 'run', side_step: 'side-step', spin: 'spin', hug: 'hug', bow: 'bow',
    sitting: 'sit', bravo: 'celebrate', celebrate: 'celebrate', kick: 'kick',
    tiptoe: 'tiptoe', stretch: 'stretch', balance: 'balance', crouch: 'crouch',
    twist: 'twist', point_left: 'point-left', point_right: 'point-right',
    reach_left: 'reach-left', reach_right: 'reach-right', push: 'push', pull: 'pull',
    look_left: 'look-left', look_right: 'look-right', think: 'think-motion',
    come_here: 'beckon', lean_left: 'lean-left', lean_right: 'lean-right',
    arms_up: 'arms-up', shrug: 'shrug', talk_gesture: 'gesture',
    yes: 'nod', no: 'shake-head', look_up: 'look-up', look_down: 'look-down',
    head_tilt_left: 'head-tilt', head_tilt_right: 'head-tilt',
    legs_apart: 'step', legs_together: 'step', wrist_wave: 'wave',
    ankle_tap: 'tap', pick_object: 'grasp', umbrella: 'umbrella'
  };

  var PATTERN_SOUNDS = {
    static: 'breathe', breathe: 'breathe', pulse: 'pulse', sway: 'sway',
    bounce: 'bounce', alternate: 'steps', step: 'steps', nod: 'nod',
    shake: 'shake-head', reach: 'reach-right', crouch: 'crouch', turn: 'spin',
    clap: 'clap', wave: 'wave', talk: 'gesture', shrug: 'shrug',
    'side-step': 'side-step', march: 'march', run: 'run', kick: 'kick',
    tiptoe: 'tiptoe', spin: 'spin', stretch: 'stretch', balance: 'balance',
    hop: 'hop', twist: 'twist', point: 'point-right', beckon: 'beckon',
    push: 'push', pull: 'pull', grasp: 'grasp', throw: 'throw', bow: 'bow',
    sit: 'sit', jump: 'jump', dance: 'dance', 'look-around': 'look-around',
    'weight-shift': 'sway'
  };

  var ENVIRONMENT_PROFILES = {
    'salotto-moderno': { label: 'Salotto', reverb: 0.16, decay: 1.5, noise: 0.010, filter: 520, events: ['clock', 'soft-room'] },
    'studio-moderno': { label: 'Studio moderno', reverb: 0.13, decay: 1.25, noise: 0.008, filter: 640, events: ['clock', 'paper'] },
    'studio-domestico': { label: 'Studio domestico', reverb: 0.15, decay: 1.4, noise: 0.010, filter: 560, events: ['clock', 'paper'] },
    'camera-letto': { label: 'Camera', reverb: 0.11, decay: 1.15, noise: 0.006, filter: 420, events: ['night', 'soft-room'] },
    'giardino-parco': { label: 'Giardino', reverb: 0.05, decay: 0.7, noise: 0.020, filter: 1500, events: ['bird', 'breeze', 'leaf'] },
    'spiaggia-tropicale': { label: 'Spiaggia', reverb: 0.06, decay: 0.9, noise: 0.045, filter: 950, events: ['wave', 'gull', 'breeze'] },
    'montagna-natura': { label: 'Montagna', reverb: 0.10, decay: 1.8, noise: 0.030, filter: 780, events: ['wind', 'bird', 'stream'] },
    'paesaggio-invernale': { label: 'Inverno', reverb: 0.08, decay: 1.5, noise: 0.018, filter: 620, events: ['wind', 'snow-step', 'bell-far'] },
    'ambiente-spaziale': { label: 'Spazio', reverb: 0.24, decay: 2.6, noise: 0.012, filter: 240, events: ['hum', 'beacon', 'servo'] },
    'aula-scolastica': { label: 'Aula', reverb: 0.20, decay: 1.7, noise: 0.012, filter: 700, events: ['paper', 'pencil', 'clock'] },
    'castello-fantasy': { label: 'Castello', reverb: 0.34, decay: 3.2, noise: 0.008, filter: 460, events: ['drip', 'torch', 'bell-far'] },
    'caffetteria': { label: 'Caffetteria', reverb: 0.18, decay: 1.45, noise: 0.022, filter: 820, events: ['cup', 'murmur', 'spoon'] },
    'biblioteca-elegante': { label: 'Biblioteca', reverb: 0.22, decay: 2.0, noise: 0.007, filter: 500, events: ['page', 'clock', 'wood'] },
    cucina: { label: 'Cucina', reverb: 0.17, decay: 1.35, noise: 0.014, filter: 760, events: ['fridge', 'cup', 'spoon'] },
    soggiorno: { label: 'Soggiorno', reverb: 0.16, decay: 1.5, noise: 0.010, filter: 540, events: ['clock', 'soft-room'] },
    camera: { label: 'Camera', reverb: 0.11, decay: 1.15, noise: 0.006, filter: 420, events: ['night', 'soft-room'] },
    bagno: { label: 'Bagno', reverb: 0.30, decay: 2.2, noise: 0.010, filter: 900, events: ['drip', 'water'] },
    esterno: { label: 'Esterno', reverb: 0.05, decay: 0.75, noise: 0.024, filter: 1400, events: ['bird', 'breeze', 'leaf'] },
    ufficio: { label: 'Ufficio', reverb: 0.15, decay: 1.3, noise: 0.011, filter: 680, events: ['keyboard', 'paper', 'clock'] },
    incerta: { label: 'Ambiente neutro', reverb: 0.12, decay: 1.2, noise: 0.008, filter: 600, events: ['soft-room'] }
  };

  var SOUND_CATALOG = [
    'ui-tap', 'ui-tab', 'toggle-on', 'toggle-off', 'confirm', 'cancel', 'error',
    'save', 'delete', 'slider', 'panel-open', 'panel-close', 'listening-start',
    'listening-stop', 'thinking', 'speaking-cue', 'auto-on', 'auto-off',
    'memory-save', 'memory-delete', 'memory-export', 'memory-import',
    'happy', 'joy', 'excited', 'calm', 'tender', 'affection', 'sad',
    'disappointed', 'angry', 'frustrated', 'fear', 'worried', 'surprise',
    'wonder', 'curious', 'interested', 'confused', 'doubt', 'focus',
    'thinking-emotion', 'bored', 'sleepy', 'proud', 'satisfied', 'shy',
    'listening', 'breathe', 'wave', 'wave-both', 'clap', 'jump', 'land',
    'hop', 'dance', 'steps', 'step-left', 'step-right', 'march', 'run',
    'side-step', 'spin', 'hug', 'bow', 'sit', 'celebrate', 'kick', 'tiptoe',
    'stretch', 'balance', 'crouch', 'twist', 'point-left', 'point-right',
    'reach-left', 'reach-right', 'push', 'pull', 'arms-up', 'shrug',
    'gesture', 'nod', 'shake-head', 'look-up', 'look-down', 'look-left',
    'look-right', 'think-motion', 'lean-left', 'lean-right', 'head-tilt',
    'step', 'tap', 'grasp', 'throw', 'umbrella', 'pulse', 'sway', 'bounce',
    'beckon', 'look-around', 'obstacle-caution', 'obstacle-brake',
    'obstacle-steer-left', 'obstacle-steer-right', 'obstacle-side-step',
    'obstacle-stop', 'obstacle-clear', 'sensor-shake', 'sensor-fall',
    'sensor-land', 'sensor-step', 'sensor-dark', 'sensor-battery',
    'sensor-offline', 'sensor-online', 'environment-change', 'test-left',
    'test-center', 'test-right', 'test-orbit'
  ];

  function clamp(value, min, max) {
    value = Number(value);
    if (!Number.isFinite(value)) return min;
    return Math.max(min, Math.min(max, value));
  }
  function copySettings(raw) {
    var out = Object.assign({}, DEFAULTS);
    if (raw && typeof raw === 'object') {
      Object.keys(DEFAULTS).forEach(function (key) {
        if (raw[key] != null) out[key] = raw[key];
      });
    }
    ['enabled', 'muted', 'voiceSpatial', 'ui', 'emotions', 'movements',
      'environment', 'safety'].forEach(function (key) { out[key] = !!out[key]; });
    out.volume = clamp(out.volume, 0, 1);
    out.voiceVolume = clamp(out.voiceVolume, 0, 1);
    return out;
  }
  function loadSettings() {
    try {
      var raw = window.localStorage && window.localStorage.getItem(STORAGE_KEY);
      return copySettings(raw ? JSON.parse(raw) : null);
    } catch (e) { return copySettings(null); }
  }

  var settings = loadSettings();
  var ctx = null;
  var graph = null;
  var mounted = false;
  var ui = {};
  var activeSources = [];
  var ambienceNodes = [];
  var ambienceTimer = null;
  var pollTimer = null;
  var movementTimer = null;
  var lastPlayed = {};
  var lastState = {};
  var robotPosition = { x: 0, y: 0.12, z: -1.65 };
  var headPosition = { x: 0, y: 0.42, z: -1.48 };
  var currentEnvironment = 'salotto-moderno';
  var environmentSource = 'virtuale';
  var stepSide = -1;
  var lastMovementBeat = 0;
  var contextAdopted = false;
  var duckFactor = 1;

  function saveSettings() {
    try {
      if (window.localStorage) {
        window.localStorage.setItem(STORAGE_KEY, JSON.stringify(settings));
      }
    } catch (e) {}
  }
  function now() { return ctx ? ctx.currentTime : 0; }
  function categoryEnabled(category) {
    if (!settings.enabled || settings.muted) return false;
    if (category === 'ui') return settings.ui;
    if (category === 'emotion') return settings.emotions;
    if (category === 'movement') return settings.movements;
    if (category === 'environment') return settings.environment;
    if (category === 'safety') return settings.safety;
    return true;
  }
  function setParam(param, value, time, ramp) {
    if (!param) return;
    try {
      if (typeof param.setValueAtTime === 'function') {
        if (ramp && typeof param.linearRampToValueAtTime === 'function') {
          param.setValueAtTime(param.value, time);
          param.linearRampToValueAtTime(value, time + ramp);
        } else param.setValueAtTime(value, time);
      } else param.value = value;
    } catch (e) { try { param.value = value; } catch (ignore) {} }
  }
  function setPosition(node, pos, time, ramp) {
    if (!node) return;
    if (node.positionX) {
      setParam(node.positionX, pos.x, time, ramp);
      setParam(node.positionY, pos.y, time, ramp);
      setParam(node.positionZ, pos.z, time, ramp);
    } else if (typeof node.setPosition === 'function') {
      node.setPosition(pos.x, pos.y, pos.z);
    }
  }
  function setOrientation(node, vector, time) {
    if (!node) return;
    if (node.orientationX) {
      setParam(node.orientationX, vector.x, time);
      setParam(node.orientationY, vector.y, time);
      setParam(node.orientationZ, vector.z, time);
    } else if (typeof node.setOrientation === 'function') {
      node.setOrientation(vector.x, vector.y, vector.z);
    }
  }
  function makePanner(pos, options) {
    options = options || {};
    var panner = ctx.createPanner();
    panner.panningModel = 'HRTF';
    panner.distanceModel = options.distanceModel || 'inverse';
    panner.refDistance = options.refDistance || 1;
    panner.maxDistance = options.maxDistance || 14;
    panner.rolloffFactor = options.rolloffFactor == null ? 0.62 : options.rolloffFactor;
    panner.coneInnerAngle = options.coneInnerAngle || 150;
    panner.coneOuterAngle = options.coneOuterAngle || 300;
    panner.coneOuterGain = options.coneOuterGain == null ? 0.42 : options.coneOuterGain;
    setPosition(panner, pos, now());
    setOrientation(panner, options.orientation || { x: 0, y: 0, z: 1 }, now());
    return panner;
  }
  function impulseBuffer(decaySeconds) {
    var rate = ctx.sampleRate || 44100;
    var length = Math.max(1, Math.floor(rate * decaySeconds));
    var buffer = ctx.createBuffer(2, length, rate);
    for (var channel = 0; channel < 2; channel++) {
      var data = buffer.getChannelData(channel);
      var seed = 22222 + channel * 7919;
      for (var i = 0; i < length; i++) {
        seed = (seed * 1664525 + 1013904223) >>> 0;
        var noise = seed / 2147483648 - 1;
        data[i] = noise * Math.pow(1 - i / length, 2.6);
      }
    }
    return buffer;
  }
  function noiseBuffer(seconds) {
    var rate = ctx.sampleRate || 44100;
    var length = Math.max(1, Math.floor(rate * seconds));
    var buffer = ctx.createBuffer(1, length, rate);
    var data = buffer.getChannelData(0);
    var seed = 987654321;
    var last = 0;
    for (var i = 0; i < length; i++) {
      seed = (seed * 1664525 + 1013904223) >>> 0;
      var white = seed / 2147483648 - 1;
      last = last * 0.72 + white * 0.28;
      data[i] = last * 1.8;
    }
    return buffer;
  }
  function buildGraph() {
    if (!ctx || graph) return graph;
    var master = ctx.createGain();
    var compressor = ctx.createDynamicsCompressor();
    if (compressor.threshold) compressor.threshold.value = -18;
    if (compressor.knee) compressor.knee.value = 18;
    if (compressor.ratio) compressor.ratio.value = 8;
    if (compressor.attack) compressor.attack.value = 0.004;
    if (compressor.release) compressor.release.value = 0.18;
    master.connect(compressor);
    compressor.connect(ctx.destination);

    var categories = {};
    ['ui', 'emotion', 'movement', 'environment', 'safety'].forEach(function (name) {
      categories[name] = ctx.createGain();
      categories[name].connect(master);
    });
    var reverb = ctx.createConvolver();
    var reverbGain = ctx.createGain();
    reverb.connect(reverbGain);
    reverbGain.connect(master);
    Object.keys(categories).forEach(function (name) {
      if (name !== 'ui') categories[name].connect(reverb);
    });

    var voiceInput = ctx.createGain();
    var voiceDry = ctx.createGain();
    var voiceGain = ctx.createGain();
    var voicePanner = makePanner(headPosition, {
      refDistance: 1.45, rolloffFactor: 0.18, maxDistance: 8,
      coneInnerAngle: 170, coneOuterAngle: 320, coneOuterGain: 0.72
    });
    voiceInput.connect(voiceDry);
    voiceDry.connect(compressor);
    voiceInput.connect(voicePanner);
    voicePanner.connect(voiceGain);
    voiceGain.connect(compressor);
    // Un poco di stanza anche alla voce, senza renderla lontana.
    voicePanner.connect(reverb);

    graph = {
      master: master, compressor: compressor, categories: categories,
      reverb: reverb, reverbGain: reverbGain, voiceInput: voiceInput,
      voiceDry: voiceDry, voiceGain: voiceGain, voicePanner: voicePanner,
      noise: noiseBuffer(2.5)
    };
    applySettingsToGraph();
    applyEnvironmentProfile();
    updateListener();
    return graph;
  }
  function applySettingsToGraph() {
    if (!graph) return;
    var t = now();
    setParam(graph.master.gain, settings.enabled && !settings.muted ? settings.volume * duckFactor : 0, t, 0.04);
    var base = { ui: 0.52, emotion: 0.62, movement: 0.58, environment: 0.72, safety: 0.9 };
    Object.keys(graph.categories).forEach(function (name) {
      setParam(graph.categories[name].gain, categoryEnabled(name) ? base[name] : 0, t, 0.04);
    });
    var spatialVoice = settings.enabled && settings.voiceSpatial;
    setParam(graph.voiceDry.gain, spatialVoice ? 0.16 : 1, t, 0.05);
    setParam(graph.voiceGain.gain, spatialVoice ? settings.voiceVolume : 0, t, 0.05);
    if (ui.status) updateStatus();
  }
  function profile() {
    return ENVIRONMENT_PROFILES[currentEnvironment] || ENVIRONMENT_PROFILES.incerta;
  }
  function applyEnvironmentProfile() {
    if (!graph) return;
    var p = profile();
    try { graph.reverb.buffer = impulseBuffer(p.decay); } catch (e) {}
    setParam(graph.reverbGain.gain, p.reverb, now(), 0.2);
  }
  function updateListener() {
    if (!ctx || !ctx.listener) return;
    var listener = ctx.listener;
    var t = now();
    if (listener.positionX) {
      setParam(listener.positionX, 0, t, 0.08);
      setParam(listener.positionY, 0.18, t, 0.08);
      setParam(listener.positionZ, 0, t, 0.08);
    } else if (listener.setPosition) listener.setPosition(0, 0.18, 0);
    if (listener.forwardX) {
      setParam(listener.forwardX, 0, t);
      setParam(listener.forwardY, 0, t);
      setParam(listener.forwardZ, -1, t);
      setParam(listener.upX, 0, t);
      setParam(listener.upY, 1, t);
      setParam(listener.upZ, 0, t);
    } else if (listener.setOrientation) listener.setOrientation(0, 0, -1, 0, 1, 0);
  }
  function ensureContext(existing) {
    if (existing && existing.createGain && existing.destination) {
      if (!ctx) { ctx = existing; contextAdopted = true; buildGraph(); }
      return ctx;
    }
    if (ctx) return ctx;
    var Ctor = window.AudioContext || window.webkitAudioContext;
    if (!Ctor) return null;
    ctx = new Ctor();
    buildGraph();
    return ctx;
  }
  function resumeContext() {
    var context = ensureContext();
    if (!context) return Promise.resolve(false);
    if (context.state === 'suspended' || context.state === 'interrupted') {
      return Promise.race([
        Promise.resolve(context.resume()).then(function () { return true; }).catch(function () { return false; }),
        new Promise(function (resolve) { setTimeout(function () { resolve(context.state === 'running'); }, 700); })
      ]);
    }
    return Promise.resolve(context.state === 'running' || !context.state);
  }
  function trackSource(source) {
    activeSources.push(source);
    if (activeSources.length > 64) {
      var old = activeSources.shift();
      try { old.stop(); } catch (e) {}
    }
    source.onended = function () {
      activeSources = activeSources.filter(function (item) { return item !== source; });
      try { source.disconnect(); } catch (e) {}
    };
  }
  function destinationFor(category, pos, options) {
    var panner = makePanner(pos, options || {});
    panner.connect(graph.categories[category] || graph.master);
    return panner;
  }
  function envelope(gain, start, duration, peak, attack) {
    var a = Math.min(duration * 0.45, attack || 0.012);
    gain.gain.setValueAtTime(0.0001, start);
    gain.gain.exponentialRampToValueAtTime(Math.max(0.0002, peak), start + a);
    gain.gain.exponentialRampToValueAtTime(0.0001, start + duration);
  }
  function tone(spec) {
    if (!ctx || !graph) return false;
    var start = now() + (spec.delay || 0);
    var duration = spec.duration || 0.25;
    var osc = ctx.createOscillator();
    var gain = ctx.createGain();
    var pos = spec.position || robotPosition;
    var panner = destinationFor(spec.category || 'emotion', pos, spec.panner);
    osc.type = spec.type || 'sine';
    osc.frequency.setValueAtTime(spec.from || 440, start);
    if (spec.to) osc.frequency.exponentialRampToValueAtTime(Math.max(20, spec.to), start + duration);
    if (spec.detune) osc.detune.setValueAtTime(spec.detune, start);
    envelope(gain, start, duration, spec.gain || 0.08, spec.attack);
    osc.connect(gain); gain.connect(panner);
    if (spec.trajectory) {
      spec.trajectory.forEach(function (point) {
        setPosition(panner, point.position, start + point.at, point.ramp || 0.08);
      });
    }
    trackSource(osc);
    osc.start(start); osc.stop(start + duration + 0.05);
    return true;
  }
  function noise(spec) {
    if (!ctx || !graph) return false;
    var start = now() + (spec.delay || 0);
    var duration = spec.duration || 0.3;
    var source = ctx.createBufferSource();
    source.buffer = graph.noise;
    source.loop = true;
    source.playbackRate.setValueAtTime(spec.rate || 1, start);
    var filter = ctx.createBiquadFilter();
    filter.type = spec.filterType || 'bandpass';
    filter.frequency.setValueAtTime(spec.from || 900, start);
    if (spec.to) filter.frequency.exponentialRampToValueAtTime(Math.max(30, spec.to), start + duration);
    filter.Q.value = spec.q || 0.8;
    var gain = ctx.createGain();
    var panner = destinationFor(spec.category || 'movement', spec.position || robotPosition, spec.panner);
    envelope(gain, start, duration, spec.gain || 0.06, spec.attack || 0.02);
    source.connect(filter); filter.connect(gain); gain.connect(panner);
    if (spec.trajectory) {
      spec.trajectory.forEach(function (point) {
        setPosition(panner, point.position, start + point.at, point.ramp || 0.08);
      });
    }
    trackSource(source);
    source.start(start, Math.random() * 1.5);
    source.stop(start + duration + 0.05);
    return true;
  }
  function seq(notes, category, position, type, gain, step) {
    notes.forEach(function (freq, index) {
      tone({ category: category, position: position, type: type || 'sine',
        from: freq, to: freq * 1.01, duration: (step || 0.16) * 1.35,
        delay: index * (step || 0.16), gain: gain || 0.055 });
    });
  }
  function offset(pos, x, y, z) {
    return { x: pos.x + (x || 0), y: pos.y + (y || 0), z: pos.z + (z || 0) };
  }
  function orbitTrajectory(center, radius, duration, direction) {
    var points = [];
    for (var i = 0; i <= 8; i++) {
      var a = direction * i / 8 * Math.PI * 2;
      points.push({ at: duration * i / 8, ramp: duration / 8,
        position: { x: center.x + Math.sin(a) * radius,
          y: center.y + Math.sin(i / 8 * Math.PI) * 0.18,
          z: center.z + Math.cos(a) * radius * 0.55 } });
    }
    return points;
  }
  function cooldown(name, ms) {
    var t = Date.now();
    if (lastPlayed[name] && t - lastPlayed[name] < ms) return false;
    lastPlayed[name] = t;
    return true;
  }

  function play(name, options) {
    options = options || {};
    var category = options.category || categoryForSound(name);
    if (!categoryEnabled(category) || !ctx || !graph) return false;
    if (!options.force && !cooldown(name, options.cooldown || 90)) return false;
    var pos = options.position || defaultPositionFor(name);
    var side = pos.x < -0.25 ? -1 : pos.x > 0.25 ? 1 : 0;
    switch (name) {
      case 'ui-tap': tone({ category: category, position: pos, from: 720, to: 560, duration: 0.09, gain: 0.045, type: 'triangle' }); break;
      case 'ui-tab': seq([520, 690], category, pos, 'triangle', 0.04, 0.07); break;
      case 'toggle-on': seq([440, 660, 880], category, pos, 'sine', 0.045, 0.07); break;
      case 'toggle-off': seq([660, 440], category, pos, 'sine', 0.04, 0.08); break;
      case 'confirm': seq([587, 880], category, pos, 'triangle', 0.05, 0.09); break;
      case 'cancel': tone({ category: category, position: pos, from: 420, to: 260, duration: 0.18, gain: 0.045, type: 'triangle' }); break;
      case 'error': seq([220, 196], category, pos, 'square', 0.025, 0.13); break;
      case 'save': seq([523, 659, 784], category, pos, 'triangle', 0.045, 0.08); break;
      case 'delete': noise({ category: category, position: pos, from: 900, to: 180, duration: 0.28, gain: 0.045, filterType: 'lowpass' }); break;
      case 'slider': tone({ category: category, position: pos, from: 500 + clamp(options.value, 0, 1) * 500, duration: 0.055, gain: 0.022, type: 'sine' }); break;
      case 'panel-open': noise({ category: category, position: pos, from: 500, to: 1500, duration: 0.22, gain: 0.028 }); break;
      case 'panel-close': noise({ category: category, position: pos, from: 1400, to: 450, duration: 0.2, gain: 0.025 }); break;
      case 'listening-start': seq([660, 990], category, headPosition, 'sine', 0.035, 0.09); break;
      case 'listening-stop': seq([880, 587], category, headPosition, 'sine', 0.032, 0.09); break;
      case 'thinking': seq([392, 494, 587], category, offset(headPosition, 0.35, 0.25, 0), 'sine', 0.028, 0.14); break;
      case 'speaking-cue': tone({ category: category, position: headPosition, from: 740, to: 920, duration: 0.12, gain: 0.018 }); break;
      case 'auto-on': seq([392, 587, 784, 1047], category, pos, 'triangle', 0.04, 0.09); break;
      case 'auto-off': seq([784, 587, 392], category, pos, 'triangle', 0.038, 0.1); break;
      case 'memory-save': seq([659, 988], category, offset(pos, 0.7, 0.25, -0.3), 'sine', 0.04, 0.1); break;
      case 'memory-delete': seq([587, 392], category, offset(pos, -0.7, 0.1, -0.3), 'sine', 0.038, 0.11); break;
      case 'memory-export': noise({ category: category, position: pos, from: 600, to: 2200, duration: 0.42, gain: 0.035,
        trajectory: [{ at: 0, position: offset(pos, -0.8, 0, 0) }, { at: 0.42, position: offset(pos, 0.9, 0.35, -0.5), ramp: 0.42 }] }); break;
      case 'memory-import': noise({ category: category, position: pos, from: 2200, to: 650, duration: 0.42, gain: 0.035,
        trajectory: [{ at: 0, position: offset(pos, 0.9, 0.35, -0.5) }, { at: 0.42, position: offset(pos, -0.8, 0, 0), ramp: 0.42 }] }); break;

      case 'happy': seq([659, 784, 988], category, pos, 'triangle', 0.045, 0.11); break;
      case 'joy': seq([784, 988, 1175, 1568], category, pos, 'triangle', 0.045, 0.1); sparkle(pos, category); break;
      case 'excited': seq([880, 1175, 880, 1319], category, pos, 'triangle', 0.042, 0.085); break;
      case 'calm': tone({ category: category, position: pos, from: 392, to: 440, duration: 0.75, gain: 0.035, attack: 0.18 }); break;
      case 'tender': seq([523, 659], category, pos, 'sine', 0.038, 0.22); break;
      case 'affection': seq([659, 784, 659], category, pos, 'sine', 0.04, 0.18); break;
      case 'sad': seq([440, 392, 330], category, offset(pos, 0, -0.15, -0.25), 'sine', 0.04, 0.22); break;
      case 'disappointed': tone({ category: category, position: pos, from: 494, to: 330, duration: 0.55, gain: 0.04 }); break;
      case 'angry': tone({ category: category, position: pos, from: 164, to: 123, duration: 0.42, gain: 0.045, type: 'sawtooth' }); break;
      case 'frustrated': seq([330, 311, 330], category, pos, 'triangle', 0.038, 0.14); break;
      case 'fear': tone({ category: category, position: offset(pos, -0.5, 0.2, -0.4), from: 880, to: 1320, duration: 0.28, gain: 0.032 }); break;
      case 'worried': seq([587, 554, 587], category, pos, 'sine', 0.032, 0.16); break;
      case 'surprise': tone({ category: category, position: pos, from: 660, to: 1568, duration: 0.24, gain: 0.045, type: 'triangle' }); break;
      case 'wonder': seq([784, 1047, 1319, 1568], category, offset(pos, 0, 0.35, -0.4), 'sine', 0.036, 0.15); sparkle(pos, category); break;
      case 'curious': seq([740, 988], category, offset(pos, 0.45, 0.2, 0), 'sine', 0.036, 0.15); break;
      case 'interested': seq([659, 880], category, pos, 'triangle', 0.034, 0.13); break;
      case 'confused': seq([587, 466, 622], category, pos, 'triangle', 0.034, 0.15); break;
      case 'doubt': seq([494, 466], category, pos, 'sine', 0.032, 0.2); break;
      case 'focus': tone({ category: category, position: pos, from: 440, to: 440, duration: 0.5, gain: 0.026, attack: 0.12 }); break;
      case 'thinking-emotion': seq([392, 494, 440], category, offset(pos, 0.35, 0.3, 0), 'sine', 0.03, 0.18); break;
      case 'bored': tone({ category: category, position: pos, from: 330, to: 262, duration: 0.8, gain: 0.028, attack: 0.2 }); break;
      case 'sleepy': seq([523, 440, 349], category, offset(pos, 0, -0.1, -0.3), 'sine', 0.03, 0.3); break;
      case 'proud': seq([523, 659, 784, 1047], category, pos, 'triangle', 0.042, 0.12); break;
      case 'satisfied': seq([659, 784], category, pos, 'sine', 0.038, 0.18); break;
      case 'shy': seq([880, 784], category, offset(pos, -0.35, -0.05, -0.2), 'sine', 0.026, 0.16); break;
      case 'listening': tone({ category: category, position: headPosition, from: 880, to: 880, duration: 0.18, gain: 0.018 }); break;

      case 'breathe': noise({ category: category, position: pos, from: 420, to: 650, duration: 0.7, gain: 0.012, filterType: 'lowpass', attack: 0.25 }); break;
      case 'wave': whoosh(category, offset(pos, 0.55, 0.35, 0), 0.42, 1); break;
      case 'wave-both': whoosh(category, offset(pos, -0.55, 0.35, 0), 0.42, -1); whoosh(category, offset(pos, 0.55, 0.35, 0), 0.42, 1); break;
      case 'clap': clap(category, pos); break;
      case 'jump': tone({ category: category, position: pos, from: 300, to: 760, duration: 0.34, gain: 0.035, type: 'triangle',
        trajectory: [{ at: 0, position: pos }, { at: 0.34, position: offset(pos, 0, 0.55, 0), ramp: 0.34 }] }); break;
      case 'land': thump(category, offset(pos, 0, -0.75, 0), 0.09); break;
      case 'hop': tone({ category: category, position: pos, from: 420, to: 720, duration: 0.22, gain: 0.032, type: 'triangle' }); break;
      case 'dance': seq([523, 659, 784, 659], category, pos, 'triangle', 0.034, 0.14); thump(category, offset(pos, -0.35, -0.75, 0), 0.045); break;
      case 'steps': stepSound(category, pos, stepSide *= -1); break;
      case 'step-left': stepSound(category, pos, -1); break;
      case 'step-right': stepSound(category, pos, 1); break;
      case 'march': stepSound(category, pos, stepSide *= -1); tone({ category: category, position: pos, from: 196, duration: 0.12, gain: 0.025, type: 'triangle' }); break;
      case 'run': stepSound(category, pos, stepSide *= -1); whoosh(category, pos, 0.28, side || 1); break;
      case 'side-step': whoosh(category, pos, 0.36, options.direction || 1); stepSound(category, pos, options.direction || 1); break;
      case 'spin': noise({ category: category, position: pos, from: 500, to: 1800, duration: 0.85, gain: 0.045,
        trajectory: orbitTrajectory(pos, 0.85, 0.85, options.direction || 1) }); break;
      case 'hug': tone({ category: category, position: pos, from: 392, to: 587, duration: 0.8, gain: 0.04, attack: 0.22 }); break;
      case 'bow': tone({ category: category, position: pos, from: 587, to: 392, duration: 0.5, gain: 0.032, type: 'triangle' }); break;
      case 'sit': thump(category, offset(pos, 0, -0.65, -0.15), 0.065); break;
      case 'celebrate': seq([784, 988, 1175, 1568], category, pos, 'triangle', 0.042, 0.1); sparkle(pos, category); break;
      case 'kick': whoosh(category, offset(pos, 0.35, -0.45, 0.2), 0.3, 1); break;
      case 'tiptoe': tone({ category: category, position: offset(pos, side * 0.3, -0.75, 0), from: 980, duration: 0.08, gain: 0.018 }); break;
      case 'stretch': tone({ category: category, position: pos, from: 349, to: 698, duration: 0.75, gain: 0.03, attack: 0.2 }); break;
      case 'balance': tone({ category: category, position: pos, from: 587, to: 554, duration: 0.55, gain: 0.028,
        trajectory: [{ at: 0, position: offset(pos, -0.45, 0.1, 0) }, { at: 0.28, position: offset(pos, 0.45, 0.1, 0), ramp: 0.28 }, { at: 0.55, position: pos, ramp: 0.27 }] }); break;
      case 'crouch': tone({ category: category, position: pos, from: 494, to: 330, duration: 0.42, gain: 0.03 }); break;
      case 'twist': whoosh(category, pos, 0.5, 1); break;
      case 'point-left': tone({ category: category, position: offset(pos, -0.9, 0.25, 0), from: 880, to: 1175, duration: 0.18, gain: 0.03 }); break;
      case 'point-right': tone({ category: category, position: offset(pos, 0.9, 0.25, 0), from: 880, to: 1175, duration: 0.18, gain: 0.03 }); break;
      case 'reach-left': whoosh(category, offset(pos, -0.65, 0.2, 0.15), 0.42, -1); break;
      case 'reach-right': whoosh(category, offset(pos, 0.65, 0.2, 0.15), 0.42, 1); break;
      case 'push': noise({ category: category, position: pos, from: 300, to: 900, duration: 0.42, gain: 0.04, filterType: 'lowpass',
        trajectory: [{ at: 0, position: pos }, { at: 0.42, position: offset(pos, 0, 0, -0.8), ramp: 0.42 }] }); break;
      case 'pull': noise({ category: category, position: pos, from: 900, to: 300, duration: 0.42, gain: 0.04, filterType: 'lowpass',
        trajectory: [{ at: 0, position: offset(pos, 0, 0, -0.8) }, { at: 0.42, position: pos, ramp: 0.42 }] }); break;
      case 'arms-up': seq([659, 988], category, offset(pos, 0, 0.55, 0), 'triangle', 0.036, 0.13); break;
      case 'shrug': seq([587, 659], category, pos, 'triangle', 0.03, 0.13); break;
      case 'gesture': whoosh(category, offset(pos, 0.35, 0.15, 0.1), 0.3, 1); break;
      case 'nod': tone({ category: category, position: headPosition, from: 659, to: 587, duration: 0.22, gain: 0.024 }); break;
      case 'shake-head': whoosh(category, headPosition, 0.38, -1); break;
      case 'look-up': tone({ category: category, position: offset(headPosition, 0, 0.45, -0.2), from: 740, to: 1100, duration: 0.3, gain: 0.026 }); break;
      case 'look-down': tone({ category: category, position: offset(headPosition, 0, -0.35, 0), from: 740, to: 494, duration: 0.3, gain: 0.026 }); break;
      case 'look-left': tone({ category: category, position: headPosition, from: 740, to: 880, duration: 0.42, gain: 0.026,
        trajectory: [{ at: 0, position: headPosition }, { at: 0.42, position: offset(headPosition, -0.85, 0.15, -0.2), ramp: 0.42 }] }); break;
      case 'look-right': tone({ category: category, position: headPosition, from: 740, to: 880, duration: 0.42, gain: 0.026,
        trajectory: [{ at: 0, position: headPosition }, { at: 0.42, position: offset(headPosition, 0.85, 0.15, -0.2), ramp: 0.42 }] }); break;
      case 'think-motion': seq([392, 494, 440], category, offset(headPosition, 0.35, 0.3, 0), 'sine', 0.03, 0.18); break;
      case 'lean-left': whoosh(category, pos, 0.55, -1); break;
      case 'lean-right': whoosh(category, pos, 0.55, 1); break;
      case 'head-tilt': tone({ category: category, position: headPosition, from: 784, to: 880, duration: 0.28, gain: 0.024 }); break;
      case 'step': stepSound(category, pos, side || 1); break;
      case 'tap': tone({ category: category, position: offset(pos, 0.3, -0.75, 0), from: 1047, duration: 0.07, gain: 0.022 }); break;
      case 'grasp': seq([523, 392], category, offset(pos, 0.45, -0.1, 0.25), 'triangle', 0.032, 0.1); break;
      case 'throw': noise({ category: category, position: pos, from: 700, to: 2400, duration: 0.55, gain: 0.04,
        trajectory: [{ at: 0, position: offset(pos, 0.5, 0.2, 0) }, { at: 0.55, position: offset(pos, 1.4, 0.7, -2.2), ramp: 0.55 }] }); break;
      case 'umbrella': noise({ category: category, position: offset(pos, 0, 0.8, 0), from: 1600, to: 700, duration: 0.35, gain: 0.035, filterType: 'highpass' }); break;
      case 'pulse': tone({ category: category, position: pos, from: 262, to: 392, duration: 0.42, gain: 0.035, attack: 0.12 }); break;
      case 'sway': whoosh(category, pos, 0.65, 1); break;
      case 'bounce': tone({ category: category, position: pos, from: 392, to: 659, duration: 0.28, gain: 0.034, type: 'triangle' }); break;
      case 'beckon': seq([784, 659, 784], category, offset(pos, 0.65, 0.2, 0.2), 'triangle', 0.03, 0.12); break;
      case 'look-around': tone({ category: category, position: pos, from: 740, to: 880, duration: 0.65, gain: 0.026,
        trajectory: [{ at: 0, position: offset(pos, -0.8, 0.3, -0.2) }, { at: 0.33, position: offset(pos, 0.8, 0.3, -0.2), ramp: 0.33 }, { at: 0.65, position: pos, ramp: 0.32 }] }); break;

      case 'obstacle-caution': seq([880, 880], category, pos, 'triangle', 0.04, 0.16); break;
      case 'obstacle-brake': tone({ category: category, position: pos, from: 740, to: 440, duration: 0.42, gain: 0.05, type: 'triangle' }); break;
      case 'obstacle-steer-left': whoosh(category, pos, 0.48, -1); tone({ category: category, position: offset(pos, -0.9, 0, -0.4), from: 880, duration: 0.18, gain: 0.035 }); break;
      case 'obstacle-steer-right': whoosh(category, pos, 0.48, 1); tone({ category: category, position: offset(pos, 0.9, 0, -0.4), from: 880, duration: 0.18, gain: 0.035 }); break;
      case 'obstacle-side-step': stepSound(category, pos, options.direction || 1); break;
      case 'obstacle-stop': thump(category, pos, 0.13); seq([392, 392], category, pos, 'square', 0.028, 0.18); break;
      case 'obstacle-clear': seq([659, 880], category, pos, 'sine', 0.032, 0.12); break;
      case 'sensor-shake': noise({ category: category, position: pos, from: 1800, to: 700, duration: 0.45, gain: 0.04, q: 2 }); break;
      case 'sensor-fall': tone({ category: category, position: pos, from: 980, to: 260, duration: 0.65, gain: 0.04,
        trajectory: [{ at: 0, position: offset(pos, 0, 0.7, 0) }, { at: 0.65, position: offset(pos, 0, -0.7, 0), ramp: 0.65 }] }); break;
      case 'sensor-land': thump(category, offset(pos, 0, -0.8, 0), 0.12); break;
      case 'sensor-step': stepSound(category, pos, stepSide *= -1); break;
      case 'sensor-dark': tone({ category: category, position: pos, from: 440, to: 330, duration: 0.5, gain: 0.025 }); break;
      case 'sensor-battery': seq([587, 440], category, pos, 'triangle', 0.032, 0.16); break;
      case 'sensor-offline': seq([494, 370], category, pos, 'sine', 0.032, 0.16); break;
      case 'sensor-online': seq([587, 880], category, pos, 'sine', 0.032, 0.12); break;
      case 'environment-change': noise({ category: category, position: pos, from: 500, to: 1600, duration: 0.7, gain: 0.03,
        trajectory: orbitTrajectory(pos, 1.2, 0.7, 1) }); break;
      case 'test-left': seq([880, 1175], category, { x: -1.8, y: 0.25, z: -1.6 }, 'triangle', 0.055, 0.14); break;
      case 'test-center': seq([880, 1175], category, { x: 0, y: 0.25, z: -1.6 }, 'triangle', 0.055, 0.14); break;
      case 'test-right': seq([880, 1175], category, { x: 1.8, y: 0.25, z: -1.6 }, 'triangle', 0.055, 0.14); break;
      case 'test-orbit': noise({ category: category, position: robotPosition, from: 600, to: 1900, duration: 1.4, gain: 0.055,
        trajectory: orbitTrajectory(robotPosition, 1.5, 1.4, 1) }); break;
      default: return false;
    }
    return true;
  }
  function sparkle(pos, category) {
    [1568, 2093, 2637].forEach(function (freq, i) {
      tone({ category: category, position: offset(pos, (i - 1) * 0.55, 0.55 + i * 0.12, -0.25),
        from: freq, duration: 0.28, delay: i * 0.07, gain: 0.018 });
    });
  }
  function whoosh(category, pos, duration, direction) {
    noise({ category: category, position: pos, from: 650, to: 1900,
      duration: duration, gain: 0.038, q: 1.1,
      trajectory: [
        { at: 0, position: offset(pos, -direction * 0.45, 0, 0) },
        { at: duration, position: offset(pos, direction * 0.45, 0.12, -0.15), ramp: duration }
      ] });
  }
  function clap(category, pos) {
    [0, 0.16, 0.32].forEach(function (delay, i) {
      noise({ category: category, position: offset(pos, i % 2 ? 0.28 : -0.28, 0.2, 0.15),
        from: 1800, to: 900, duration: 0.09, delay: delay, gain: 0.055, q: 1.4 });
    });
  }
  function thump(category, pos, gain) {
    tone({ category: category, position: pos, from: 150, to: 62, duration: 0.28,
      gain: gain || 0.08, type: 'sine', attack: 0.006 });
    noise({ category: category, position: pos, from: 420, to: 140, duration: 0.16,
      gain: (gain || 0.08) * 0.35, filterType: 'lowpass' });
  }
  function stepSound(category, pos, direction) {
    thump(category, offset(pos, direction * 0.34, -0.78, 0.05), 0.045);
  }
  function categoryForSound(name) {
    if (/^obstacle-|^sensor-/.test(name)) return 'safety';
    if (/^(ui-|toggle-|confirm|cancel|error|save|delete|slider|panel-|listening-|thinking$|speaking-|auto-|memory-|test-)/.test(name)) return 'ui';
    if (Object.keys(EMOTION_SOUNDS).some(function (key) { return EMOTION_SOUNDS[key] === name; })) return 'emotion';
    if (name === 'environment-change') return 'environment';
    return 'movement';
  }
  function defaultPositionFor(name) {
    if (/left/.test(name)) return offset(robotPosition, -0.85, 0.15, -0.25);
    if (/right/.test(name)) return offset(robotPosition, 0.85, 0.15, -0.25);
    if (/obstacle/.test(name)) return { x: 0, y: -0.05, z: -2.35 };
    return robotPosition;
  }

  function stopAmbience() {
    if (ambienceTimer) clearInterval(ambienceTimer);
    ambienceTimer = null;
    ambienceNodes.forEach(function (node) {
      try { node.stop(); } catch (e) {}
      try { node.disconnect(); } catch (e) {}
    });
    ambienceNodes = [];
  }
  function startAmbience() {
    stopAmbience();
    if (!categoryEnabled('environment') || !ctx || !graph || document.hidden) return;
    var p = profile();
    [-2.6, 2.6].forEach(function (x, index) {
      var source = ctx.createBufferSource();
      source.buffer = graph.noise;
      source.loop = true;
      source.playbackRate.value = index ? 0.82 : 0.68;
      var filter = ctx.createBiquadFilter();
      filter.type = 'lowpass';
      filter.frequency.value = p.filter;
      var gain = ctx.createGain();
      gain.gain.value = p.noise;
      var panner = destinationFor('environment',
        { x: x, y: index ? 0.55 : 0.05, z: -3.4 - index * 0.5 },
        { refDistance: 1.6, rolloffFactor: 0.45 });
      source.connect(filter); filter.connect(gain); gain.connect(panner);
      source.start(now(), index * 0.7);
      ambienceNodes.push(source);
    });
    ambienceTimer = setInterval(function () {
      if (!categoryEnabled('environment') || document.hidden) return;
      if (Math.random() < 0.58) playEnvironmentEvent();
    }, 1700);
  }
  function randomSidePosition() {
    var side = Math.random() < 0.5 ? -1 : 1;
    return { x: side * (1.4 + Math.random() * 2.2),
      y: -0.25 + Math.random() * 1.25, z: -2.2 - Math.random() * 2.4 };
  }
  function playEnvironmentEvent() {
    var events = profile().events;
    var event = events[Math.floor(Math.random() * events.length)];
    var pos = randomSidePosition();
    var cat = 'environment';
    if (event === 'bird') seq([1900, 2400, 2100], cat, pos, 'sine', 0.018, 0.09);
    else if (event === 'gull') tone({ category: cat, position: pos, from: 1250, to: 760, duration: 0.42, gain: 0.018, type: 'triangle' });
    else if (event === 'wave') noise({ category: cat, position: offset(pos, 0, -0.45, -0.8), from: 500, to: 1100, duration: 1.5, gain: 0.035, filterType: 'lowpass', attack: 0.55 });
    else if (event === 'breeze' || event === 'wind') noise({ category: cat, position: pos, from: 420, to: 980, duration: 1.25, gain: 0.026, filterType: 'lowpass', attack: 0.4,
      trajectory: [{ at: 0, position: offset(pos, -1, 0, 0) }, { at: 1.25, position: offset(pos, 1, 0.2, 0), ramp: 1.25 }] });
    else if (event === 'leaf') noise({ category: cat, position: pos, from: 2600, to: 1500, duration: 0.35, gain: 0.014, filterType: 'highpass' });
    else if (event === 'stream' || event === 'water') noise({ category: cat, position: offset(pos, 0, -0.6, 0), from: 1200, to: 2100, duration: 1.1, gain: 0.02, q: 0.7, attack: 0.3 });
    else if (event === 'drip') tone({ category: cat, position: pos, from: 1250, to: 620, duration: 0.18, gain: 0.022 });
    else if (event === 'clock') tone({ category: cat, position: pos, from: 1568, duration: 0.045, gain: 0.014, type: 'triangle' });
    else if (event === 'paper' || event === 'page') noise({ category: cat, position: pos, from: 2400, to: 1200, duration: 0.28, gain: 0.016, filterType: 'highpass' });
    else if (event === 'pencil' || event === 'keyboard') {
      for (var i = 0; i < 4; i++) tone({ category: cat, position: offset(pos, i * 0.08, 0, 0), from: 1150 + i * 90, duration: 0.035, delay: i * 0.09, gain: 0.012, type: 'square' });
    } else if (event === 'cup' || event === 'spoon') tone({ category: cat, position: pos, from: 2637, to: 2217, duration: 0.22, gain: 0.016 });
    else if (event === 'murmur') noise({ category: cat, position: pos, from: 520, to: 760, duration: 0.9, gain: 0.014, filterType: 'bandpass', q: 2.2, attack: 0.25 });
    else if (event === 'fridge' || event === 'hum') tone({ category: cat, position: pos, from: event === 'hum' ? 96 : 118, duration: 1.1, gain: 0.014, attack: 0.25 });
    else if (event === 'beacon') seq([880, 1320], cat, pos, 'sine', 0.016, 0.18);
    else if (event === 'servo') tone({ category: cat, position: pos, from: 420, to: 760, duration: 0.32, gain: 0.014, type: 'sawtooth' });
    else if (event === 'bell-far') tone({ category: cat, position: offset(pos, 0, 0.8, -1.5), from: 784, duration: 1.1, gain: 0.018, attack: 0.01 });
    else if (event === 'torch') noise({ category: cat, position: pos, from: 900, to: 1600, duration: 0.55, gain: 0.016, q: 0.7, attack: 0.15 });
    else if (event === 'night') seq([1760, 1760], cat, pos, 'sine', 0.01, 0.22);
    else if (event === 'snow-step') noise({ category: cat, position: offset(pos, 0, -0.8, 0), from: 1400, to: 700, duration: 0.18, gain: 0.018, filterType: 'highpass' });
    else if (event === 'wood') thump(cat, pos, 0.025);
    else noise({ category: cat, position: pos, from: 600, to: 900, duration: 0.6, gain: 0.01, filterType: 'lowpass', attack: 0.2 });
  }
  function setEnvironment(name, source) {
    if (!ENVIRONMENT_PROFILES[name]) name = 'incerta';
    var changed = name !== currentEnvironment;
    currentEnvironment = name;
    environmentSource = source || environmentSource;
    applyEnvironmentProfile();
    if (changed && settings.enabled) {
      startAmbience();
      play('environment-change', { category: 'environment', cooldown: 1200 });
    }
    if (ui.environment) ui.environment.textContent = 'Ambiente sonoro: ' + profile().label +
      (environmentSource === 'camera' ? ' (da scena locale)' : ' (virtuale)');
    return currentEnvironment;
  }

  function readPose() {
    try {
      var pose = JSON.parse(document.body.dataset.poseChannels || '{}');
      var x = clamp(pose.rootX || 0, -0.35, 0.35) * 1.8;
      var y = clamp(pose.rootY || 0, -0.4, 0.45) * 0.85;
      var z = -1.65 + clamp(pose.rootZ || 0, -0.25, 0.25) * 1.4;
      robotPosition = { x: x, y: 0.02 + y, z: z };
      headPosition = {
        x: x + clamp((pose.headX || 0) + Math.sin(pose.headYaw || 0) * 0.16, -0.35, 0.35),
        y: 0.42 + y + clamp(pose.headY || 0, -0.12, 0.12),
        z: z + 0.18 + clamp(pose.headZ || 0, -0.15, 0.15)
      };
      if (graph) {
        setPosition(graph.voicePanner, headPosition, now(), 0.09);
        var yaw = Number(pose.rootYaw || 0) + Number(pose.headYaw || 0);
        setOrientation(graph.voicePanner,
          { x: Math.sin(yaw), y: 0, z: Math.cos(yaw) }, now());
      }
    } catch (e) {}
  }
  function apiState(name) {
    try {
      var api = window[name];
      return api && api.abstractForBehavior ? api.abstractForBehavior() : null;
    } catch (e) { return null; }
  }
  function pollState() {
    readPose();
    if (!settings.enabled) return;
    var motion = document.body.dataset.currentMotion || 'idle';
    if (motion !== lastState.motion) {
      var previous = lastState.motion;
      lastState.motion = motion;
      if (previous && /jump|hop|celebrate/.test(previous) && motion === 'idle') {
        play('land', { category: 'movement', cooldown: 250 });
      }
      playMovement(motion);
    }
    var obstacle = apiState('__robottinoObstacles');
    if (obstacle && obstacle.enabled && obstacle.ageMs <= 2500) {
      var action = obstacle.action || 'nessuna';
      if (action !== lastState.obstacleAction) {
        lastState.obstacleAction = action;
        var center = clamp(obstacle.center, 0, 1);
        var pos = { x: 0, y: -0.05, z: -2.7 + center * 1.25 };
        if (action === 'stop') play('obstacle-stop', { category: 'safety', position: pos, cooldown: 700 });
        else if (action === 'frena') play('obstacle-brake', { category: 'safety', position: pos, cooldown: 700 });
        else if (action === 'sterza-sinistra') play('obstacle-steer-left', { category: 'safety', position: offset(pos, -1.1, 0, 0), cooldown: 700 });
        else if (action === 'sterza-destra') play('obstacle-steer-right', { category: 'safety', position: offset(pos, 1.1, 0, 0), cooldown: 700 });
        else if (action === 'passo-laterale') play('obstacle-side-step', { category: 'safety', position: pos, cooldown: 700 });
        else if (action === 'nessuna' && lastState.obstacleWasActive) play('obstacle-clear', { category: 'safety', cooldown: 900 });
        lastState.obstacleWasActive = action !== 'nessuna';
      }
    }
    var sensors = apiState('__robottinoSensors');
    if (sensors && sensors.enabled && sensors.eventAgeMs <= 2500) {
      var event = sensors.event || 'nessuno';
      var eventKey = event + ':' + Math.floor((Date.now() - sensors.eventAgeMs) / 500);
      if (event !== 'nessuno' && eventKey !== lastState.sensorEventKey) {
        lastState.sensorEventKey = eventKey;
        if (event === 'scuotimento') play('sensor-shake', { category: 'safety', cooldown: 900 });
        else if (event === 'caduta-simulata') play('sensor-fall', { category: 'safety', cooldown: 900 });
        else if (event === 'atterraggio') play('sensor-land', { category: 'safety', cooldown: 900 });
        else if (event === 'camminata') play('sensor-step', { category: 'movement', cooldown: 650 });
        else if (event === 'buio') play('sensor-dark', { category: 'environment', cooldown: 5000 });
        else if (event === 'batteria-bassa') play('sensor-battery', { category: 'safety', cooldown: 10000 });
        else if (event === 'offline') play('sensor-offline', { category: 'ui', cooldown: 3000 });
        else if (event === 'online') play('sensor-online', { category: 'ui', cooldown: 3000 });
      }
    }
    var scene = apiState('__robottinoScene');
    if (scene && scene.enabled && scene.ageMs <= 5000 &&
        scene.roomConfidence >= 0.45 && ENVIRONMENT_PROFILES[scene.room]) {
      if (scene.room !== currentEnvironment || environmentSource !== 'camera') {
        setEnvironment(scene.room, 'camera');
      }
    } else {
      var environment3dAudio = document.body && document.body.dataset.environment3dAudio;
      var selected = document.querySelector('#backgroundGalleryChoices button[aria-pressed="true"]');
      var virtual = environment3dAudio || (selected && selected.dataset.backgroundGallery);
      if (virtual && (virtual !== currentEnvironment || environmentSource !== 'virtuale')) {
        setEnvironment(virtual, 'virtuale');
      }
    }
    try {
      var voice = window.__robottinoGeminiVoice;
      var voiceState = voice && voice.getBehaviorState ? voice.getBehaviorState() : null;
      if (voiceState) {
        var nextDuck = voiceState.micActive || voiceState.state === 'speaking' ||
          voiceState.state === 'listening' || voiceState.state === 'connecting' ? 0.28 : 1;
        if (nextDuck !== duckFactor) { duckFactor = nextDuck; applySettingsToGraph(); }
      }
      if (voiceState && voiceState.state !== lastState.voiceState) {
        var oldVoice = lastState.voiceState;
        lastState.voiceState = voiceState.state;
        if (voiceState.state === 'listening' && oldVoice !== 'speaking') {
          play('listening-start', { category: 'ui', cooldown: 900 });
        } else if (voiceState.state === 'idle' && oldVoice === 'listening') {
          play('listening-stop', { category: 'ui', cooldown: 900 });
        } else if (voiceState.state === 'connecting') {
          play('thinking', { category: 'ui', cooldown: 1800 });
        }
      }
    } catch (e) {}
    try {
      var behavior = window.__robottinoBehaviorEngine;
      var behaviorState = behavior && behavior.getState ? behavior.getState() : null;
      if (behaviorState && behaviorState.enabled !== lastState.auto) {
        if (lastState.auto != null) play(behaviorState.enabled ? 'auto-on' : 'auto-off', { category: 'ui', cooldown: 500 });
        lastState.auto = behaviorState.enabled;
      }
      if (behaviorState && behaviorState.dominantEmotion &&
          behaviorState.dominantEmotion !== lastState.dominantEmotion) {
        lastState.dominantEmotion = behaviorState.dominantEmotion;
        if (behaviorState.enabled) playEmotion(behaviorState.dominantEmotion);
      }
    } catch (e) {}
  }
  function movementBeat() {
    if (!settings.enabled || document.hidden) return;
    var motion = document.body.dataset.currentMotion || '';
    var t = Date.now();
    var interval = /run|march|walking|dance|clap|steps|alternate|step/.test(motion) ? 430 : 0;
    if (!interval || t - lastMovementBeat < interval) return;
    lastMovementBeat = t;
    if (/clap/.test(motion)) play('clap', { category: 'movement', cooldown: 300 });
    else if (/dance/.test(motion)) play('dance', { category: 'movement', cooldown: 350 });
    else play(/run/.test(motion) ? 'run' : /march/.test(motion) ? 'march' : 'steps',
      { category: 'movement', cooldown: 300 });
  }
  function playMovement(motion) {
    if (!settings.movements) return false;
    motion = String(motion || 'idle');
    if (motion.indexOf('free:') === 0 || motion.indexOf('choreography:') === 0) {
      var patterns = String(document.body.dataset.currentBodyPatterns || '').split(',').filter(Boolean);
      if (!patterns.length) patterns = ['breathe'];
      return patterns.slice(0, 4).map(function (pattern) {
        return play(PATTERN_SOUNDS[pattern] || 'gesture',
          { category: 'movement', cooldown: 450 });
      }).some(Boolean);
    }
    var sound = MOVEMENT_SOUNDS[motion];
    if (!sound || sound === 'breathe') return false;
    return play(sound, { category: 'movement', cooldown: 320 });
  }
  function playEmotion(emotion) {
    var sound = EMOTION_SOUNDS[String(emotion || '').toLowerCase()] || 'calm';
    if (sound === 'speaking-cue') return false; // nessuna seconda voce/cue parlando
    return play(sound, { category: 'emotion', position: headPosition, cooldown: 650 });
  }
  function elementPosition(element) {
    try {
      var rect = element.getBoundingClientRect();
      var x = ((rect.left + rect.width / 2) / Math.max(1, window.innerWidth) - 0.5) * 3.2;
      var y = (0.5 - (rect.top + rect.height / 2) / Math.max(1, window.innerHeight)) * 1.7;
      return { x: clamp(x, -1.8, 1.8), y: clamp(y, -0.8, 0.9), z: -1.9 };
    } catch (e) { return { x: 0, y: 0, z: -1.9 }; }
  }
  function classifyUiSound(element) {
    if (!element) return 'ui-tap';
    var text = String(element.textContent || '').toLowerCase();
    var id = String(element.id || '').toLowerCase();
    if (element.closest && element.closest('#tabs')) return 'ui-tab';
    if (/cancella|elimina|delete|dimentica/.test(text + id)) return 'delete';
    if (/salva|save|esporta|importa/.test(text + id)) return 'save';
    if (/ferma|stop|annulla|chiudi/.test(text + id)) return 'cancel';
    if (/errore|non valido/.test(text)) return 'error';
    if (element.type === 'checkbox') return element.checked ? 'toggle-on' : 'toggle-off';
    if (element.type === 'range') return 'slider';
    if (element.dataset && element.dataset.motion) return null; // suono movimento dedicato
    if (element.dataset && element.dataset.expression) return null; // suono emozione dedicato
    return 'ui-tap';
  }
  function bindUiSounds() {
    document.addEventListener('click', function (event) {
      if (!settings.enabled) return;
      var element = event.target.closest ?
        event.target.closest('button,input,select,summary,[role="button"]') : null;
      if (!element || element.disabled) return;
      if (element.closest && element.closest('#panel-suoni-3d')) return;
      var sound = classifyUiSound(element);
      if (sound) {
        var value = element.type === 'range' ?
          (Number(element.value) - Number(element.min || 0)) /
            Math.max(1, Number(element.max || 100) - Number(element.min || 0)) : 0.5;
        play(sound, { category: 'ui', position: elementPosition(element), value: value, cooldown: 70 });
      }
      if (element.dataset && element.dataset.backgroundGallery) {
        setTimeout(function () { setEnvironment(element.dataset.backgroundGallery, 'virtuale'); }, 30);
      }
      if (element.getAttribute && element.getAttribute('data-environment-3d')) {
        var audioByEnvironment = {
          salotto: 'salotto-moderno', giardino: 'giardino-parco',
          spiaggia: 'spiaggia-tropicale', biblioteca: 'biblioteca-elegante',
          spazio: 'ambiente-spaziale'
        };
        var audioEnvironment = audioByEnvironment[element.getAttribute('data-environment-3d')];
        if (audioEnvironment) {
          setTimeout(function () { setEnvironment(audioEnvironment, 'virtuale'); }, 30);
        }
      }
    }, true);
    document.addEventListener('input', function (event) {
      var element = event.target;
      if (!settings.enabled || !element || element.type !== 'range') return;
      if (element.closest && element.closest('#panel-suoni-3d')) return;
      var value = (Number(element.value) - Number(element.min || 0)) /
        Math.max(1, Number(element.max || 100) - Number(element.min || 0));
      play('slider', { category: 'ui', position: elementPosition(element), value: value, cooldown: 180 });
    }, true);
    document.addEventListener('pointerdown', function () {
      if (settings.enabled) resumeContext().then(function () { applySettingsToGraph(); startAmbience(); });
    }, true);
    document.addEventListener('visibilitychange', function () {
      if (document.hidden) {
        stopAmbience();
        stopActiveSources();
      } else if (settings.enabled) {
        resumeContext().then(startAmbience);
      }
    });
  }
  function stopActiveSources() {
    activeSources.slice().forEach(function (source) {
      try { source.stop(); } catch (e) {}
    });
    activeSources = [];
  }
  function updateStatus() {
    if (!ui.status) return;
    ui.status.textContent = !settings.enabled
      ? 'Suoni 3D spenti: nessun suono finché non li attivi.'
      : settings.muted
        ? 'Effetti e ambiente silenziati. La voce resta udibile.'
        : 'Suoni 3D attivi · HRTF · ' + profile().label +
          (ctx && ctx.state !== 'running' ? ' · tocca per riprendere audio' : '');
    if (ui.enable) ui.enable.checked = settings.enabled;
    if (ui.mute) ui.mute.checked = settings.muted;
    if (ui.volume) ui.volume.value = String(Math.round(settings.volume * 100));
    if (ui.voiceVolume) ui.voiceVolume.value = String(Math.round(settings.voiceVolume * 100));
    if (ui.voiceSpatial) ui.voiceSpatial.checked = settings.voiceSpatial;
    ['ui', 'emotions', 'movements', 'environment', 'safety'].forEach(function (key) {
      if (ui[key]) ui[key].checked = settings[key];
    });
  }
  function element(tag, text, className) {
    var node = document.createElement(tag);
    if (text != null) node.textContent = text;
    if (className) node.className = className;
    return node;
  }
  function checkRow(label, key, onChange) {
    var labelEl = element('label', null, 'checkRow');
    var input = document.createElement('input');
    input.type = 'checkbox';
    input.checked = !!settings[key];
    input.addEventListener('change', function () { onChange(input.checked); });
    labelEl.appendChild(input);
    labelEl.appendChild(document.createTextNode(' ' + label));
    ui[key] = input;
    return labelEl;
  }
  function mount() {
    if (mounted || !document || !document.querySelector) return mounted;
    var main = document.querySelector('#sheet main') || document.querySelector('main');
    var tabs = document.getElementById('tabs');
    if (!main || !tabs) return false;
    var style = element('style');
    style.textContent = '#panel-suoni-3d .spatialGrid{display:grid;gap:8px}' +
      '#panel-suoni-3d input[type=range]{width:100%}#panel-suoni-3d .spatialTests{display:flex;gap:8px;flex-wrap:wrap}' +
      '#panel-suoni-3d .spatialTests button{min-height:42px}';
    document.head.appendChild(style);
    var panel = element('section', null, 'panel lab-panel');
    panel.id = 'panel-suoni-3d';
    panel.appendChild(element('label', 'Suoni 3D spaziali', 'field'));
    panel.appendChild(element('p',
      'Spenti di default. Se li attivi, voce, emozioni, movimenti, ostacoli, interfaccia e ambiente vengono sintetizzati sul telefono e posizionati in 3D con HRTF. Nessun file audio protetto, nessun suono inviato o salvato. Con cuffie l’effetto sinistra/destra/alto/basso è più chiaro.', 'note'));
    ui.enable = document.createElement('input');
    ui.enable.type = 'checkbox';
    ui.enable.checked = settings.enabled;
    var enableLabel = element('label', null, 'checkRow');
    enableLabel.appendChild(ui.enable);
    enableLabel.appendChild(document.createTextNode(' Attiva suoni 3D'));
    ui.enable.addEventListener('change', function () {
      if (ui.enable.checked) enable().then(function () { play('toggle-on', { category: 'ui', force: true }); });
      else disable();
    });
    panel.appendChild(enableLabel);
    ui.mute = document.createElement('input');
    ui.mute.type = 'checkbox';
    ui.mute.checked = settings.muted;
    var muteLabel = element('label', null, 'checkRow');
    muteLabel.appendChild(ui.mute);
    muteLabel.appendChild(document.createTextNode(' Silenzia effetti e ambiente (voce resta udibile)'));
    ui.mute.addEventListener('change', function () { setMuted(ui.mute.checked); });
    panel.appendChild(muteLabel);

    var grid = element('div', null, 'spatialGrid');
    grid.appendChild(element('label', 'Volume effetti e ambiente', 'field'));
    ui.volume = document.createElement('input');
    ui.volume.type = 'range'; ui.volume.min = '0'; ui.volume.max = '100';
    ui.volume.value = String(Math.round(settings.volume * 100));
    ui.volume.setAttribute('aria-label', 'Volume effetti e ambiente');
    ui.volume.addEventListener('input', function () { setVolume(Number(ui.volume.value) / 100); });
    grid.appendChild(ui.volume);
    grid.appendChild(element('label', 'Volume voce spaziale', 'field'));
    ui.voiceVolume = document.createElement('input');
    ui.voiceVolume.type = 'range'; ui.voiceVolume.min = '0'; ui.voiceVolume.max = '100';
    ui.voiceVolume.value = String(Math.round(settings.voiceVolume * 100));
    ui.voiceVolume.setAttribute('aria-label', 'Volume voce spaziale');
    ui.voiceVolume.addEventListener('input', function () { setVoiceVolume(Number(ui.voiceVolume.value) / 100); });
    grid.appendChild(ui.voiceVolume);
    panel.appendChild(grid);

    panel.appendChild(checkRow('Voce Gemini dalla testa 3D', 'voiceSpatial', function (value) {
      settings.voiceSpatial = value; saveSettings(); applySettingsToGraph();
    }));
    panel.appendChild(checkRow('Suoni interfaccia', 'ui', function (value) {
      settings.ui = value; saveSettings(); applySettingsToGraph();
    }));
    panel.appendChild(checkRow('Suoni emozioni', 'emotions', function (value) {
      settings.emotions = value; saveSettings(); applySettingsToGraph();
    }));
    panel.appendChild(checkRow('Suoni movimenti e coreografie', 'movements', function (value) {
      settings.movements = value; saveSettings(); applySettingsToGraph();
    }));
    panel.appendChild(checkRow('Ambiente sonoro 3D', 'environment', function (value) {
      settings.environment = value; saveSettings(); applySettingsToGraph();
      if (value) startAmbience(); else stopAmbience();
    }));
    panel.appendChild(checkRow('Avvisi ostacoli e sensori', 'safety', function (value) {
      settings.safety = value; saveSettings(); applySettingsToGraph();
    }));

    var tests = element('div', null, 'spatialTests');
    [['Sinistra', 'test-left'], ['Centro', 'test-center'], ['Destra', 'test-right'], ['Giro 3D', 'test-orbit']]
      .forEach(function (pair) {
        var button = element('button', pair[0]);
        button.type = 'button';
        button.addEventListener('click', function () {
          enable().then(function () { play(pair[1], { category: 'ui', force: true }); });
        });
        tests.appendChild(button);
      });
    panel.appendChild(tests);
    ui.environment = element('p', '', 'note');
    panel.appendChild(ui.environment);
    ui.status = element('p', '', 'note');
    ui.status.setAttribute('role', 'status');
    panel.appendChild(ui.status);
    main.appendChild(panel);

    var tab = element('button', 'Suoni 3D');
    tab.type = 'button';
    tab.dataset.panel = 'panel-suoni-3d';
    tab.addEventListener('click', function () {
      var wasOpen = panel.classList.contains('open');
      document.querySelectorAll('section.panel').forEach(function (entry) {
        entry.classList.remove('open');
      });
      document.querySelectorAll('#tabs button').forEach(function (entry) {
        entry.classList.remove('on');
      });
      if (!wasOpen) {
        panel.classList.add('open');
        tab.classList.add('on');
        play('panel-open', { category: 'ui', position: elementPosition(tab) });
      } else play('panel-close', { category: 'ui', position: elementPosition(tab) });
      document.body.classList.toggle('panel-open', !wasOpen);
    });
    tabs.appendChild(tab);
    mounted = true;
    updateStatus();
    setEnvironment(currentEnvironment, environmentSource);
    return true;
  }
  function startLoops() {
    if (!pollTimer) pollTimer = setInterval(pollState, 180);
    if (!movementTimer) movementTimer = setInterval(movementBeat, 160);
  }
  function enable() {
    settings.enabled = true;
    saveSettings();
    return resumeContext().then(function (running) {
      applySettingsToGraph();
      startLoops();
      startAmbience();
      updateStatus();
      return { ok: !!ctx, running: running, state: getState() };
    });
  }
  function disable() {
    settings.enabled = false;
    saveSettings();
    stopAmbience();
    stopActiveSources();
    applySettingsToGraph();
    updateStatus();
    return getState();
  }
  function setMuted(value) {
    settings.muted = !!value;
    saveSettings();
    if (settings.muted) { stopAmbience(); stopActiveSources(); }
    applySettingsToGraph();
    if (!settings.muted && settings.enabled) startAmbience();
    updateStatus();
    return getState();
  }
  function setVolume(value) {
    settings.volume = clamp(value, 0, 1);
    saveSettings(); applySettingsToGraph(); updateStatus();
    return settings.volume;
  }
  function setVoiceVolume(value) {
    settings.voiceVolume = clamp(value, 0, 1);
    saveSettings(); applySettingsToGraph(); updateStatus();
    return settings.voiceVolume;
  }
  function connectVoice(context, source) {
    if (!settings.enabled || !settings.voiceSpatial) return null;
    ensureContext(context);
    if (!graph || ctx !== context) return null;
    readPose();
    applySettingsToGraph();
    try {
      source.connect(graph.voiceInput);
      return graph.voiceInput;
    } catch (e) { return null; }
  }
  function getState() {
    return {
      enabled: settings.enabled,
      muted: settings.muted,
      volume: settings.volume,
      voiceVolume: settings.voiceVolume,
      voiceSpatial: settings.voiceSpatial,
      categories: {
        ui: settings.ui, emotions: settings.emotions,
        movements: settings.movements, environment: settings.environment,
        safety: settings.safety
      },
      contextState: ctx ? ctx.state : null,
      contextAdopted: contextAdopted,
      panningModel: 'HRTF',
      environment: currentEnvironment,
      environmentLabel: profile().label,
      environmentSource: environmentSource,
      robotPosition: Object.assign({}, robotPosition),
      headPosition: Object.assign({}, headPosition),
      activeSources: activeSources.length,
      ambienceActive: !!ambienceTimer,
      duckFactor: duckFactor,
      catalogSize: SOUND_CATALOG.length,
      mounted: mounted
    };
  }

  var previousEmotion = window.__robottinoOnEmotion;
  window.__robottinoOnEmotion = function (primary, held) {
    if (typeof previousEmotion === 'function') {
      try { previousEmotion(primary, held); } catch (e) {}
    }
    if (held !== 'parla') playEmotion(primary);
  };
  bindUiSounds();
  if (!mount()) document.addEventListener('DOMContentLoaded', mount, { once: true });
  startLoops();

  window.__robottinoSpatialAudio = {
    enable: enable,
    disable: disable,
    setMuted: setMuted,
    setVolume: setVolume,
    setVoiceVolume: setVoiceVolume,
    play: play,
    playEmotion: playEmotion,
    playMovement: playMovement,
    setEnvironment: setEnvironment,
    connectVoice: connectVoice,
    ensureContext: ensureContext,
    resumeContext: resumeContext,
    stopAll: function () { stopAmbience(); stopActiveSources(); },
    getState: getState,
    catalog: SOUND_CATALOG.slice(),
    emotionSounds: Object.assign({}, EMOTION_SOUNDS),
    movementSounds: Object.assign({}, MOVEMENT_SOUNDS),
    patternSounds: Object.assign({}, PATTERN_SOUNDS),
    environments: Object.keys(ENVIRONMENT_PROFILES),
    _test: {
      settings: function () { return Object.assign({}, settings); },
      graph: function () { return graph; },
      context: function () { return ctx; },
      pollState: pollState,
      categoryForSound: categoryForSound
    }
  };
})();
