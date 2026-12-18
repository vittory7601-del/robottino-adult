import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
import { mkdtempSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';

const dir = mkdtempSync(join(tmpdir(), 'robottino-micro-test-'));
const entry = join(dir, 'entry.ts');
const bundle = join(dir, 'bundle.mjs');
writeFileSync(entry, `
export * from ${JSON.stringify(join(process.cwd(), 'app/src/assistant/micro-interactions.ts'))};
export * from ${JSON.stringify(join(process.cwd(), 'app/src/assistant/action-registry.ts'))};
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

check('registro contiene esattamente 30 stati unici', () => {
  assert.equal(mod.MICRO_INTERACTIONS.length, 30);
  assert.equal(new Set(mod.MICRO_IDS).size, 30);
  const counts = {};
  for (const item of mod.MICRO_INTERACTIONS) counts[item.category] = (counts[item.category] || 0) + 1;
  assert.deepEqual(counts, {
    'ascolto-ia': 8, 'espressioni-petto': 8, 'micro-gesti': 8, 'assistenza-sistema': 6,
  });
});

check('ogni stato è completo e compositivo', () => {
  for (const item of mod.MICRO_INTERACTIONS) {
    assert.ok(item.atlasRef && item.name && item.description);
    assert.ok(item.expression && item.motion && item.pose && item.chest && item.symbol);
    assert.ok(item.commands.length >= 1);
    assert.ok(item.circumstance && item.priority > 0 && item.interruptible);
    assert.equal(item.status, 'IMPLEMENTATO');
  }
});

check('validazione pura micro e azione Fase 12A', () => {
  assert.equal(mod.validateMicroInteraction({ id: 'sleep.lying' }).ok, true);
  assert.equal(mod.validateMicroInteraction({ id: 'evil', selector: '#app' }).ok, false);
  assert.equal(mod.validateVoiceAction({ id: 'micro.play', microId: 'think.deep' }).ok, true);
  assert.equal(mod.validateVoiceAction({ id: 'micro.play', microId: 'think.evil' }).ok, false);
  assert.equal(mod.ACTION_BY_ID.get('micro.play').risk, 'safe');
});

check('comandi ascolto pensiero ricerca e offline', () => {
  const cases = [
    ['Fai l’ascolto attivo', 'listen.active'],
    ['Mostra ascolto continuo', 'listen.continuous'],
    ['Pensa', 'think.brief'],
    ['Pensa profondamente', 'think.deep'],
    ['Cerca', 'search.analysis'],
    ['Risposta pronta', 'answer.ready'],
    ['Non ho capito', 'understand.no'],
    ['Mostra offline', 'ai.offline'],
  ];
  for (const [text, id] of cases) {
    assert.deepEqual(mod.parseVoiceControl(text).actions, [{ id: 'micro.play', microId: id }], text);
  }
});

check('comandi espressioni e petto', () => {
  const cases = [
    ['Fai felice', 'face.happy'], ['Fai concentrato', 'face.focused'],
    ['Fai sorpreso', 'face.surprised'], ['Fai curioso', 'face.curious'],
    ['Fai timido', 'face.shy'], ['Fai sonnolento', 'face.sleepy'],
    ['Petto pulsante', 'chest.pulse'], ['Bagliore successo', 'chest.success'],
  ];
  for (const [text, id] of cases) assert.equal(mod.parseMicroInteraction(text).interaction.id, id, text);
});

check('comandi micro-gesti e sonno', () => {
  const cases = [
    ['Inclina la testa', 'gesture.head-tilt'], ['Guarda di lato', 'gesture.look-side'],
    ['Stiracchiati', 'gesture.stretch'], ['Sbadiglia', 'gesture.yawn'],
    ['Rannicchiati', 'gesture.curl'], ['Dormi seduto', 'sleep.sitting'],
    ['Dormi sdraiato', 'sleep.lying'], ['Pollice in su', 'gesture.thumb-up'],
  ];
  for (const [text, id] of cases) assert.equal(mod.parseMicroInteraction(text).interaction.id, id, text);
});

check('comandi assistenza e sistema', () => {
  const cases = [
    ['Mostra timer', 'assist.timer-running'], ['Mostra timer scaduto', 'assist.timer-done'],
    ['Mostra promemoria', 'assist.reminder'], ['Obiettivo raggiunto', 'assist.goal'],
    ['Mostra aggiornamento', 'system.update'], ['Mostra errore', 'system.error'],
  ];
  for (const [text, id] of cases) assert.equal(mod.parseMicroInteraction(text).interaction.id, id, text);
});

check('negazioni non eseguono', () => {
  for (const text of ['Non dormi sdraiato', 'Non inclina la testa', 'Mai sbadiglia']) {
    assert.equal(mod.parseVoiceControl(text).status, 'negated', text);
  }
});

check('ambiguità chiede chiarimento', () => {
  assert.equal(mod.parseVoiceControl('Dormi').status, 'clarify');
  assert.match(mod.parseVoiceControl('Dormi').reply, /seduto o sdraiato/);
  assert.equal(mod.parseVoiceControl('Mostra stato').status, 'clarify');
});

check('sequenza micro con personalizzazione e movimento', () => {
  const parsed = mod.parseVoiceControl('Tuta rossa, inclina la testa e balla');
  assert.equal(parsed.status, 'actions', JSON.stringify(parsed));
  assert.deepEqual(parsed.actions.map((a) => a.id), [
    'personalization.color', 'micro.play', 'motion.play',
  ]);
});

check('sequenza con parte non capita non parte a metà', () => {
  const parsed = mod.parseVoiceControl('Inclina la testa, fai una cosa impossibile');
  assert.equal(parsed.status, 'clarify');
  assert.match(parsed.reply, /non eseguo/);
});

check('circostanze ascolto pensiero ricerca', () => {
  assert.equal(mod.microForCircumstances({ listening: true }).id, 'listen.active');
  assert.equal(mod.microForCircumstances({ listening: true, continuousListening: true }).id, 'listen.continuous');
  assert.equal(mod.microForCircumstances({ thinkingMs: 100 }).id, 'think.brief');
  assert.equal(mod.microForCircumstances({ thinkingMs: 4000 }).id, 'think.deep');
  assert.equal(mod.microForCircumstances({ searching: true }).id, 'search.analysis');
});

check('circostanze priorità sistema e voce', () => {
  assert.equal(mod.microForCircumstances({ timerDone: true, listening: true }).id, 'assist.timer-done');
  assert.equal(mod.microForCircumstances({ reminderDue: true, completed: true }).id, 'assist.reminder');
  assert.equal(mod.microForCircumstances({ recoverableError: true, answerReady: true }).id, 'system.error');
  assert.equal(mod.microForCircumstances({ notUnderstood: true }).id, 'understand.no');
  assert.equal(mod.microForCircumstances({ aiOffline: true }).id, 'ai.offline');
  assert.equal(mod.microForCircumstances({ updateReady: true }).id, 'system.update');
  assert.equal(mod.microForCircumstances({ timerRunning: true }).id, 'assist.timer-running');
  assert.equal(mod.microForCircumstances({ speaking: true, timerDone: true }), null);
});

check('interruzione e regressioni Fase 12A', () => {
  assert.equal(mod.canInterruptMicro(null, 'face.happy'), true);
  assert.equal(mod.canInterruptMicro('face.happy', 'assist.timer-done'), true);
  assert.equal(mod.canInterruptMicro('assist.timer-done', 'face.happy'), false);
  assert.equal(mod.parseVoiceControl('Cambia il colore della tuta in rosso').status, 'actions');
  assert.equal(mod.parseVoiceControl('Balla').status, 'actions');
  assert.match(mod.parseVoiceControl('Cosa posso dire qui?', { currentTopic: 'movimenti' }).reply, /Micro-interazioni/);
});

const failed = results.filter((item) => !item.ok);
console.log(`Micro-interazioni: ${results.length - failed.length}/${results.length} PASS`);
if (failed.length) process.exit(1);
