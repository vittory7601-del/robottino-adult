import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
import { mkdtempSync, readFileSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';

const dir = mkdtempSync(join(tmpdir(), 'robottino-tone-test-'));
const entry = join(dir, 'entry.ts');
const bundle = join(dir, 'bundle.mjs');
writeFileSync(entry, `
export * from ${JSON.stringify(join(process.cwd(), 'app/src/assistant/tone.ts'))};
export * from ${JSON.stringify(join(process.cwd(), 'app/src/assistant/tone-phrases.ts'))};
export * from ${JSON.stringify(join(process.cwd(), 'app/src/assistant/speech.ts'))};
export * from ${JSON.stringify(join(process.cwd(), 'app/src/assistant/backup.ts'))};
export { defaultState } from ${JSON.stringify(join(process.cwd(), 'app/src/assistant/wellbeing.ts'))};
`);
execFileSync('./node_modules/.bin/esbuild', [
  entry, '--bundle', '--format=esm', `--outfile=${bundle}`,
], { stdio: 'inherit' });
const mod = await import(bundle);
const results = [];
const check = (name, fn) => {
  try {
    fn();
    results.push({ name, ok: true });
    console.log('PASS', name);
  } catch (error) {
    results.push({ name, ok: false, error: String(error) });
    console.log('FAIL', name, error);
  }
};

check('parametri esatti per tono', () => {
  assert.deepEqual(mod.TONE_PARAMETERS, {
    neutro: { rate: 1, pitch: 1, volume: 1 },
    allegro: { rate: 1.1, pitch: 1.1, volume: 1 },
    calmo: { rate: 0.9, pitch: 0.95, volume: 0.9 },
    incoraggiante: { rate: 1, pitch: 1.05, volume: 1 },
    serio: { rate: 0.95, pitch: 0.9, volume: 1 },
  });
});

check('priorità completa kind/outcome', () => {
  const cases = [
    [{ kind: 'irreversible-confirmation', outcome: 'failure', hour: 10 }, 'serio'],
    [{ kind: 'information', outcome: 'confirmation-required', hour: 10 }, 'serio'],
    [{ kind: 'due-alert', outcome: 'failure', hour: 10 }, 'serio'],
    [{ kind: 'information', outcome: 'due', hour: 10 }, 'serio'],
    [{ kind: 'error', outcome: 'completed', hour: 10 }, 'incoraggiante'],
    [{ kind: 'information', outcome: 'failure', hour: 10 }, 'incoraggiante'],
    [{ kind: 'wellbeing', outcome: 'completed', hour: 10 }, 'calmo'],
    [{ kind: 'completed', hour: 22 }, 'allegro'],
    [{ kind: 'information', outcome: 'completed', hour: 22 }, 'allegro'],
    [{ kind: 'information', outcome: 'success', hour: 22 }, 'allegro'],
    [{ kind: 'information', hour: 10 }, 'neutro'],
    [{ kind: 'command', hour: 10 }, 'neutro'],
    [{ kind: 'unknown', outcome: 'unknown', hour: 10 }, 'neutro'],
  ];
  for (const [input, tone] of cases) assert.equal(mod.selectTone(input).tone, tone, JSON.stringify(input));
});

check('confini orari saluto/conversazione', () => {
  for (const kind of ['greeting', 'conversation']) {
    assert.equal(mod.selectTone({ kind, hour: 5 + 59 / 60 }).tone, 'calmo');
    assert.equal(mod.selectTone({ kind, hour: 6 }).tone, 'allegro');
    assert.equal(mod.selectTone({ kind, hour: 17 + 59 / 60 }).tone, 'allegro');
    assert.equal(mod.selectTone({ kind, hour: 18 }).tone, 'calmo');
    assert.equal(mod.selectTone({ kind, hour: 0 }).tone, 'calmo');
  }
});

check('disabilitato e input invalidi fallback neutro', () => {
  assert.equal(mod.selectTone({ enabled: false, kind: 'due-alert', hour: 10 }).tone, 'neutro');
  assert.equal(mod.selectTone(null).tone, 'neutro');
  assert.equal(mod.selectTone({ kind: 'mood-happy', outcome: 'x', hour: 99 }).tone, 'neutro');
  assert.equal(mod.selectTone({ kind: 'greeting', hour: Number.NaN }).tone, 'neutro');
  assert.equal(mod.selectTone({ kind: 'greeting', hour: -1 }).tone, 'neutro');
  assert.equal(mod.selectTone({ kind: 'greeting', hour: 24 }).tone, 'neutro');
});

check('frasi 2-3 varianti rilevanti e determinismo', () => {
  const relevant = [
    ['allegro', 'greeting'], ['allegro', 'completed'],
    ['calmo', 'greeting'], ['calmo', 'wellbeing'],
    ['incoraggiante', 'error'],
    ['serio', 'irreversible-confirmation'], ['serio', 'due-alert'],
    ['neutro', 'information'],
  ];
  for (const [tone, kind] of relevant) {
    assert.ok(mod.TONE_PHRASES[tone][kind].length >= 2);
    assert.ok(mod.TONE_PHRASES[tone][kind].length <= 3);
    assert.equal(mod.tonePhrase(tone, kind, 'seed'), mod.tonePhrase(tone, kind, 'seed'));
  }
});

check('applicazione testo senza duplicati né alterazione dati', () => {
  const error = mod.selectTone({ kind: 'error', hour: 10 });
  const once = mod.applyToneToText('Non ho trovato “latte 2” in Organizza.', error, 'error', { seed: 1 });
  assert.match(once, /^(Nessun problema\.|Proviamo insieme\.|Va bene così, riproviamo\.) Non ho trovato “latte 2”/);
  assert.equal(mod.applyToneToText(once, error, 'error', { seed: 2 }), once);

  const completed = mod.selectTone({ kind: 'completed', hour: 10 });
  assert.equal(
    mod.applyToneToText('Fatto: latte. Bravo!', completed, 'completed'),
    'Fatto: latte. Bravo!',
  );
  const serious = mod.selectTone({ kind: 'irreversible-confirmation', hour: 10 });
  assert.equal(
    mod.applyToneToText('Confermi la cancellazione di “Nota 3”?', serious, 'irreversible-confirmation'),
    'Confermi la cancellazione di “Nota 3”?',
  );
  const long = `Nota: ${'parola '.repeat(50)}`;
  assert.equal(mod.applyToneToText(long, error, 'error'), long);
  assert.equal(mod.applyToneToText('• latte\n• pane', error, 'error'), '• latte\n• pane');
  assert.equal(
    mod.applyToneToText('Non ho trovato nulla.', error, 'error', { enabled: false }),
    'Non ho trovato nulla.',
  );
  assert.equal(
    mod.applyToneToText('Informazione 42.', mod.selectTone({ kind: 'information' }), 'information'),
    'Informazione 42.',
  );
});

check('impostazione adaptiveTone default e vecchi salvataggi', () => {
  assert.equal(mod.DEFAULT_VOICE_SETTINGS.adaptiveTone, true);
  assert.equal(mod.normalizeVoiceSettings({}).adaptiveTone, true);
  assert.equal(mod.normalizeVoiceSettings({ adaptiveTone: false }).adaptiveTone, false);
  assert.equal(mod.normalizeVoiceSettings({ adaptiveTone: 'no' }).adaptiveTone, true);
});

check('backup vecchio senza adaptiveTone/continuousListening compatibile', () => {
  const current = {
    memories: [],
    memorySettings: { historyEnabled: false },
    organizerItems: [],
    organizerSettings: { notificationsEnabled: false },
    wellbeing: mod.defaultState('localstorage'),
    voice: mod.DEFAULT_VOICE_SETTINGS,
    personalization: {
      current: mod.PERSONALIZATION_DEFAULTS,
      currentPresent: true,
      configurations: [],
      personalImagePresent: false,
      personalImageBytes: 0,
      comicTextsPresent: false,
      backend: 'localstorage',
    },
  };
  const backup = mod.buildUnifiedBackup(current, new Date('2026-12-18T10:00:00Z'));
  assert.equal(backup.voce.adaptiveTone, true);
  delete backup.voce.adaptiveTone;
  delete backup.voce.continuousListening;
  const parsed = mod.parseUnifiedBackup(JSON.stringify(backup), current);
  assert.equal(parsed.ok, true, parsed.ok ? '' : parsed.error);
  assert.equal(parsed.preview.backup.voce.adaptiveTone, true);
  assert.equal(parsed.preview.backup.voce.continuousListening, false);
});

check('parametri speech combinati e clampati', () => {
  assert.deepEqual(
    mod.effectiveSpeechParameters(
      { rate: 1.2, pitch: 1.15 },
      mod.selectTone({ kind: 'greeting', hour: 10 }),
    ),
    { rate: 1.3, pitch: 1.2, volume: 1 },
  );
  const calm = mod.effectiveSpeechParameters(
    { rate: 1, pitch: 1 },
    mod.selectTone({ kind: 'wellbeing', hour: 10 }),
  );
  assert.ok(Math.abs(calm.rate - 0.9) < 1e-9);
  assert.ok(Math.abs(calm.pitch - 0.95) < 1e-9);
  assert.equal(calm.volume, 0.9);
});

function speechHarness(createUtterance) {
  const spoken = [];
  const synthesis = {
    speaking: false,
    pending: false,
    getVoices: () => [{ name: 'Italiana', lang: 'it-IT', voiceURI: 'it', default: true }],
    speak: (utterance) => { spoken.push(utterance); synthesis.speaking = true; },
    cancel: () => { synthesis.speaking = false; },
    addEventListener: () => undefined,
    removeEventListener: () => undefined,
  };
  const controller = new mod.SpeechController({}, {
    synthesis,
    createUtterance,
    setTimer: () => 1,
    clearTimer: () => undefined,
  });
  return { controller, spoken };
}

check('SpeechController applica tono e volume', () => {
  const { controller, spoken } = speechHarness((text) => ({
    text, lang: '', voice: null, rate: 1, pitch: 1, volume: 1,
    onstart: null, onend: null, onerror: null,
  }));
  const settings = { ...mod.DEFAULT_VOICE_SETTINGS, enabled: true, rate: 1, pitch: 1 };
  assert.equal(controller.speak(
    'Con calma.', settings, mod.selectTone({ kind: 'wellbeing', hour: 10 }),
  ), true);
  assert.equal(spoken[0].rate, 0.9);
  assert.equal(spoken[0].pitch, 0.95);
  assert.equal(spoken[0].volume, 0.9);
});

check('fallback utterance senza volume o proprietà read-only', () => {
  const noVolume = speechHarness((text) => ({
    text, lang: '', voice: null, rate: 1, pitch: 1,
    onstart: null, onend: null, onerror: null,
  }));
  const settings = { ...mod.DEFAULT_VOICE_SETTINGS, enabled: true };
  assert.equal(noVolume.controller.speak(
    'Testo parlato.', settings, mod.selectTone({ kind: 'wellbeing', hour: 10 }),
  ), true);
  assert.equal('volume' in noVolume.spoken[0], false);

  const readOnly = speechHarness((text) => {
    const utterance = { text, onstart: null, onend: null, onerror: null };
    for (const [key, value] of Object.entries({
      lang: 'it-IT', voice: null, rate: 1, pitch: 1, volume: 1,
    })) {
      Object.defineProperty(utterance, key, { value, writable: false });
    }
    return utterance;
  });
  assert.equal(readOnly.controller.speak(
    'Testo parlato comunque.', settings, mod.selectTone({ kind: 'error', hour: 10 }),
  ), true);
  assert.equal(readOnly.spoken[0].text, 'Testo parlato comunque.');
});

check('privacy: moduli tono senza rete/storage/DOM/log/mood/camera/mic', () => {
  const files = [
    'app/src/assistant/tone.ts',
    'app/src/assistant/tone-phrases.ts',
  ];
  const forbidden = /\b(fetch|XMLHttpRequest|WebSocket|localStorage|sessionStorage|indexedDB|document|window|console|navigator|getUserMedia|SpeechRecognition|mood|umore|fotocamera|camera|microfono)\b/i;
  for (const file of files) {
    const source = readFileSync(file, 'utf8');
    // Comments explicitly state what is not used; inspect code-ish lines only.
    const code = source.split('\n')
      .filter((line) => !line.trim().startsWith('*') && !line.trim().startsWith('//'))
      .join('\n');
    assert.equal(forbidden.test(code), false, file);
  }
});

const passed = results.filter((result) => result.ok).length;
console.log(`\n${passed}/${results.length} PASS`);
process.exit(passed === results.length ? 0 : 1);
