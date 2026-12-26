/* Robottino Behavior Engine — FSM + Behavior Tree + arbitro locale.
 * Fase 0/1: decisioni esplicite e reversibili, lease del corpo/viso,
 * emozioni simulate computazionali. Nessun permesso viene richiesto qui:
 * sensori, camera e microfono sono solo letti quando già attivati
 * dai rispettivi controlli dell'utente. Nessun dato grezzo, frame, audio
 * o trascrizione entra nel motore o viene inviato a Gemini.
 */
(function () {
  'use strict';
  if (window.__robottinoBehaviorEngine) return;

  var PRIORITY = {
    safety: 100, user: 90, gemini: 80, reflex: 70,
    social: 60, context: 50, personality: 40, initiative: 30
  };
  var EVENT_TTL_MS = 2500;
  var OBSTACLE_TTL_MS = 2500;
  var SCENE_TTL_MS = 5000;
  var SENSOR_TTL_MS = 5000;
  var POLL_MS = 500;
  var OBSTACLE_STOP_CENTER = 0.78;
  var OBSTACLE_CAUTION_CENTER = 0.55;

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
  var choreographyOwner = null;
  var choreographyLeaseId = null;
  var nextInitiativeAt = 0;
  var leaseSequence = 0;
  var lease = null;
  var fsm = 'off';
  var activity = null;
  var lastDecision = null;
  var lastEmotionApplied = null;
  var personality = { iniziativa: 0.55, socievolezza: 0.6, espressivita: 0.6, energia: 0.6 };
  var emotions = {
    curiosita: 45, allegria: 35, calma: 45,
    attenzione: 35, sorpresa: 10, stanchezza: 20
  };
  var emotionBaseline = {
    curiosita: 42, allegria: 34, calma: 46,
    attenzione: 34, sorpresa: 8, stanchezza: 20
  };
  var emotionUpdatedAt = 0;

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
  var EMOTION_CONTRACT = {
    curiosita: 'curiosita', allegria: 'gioia', calma: 'calmo',
    attenzione: 'concentrazione', sorpresa: 'sorpresa', stanchezza: 'sonnolenza'
  };

  function clamp(value, min, max) {
    value = Number(value);
    if (!isFinite(value)) value = min;
    return Math.max(min, Math.min(max, value));
  }
  function getApi(name) { return window[name] || null; }
  function safeBehaviorState(api, method) {
    var getter = method || 'abstractForBehavior';
    try { return api && typeof api[getter] === 'function' ? api[getter]() : null; }
    catch (error) { return null; }
  }
  function ageOf(state, field) {
    if (!state || state[field] == null) return 999999;
    var age = Number(state[field]);
    return isFinite(age) ? Math.max(0, age) : 999999;
  }

  function readWorld() {
    var sensorState = safeBehaviorState(getApi('__robottinoSensors'));
    var obstacleState = safeBehaviorState(getApi('__robottinoObstacles'));
    var sceneState = safeBehaviorState(getApi('__robottinoScene'));
    var memoryState = safeBehaviorState(getApi('__robottinoContextualMemory'), 'abstractForBehavior');

    var sensorAgeMs = ageOf(sensorState, 'ageMs');
    var sensorEventAgeMs = ageOf(sensorState, 'eventAgeMs');
    var obstacleAgeMs = ageOf(obstacleState, 'ageMs');
    var sceneAgeMs = ageOf(sceneState, 'ageMs');

    var sensorDeclared = !!(sensorState && sensorState.enabled);
    var obstacleDeclared = !!(obstacleState && obstacleState.enabled);
    var sceneDeclared = !!(sceneState && sceneState.enabled);
    var sensorOn = sensorDeclared && sensorAgeMs <= SENSOR_TTL_MS;
    var obstacleFresh = obstacleDeclared && obstacleAgeMs <= OBSTACLE_TTL_MS;
    var sceneOn = sceneDeclared && sceneAgeMs <= SCENE_TTL_MS;

    var objects = [];
    if (sceneOn && Array.isArray(sceneState.objects)) {
      objects = sceneState.objects.slice(0, 12).map(function (item) {
        return {
          label: String(item && item.label || '').toLowerCase(),
          confidence: clamp(item && item.confidence || 0, 0, 1)
        };
      });
    }
    return {
      sensorOn: sensorOn,
      sensorStale: sensorDeclared && !sensorOn,
      sensorAgeMs: sensorAgeMs,
      sensorEvent: sensorOn && sensorEventAgeMs <= EVENT_TTL_MS
        ? String(sensorState.event || 'nessuno').toLowerCase() : 'nessuno',
      sensorEventAgeMs: sensorEventAgeMs,
      energy: sensorOn ? clamp(sensorState.energy == null ? 0.65 : sensorState.energy, 0, 1) : 0.65,
      obstacleOn: obstacleFresh,
      obstacleDeclared: obstacleDeclared,
      obstacleStale: obstacleDeclared && !obstacleFresh,
      obstacleAgeMs: obstacleAgeMs,
      obstacleAction: obstacleFresh ? String(obstacleState.action || 'nessuna').toLowerCase() : 'nessuna',
      obstacleCenter: obstacleFresh ? clamp(obstacleState.center || 0, 0, 1) : 0,
      obstacleFactor: obstacleFresh ? clamp(obstacleState.factor == null ? 1 : obstacleState.factor, 0, 1) : 1,
      sceneOn: sceneOn,
      sceneStale: sceneDeclared && !sceneOn,
      sceneAgeMs: sceneAgeMs,
      room: sceneOn ? String(sceneState.room || 'incerta').toLowerCase() : 'incerta',
      roomConfidence: sceneOn ? clamp(sceneState.roomConfidence || 0, 0, 1) : 0,
      freeSpace: sceneOn ? clamp(sceneState.freeSpace == null ? 0.5 : sceneState.freeSpace, 0, 1) : 0.5,
      sceneFactor: sceneOn ? clamp(sceneState.factor == null ? 1 : sceneState.factor, 0, 1) : 1,
      sceneAdaptEnv: !!(sceneOn && sceneState.adaptEnv),
      objects: objects,
      memory: memoryState && memoryState.enabled ? memoryState : null
    };
  }

  function voiceState() {
    return safeBehaviorState(getApi('__robottinoGeminiVoice'), 'getBehaviorState');
  }
  function voiceOwner(voice) {
    if (!voice) return null;
    if (voice.localCommandPriority) return 'user';
    if (voice.explicitTurn ||
        ((voice.state === 'listening' || voice.state === 'connecting' ||
          voice.state === 'waiting-key') && !voice.continuousListening)) return 'user';
    if (voice.turnActive || voice.silentCommandTurn || voice.responseInProgress ||
        voice.state === 'speaking' || voice.state === 'mock') return 'gemini';
    return null;
  }
  function voiceHasPriority() { return !!voiceOwner(voiceState()); }
  function safetyBlock(world) {
    world = world || readWorld();
    if (world.obstacleOn &&
        (world.obstacleAction === 'stop' || world.obstacleCenter > OBSTACLE_STOP_CENTER)) {
      return { owner: 'safety', priority: PRIORITY.safety, reasonCode: 'obstacle-stop' };
    }
    if (world.obstacleStale) {
      return { owner: 'safety', priority: PRIORITY.safety, reasonCode: 'obstacle-stale' };
    }
    return null;
  }
  function channelsOf(intent) {
    return Array.isArray(intent.channels) && intent.channels.length
      ? intent.channels.slice(0, 2) : ['body', 'face'];
  }
  function isEphemeralIntent(intent) {
    var channels = channelsOf(intent);
    return channels.length === 1 && channels[0] === 'none';
  }

  function leaseExpired(now) { return !lease || now >= lease.expiresAt; }
  function publicLease(now) {
    if (!lease || leaseExpired(now)) return null;
    return {
      id: lease.id, owner: lease.owner, priority: lease.priority,
      channels: lease.channels.slice(), activity: lease.activity,
      reasonCode: lease.reasonCode, expiresInMs: Math.max(0, lease.expiresAt - now)
    };
  }
  function clearChoreography(force) {
    // Proprietà esplicita: autonomia/voce/scadenza cancellano solo la
    // coreografia autonoma; safety (force) può fermare anche user/Gemini.
    if (!force && choreographyActive && choreographyOwner &&
        !isAutonomousOwner(choreographyOwner)) return false;
    var clear = getApi('__robottinoClearChoreography');
    var clearFree = getApi('__robottinoClearFreeBodyMotion');
    try { if (typeof clear === 'function') clear(); } catch (error) {}
    try { if (typeof clearFree === 'function') clearFree(); } catch (error) {}
    choreographyActive = false;
    choreographyUntil = 0;
    choreographyOwner = null;
    choreographyLeaseId = null;
    return true;
  }
  function markChoreography(owner, leaseId, until) {
    choreographyActive = true;
    choreographyOwner = owner;
    choreographyLeaseId = leaseId || null;
    choreographyUntil = until || 0;
  }
  function expireChoreography(now) {
    if (choreographyActive && choreographyUntil && now >= choreographyUntil) {
      clearChoreography(true);
      return true;
    }
    return false;
  }
  function externalChoreographyBlocking(now) {
    return !!(choreographyActive && choreographyOwner &&
      !isAutonomousOwner(choreographyOwner) && now < choreographyUntil);
  }
  function isAutonomousOwner(owner) {
    return owner === 'reflex' || owner === 'social' || owner === 'context' ||
      owner === 'personality' || owner === 'initiative';
  }
  function acquireLease(intent, now) {
    now = now || Date.now();
    var owner = String(intent.owner || 'initiative');
    var priority = clamp(intent.priority == null ? (PRIORITY[owner] || 0) : intent.priority, 0, 100);
    var ttl = clamp(intent.ttlMs || 3000, 250, owner === 'initiative' ? 25000 : 30000);
    var channels = channelsOf(intent);
    if (isEphemeralIntent(intent)) {
      // Comandi senza corpo/viso (memoria, colori): non sostituiscono
      // mai un lease safety/utente/Gemini già attivo.
      return { ok: true, ephemeral: true, lease: {
        id: 'ephemeral-' + (++leaseSequence), owner: owner, priority: priority,
        channels: channels, activity: String(intent.activity || intent.action || 'idle'),
        reasonCode: String(intent.reasonCode || owner), expiresInMs: ttl
      } };
    }
    if (owner !== 'safety' && channels.indexOf('body') >= 0) {
      var blocked = safetyBlock();
      if (blocked) {
        clearChoreography(true);
        return { ok: false, blockedBy: blocked };
      }
    }
    if (isAutonomousOwner(owner) && externalChoreographyBlocking(now)) {
      return { ok: false, blockedBy: {
        owner: choreographyOwner, priority: PRIORITY[choreographyOwner] || 0,
        activity: 'choreography', reasonCode: 'choreography-owner',
        expiresInMs: Math.max(0, choreographyUntil - now)
      } };
    }
    if (lease && !leaseExpired(now) && lease.owner !== owner && priority <= lease.priority) {
      return { ok: false, blockedBy: publicLease(now) };
    }
    var previous = lease && !leaseExpired(now) ? lease : null;
    if (previous && previous.owner !== owner && choreographyActive &&
        (choreographyOwner === previous.owner ||
         priority > (PRIORITY[choreographyOwner] || 0))) {
      clearChoreography(true);
    }
    lease = {
      id: 'lease-' + (++leaseSequence), owner: owner, priority: priority,
      channels: channels,
      activity: String(intent.activity || intent.action || 'idle'),
      reasonCode: String(intent.reasonCode || owner),
      acquiredAt: now, expiresAt: now + ttl
    };
    return { ok: true, lease: publicLease(now), preempted: previous ? previous.owner : null };
  }
  function releaseLease(idOrOwner) {
    if (!lease) return false;
    if (idOrOwner && lease.id !== idOrOwner && lease.owner !== idOrOwner) return false;
    if (choreographyActive && choreographyLeaseId === lease.id) clearChoreography(true);
    lease = null;
    if (activity && isAutonomousOwner(activity.owner)) activity = null;
    return true;
  }
  function request(intent, execute) {
    intent = intent || {};
    var now = Date.now();
    var voice = voiceOwner(voiceState());
    if (voice && PRIORITY[voice] > (intent.priority == null ? PRIORITY[intent.owner] || 0 : intent.priority) &&
        intent.owner !== voice && intent.owner !== 'safety') {
      return { ok: false, blockedBy: { owner: voice, priority: PRIORITY[voice], reasonCode: 'voice-turn' } };
    }
    var granted = acquireLease(intent, now);
    if (!granted.ok) return granted;
    if (typeof execute === 'function') {
      var result;
      try { result = execute(granted.lease); }
      catch (error) { releaseLease(granted.lease.id); throw error; }
      if (result && result.ok === false) {
        releaseLease(granted.lease.id);
        return { ok: false, result: result, blockedBy: null };
      }
      granted.result = result;
    }
    return granted;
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
    document.body.dataset.robottinoBehaviorFsm = fsm;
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

  function emotionStep(now, impulses) {
    now = now || Date.now();
    if (!emotionUpdatedAt) emotionUpdatedAt = now;
    var elapsed = Math.max(0, Math.min(60000, now - emotionUpdatedAt));
    var decay = Math.exp(-elapsed / 45000);
    Object.keys(emotions).forEach(function (name) {
      emotions[name] = emotionBaseline[name] +
        (emotions[name] - emotionBaseline[name]) * decay;
    });
    emotionUpdatedAt = now;
    if (impulses) Object.keys(impulses).forEach(function (name) {
      if (Object.prototype.hasOwnProperty.call(emotions, name)) {
        emotions[name] = clamp(emotions[name] + Number(impulses[name] || 0), 0, 100);
      }
    });
    return dominantEmotion();
  }
  function dominantEmotion() {
    var ranked = Object.keys(emotions).sort(function (a, b) { return emotions[b] - emotions[a]; });
    return {
      name: ranked[0], intensity: Math.round(emotions[ranked[0]]),
      secondary: ranked[1], secondaryIntensity: Math.round(emotions[ranked[1]])
    };
  }
  function applySimulatedEmotion(now) {
    if (!lease || leaseExpired(now) || lease.channels.indexOf('face') < 0) return false;
    if (!isAutonomousOwner(lease.owner)) return false;
    var dominant = dominantEmotion();
    if (lastEmotionApplied && lastEmotionApplied.name === dominant.name &&
        Math.abs(lastEmotionApplied.intensity - dominant.intensity) < 10 &&
        now - lastEmotionApplied.at < 12000) return false;
    var lab = getApi('__robottinoLab');
    if (!lab || typeof lab.applyAIContract !== 'function') return false;
    var useSecondary = dominant.secondaryIntensity >= dominant.intensity * 0.35;
    var primaryWeight = useSecondary
      ? Math.round(100 * dominant.intensity /
          Math.max(1, dominant.intensity + dominant.secondaryIntensity)) : 100;
    var payload = {
      version: 'robottino-lab/emotion@1',
      primary: EMOTION_CONTRACT[dominant.name],
      secondary: useSecondary ? EMOTION_CONTRACT[dominant.secondary] : null,
      primaryWeight: primaryWeight,
      secondaryWeight: useSecondary ? 100 - primaryWeight : 0,
      intensity: clamp(dominant.intensity, 5, 85),
      durationMs: clamp(lease.expiresAt - now + 2500, 2500, 30000),
      fadeMs: dominant.name === 'sorpresa' ? 350 : 900,
      speed: dominant.name === 'sorpresa' ? 1.6 : 0.85,
      autoReturn: true, effects: [], held: null
    };
    try {
      var result = lab.applyAIContract(payload);
      if (result && result.ok === false) return false;
      lastEmotionApplied = { name: dominant.name, intensity: dominant.intensity, at: now, payload: payload };
      return true;
    } catch (error) { return false; }
  }

  function proposal(owner, state, action, reason, reasonCode, ttlMs, impulses) {
    return {
      owner: owner, priority: PRIORITY[owner], state: state, action: action,
      activity: action, reason: reason, reasonCode: reasonCode,
      ttlMs: ttlMs || 4500, channels: ['body', 'face'], impulses: impulses || null
    };
  }

  /* Behavior Tree: nodi puri in ordine di priorità. Producono intent;
   * solo l'arbitro concede il lease e l'executor tocca il personaggio. */
  var BEHAVIOR_TREE = [
    function safetyNode(world) {
      var blocked = world.obstacleOn &&
        (world.obstacleAction === 'stop' || world.obstacleCenter > OBSTACLE_STOP_CENTER);
      if (blocked) return proposal('safety', 'blocked', 'idle',
        'Pausa: ostacolo rilevato', 'obstacle-stop', 2600,
        { attenzione: 28, sorpresa: 18, calma: 8 });
      if (world.obstacleStale) return proposal('safety', 'blocked', 'idle',
        'Pausa: sensore ostacoli non aggiornato', 'obstacle-stale', 2600,
        { attenzione: 18, calma: 10 });
      return null;
    },
    function reflexNode(world) {
      if (world.sensorOn && /cadut|atterr/.test(world.sensorEvent)) {
        return proposal('reflex', 'reacting', 'crouch',
          'Reazione al movimento', 'sensor-fall', 2200,
          { sorpresa: 38, attenzione: 30 });
      }
      if (world.sensorOn && /scuot|shake/.test(world.sensorEvent)) {
        return proposal('reflex', 'reacting', 'head_tilt_left',
          'Ho percepito un movimento', 'sensor-shake', 2200,
          { attenzione: 25, sorpresa: 14 });
      }
      return null;
    },
    function socialNode(world, now) {
      var caution = world.obstacleOn &&
        (world.obstacleAction !== 'nessuna' || world.obstacleCenter > OBSTACLE_CAUTION_CENTER);
      var confined = world.freeSpace < 0.28 ||
        (world.roomConfidence >= 0.45 && (world.room === 'bagno' || world.room === 'camera'));
      // Cautela sociale: presenza non autorizza saluti ampi/come_here
      // con ostacolo, spazio stretto o energia bassa; decide contesto.
      if (caution || confined || (world.sensorOn && world.energy < 0.3)) return null;
      var person = world.objects.some(function (item) {
        return (item.label === 'persona' || item.label === 'person') && item.confidence >= 0.55;
      });
      if (person && now - lastPersonAt > 30000 / Math.max(0.35, world.memory ? world.memory.sociability : personality.socievolezza)) {
        lastPersonAt = now;
        mood = 'socievole';
        return proposal('social', 'reacting', choose(BEHAVIORS.socievole),
          'Ho notato una presenza', 'person', 3600,
          { allegria: 24, sorpresa: 10, attenzione: 12 });
      }
      return null;
    },
    function contextNode(world) {
      var confined = world.freeSpace < 0.28 ||
        (world.roomConfidence >= 0.45 && (world.room === 'bagno' || world.room === 'camera'));
      var caution = world.obstacleOn &&
        (world.obstacleAction !== 'nessuna' || world.obstacleCenter > OBSTACLE_CAUTION_CENTER);
      if (world.sensorOn && world.energy < 0.3) {
        mood = 'riposo';
        return proposal('context', 'resting', choose(BEHAVIORS.riposo),
          'Mi prendo una pausa', 'low-energy', 7000,
          { stanchezza: 26, calma: 16 });
      }
      if (confined || caution) {
        mood = 'calmo';
        return proposal('context', 'acting', choose(BEHAVIORS.calmo),
          'Mi muovo con calma', caution ? 'obstacle-caution' : 'confined-space', 5200,
          { calma: 20, attenzione: caution ? 16 : 6 });
      }
      if (world.sceneOn && world.roomConfidence >= 0.45 &&
          world.room === 'esterno' && world.freeSpace > 0.55) {
        mood = 'giocoso';
        return proposal('context', 'acting', choose(BEHAVIORS.giocoso),
          'Qui c’è spazio per giocare', 'open-space', 5200,
          { allegria: 22, curiosita: 14 });
      }
      if (world.sceneOn && world.roomConfidence >= 0.45) {
        mood = 'curioso';
        return proposal('context', 'acting', choose(BEHAVIORS.curioso),
          'Esploro con lo sguardo', 'known-room', 5200, { curiosita: 18 });
      }
      if (world.sensorOn && world.sensorEvent !== 'nessuno') {
        mood = 'attento';
        return proposal('context', 'acting', choose(BEHAVIORS.attento),
          'Reagisco ai sensori', 'sensor-event', 4200, { attenzione: 16 });
      }
      return null;
    },
    function personalityNode(world) {
      if ((cycle + 1) % 4 === 2) {
        mood = world.memory && world.memory.quiet ? 'calmo' :
          world.memory && world.memory.playful ? 'giocoso' :
          world.memory && world.memory.projectFocus ? 'attento' :
          personality.energia < 0.35 ? 'calmo' : 'curioso';
        return proposal('personality', 'acting', choose(BEHAVIORS[mood]),
          'Seguo il mio carattere', 'personality', 4600,
          mood === 'calmo' ? { calma: 10 } : { curiosita: 10 });
      }
      return null;
    },
    function initiativeNode(world) {
      mood = world.memory && (world.memory.quiet || world.memory.calm) ? 'calmo' :
        world.memory && world.memory.playful ? 'giocoso' :
        (cycle + 1) % 4 === 0 ? 'giocoso' : 'curioso';
      return proposal('initiative', 'acting', choose(BEHAVIORS[mood]),
        'Mi invento qualcosa da fare', 'initiative', 5200,
        mood === 'giocoso' ? { allegria: 14 } : { curiosita: 14 });
    }
  ];

  function evaluate(world, now) {
    now = now || Date.now();
    for (var i = 0; i < BEHAVIOR_TREE.length; i++) {
      var intent = BEHAVIOR_TREE[i](world, now);
      if (intent) return intent;
    }
    return proposal('initiative', 'idle', 'idle', 'In attesa', 'idle', 3000, null);
  }
  function decide(world) {
    var intent = evaluate(world || readWorld(), Date.now());
    return {
      mood: mood, action: intent.action, reason: intent.reason,
      stop: intent.owner === 'safety', owner: intent.owner,
      priority: intent.priority, reasonCode: intent.reasonCode
    };
  }

  function choreographyPathClear(world) {
    var caution = world.obstacleOn &&
      (world.obstacleAction !== 'nessuna' || world.obstacleCenter > OBSTACLE_CAUTION_CENTER);
    if (world.obstacleStale || caution) return false;
    if (world.sceneOn && world.freeSpace < 0.45) return false;
    return true;
  }
  function prepareChoreography(world, intent, now) {
    if (intent.owner !== 'initiative' && intent.owner !== 'context') return false;
    if (cycle % 4 !== 0 || mood !== 'giocoso' || !choreographyPathClear(world)) return false;
    var generate = getApi('__robottinoGenerateChoreography');
    var apply = getApi('__robottinoSetChoreography');
    if (typeof generate !== 'function' || typeof apply !== 'function') return false;
    try {
      var plan = generate(now + cycle);
      if (!plan || !Array.isArray(plan.tracks)) return false;
      plan.tracks = plan.tracks.filter(function (track) {
        return !(track.pattern && ['jump', 'kick', 'spin'].indexOf(track.pattern) >= 0);
      });
      if (!plan.tracks.length) return false;
      var durationMs = (Number(plan.durationSeconds) || 10) *
        (Number(plan.loopCount) || 1) * 1000 +
        (Number(plan.transitionSeconds) || 0) * 1000 + 250;
      return { plan: plan, apply: apply, durationMs: clamp(durationMs, 1000, 25000) };
    } catch (error) { return false; }
  }

  function executeIntent(intent, world, now) {
    var prepared = prepareChoreography(world, intent, now);
    if (prepared) {
      intent.activity = 'choreography';
      intent.ttlMs = prepared.durationMs;
      intent.reason = 'Creo una coreografia';
      intent.reasonCode = 'autonomous-choreography';
    }
    var granted = acquireLease(intent, now);
    if (!granted.ok) return granted;
    if (prepared) {
      var applied = prepared.apply(prepared.plan);
      if (!applied || !applied.ok) {
        releaseLease(granted.lease.id);
        return { ok: false, result: applied, blockedBy: null };
      }
      markChoreography(intent.owner, granted.lease.id, now + prepared.durationMs);
      remember('coreografia');
    } else if (intent.owner === 'safety') {
      clearChoreography(true);
      if (!setMotion(intent.action)) {
        releaseLease(granted.lease.id);
        return { ok: false, blockedBy: null };
      }
    } else if (!setMotion(intent.action)) {
      releaseLease(granted.lease.id);
      return { ok: false, blockedBy: null };
    }
    fsm = intent.state;
    activity = {
      owner: intent.owner, action: intent.activity, state: intent.state,
      reasonCode: intent.reasonCode, startedAt: now, until: lease.expiresAt
    };
    emotionStep(now, intent.impulses);
    applySimulatedEmotion(now);
    setStatus(intent.reason);
    return granted;
  }

  function interruptAutonomyForVoice(owner, now) {
    if (lease && !leaseExpired(now) && isAutonomousOwner(lease.owner)) {
      clearChoreography();
      releaseLease(lease.id);
      if (!externalChoreographyBlocking(now)) setMotion('idle');
    }
    fsm = 'engaged';
    activity = { owner: owner, action: 'voice-turn', state: 'engaged',
      reasonCode: 'voice-turn', startedAt: now, until: now + POLL_MS };
    setStatus('Aspetto la voce');
  }

  function tick(nowOverride) {
    timer = null;
    if (!enabled || document.hidden) return;
    var now = Number(nowOverride) || Date.now();
    expireChoreography(now);
    emotionStep(now, null);
    var world = readWorld();
    var intent = evaluate(world, now);
    lastDecision = intent;

    if (intent.owner === 'safety') {
      executeIntent(intent, world, now);
      nextInitiativeAt = now + 2600;
      schedule(POLL_MS); // controlla spesso voce e stop senza interrompere la coreografia
      return;
    }

    var owner = voiceOwner(voiceState());
    if (owner) {
      interruptAutonomyForVoice(owner, now);
      nextInitiativeAt = Math.max(nextInitiativeAt, now + 900);
      schedule(POLL_MS);
      return;
    }

    if (lease && !leaseExpired(now)) {
      if (lease.owner === 'safety') {
        schedule(POLL_MS);
        return;
      }
      if (!isAutonomousOwner(lease.owner)) {
        fsm = 'engaged';
        schedule(POLL_MS);
        return;
      }
      if (choreographyActive && now < choreographyUntil) {
        schedule(POLL_MS); // controlla spesso voce e stop senza interrompere la coreografia
        return;
      }
      if (now < nextInitiativeAt &&
          (intent.priority <= lease.priority || intent.owner === 'initiative')) {
        schedule(POLL_MS);
        return;
      }
    } else if (lease) {
      var expiredLease = lease;
      if (choreographyActive && choreographyLeaseId === expiredLease.id &&
          isAutonomousOwner(expiredLease.owner)) clearChoreography();
      lease = null;
      activity = null;
      if (externalChoreographyBlocking(now)) {
        fsm = 'engaged';
        schedule(POLL_MS);
        return;
      }
    } else if (externalChoreographyBlocking(now)) {
      fsm = 'engaged';
      schedule(POLL_MS);
      return;
    }

    if (now < nextInitiativeAt && intent.priority < PRIORITY.reflex) {
      fsm = activity ? activity.state : 'idle';
      schedule(Math.min(POLL_MS, Math.max(50, nextInitiativeAt - now)));
      return;
    }

    cycle++;
    var result = executeIntent(intent, world, now);
    if (result.ok) {
      var cadence = world.energy < 0.3 ? 11000 :
        (6500 + Math.floor(Math.random() * 3500)) / Math.max(0.45, (world.memory ? world.memory.initiative : personality.iniziativa) + 0.45);
      nextInitiativeAt = now + (choreographyActive ? choreographyUntil - now : cadence);
    } else {
      nextInitiativeAt = now + 900;
    }
    schedule(POLL_MS);
  }

  function start() {
    if (enabled) return;
    enabled = true;
    mood = 'curioso';
    fsm = 'idle';
    emotionUpdatedAt = Date.now();
    nextInitiativeAt = Date.now() + 900;
    setStatus('Autonomia attiva');
    schedule(900);
  }
  function stop() {
    enabled = false;
    if (timer) clearTimeout(timer);
    timer = null;
    var externalActive = externalChoreographyBlocking(Date.now()) ||
      (lease && !leaseExpired(Date.now()) && !isAutonomousOwner(lease.owner));
    clearChoreography();
    if (!externalActive) {
      lease = null;
      setMotion('idle');
    } else if (lease && isAutonomousOwner(lease.owner)) {
      lease = null;
    }
    activity = externalActive ? activity : null;
    fsm = 'off';
    mood = 'calmo';
    setStatus('In pausa');
  }
  function toggle() { if (enabled) stop(); else start(); }

  function acquireExternalLease(owner, ttlMs, activityName, reasonCode, options) {
    owner = owner === 'user' || owner === 'safety' ? owner : 'gemini';
    options = options || {};
    var now = Date.now();
    if (owner === 'gemini' && voiceOwner(voiceState()) === 'user') {
      return { ok: false, blockedBy: {
        owner: 'user', priority: PRIORITY.user, reasonCode: 'explicit-user-command'
      } };
    }
    if (owner === 'safety') {
      clearChoreography(true);
      setMotion('idle');
    }
    var granted = acquireLease({
      owner: owner, priority: PRIORITY[owner], ttlMs: ttlMs || 7000,
      activity: activityName || owner, reasonCode: reasonCode || owner,
      channels: Array.isArray(options.channels) && options.channels.length
        ? options.channels : ['body', 'face']
    }, now);
    if (granted.ok && !granted.ephemeral) {
      if (String(activityName || '').indexOf('choreography') >= 0) {
        markChoreography(owner, granted.lease.id,
          now + clamp(ttlMs || 7000, 250, 180000));
      }
      fsm = owner === 'safety' ? 'blocked' : 'engaged';
      activity = { owner: owner, action: activityName || owner, state: fsm,
        reasonCode: reasonCode || owner, startedAt: now, until: lease.expiresAt };
      nextInitiativeAt = Math.max(nextInitiativeAt, lease.expiresAt);
      if (enabled) schedule(POLL_MS);
    }
    return granted;
  }

  function proposalDurationMs(input, result) {
    var choreo = result && result.choreography ? result.choreography :
      (input && input.choreography ? input.choreography : null);
    if (choreo) {
      var duration = Number(choreo.durationSeconds != null ? choreo.durationSeconds : choreo.duration) || 8;
      var loops = Number(choreo.loopCount != null ? choreo.loopCount : (choreo.loop ? 4 : 1)) || 1;
      var transition = Number(choreo.transitionSeconds != null ? choreo.transitionSeconds : choreo.transition) || 0;
      return clamp(duration * loops * 1000 + transition * 1000 + 250, 250, 180000);
    }
    var emotion = input && input.emotion ? input.emotion : null;
    if (emotion) {
      return clamp(emotion.durationMs != null ? emotion.durationMs :
        (Number(emotion.durationSeconds) || 8) * 1000, 250, 30000);
    }
    return clamp(input && input.ttlMs || 7000, 250, 30000);
  }
  function propose(input) {
    input = input || {};
    var owner = input.owner === 'user' ? 'user' : 'gemini';
    var now = Date.now();
    var blocked = safetyBlock(readWorld());
    if (blocked) {
      clearChoreography(true);
      return { ok: false, blockedBy: blocked };
    }
    var derivedDurationMs = proposalDurationMs(input, null);
    var intent = {
      owner: owner, priority: PRIORITY[owner],
      ttlMs: clamp(Math.max(input.ttlMs || 0, derivedDurationMs), 250, 30000),
      activity: input.choreography ? 'choreography' : String(input.action || 'proposal'),
      reasonCode: String(input.reasonCode || 'external-proposal'),
      channels: ['body', 'face']
    };
    var granted = request(intent, function () {
      if (input.choreography) {
        var apply = getApi('__robottinoSetChoreography');
        if (typeof apply !== 'function') return { ok: false, error: 'Coreografia non disponibile' };
        return apply(input.choreography);
      }
      if (input.emotion) {
        var lab = getApi('__robottinoLab');
        if (!lab || typeof lab.applyAIContract !== 'function') {
          return { ok: false, error: 'Contratto emozioni non disponibile' };
        }
        return lab.applyAIContract(input.emotion);
      }
      if (input.action) return setMotion(String(input.action)) ? { ok: true } : { ok: false };
      return { ok: false, error: 'Proposta vuota' };
    });
    if (granted.ok && lease && granted.lease && lease.id === granted.lease.id) {
      var actualDurationMs = proposalDurationMs(input, granted.result);
      lease.expiresAt = Math.max(lease.expiresAt,
        now + clamp(actualDurationMs, 250, 30000));
      if (input.choreography) {
        markChoreography(owner, lease.id, now + actualDurationMs);
        activity = { owner: owner, action: 'choreography', state: 'engaged',
          reasonCode: intent.reasonCode, startedAt: now, until: choreographyUntil };
      }
      granted.lease = publicLease(now);
      granted.durationMs = actualDurationMs;
    }
    return granted;
  }

  function canApplyOverlay(kind) {
    // Ostacoli: livello safety dichiarato, la scheda applica il TTL.
    // Sensori/scena: contesto, mai sopra lease utente/Gemini/safety.
    if (kind === 'obstacle') return true;
    var now = Date.now();
    if (!lease || leaseExpired(now)) return true;
    return isAutonomousOwner(lease.owner);
  }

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
  function resumeAfterBackground() {
    if (!enabled || document.hidden) return;
    var now = Date.now();
    if (lease && leaseExpired(now)) {
      if (choreographyActive && choreographyLeaseId === lease.id &&
          isAutonomousOwner(lease.owner)) clearChoreography();
      lease = null;
      activity = null;
    }
    expireChoreography(now);
    emotionUpdatedAt = now;
    if (fsm === 'paused-hidden') fsm = activity ? activity.state : 'idle';
    nextInitiativeAt = Math.min(nextInitiativeAt, now + 250);
    schedule(250);
  }
  document.addEventListener('visibilitychange', function () {
    if (document.hidden) {
      if (timer) clearTimeout(timer);
      timer = null;
      if (enabled) fsm = 'paused-hidden';
    } else resumeAfterBackground();
  });
  window.addEventListener('pagehide', function () {
    if (timer) clearTimeout(timer);
    timer = null;
    if (enabled) fsm = 'paused-hidden';
  });
  // Bfcache: pagehide congela timer/lease; pageshow deve riprendere
  // anche senza un successivo visibilitychange.
  window.addEventListener('pageshow', resumeAfterBackground);

  window.__robottinoBehaviorEngine = {
    start: start,
    stop: stop,
    toggle: toggle,
    request: request,
    propose: propose,
    release: releaseLease,
    acquireExternalLease: acquireExternalLease,
    canApplyOverlay: canApplyOverlay,
    safetyBlock: function () { return safetyBlock(readWorld()); },
    setPersonality: function (input) {
      input = input || {};
      ['iniziativa', 'socievolezza', 'espressivita', 'energia'].forEach(function (name) {
        if (input[name] != null) personality[name] = clamp(input[name], 0, 1);
      });
      return Object.assign({}, personality);
    },
    getState: function () {
      var now = Date.now();
      var dominant = dominantEmotion();
      return {
        enabled: enabled, cycle: cycle, mood: mood, fsm: fsm,
        lastAction: lastAction, history: history.slice(), mounted: mounted,
        lease: publicLease(now),
        choreography: choreographyActive ? {
          owner: choreographyOwner, leaseId: choreographyLeaseId,
          expiresInMs: Math.max(0, choreographyUntil - now)
        } : null,
        activity: activity ? Object.assign({}, activity) : null,
        emotions: Object.assign({}, emotions), dominantEmotion: dominant,
        personality: Object.assign({}, personality),
        memory: safeBehaviorState(getApi('__robottinoContextualMemory'), 'abstractForBehavior'),
        lastDecision: lastDecision ? {
          owner: lastDecision.owner, priority: lastDecision.priority,
          action: lastDecision.action, reasonCode: lastDecision.reasonCode
        } : null
      };
    },
    _test: {
      readWorld: readWorld, decide: decide, evaluate: evaluate, tick: tick,
      voiceHasPriority: voiceHasPriority, voiceOwner: voiceOwner,
      acquireLease: acquireLease, releaseLease: releaseLease,
      emotionStep: emotionStep, dominantEmotion: dominantEmotion,
      choreographyPathClear: choreographyPathClear,
      proposalDurationMs: proposalDurationMs,
      applySimulatedEmotion: applySimulatedEmotion,
      priorities: Object.assign({}, PRIORITY)
    }
  };
  window.__robottinoAutonomy = window.__robottinoBehaviorEngine;
})();
