/* Robottino Behavior Engine — decisioni locali, esplicite e reversibili.
 * Nessun permesso viene richiesto qui: sensori e camera sono solo letti
 * quando risultano già attivati dai rispettivi controlli dell'utente.
 */
(function () {
  'use strict';
  if (window.__robottinoBehaviorEngine) return;

  var enabled = false;
  var timer = null;
  var cycle = 0;
  var lastPersonAt = 0;
  var lastAction = 'fermo';
  var mood = 'curioso';
  var history = [];
  var button = null;
  var status = null;
  var mounted = false;
  var choreographyActive = false;
  var choreographyUntil = 0;

  var BEHAVIORS = {
    calmo: ['idle', 'think', 'look_left', 'look_right', 'head_tilt_left', 'head_tilt_right', 'stretch', 'sitting'],
    curioso: ['look_left', 'look_right', 'look_up', 'think', 'head_tilt_left', 'head_tilt_right', 'tiptoe'],
    socievole: ['wave', 'wave_both', 'bow', 'clap', 'yes', 'come_here'],
    giocoso: ['dance', 'side_step', 'twist', 'celebrate', 'arms_up', 'hop'],
    attento: ['look_left', 'look_right', 'think', 'yes', 'talk_gesture', 'point_left', 'point_right'],
    riposo: ['idle', 'think', 'sitting', 'stretch']
  };
  var LABELS = {
    idle: 'Fermo', wave: 'Saluta', wave_both: 'Saluta con due mani', bow: 'Inchino',
    clap: 'Applaudi', yes: 'Annuisci', come_here: 'Vieni qui', dance: 'Balla',
    side_step: 'Passo laterale', twist: 'Torsione', celebrate: 'Festeggia',
    arms_up: 'Braccia in alto', hop: 'Saltella', look_left: 'Guarda a sinistra',
    look_right: 'Guarda a destra', look_up: 'Guarda in alto', think: 'Pensa',
    head_tilt_left: 'Inclina la testa a sinistra', head_tilt_right: 'Inclina la testa a destra',
    tiptoe: 'Punta di piedi', stretch: 'Stiracchiati', sitting: 'Seduto',
    talk_gesture: 'Gesticola', point_left: 'Indica a sinistra', point_right: 'Indica a destra',
    crouch: 'Accovacciati'
  };

  function getApi(name) { return window[name] || null; }
  function safeBehaviorState(api, method) {
    var getter = method || 'abstractForBehavior';
    try { return api && typeof api[getter] === 'function' ? api[getter]() : null; }
    catch (error) { return null; }
  }
  function readWorld() {
    var sensorApi = getApi('__robottinoSensors');
    var obstacleApi = getApi('__robottinoObstacles');
    var sceneApi = getApi('__robottinoScene');
    var sensorState = safeBehaviorState(sensorApi);
    var obstacleState = safeBehaviorState(obstacleApi);
    var sceneState = safeBehaviorState(sceneApi);

    var sensorOn = !!(sensorState && sensorState.enabled);
    var obstacleOn = !!(obstacleState && obstacleState.enabled);
    var sceneOn = !!(sceneState && sceneState.enabled);
    var objects = [];
    if (sceneOn && Array.isArray(sceneState.objects)) {
      objects = sceneState.objects.slice(0, 12).map(function (item) {
        return {
          label: String(item && item.label || '').toLowerCase(),
          confidence: Math.max(0, Math.min(1, Number(item && item.confidence || 0)))
        };
      });
    }
    return {
      sensorOn: sensorOn,
      sensorEvent: sensorOn && Number(sensorState.eventAgeMs == null ? 999999 : sensorState.eventAgeMs) <= 2500
        ? String(sensorState.event || 'nessuno').toLowerCase() : 'nessuno',
      sensorEventAgeMs: sensorOn ? Number(sensorState.eventAgeMs == null ? 999999 : sensorState.eventAgeMs) : 999999,
      energy: sensorOn ? Math.max(0, Math.min(1, Number(sensorState.energy == null ? 0.65 : sensorState.energy))) : 0.65,
      obstacleOn: obstacleOn,
      obstacleAction: obstacleOn ? String(obstacleState.action || 'nessuna').toLowerCase() : 'nessuna',
      obstacleCenter: obstacleOn ? Number(obstacleState.center || 0) : 0,
      sceneOn: sceneOn,
      room: sceneOn ? String(sceneState.room || 'incerta').toLowerCase() : 'incerta',
      roomConfidence: sceneOn ? Math.max(0, Math.min(1, Number(sceneState.roomConfidence || 0))) : 0,
      freeSpace: sceneOn ? Math.max(0, Math.min(1, Number(sceneState.freeSpace == null ? 0.5 : sceneState.freeSpace))) : 0.5,
      objects: objects
    };
  }
  function voiceHasPriority() {
    var voice = safeBehaviorState(getApi('__robottinoGeminiVoice'), 'getBehaviorState');
    if (!voice) return false;
    return !!(voice.silentCommandTurn || voice.localCommandPriority || voice.state === 'speaking');
  }
  function setStatus(message) {
    if (status) status.textContent = message;
    if (button) {
      button.textContent = enabled ? 'Auto ON' : 'Auto OFF';
      button.setAttribute('title', message);
      button.setAttribute('aria-pressed', enabled ? 'true' : 'false');
    }
    document.body.dataset.robottinoBehavior = enabled ? 'on' : 'off';
    document.body.dataset.robottinoMood = mood;
  }
  function schedule(delay) {
    if (timer) clearTimeout(timer);
    timer = null;
    if (enabled && !document.hidden) timer = setTimeout(tick, delay);
  }
  function choose(list) {
    var candidates = list.filter(function (name) { return history.slice(-2).indexOf(name) < 0; });
    if (!candidates.length) candidates = list;
    return candidates[Math.floor(Math.random() * candidates.length)];
  }
  function remember(action) {
    lastAction = action;
    history.push(action);
    if (history.length > 8) history.shift();
  }
  function setMotion(name) {
    var fn = getApi('__robottinoSetMotion');
    if (typeof fn !== 'function' || !Object.prototype.hasOwnProperty.call(LABELS, name)) return false;
    try {
      var ok = fn(name);
      if (ok !== false) remember(name);
      return ok !== false;
    } catch (error) { return false; }
  }
  function clearChoreography() {
    var clear = getApi('__robottinoClearChoreography');
    var clearFree = getApi('__robottinoClearFreeBodyMotion');
    try { if (typeof clear === 'function') clear(); } catch (error) {}
    try { if (typeof clearFree === 'function') clearFree(); } catch (error) {}
  }
  function decide(world) {
    var person = world.objects.some(function (item) {
      return (item.label === 'persona' || item.label === 'person') && item.confidence >= 0.55;
    });
    var confined = world.freeSpace < 0.28 ||
      (world.roomConfidence >= 0.45 && (world.room === 'bagno' || world.room === 'camera'));
    var blocked = world.obstacleOn &&
      (world.obstacleAction === 'stop' || world.obstacleCenter >= 0.88);
    var caution = world.obstacleOn &&
      (world.obstacleAction !== 'nessuna' || world.obstacleCenter >= 0.55);

    if (blocked) return { mood: 'attento', action: 'idle', reason: 'Pausa: ostacolo rilevato', stop: true };
    if (person && Date.now() - lastPersonAt > 30000) {
      lastPersonAt = Date.now();
      return { mood: 'socievole', action: choose(BEHAVIORS.socievole), reason: 'Ho notato una presenza' };
    }
    if (world.sensorOn && /cadut|atterr/.test(world.sensorEvent)) {
      return { mood: 'attento', action: 'crouch', reason: 'Reazione al movimento' };
    }
    if (world.sensorOn && /scuot|shake/.test(world.sensorEvent)) {
      return { mood: 'attento', action: 'head_tilt_left', reason: 'Ho percepito un movimento' };
    }
    if (world.sensorOn && world.energy < 0.3) {
      return { mood: 'riposo', action: choose(BEHAVIORS.riposo), reason: 'Mi prendo una pausa' };
    }
    if (confined || caution) {
      return { mood: 'calmo', action: choose(BEHAVIORS.calmo), reason: 'Mi muovo con calma' };
    }
    if (world.sceneOn && world.roomConfidence >= 0.45 && world.room === 'esterno' && world.freeSpace > 0.55) {
      return { mood: 'giocoso', action: choose(BEHAVIORS.giocoso), reason: 'Qui c’è spazio per giocare' };
    }
    if (world.sceneOn && world.roomConfidence >= 0.45) {
      return { mood: 'curioso', action: choose(BEHAVIORS.curioso), reason: 'Esploro con lo sguardo' };
    }
    if (world.sensorOn && world.sensorEvent !== 'nessuno') {
      return { mood: 'attento', action: choose(BEHAVIORS.attento), reason: 'Reagisco ai sensori' };
    }
    return { mood: cycle % 4 === 0 ? 'giocoso' : 'curioso',
      action: choose(cycle % 4 === 0 ? BEHAVIORS.giocoso : BEHAVIORS.curioso),
      reason: 'Mi invento qualcosa da fare' };
  }
  function tryChoreography(world, decision) {
    if ((cycle - 1) % 4 !== 0 || decision.mood !== 'giocoso' ||
        world.freeSpace < 0.45 || world.obstacleOn) return false;
    var generate = getApi('__robottinoGenerateChoreography');
    var apply = getApi('__robottinoSetChoreography');
    if (typeof generate !== 'function' || typeof apply !== 'function') return false;
    try {
      var plan = generate(Date.now() + cycle);
      if (!plan || !Array.isArray(plan.tracks)) return false;
      plan.tracks = plan.tracks.filter(function (track) {
        return !(track.pattern && ['jump', 'kick', 'spin'].indexOf(track.pattern) >= 0);
      });
      if (!plan.tracks.length) return false;
      var result = apply(plan);
      if (!result || !result.ok) return false;
      var durationMs = (Number(plan.durationSeconds) || 10) *
        (Number(plan.loopCount) || 1) * 1000 +
        (Number(plan.transitionSeconds) || 0) * 1000 + 250;
      return Math.max(1000, durationMs);
    } catch (error) { return false; }
  }
  function tick() {
    timer = null;
    if (!enabled || document.hidden) return;
    var world = readWorld();
    var decision = decide(world);
    if (decision.stop) {
      clearChoreography();
      choreographyActive = false;
      choreographyUntil = 0;
      setMotion('idle');
      mood = decision.mood;
      setStatus(decision.reason);
      schedule(2600);
      return;
    }
    if (voiceHasPriority()) {
      if (choreographyActive) {
        clearChoreography();
        choreographyActive = false;
        choreographyUntil = 0;
      }
      setStatus('Aspetto la voce');
      schedule(900);
      return;
    }
    if (choreographyActive && Date.now() < choreographyUntil) {
      schedule(500); // controlla spesso voce e stop senza interrompere la coreografia
      return;
    }
    choreographyActive = false;
    choreographyUntil = 0;
    mood = decision.mood;
    cycle++;
    var choreographyDuration = tryChoreography(world, decision);
    if (choreographyDuration) {
      choreographyActive = true;
      choreographyUntil = Date.now() + choreographyDuration;
      remember('coreografia');
      setStatus('Creo una coreografia');
      schedule(500);
      return;
    }
    setMotion(decision.action);
    setStatus(decision.reason);
    schedule(world.energy < 0.3 ? 11000 : 6500 + Math.floor(Math.random() * 3500));
  }
  function start() {
    if (enabled) return;
    enabled = true;
    mood = 'curioso';
    setStatus('Autonomia attiva');
    schedule(900);
  }
  function stop() {
    enabled = false;
    if (timer) clearTimeout(timer);
    timer = null;
    clearChoreography();
    choreographyActive = false;
    choreographyUntil = 0;
    setMotion('idle');
    mood = 'calmo';
    setStatus('In pausa');
  }
  function toggle() { if (enabled) stop(); else start(); }
  function mount() {
    if (mounted) return true;
    var dock = document.getElementById('geminiVoiceDock');
    if (!dock) return false;
    var style = document.createElement('style');
    style.id = 'robottinoBehaviorStyle';
    style.textContent = '#robottinoBehaviorControls{display:flex;align-items:center;gap:0;min-width:0;margin-left:1px;flex:0 0 auto}#robottinoBehaviorButton{min-height:36px!important;min-width:54px;padding:5px 7px!important;border-radius:999px!important;background:#173c79;color:#fff;border:1px solid rgba(255,255,255,.28);font:700 10px system-ui;white-space:nowrap;touch-action:manipulation}#robottinoBehaviorButton[aria-pressed="true"]{background:#176b57;border-color:#8ce5c8}#robottinoBehaviorStatus{position:absolute;width:1px;height:1px;padding:0;margin:-1px;overflow:hidden;clip:rect(0,0,0,0);white-space:nowrap;border:0}';
    document.head.appendChild(style);
    var wrap = document.createElement('div');
    wrap.id = 'robottinoBehaviorControls';
    button = document.createElement('button');
    button.id = 'robottinoBehaviorButton';
    button.type = 'button';
    button.textContent = 'Auto OFF';
    button.setAttribute('aria-pressed', 'false');
    button.setAttribute('aria-label', 'Attiva o ferma il comportamento autonomo di Robottino');
    button.addEventListener('click', toggle);
    status = document.createElement('small');
    status.id = 'robottinoBehaviorStatus';
    status.setAttribute('role', 'status');
    status.setAttribute('aria-live', 'polite');
    status.textContent = 'Pronto';
    wrap.appendChild(button);
    wrap.appendChild(status);
    dock.appendChild(wrap);
    mounted = true;
    setStatus('Pronto');
    return true;
  }

  if (!mount()) document.addEventListener('DOMContentLoaded', mount, { once: true });
  document.addEventListener('visibilitychange', function () {
    if (document.hidden) {
      if (timer) clearTimeout(timer);
      timer = null;
    } else if (enabled) schedule(1200);
  });
  window.addEventListener('pagehide', function () {
    if (timer) clearTimeout(timer);
    timer = null;
  });

  window.__robottinoBehaviorEngine = {
    start: start,
    stop: stop,
    toggle: toggle,
    getState: function () {
      return { enabled: enabled, cycle: cycle, mood: mood, lastAction: lastAction,
        history: history.slice(), mounted: mounted };
    },
    _test: { readWorld: readWorld, decide: decide, tick: tick, voiceHasPriority: voiceHasPriority }
  };
  // Compatibilità con il controllo di autonomia già introdotto nel ramo
  // precedente: il nuovo motore diventa il punto unico di ingresso.
  window.__robottinoAutonomy = window.__robottinoBehaviorEngine;
})();
