/* Robottino — Memoria locale contestuale.
 * Interazione -> filtro -> validatore -> memoria locale -> comportamento.
 * Distinta dalle emozioni simulate: conserva solo informazioni selezionate
 * e autorizzate. OFF al primo avvio. Nessuna trascrizione integrale, audio,
 * immagine, dato sensibile o sorveglianza. Gemini riceve al massimo tre
 * testi brevi selezionati e rilevanti per il turno corrente; i candidati
 * restano solo in sessione finché Betty non li conferma.
 */
(function () {
  'use strict';
  if (window.__robottinoContextualMemory) return;

  var STORAGE_KEY = 'robottino.contextualMemory.v1';
  var CATEGORIES = {
    preferenze: { label: 'Preferenze', defaultDays: 180 },
    progetti: { label: 'Progetti', defaultDays: 90 },
    abitudini: { label: 'Abitudini dichiarate', defaultDays: 90 },
    impostazioni: { label: 'Impostazioni', defaultDays: 365 }
  };
  var MAX_ITEMS = 120;
  var MAX_TEXT = 180;
  var SENSITIVE_PATTERNS = [
    /\b(password|passwd|chiave api|api key|token|segreto|pin|codice di verifica|otp)\b/i,
    /\b(iban|carta di credito|numero di carta|conto corrente|saldo|debito|mutuo)\b/i,
    /\b(diagnosi|malattia|farmaco|terapia|cartella clinica|disabilita|disabilità)\b/i,
    /\b(codice fiscale|documento d'identita|documento d’identità|passaporto|patente)\b/i,
    /[A-Z0-9._%+-]+@[A-Z0-9.-]+\.[A-Z]{2,}/i,
    /(?:\+?\d[\s.-]?){8,}\d/,
    /\b(via|viale|piazza|corso)\s+[^,]{2,60}\s+\d{1,5}\b/i,
    /\b(latitudine|longitudine|coordinate gps)\b/i
  ];

  function nowMs() { return Date.now(); }
  function clamp(value, min, max) {
    value = Number(value);
    if (!isFinite(value)) value = min;
    return Math.max(min, Math.min(max, value));
  }
  function cleanText(value) {
    return String(value == null ? '' : value)
      .replace(/[\u0000-\u001f\u007f]/g, ' ')
      .replace(/\s+/g, ' ').trim();
  }
  function normalize(value) {
    return cleanText(value).toLowerCase()
      .normalize('NFD').replace(/[\u0300-\u036f]/g, '')
      .replace(/[^a-z0-9 ]/g, ' ').replace(/\s+/g, ' ').trim();
  }
  function id() {
    return 'mem-' + nowMs().toString(36) + '-' +
      Math.random().toString(36).slice(2, 9);
  }
  function defaultState() {
    return {
      version: 1, enabled: false, consentedAt: null,
      categories: { preferenze: true, progetti: true, abitudini: true, impostazioni: true },
      items: [], pending: []
    };
  }
  function storage() {
    try { return window.localStorage || null; } catch (error) { return null; }
  }
  var state = defaultState();
  var mounted = false;
  var editingId = null;
  var statusEl = null;
  var listEl = null;
  var pendingEl = null;
  var masterToggle = null;
  var categoryToggles = {};
  var pendingForget = null;

  function validCategory(category) {
    return Object.prototype.hasOwnProperty.call(CATEGORIES, category);
  }
  function inferCategory(text) {
    var n = normalize(text);
    if (/\b(progetto|robottino|app|sito|libro|corso|studio|studiando|lavoro su)\b/.test(n)) return 'progetti';
    if (/\b(ogni|di solito|abitudine|mattina|sera|notte|settimana|routine|sveglio|sveglia)\b/.test(n)) return 'abitudini';
    if (/\b(voce lenta|voce veloce|volume|ascolto|movimenti calmi|movimenti vivaci|risposte brevi|risposte lunghe)\b/.test(n)) return 'impostazioni';
    return 'preferenze';
  }
  function validateCandidate(input) {
    input = input || {};
    var text = cleanText(input.text);
    var category = validCategory(input.category) ? input.category : inferCategory(text);
    if (text.length < 3) return { ok: false, error: 'Ricordo troppo breve.' };
    if (text.length > MAX_TEXT) return { ok: false, error: 'Ricordo troppo lungo: massimo ' + MAX_TEXT + ' caratteri.' };
    for (var i = 0; i < SENSITIVE_PATTERNS.length; i++) {
      if (SENSITIVE_PATTERNS[i].test(text)) {
        return { ok: false, error: 'Dato sensibile non memorizzabile.' };
      }
    }
    if (/^(oggi|ieri|domani)\b/i.test(text) && category === 'abitudini') {
      return { ok: false, error: 'Evento temporaneo non memorizzato come abitudine.' };
    }
    var days = clamp(input.expiresInDays == null
      ? CATEGORIES[category].defaultDays : input.expiresInDays, 1, 730);
    return {
      ok: true,
      value: {
        category: category, text: text,
        origin: cleanText(input.origin || 'ui').slice(0, 40),
        confidence: clamp(input.confidence == null ? 0.9 : input.confidence, 0, 1),
        expiresInDays: days
      }
    };
  }
  function prune(at) {
    at = at || nowMs();
    var before = state.items.length + state.pending.length;
    state.items = state.items.filter(function (item) {
      return item && item.expiresAt > at;
    });
    state.pending = state.pending.filter(function (item) {
      return item && item.expiresAt > at;
    });
    return before !== state.items.length + state.pending.length;
  }
  function save() {
    var store = storage();
    if (!store) return false;
    try {
      // Pending solo in sessione: mai persistente prima del consenso.
      store.setItem(STORAGE_KEY, JSON.stringify(Object.assign({}, state, { pending: [] })));
      return true;
    }
    catch (error) { return false; }
  }
  function load() {
    var store = storage();
    if (!store) return;
    try {
      var parsed = JSON.parse(store.getItem(STORAGE_KEY) || 'null');
      if (!parsed || parsed.version !== 1) return;
      state = defaultState();
      state.enabled = parsed.enabled === true;
      state.consentedAt = parsed.consentedAt || null;
      Object.keys(CATEGORIES).forEach(function (category) {
        state.categories[category] = !parsed.categories || parsed.categories[category] !== false;
      });
      state.items = Array.isArray(parsed.items) ? parsed.items.slice(0, MAX_ITEMS) : [];
      // Versioni precedenti potevano persistere pending: scartali e
      // riscrivi subito lo storage senza candidati non confermati.
      state.pending = [];
      prune();
      save();
    } catch (error) { state = defaultState(); }
  }
  function publicItem(item) {
    return {
      id: item.id, category: item.category, text: item.text,
      origin: item.origin, confidence: item.confidence,
      enabled: item.enabled !== false,
      createdAt: item.createdAt, updatedAt: item.updatedAt,
      expiresAt: item.expiresAt
    };
  }
  function add(input, options) {
    options = options || {};
    if (!state.enabled && !options.allowWhenDisabled) {
      return { ok: false, error: 'Memoria spenta: attivala nella scheda Memoria.' };
    }
    var checked = validateCandidate(input);
    if (!checked.ok) return checked;
    if (!state.categories[checked.value.category]) {
      return { ok: false, error: 'Categoria memoria disattivata.' };
    }
    var at = nowMs();
    var normalized = normalize(checked.value.text);
    var existing = state.items.find(function (item) {
      return item.category === checked.value.category &&
        normalize(item.text) === normalized;
    });
    if (existing) {
      existing.updatedAt = at;
      existing.expiresAt = at + checked.value.expiresInDays * 86400000;
      existing.confidence = Math.max(existing.confidence || 0, checked.value.confidence);
      existing.enabled = true;
      save(); render();
      return { ok: true, duplicate: true, item: publicItem(existing) };
    }
    if (state.items.length >= MAX_ITEMS) {
      return { ok: false, error: 'Memoria piena: cancella un ricordo prima di aggiungerne altri.' };
    }
    var item = {
      id: id(), category: checked.value.category, text: checked.value.text,
      origin: checked.value.origin, confidence: checked.value.confidence,
      enabled: true, createdAt: at, updatedAt: at,
      expiresAt: at + checked.value.expiresInDays * 86400000
    };
    state.items.unshift(item);
    save(); render();
    return { ok: true, item: publicItem(item) };
  }
  function proposeCandidate(input) {
    var checked = validateCandidate(Object.assign({}, input, {
      origin: 'gemini-candidato', confidence: Math.min(0.75, input && input.confidence || 0.7)
    }));
    if (!checked.ok) return checked;
    var at = nowMs();
    var candidate = {
      id: id(), category: checked.value.category, text: checked.value.text,
      origin: checked.value.origin, confidence: checked.value.confidence,
      createdAt: at, expiresAt: at + 7 * 86400000,
      expiresInDays: checked.value.expiresInDays
    };
    state.pending = state.pending.filter(function (item) {
      return normalize(item.text) !== normalize(candidate.text);
    }).slice(0, 19);
    state.pending.unshift(candidate);
    render(); // solo sessione: nessun save prima del consenso
    return { ok: true, pending: true, requiresConfirmation: true, candidate: publicItem(candidate) };
  }
  function confirmCandidate(candidateId) {
    prune();
    var index = state.pending.findIndex(function (item) { return item.id === candidateId; });
    if (index < 0) return { ok: false, error: 'Candidato non trovato.' };
    var candidate = state.pending[index];
    var result = add({
      category: candidate.category, text: candidate.text,
      origin: 'gemini-candidato-confermato', confidence: candidate.confidence,
      expiresInDays: candidate.expiresInDays
    });
    if (result.ok) {
      state.pending.splice(index, 1);
      save(); render();
    }
    return result;
  }
  function rejectCandidate(candidateId) {
    var before = state.pending.length;
    state.pending = state.pending.filter(function (item) { return item.id !== candidateId; });
    render();
    return { ok: state.pending.length !== before };
  }
  function update(itemId, input) {
    var item = state.items.find(function (entry) { return entry.id === itemId; });
    if (!item) return { ok: false, error: 'Ricordo non trovato.' };
    var checked = validateCandidate(Object.assign({}, input, {
      origin: item.origin, confidence: item.confidence
    }));
    if (!checked.ok) return checked;
    item.category = checked.value.category;
    item.text = checked.value.text;
    item.updatedAt = nowMs();
    item.expiresAt = item.updatedAt + checked.value.expiresInDays * 86400000;
    save(); render();
    return { ok: true, item: publicItem(item) };
  }
  function remove(itemId) {
    var before = state.items.length;
    state.items = state.items.filter(function (item) { return item.id !== itemId; });
    save(); render();
    return { ok: state.items.length !== before };
  }
  function setItemEnabled(itemId, enabled) {
    var item = state.items.find(function (entry) { return entry.id === itemId; });
    if (!item) return { ok: false };
    item.enabled = enabled === true;
    item.updatedAt = nowMs();
    save(); render();
    return { ok: true, item: publicItem(item) };
  }
  function setEnabled(enabled) {
    state.enabled = enabled === true;
    if (state.enabled && !state.consentedAt) state.consentedAt = nowMs();
    save(); render();
    return getState();
  }
  function setCategoryEnabled(category, enabled) {
    if (!validCategory(category)) return { ok: false };
    state.categories[category] = enabled === true;
    save(); render();
    return { ok: true, categories: Object.assign({}, state.categories) };
  }
  function clearAll() {
    state.items = [];
    state.pending = [];
    save(); render();
    return { ok: true };
  }
  function activeItems() {
    prune();
    if (!state.enabled) return [];
    return state.items.filter(function (item) {
      return item.enabled !== false && state.categories[item.category];
    });
  }
  function relevantFor(query, limit) {
    var words = normalize(query).split(' ').filter(function (word) { return word.length > 3; });
    if (!words.length) return [];
    return activeItems().map(function (item) {
      var haystack = normalize(item.category + ' ' + item.text);
      var score = words.reduce(function (sum, word) {
        return sum + (haystack.indexOf(word) >= 0 ? 1 : 0);
      }, 0);
      return { item: item, score: score };
    }).filter(function (entry) { return entry.score > 0; })
      .sort(function (a, b) { return b.score - a.score || b.item.updatedAt - a.item.updatedAt; })
      .slice(0, clamp(limit || 3, 1, 3))
      .map(function (entry) {
        return {
          category: entry.item.category,
          // Dichiarato onestamente: testo breve esatto selezionato,
          // non un'astrazione generata.
          kind: 'testo-breve-selezionato',
          text: entry.item.text,
          confidence: entry.item.confidence,
          expiresAt: entry.item.expiresAt
        };
      });
  }
  function abstractForGemini(query) {
    var relevant = relevantFor(query, 3);
    return relevant.length ? { memories: relevant } : null;
  }
  function abstractForBehavior() {
    var items = activeItems();
    var text = normalize(items.map(function (item) { return item.text; }).join(' '));
    function has(pattern) { return pattern.test(text); }
    var counts = {};
    Object.keys(CATEGORIES).forEach(function (category) {
      counts[category] = items.filter(function (item) { return item.category === category; }).length;
    });
    return {
      enabled: state.enabled,
      counts: counts,
      total: items.length,
      calm: has(/\b(calmo|calma|tranquillo|tranquilla|movimenti lenti|risposte brevi)\b/),
      playful: has(/\b(giocoso|giocosa|balla|danza|divertente|vivace)\b/),
      social: has(/\b(saluta|socievole|compagnia|parlare|conversazione)\b/),
      quiet: has(/\b(silenzio|quieto|quieta|non disturbare|sera tranquilla)\b/),
      projectFocus: counts.progetti > 0,
      initiative: has(/\b(non disturbare|silenzio|calmo|calma)\b/) ? 0.35 :
        has(/\b(giocoso|vivace|sorprendimi|iniziativa)\b/) ? 0.75 : 0.55,
      sociability: has(/\b(saluta|socievole|compagnia)\b/) ? 0.8 : 0.6,
      expressivity: has(/\b(espressivo|espressiva|teatrale)\b/) ? 0.8 :
        has(/\b(discreto|discreta|sobrio|sobria)\b/) ? 0.35 : 0.6
    };
  }
  function handleExplicitCommand(rawText) {
    var raw = cleanText(rawText);
    var n = normalize(raw);
    if (/^(attiva|accendi) (la )?memoria$/.test(n)) {
      setEnabled(true);
      return { ok: true, handled: true, silent: true, action: 'memory-on' };
    }
    if (/^(disattiva|spegni) (la )?memoria$/.test(n)) {
      setEnabled(false);
      return { ok: true, handled: true, silent: true, action: 'memory-off' };
    }
    if (/^(cancella|elimina) (tutta )?(la )?memoria$/.test(n)) {
      clearAll();
      return { ok: true, handled: true, silent: true, action: 'memory-clear' };
    }
    var remember = raw.match(/^(?:robottino[, ]*)?ricorda(?:ti)?\s+(?:che\s+)?(.+)$/i);
    if (remember) {
      if (!state.enabled) {
        var pending = proposeCandidate({ text: remember[1], confidence: 0.95 });
        setStatus('Memoria spenta: candidato in attesa nella scheda Memoria.');
        return { ok: pending.ok, handled: true, silent: true,
          action: 'memory-pending-consent', result: pending };
      }
      var added = add({ text: remember[1], origin: 'esplicito-utente', confidence: 0.95 });
      setStatus(added.ok ? 'Ricordo salvato localmente.' : added.error);
      return { ok: added.ok, handled: true, silent: true,
        action: 'memory-add', result: added };
    }
    if (/^(conferma dimentica|conferma cancellazione ricordo)$/.test(n)) {
      if (!pendingForget || pendingForget.expiresAt <= nowMs()) {
        pendingForget = null;
        return { ok: false, handled: true, silent: true,
          action: 'memory-forget-confirm-expired', removed: 0 };
      }
      var confirmedIds = pendingForget.ids.slice();
      pendingForget = null;
      var removedConfirmed = 0;
      confirmedIds.forEach(function (itemId) {
        if (remove(itemId).ok) removedConfirmed++;
      });
      return { ok: true, handled: true, silent: true,
        action: 'memory-forget-confirmed', removed: removedConfirmed };
    }
    if (/^(?:robottino[, ]*)?(?:dimentica|cancella il ricordo)[!.? ]*$/i.test(raw)) {
      return { ok: false, handled: true, silent: true,
        action: 'memory-forget-too-generic', removed: 0, requiresSpecific: true };
    }
    var forget = raw.match(/^(?:robottino[, ]*)?(?:dimentica|cancella il ricordo)\s+(?:che\s+)?(.+)$/i);
    if (forget) {
      var needle = normalize(forget[1]);
      var genericWords = ['tutto','tutta','memoria','ricordo','ricordi','cosa','che','mi','piace','preferisco','voglio','sono','ho'];
      var needleWords = needle.split(' ').filter(Boolean);
      var tooGeneric = needle.length < 4 || !needleWords.length ||
        needleWords.every(function (word) { return genericWords.indexOf(word) >= 0; });
      if (tooGeneric) {
        return { ok: false, handled: true, silent: true,
          action: 'memory-forget-too-generic', removed: 0, requiresSpecific: true };
      }
      var matches = state.items.filter(function (item) {
        var itemText = normalize(item.text);
        return itemText === needle || itemText.indexOf(needle) >= 0;
      });
      if (matches.length > 1) {
        pendingForget = {
          ids: matches.map(function (item) { return item.id; }),
          expiresAt: nowMs() + 60000
        };
        setStatus('Più ricordi corrispondono: di “conferma dimentica” entro un minuto per cancellarli.');
        return { ok: false, handled: true, silent: true,
          action: 'memory-forget-confirmation-required', removed: 0,
          matches: matches.length, requiresConfirmation: true };
      }
      if (matches.length === 1) remove(matches[0].id);
      return { ok: matches.length === 1, handled: true, silent: true,
        action: 'memory-forget', removed: matches.length };
    }
    if (/^(cosa|che cosa) ricordi/.test(n)) {
      return { ok: true, handled: true, silent: true, action: 'memory-list',
        abstract: abstractForBehavior() };
    }
    return { ok: false, handled: false };
  }

  function bytesToBase64(bytes) {
    var binary = '';
    bytes.forEach(function (byte) { binary += String.fromCharCode(byte); });
    return btoa(binary);
  }
  function base64ToBytes(value) {
    var binary = atob(value);
    var bytes = new Uint8Array(binary.length);
    for (var i = 0; i < binary.length; i++) bytes[i] = binary.charCodeAt(i);
    return bytes;
  }
  function deriveKey(passphrase, salt) {
    return crypto.subtle.importKey('raw', new TextEncoder().encode(passphrase),
      'PBKDF2', false, ['deriveKey']).then(function (material) {
      return crypto.subtle.deriveKey({
        name: 'PBKDF2', salt: salt, iterations: 150000, hash: 'SHA-256'
      }, material, { name: 'AES-GCM', length: 256 }, false, ['encrypt', 'decrypt']);
    });
  }
  function exportEncrypted(passphrase) {
    if (!passphrase || passphrase.length < 8) {
      return Promise.reject(new Error('Passphrase export: almeno 8 caratteri.'));
    }
    if (!window.crypto || !crypto.subtle) {
      return Promise.reject(new Error('Cifratura non disponibile in questo contesto.'));
    }
    var salt = crypto.getRandomValues(new Uint8Array(16));
    var iv = crypto.getRandomValues(new Uint8Array(12));
    return deriveKey(passphrase, salt).then(function (key) {
      return crypto.subtle.encrypt({ name: 'AES-GCM', iv: iv }, key,
        new TextEncoder().encode(JSON.stringify(Object.assign({}, state, { pending: [] }))));
    }).then(function (cipher) {
      return JSON.stringify({
        format: 'robottino-contextual-memory-encrypted@1',
        kdf: 'PBKDF2-SHA256-150000', cipher: 'AES-GCM-256',
        salt: bytesToBase64(salt), iv: bytesToBase64(iv),
        data: bytesToBase64(new Uint8Array(cipher))
      }, null, 2);
    });
  }
  function importEncrypted(payload, passphrase) {
    var parsed;
    try { parsed = JSON.parse(payload); }
    catch (error) { return Promise.reject(new Error('File memoria non valido.')); }
    if (!parsed || parsed.format !== 'robottino-contextual-memory-encrypted@1') {
      return Promise.reject(new Error('Formato memoria cifrata non riconosciuto.'));
    }
    return deriveKey(passphrase, base64ToBytes(parsed.salt)).then(function (key) {
      return crypto.subtle.decrypt({ name: 'AES-GCM', iv: base64ToBytes(parsed.iv) },
        key, base64ToBytes(parsed.data));
    }).then(function (plain) {
      var imported = JSON.parse(new TextDecoder().decode(plain));
      if (!imported || imported.version !== 1 || !Array.isArray(imported.items)) {
        throw new Error('Contenuto memoria non valido.');
      }
      var clean = defaultState();
      clean.enabled = imported.enabled === true;
      clean.consentedAt = imported.consentedAt || null;
      Object.keys(CATEGORIES).forEach(function (category) {
        clean.categories[category] = !imported.categories || imported.categories[category] !== false;
      });
      imported.items.slice(0, MAX_ITEMS).forEach(function (item) {
        var checked = validateCandidate(item);
        if (!checked.ok || !(item.expiresAt > nowMs())) return;
        clean.items.push({
          id: cleanText(item.id || id()), category: checked.value.category,
          text: checked.value.text, origin: 'import-cifrato',
          confidence: checked.value.confidence, enabled: item.enabled !== false,
          createdAt: Number(item.createdAt) || nowMs(),
          updatedAt: Number(item.updatedAt) || nowMs(),
          expiresAt: Number(item.expiresAt)
        });
      });
      state = clean;
      save(); render();
      return getState();
    });
  }

  function getState() {
    prune();
    return {
      enabled: state.enabled, consentedAt: state.consentedAt,
      categories: Object.assign({}, state.categories),
      items: state.items.map(publicItem),
      pending: state.pending.map(publicItem),
      abstract: abstractForBehavior()
    };
  }
  function setStatus(message) {
    if (statusEl) statusEl.textContent = message;
  }
  function element(tag, text, className) {
    var node = document.createElement(tag);
    if (text) node.textContent = text;
    if (className) node.className = className;
    return node;
  }
  function render() {
    if (!mounted) return;
    prune();
    masterToggle.checked = state.enabled;
    Object.keys(CATEGORIES).forEach(function (category) {
      categoryToggles[category].checked = state.categories[category];
    });
    listEl.textContent = '';
    if (!state.items.length) {
      listEl.appendChild(element('p', 'Nessun ricordo salvato.', 'note'));
    }
    state.items.forEach(function (item) {
      var row = element('div', null, 'memoryRow');
      var main = element('div');
      main.appendChild(element('strong', CATEGORIES[item.category].label + ': ' + item.text));
      main.appendChild(element('small',
        'Origine ' + item.origin + ' · certezza ' + Math.round(item.confidence * 100) +
        '% · scade ' + new Date(item.expiresAt).toLocaleDateString('it-IT') +
        (item.enabled === false ? ' · disattivato' : '')));
      row.appendChild(main);
      var actions = element('div', null, 'memoryActions');
      [['Modifica', function () { startEdit(item); }],
       [item.enabled === false ? 'Attiva' : 'Disattiva', function () {
         setItemEnabled(item.id, item.enabled === false);
       }],
       ['Cancella', function () { remove(item.id); }]].forEach(function (pair) {
        var button = element('button', pair[0]);
        button.type = 'button';
        button.addEventListener('click', pair[1]);
        actions.appendChild(button);
      });
      row.appendChild(actions);
      listEl.appendChild(row);
    });
    pendingEl.textContent = '';
    if (state.pending.length) {
      pendingEl.appendChild(element('strong', 'Candidati da confermare'));
      state.pending.forEach(function (item) {
        var row = element('div', null, 'memoryRow');
        row.appendChild(element('span', CATEGORIES[item.category].label + ': ' + item.text));
        var actions = element('div', null, 'memoryActions');
        [['Conferma', function () { confirmCandidate(item.id); }],
         ['Rifiuta', function () { rejectCandidate(item.id); }]].forEach(function (pair) {
          var button = element('button', pair[0]);
          button.type = 'button';
          button.addEventListener('click', pair[1]);
          actions.appendChild(button);
        });
        row.appendChild(actions);
        pendingEl.appendChild(row);
      });
    }
  }
  function startEdit(item) {
    editingId = item.id;
    document.getElementById('memoryText').value = item.text;
    document.getElementById('memoryCategory').value = item.category;
    document.getElementById('memoryDays').value =
      Math.max(1, Math.round((item.expiresAt - nowMs()) / 86400000));
    setStatus('Modifica il ricordo e tocca Salva ricordo.');
  }
  function mount() {
    if (mounted) return true;
    var tabs = document.getElementById('tabs');
    var main = document.querySelector('#sheet main');
    if (!tabs || !main) return false;
    var style = element('style');
    style.textContent =
      '.memoryRow{display:flex;justify-content:space-between;gap:10px;padding:10px 0;border-top:1px solid rgba(255,255,255,.16)}' +
      '.memoryRow small{display:block;opacity:.78;margin-top:3px}.memoryActions{display:flex;gap:6px;flex-wrap:wrap;justify-content:flex-end}' +
      '.memoryActions button{min-height:36px}.memoryGrid{display:grid;gap:8px}.memoryGrid input,.memoryGrid select,.memoryGrid textarea{width:100%;padding:10px;border:0;border-radius:10px;font-size:15px}';
    document.head.appendChild(style);

    var panel = element('section', null, 'panel lab-panel');
    panel.id = 'panel-memoria';
    panel.appendChild(element('label', 'Memoria locale contestuale', 'field'));
    panel.appendChild(element('p',
      'Spenta al primo avvio. Conserva solo preferenze, progetti, abitudini dichiarate e impostazioni autorizzate. ' +
      'Niente trascrizioni intere, audio, immagini o dati sensibili. I candidati restano solo in sessione finché li confermi. ' +
      'A Gemini vanno al massimo tre testi brevi selezionati per il turno corrente. Le emozioni restano separate e temporanee.', 'note'));

    var masterLabel = element('label', null, 'checkRow');
    masterToggle = element('input');
    masterToggle.type = 'checkbox';
    masterToggle.id = 'memoryEnabled';
    masterToggle.addEventListener('change', function () {
      setEnabled(masterToggle.checked);
      setStatus(masterToggle.checked ? 'Memoria attiva solo su questo dispositivo.' : 'Memoria disattivata.');
    });
    masterLabel.appendChild(masterToggle);
    masterLabel.appendChild(document.createTextNode(' Attiva memoria locale'));
    panel.appendChild(masterLabel);

    Object.keys(CATEGORIES).forEach(function (category) {
      var label = element('label', null, 'checkRow');
      var toggle = element('input');
      toggle.type = 'checkbox';
      toggle.addEventListener('change', function () {
        setCategoryEnabled(category, toggle.checked);
      });
      categoryToggles[category] = toggle;
      label.appendChild(toggle);
      label.appendChild(document.createTextNode(' ' + CATEGORIES[category].label));
      panel.appendChild(label);
    });

    var form = element('div', null, 'memoryGrid');
    var categorySelect = element('select');
    categorySelect.id = 'memoryCategory';
    Object.keys(CATEGORIES).forEach(function (category) {
      var option = element('option', CATEGORIES[category].label);
      option.value = category;
      categorySelect.appendChild(option);
    });
    var textInput = element('input');
    textInput.id = 'memoryText';
    textInput.maxLength = MAX_TEXT;
    textInput.placeholder = 'Es. Preferisco risposte brevi';
    var daysInput = element('input');
    daysInput.id = 'memoryDays';
    daysInput.type = 'number';
    daysInput.min = '1'; daysInput.max = '730'; daysInput.value = '180';
    var saveButton = element('button', 'Salva ricordo');
    saveButton.type = 'button';
    saveButton.addEventListener('click', function () {
      var input = {
        category: categorySelect.value, text: textInput.value,
        origin: 'ui', confidence: 1, expiresInDays: Number(daysInput.value)
      };
      var result = editingId ? update(editingId, input) : add(input);
      if (result.ok) {
        editingId = null;
        textInput.value = '';
        setStatus('Ricordo salvato localmente.');
      } else setStatus(result.error);
    });
    form.appendChild(categorySelect);
    form.appendChild(textInput);
    form.appendChild(daysInput);
    form.appendChild(saveButton);
    panel.appendChild(form);

    pendingEl = element('div');
    panel.appendChild(pendingEl);
    listEl = element('div');
    panel.appendChild(listEl);

    var transfer = element('div', null, 'memoryGrid');
    var passphrase = element('input');
    passphrase.type = 'password';
    passphrase.id = 'memoryPassphrase';
    passphrase.placeholder = 'Passphrase export/import cifrato';
    passphrase.autocomplete = 'new-password';
    var transferText = element('textarea');
    transferText.id = 'memoryTransfer';
    transferText.rows = 4;
    transferText.placeholder = 'Export cifrato';
    var exportButton = element('button', 'Esporta cifrato');
    exportButton.type = 'button';
    exportButton.addEventListener('click', function () {
      exportEncrypted(passphrase.value).then(function (payload) {
        transferText.value = payload;
        setStatus('Export cifrato pronto da copiare.');
      }).catch(function (error) { setStatus(error.message); });
    });
    var importButton = element('button', 'Importa cifrato');
    importButton.type = 'button';
    importButton.addEventListener('click', function () {
      importEncrypted(transferText.value, passphrase.value).then(function () {
        setStatus('Memoria importata e validata.');
      }).catch(function () { setStatus('Import non riuscito: passphrase o file non validi.'); });
    });
    var clearButton = element('button', 'Cancella tutta la memoria');
    clearButton.type = 'button';
    clearButton.addEventListener('click', function () {
      clearAll();
      setStatus('Memoria cancellata da questo dispositivo.');
    });
    transfer.appendChild(passphrase);
    transfer.appendChild(transferText);
    transfer.appendChild(exportButton);
    transfer.appendChild(importButton);
    transfer.appendChild(clearButton);
    panel.appendChild(transfer);
    statusEl = element('p', '', 'note');
    statusEl.setAttribute('role', 'status');
    panel.appendChild(statusEl);
    main.appendChild(panel);

    var tab = element('button', 'Memoria');
    tab.type = 'button';
    tab.dataset.panel = 'panel-memoria';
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
        render();
      }
      document.body.classList.toggle('panel-open', !wasOpen);
    });
    tabs.appendChild(tab);
    mounted = true;
    render();
    return true;
  }

  load();
  if (document && document.addEventListener) {
    if (!mount()) document.addEventListener('DOMContentLoaded', mount, { once: true });
  }

  window.__robottinoContextualMemory = {
    getState: getState,
    setEnabled: setEnabled,
    setCategoryEnabled: setCategoryEnabled,
    add: add,
    update: update,
    remove: remove,
    setItemEnabled: setItemEnabled,
    clearAll: clearAll,
    proposeCandidate: proposeCandidate,
    confirmCandidate: confirmCandidate,
    rejectCandidate: rejectCandidate,
    handleExplicitCommand: handleExplicitCommand,
    relevantFor: relevantFor,
    abstractForGemini: abstractForGemini,
    abstractForBehavior: abstractForBehavior,
    exportEncrypted: exportEncrypted,
    importEncrypted: importEncrypted,
    validateCandidate: validateCandidate,
    categories: Object.assign({}, CATEGORIES),
    _test: { prune: prune, normalize: normalize }
  };
})();
