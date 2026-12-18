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

check('registro contiene 158 stati unici: lotti A 30 + B 32 + C 32 + D 32 + E 32', () => {
  assert.equal(mod.MICRO_INTERACTIONS.length, 158);
  assert.equal(new Set(mod.MICRO_IDS).size, 158);
  const counts = {};
  for (const item of mod.MICRO_INTERACTIONS) counts[item.category] = (counts[item.category] || 0) + 1;
  assert.deepEqual(counts, {
    'ascolto-ia': 8, 'espressioni-petto': 8, 'micro-gesti': 8, 'assistenza-sistema': 6,
    'scrivania-oggetti': 18, 'corpo-cooperazione': 14,
    'visiera-petto': 12, 'routine-assistenza': 20,
    'ia-voce': 16, 'tocco-cooperazione': 16, 'diagnostica-sistema': 32,
  });
  assert.deepEqual(mod.microArchiveCounts(), { A: 30, B: 32, C: 32, D: 32, E: 32 });
});

check('ogni stato è completo e compositivo', () => {
  for (const item of mod.MICRO_INTERACTIONS) {
    assert.ok(item.atlasRef && item.name && item.description);
    assert.ok(item.expression && item.motion && item.pose && item.chest && item.symbol && item.object);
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

check('comandi lotto B scrivania e oggetti', () => {
  const cases = [
    ['Ho un’idea', 'desk.idea'], ['Mostra messaggi', 'desk.messages'],
    ['Fai musica', 'desk.music'], ['Mostra calendario', 'desk.calendar'],
    ['Leggi un libro', 'desk.reading'], ['Scrivi sul quaderno', 'desk.writing'],
    ['Mostra penna', 'desk.pen'], ['Tazza di caffè', 'desk.coffee-cup'],
    ['Mostra laptop', 'desk.laptop'], ['Mostra tastiera', 'desk.keyboard'],
    ['Mostra mouse', 'desk.mouse'], ['Mostra post-it', 'desk.sticky-note'],
    ['Mostra pianta', 'desk.plant'], ['Mostra lampada', 'desk.lamp'],
    ['Pausa caffè', 'desk.coffee-break'],
    ['Concentrazione alla scrivania', 'desk.focus'],
    ['Mostra oggetto', 'desk.show-object'], ['Lavoriamo insieme', 'desk.work-together'],
  ];
  for (const [text, id] of cases) {
    assert.deepEqual(mod.parseVoiceControl(text).actions,
      [{ id: 'micro.play', microId: id }], text);
    assert.equal(mod.MICRO_BY_ID.get(id).category, 'scrivania-oggetti', text);
  }
  assert.equal(mod.MICRO_BY_ID.get('desk.reading').object, 'book');
  assert.equal(mod.MICRO_BY_ID.get('desk.coffee-break').object, 'coffee-break');
});

check('comandi lotto B corpo e cooperazione', () => {
  const cases = [
    ['Fai passettini', 'body.tiny-steps'], ['Indica a lato', 'body.pointing'],
    ['Fai un piegamento', 'body.bending'], ['Mettiti di tre quarti', 'body.three-quarter'],
    ['Guarda indietro', 'body.look-back'], ['Siediti sul bordo', 'body.sit-edge'],
    ['Testa tra le mani', 'body.head-hands'], ['Fai un rotolamento', 'body.rolling'],
    ['Rialzati', 'body.getting-up'], ['Dammi il cinque', 'coop.high-five'],
    ['Fai una carezza', 'coop.caress'], ['Abbraccio affetto', 'coop.hug-affection'],
    ['Annuisci piano', 'body.slow-nod'], ['Chiedi scusa', 'body.apology'],
  ];
  for (const [text, id] of cases) {
    assert.deepEqual(mod.parseVoiceControl(text).actions,
      [{ id: 'micro.play', microId: id }], text);
    assert.equal(mod.MICRO_BY_ID.get(id).category, 'corpo-cooperazione', text);
  }
});

check('lotto B negazioni ambiguità sequenza e annulla', () => {
  for (const text of ['Non leggi un libro', 'Non dammi il cinque', 'Mai rotolati']) {
    assert.equal(mod.parseVoiceControl(text).status, 'negated', text);
  }
  assert.equal(mod.parseVoiceControl('Scrivi').status, 'clarify');
  assert.match(mod.parseVoiceControl('Caffè').reply, /tazza.*pausa/);
  assert.equal(mod.parseVoiceControl('Abbracciami').status, 'clarify');
  const seq = mod.parseVoiceControl('Tuta rossa, leggi un libro e dammi il cinque');
  assert.equal(seq.status, 'actions', JSON.stringify(seq));
  assert.deepEqual(seq.actions.map((a) => a.id),
    ['personalization.color', 'micro.play', 'micro.play']);
  assert.deepEqual(seq.actions.slice(1).map((a) => a.microId),
    ['desk.reading', 'coop.high-five']);
  const undo = mod.parseVoiceControl('Annulla', { hasUndo: true });
  assert.deepEqual(undo.actions, [{ id: 'context.undo' }]);
  const bad = mod.parseVoiceControl('Leggi un libro, fai una cosa impossibile');
  assert.equal(bad.status, 'clarify');
  assert.match(bad.reply, /non eseguo/);
});

check('comandi lotto C visiera e petto', () => {
  const cases = [
    ['Occhi ammiccanti', 'visor.wink'], ['Occhi socchiusi', 'visor.relaxed-eyes'],
    ['Occhi scintillanti', 'visor.sparkle-eyes'], ['Occhi sonno', 'visor.sleep-eyes'],
    ['Occhi preoccupati', 'visor.worried-eyes'], ['Occhi determinati', 'visor.determined-eyes'],
    ['Petto caricamento', 'chest.loading'], ['Petto allerta dolce', 'chest.gentle-alert'],
    ['Petto luce calda', 'chest.warm-light'], ['Petto onde', 'chest.waves'],
    ['Petto cuore', 'chest.heart'], ['Petto pausa', 'chest.pause'],
  ];
  for (const [text, id] of cases) {
    assert.deepEqual(mod.parseVoiceControl(text).actions,
      [{ id: 'micro.play', microId: id }], text);
    assert.equal(mod.MICRO_BY_ID.get(id).category, 'visiera-petto', text);
  }
  assert.equal(mod.MICRO_BY_ID.get('chest.loading').chest, 'loading');
  assert.equal(mod.MICRO_BY_ID.get('chest.heart').chest, 'heart');
});

check('comandi lotto C routine scelta e assistenza', () => {
  const cases = [
    ['Mostra risveglio', 'routine.wake-up'], ['Mostra buongiorno', 'routine.good-morning'],
    ['Standby notturno', 'routine.night-standby'], ['Mostra ricarica', 'routine.recharge'],
    ['Mostra pausa occhi', 'routine.eye-break'], ['Mostra pausa movimento', 'routine.movement-break'],
    ['Mostra non disturbare', 'routine.focus'], ['Concentrazione profonda', 'routine.deep-focus'],
    ['Mostra promemoria acqua', 'routine.water-reminder'],
    ['Mostra promemoria postura', 'routine.posture-reminder'],
    ['Mostra inizio attività', 'routine.activity-start'],
    ['Mostra attività completata', 'routine.activity-done'],
    ['Mostra lista completata', 'routine.list-done'],
    ['Anteprima calendario oggi', 'routine.calendar-today'],
    ['Anteprima appuntamento vicino', 'routine.appointment-soon'],
    ['Mostra sera calma', 'routine.calm-evening'], ['Mostra buonanotte', 'routine.goodnight'],
    ['Posa respirazione guidata', 'routine.guided-breathing'],
    ['Mostra meditazione', 'routine.meditation'], ['Mostra gratitudine', 'routine.gratitude'],
  ];
  for (const [text, id] of cases) {
    assert.deepEqual(mod.parseVoiceControl(text).actions,
      [{ id: 'micro.play', microId: id }], text);
    assert.equal(mod.MICRO_BY_ID.get(id).category, 'routine-assistenza', text);
  }
  assert.equal(mod.MICRO_BY_ID.get('routine.water-reminder').object, 'water');
  assert.equal(mod.MICRO_BY_ID.get('routine.calendar-today').object, 'calendar-today');
  // Saluti nudi non vengono rubati alla conversazione/routine non richiesta.
  assert.notDeepEqual(mod.parseVoiceControl('Buongiorno').actions,
    [{ id: 'micro.play', microId: 'routine.good-morning' }]);
  assert.notDeepEqual(mod.parseVoiceControl('Buonanotte').actions,
    [{ id: 'micro.play', microId: 'routine.goodnight' }]);
});

check('lotto C negazioni ambiguità sequenza e annulla', () => {
  for (const text of ['Non occhi scintillanti', 'Non mostra sera calma', 'Mai petto cuore']) {
    assert.equal(mod.parseVoiceControl(text).status, 'negated', text);
  }
  assert.match(mod.parseVoiceControl('Pausa').reply, /occhi.*movimento.*caffè.*petto/);
  assert.match(mod.parseVoiceControl('Concentrazione').reply, /scrivania.*non disturbare.*profonda/);
  assert.match(mod.parseVoiceControl('Occhi').reply, /ammiccanti.*determinati/);
  assert.match(mod.parseVoiceControl('Petto').reply, /pulsante.*pausa/);
  const seq = mod.parseVoiceControl('Tuta rossa, occhi scintillanti e mostra sera calma');
  assert.equal(seq.status, 'actions', JSON.stringify(seq));
  assert.deepEqual(seq.actions.map((a) => a.id),
    ['personalization.color', 'micro.play', 'micro.play']);
  assert.deepEqual(seq.actions.slice(1).map((a) => a.microId),
    ['visor.sparkle-eyes', 'routine.calm-evening']);
  assert.deepEqual(mod.parseVoiceControl('Annulla', { hasUndo: true }).actions,
    [{ id: 'context.undo' }]);
  const bad = mod.parseVoiceControl('Occhi scintillanti, fai una cosa impossibile');
  assert.equal(bad.status, 'clarify');
  assert.match(bad.reply, /non eseguo/);
});

check('circostanze lotto C solo eventi oggettivi o scelti', () => {
  assert.equal(mod.microForCircumstances({ listCompleted: true, activityCompleted: true }).id, 'routine.list-done');
  assert.equal(mod.microForCircumstances({ activityCompleted: true }).id, 'routine.activity-done');
  assert.equal(mod.microForCircumstances({ waterReminderDue: true }).id, 'routine.water-reminder');
  assert.equal(mod.microForCircumstances({ movementBreakDue: true }).id, 'routine.movement-break');
  assert.equal(mod.microForCircumstances({ breathingActive: true }).id, 'routine.guided-breathing');
  assert.equal(mod.microForCircumstances({ eyePauseActive: true }).id, 'routine.eye-break');
  assert.equal(mod.microForCircumstances({ postureReminderDue: true }).id, 'routine.posture-reminder');
  assert.equal(mod.microForCircumstances({ calendarTodayRequested: true }).id, 'routine.calendar-today');
  assert.equal(mod.microForCircumstances({ appointmentSoon: true }).id, 'routine.appointment-soon');
  assert.equal(mod.microForCircumstances({ focusChosen: true }).id, 'routine.focus');
  assert.equal(mod.microForCircumstances({ loading: true }).id, 'chest.loading');
  assert.equal(mod.microForCircumstances({ speaking: true, waterReminderDue: true }), null);
});


check('comandi lotto D interazione IA e voce', () => {
  const cases = [
    ['Mostra onde audio', 'ai.audio-waves'], ['Mostra elaborazione dati', 'ai.data-processing'],
    ['Mostra analisi grafico', 'ai.chart-analysis'], ['Mostra attesa dati', 'ai.waiting-data'],
    ['Anteprima sincronizzazione', 'ai.sync-preview'], ['Mostra traduzione', 'ai.translation'],
    ['Mostra riassunto', 'ai.summary'], ['Mostra checklist pronta', 'ai.checklist-ready'],
    ['Mostra risposta in corso', 'ai.answer-progress'], ['Mostra prompt ricevuto', 'ai.prompt-received'],
    ['Anteprima debug dolce', 'ai.gentle-debug'], ['Mostra connessione IA riuscita', 'ai.connected'],
    ['Mostra IA pensa', 'ai.thinking-symbol'], ['Mostra voce pronta', 'ai.voice-ready'],
    ['Mostra microfono spento', 'ai.microphone-off'], ['Mostra altoparlante', 'ai.voice-output'],
  ];
  for (const [text, id] of cases) {
    assert.deepEqual(mod.parseVoiceControl(text).actions,
      [{ id: 'micro.play', microId: id }], text);
    assert.equal(mod.MICRO_BY_ID.get(id).category, 'ia-voce', text);
    assert.ok(mod.MICRO_BY_ID.get(id).object !== 'none', text);
  }
  assert.match(mod.MICRO_BY_ID.get('ai.sync-preview').description, /non sincronizza/);
  assert.match(mod.MICRO_BY_ID.get('ai.gentle-debug').description, /non esegue diagnosi/);
});

check('comandi lotto D tocco e cooperazione', () => {
  const cases = [
    ['Tocco testa', 'coop.touch-head'], ['Tocco mano', 'coop.touch-hand'],
    ['Tocco petto', 'coop.touch-chest'], ['Carezza lenta', 'coop.slow-caress'],
    ['Cinque alto', 'coop.high-five-high'], ['Stretta di mano simbolica', 'coop.handshake'],
    ['Abbraccio laterale', 'coop.side-hug'], ['Sollevamento delicato', 'coop.gentle-lift'],
    ['Post-it insieme', 'coop.sticky-together'], ['Indica insieme', 'coop.point-together'],
    ['Lavoro di squadra', 'coop.teamwork'], ['Passa oggetto', 'coop.pass-object'],
    ['Riceve oggetto', 'coop.receive-object'], ['Applauso insieme', 'coop.applause-together'],
    ['Mostra incoraggiamento', 'coop.encouragement'], ['Mostra conforto', 'coop.comfort'],
  ];
  for (const [text, id] of cases) {
    assert.deepEqual(mod.parseVoiceControl(text).actions,
      [{ id: 'micro.play', microId: id }], text);
    assert.equal(mod.MICRO_BY_ID.get(id).category, 'tocco-cooperazione', text);
    assert.ok(mod.MICRO_BY_ID.get(id).object !== 'none', text);
  }
  // Varianti distinte dai duplicati dei lotti precedenti.
  assert.equal(mod.parseMicroInteraction('Dammi il cinque').interaction.id, 'coop.high-five');
  assert.equal(mod.parseMicroInteraction('Fai una carezza').interaction.id, 'coop.caress');
  assert.equal(mod.parseMicroInteraction('Mostra post-it').interaction.id, 'desk.sticky-note');
  assert.equal(mod.parseMicroInteraction('Lavoriamo insieme').interaction.id, 'desk.work-together');
});

check('lotto D negazioni ambiguità sequenza e annulla', () => {
  for (const text of ['Non tocco testa', 'Non mostra onde audio', 'Mai carezza lenta']) {
    assert.equal(mod.parseVoiceControl(text).status, 'negated', text);
  }
  assert.match(mod.parseVoiceControl('Tocco').reply, /testa, mano o petto/);
  assert.match(mod.parseVoiceControl('Cinque').reply, /normale o il cinque alto/);
  assert.match(mod.parseVoiceControl('Carezza').reply, /normale o la carezza lenta/);
  assert.match(mod.parseVoiceControl('Sincronizzazione').reply, /anteprima/);
  assert.match(mod.parseVoiceControl('Debug').reply, /anteprima debug dolce/);
  assert.match(mod.parseVoiceControl('Voce').reply, /voce pronta o altoparlante/);
  assert.match(mod.parseVoiceControl('Insieme').reply, /squadra.*post-it.*applauso/);
  const seq = mod.parseVoiceControl('Tuta rossa, tocco testa e carezza lenta');
  assert.equal(seq.status, 'actions', JSON.stringify(seq));
  assert.deepEqual(seq.actions.map((a) => a.id),
    ['personalization.color', 'micro.play', 'micro.play']);
  assert.deepEqual(seq.actions.slice(1).map((a) => a.microId),
    ['coop.touch-head', 'coop.slow-caress']);
  assert.deepEqual(mod.parseVoiceControl('Annulla', { hasUndo: true }).actions,
    [{ id: 'context.undo' }]);
  const bad = mod.parseVoiceControl('Tocco testa, fai una cosa impossibile');
  assert.equal(bad.status, 'clarify');
  assert.match(bad.reply, /non eseguo/);
});

check('circostanze lotto D solo eventi reali o anteprime esplicite', () => {
  assert.equal(mod.microForCircumstances({ audioWaves: true }).id, 'ai.audio-waves');
  assert.equal(mod.microForCircumstances({ dataProcessing: true }).id, 'ai.data-processing');
  assert.equal(mod.microForCircumstances({ chartAnalysisRequested: true }).id, 'ai.chart-analysis');
  assert.equal(mod.microForCircumstances({ waitingData: true }).id, 'ai.waiting-data');
  assert.equal(mod.microForCircumstances({ syncPreview: true }).id, 'ai.sync-preview');
  assert.equal(mod.microForCircumstances({ translationRequested: true }).id, 'ai.translation');
  assert.equal(mod.microForCircumstances({ summaryRequested: true }).id, 'ai.summary');
  assert.equal(mod.microForCircumstances({ checklistReady: true }).id, 'ai.checklist-ready');
  assert.equal(mod.microForCircumstances({ answerInProgress: true }).id, 'ai.answer-progress');
  assert.equal(mod.microForCircumstances({ promptReceived: true }).id, 'ai.prompt-received');
  assert.equal(mod.microForCircumstances({ gentleDebugPreview: true }).id, 'ai.gentle-debug');
  assert.equal(mod.microForCircumstances({ aiConnected: true }).id, 'ai.connected');
  assert.equal(mod.microForCircumstances({ aiThinkingSymbol: true }).id, 'ai.thinking-symbol');
  assert.equal(mod.microForCircumstances({ voiceReady: true }).id, 'ai.voice-ready');
  assert.equal(mod.microForCircumstances({ microphoneOff: true }).id, 'ai.microphone-off');
  assert.equal(mod.microForCircumstances({ speaking: true, voiceSpeaking: true }).id, 'ai.voice-output');
  assert.equal(mod.microForCircumstances({ speaking: true, timerDone: true }), null);
});


check('comandi lotto E diagnostica e sistema', () => {
  const cases = [
    ['Mostra online', 'system.online'], ['Mostra offline sistema', 'system.offline-pose'],
    ['Wi-Fi debole anteprima', 'system.wifi-weak'], ['Mostra connessione tornata', 'system.connection-returned'],
    ['Mostra aggiornamento in corso', 'system.update-progress'],
    ['Mostra aggiornamento completato', 'system.update-complete'],
    ['Mostra riavvio posa', 'system.restart-pose'],
    ['Manutenzione anteprima', 'system.maintenance-preview'],
    ['Mostra controllo sistema', 'system.check'], ['Sensori anteprima', 'system.sensors-preview'],
    ['Mostra fotocamera pronta', 'system.camera-ready'],
    ['Mostra microfono permesso negato', 'system.microphone-denied'],
    ['Batteria anteprima', 'system.battery-preview'],
    ['Mostra risparmio energia', 'system.energy-saving'],
    ['Mostra memoria locale', 'system.local-memory'], ['Mostra backup pronto', 'system.backup-ready'],
    ['Mostra importazione', 'system.importing'], ['Mostra esportazione', 'system.exporting'],
    ['Mostra spazio dati', 'system.storage-space'], ['Mostra errore rete', 'system.network-error'],
    ['Mostra errore voce', 'system.voice-error'], ['Mostra riprova', 'system.retry'],
    ['Mostra recupero completato', 'system.recovery-complete'],
    ['Modalità aereo anteprima', 'system.airplane-preview'],
    ['Mostra installazione app', 'system.app-install'],
    ['Mostra sincronizzazione locale', 'system.local-sync'],
    ['Mostra protezione privacy', 'system.privacy-shield'],
    ['Mostra chiave sicura', 'system.secure-key'],
    ['Mostra accesso negato dolce', 'system.access-denied'],
    ['Mostra caricamento lungo', 'system.long-loading'],
    ['Mostra attesa paziente', 'system.patient-wait'], ['Mostra sistema pronto', 'system.ready'],
  ];
  assert.equal(cases.length, 32);
  for (const [text, id] of cases) {
    assert.deepEqual(mod.parseVoiceControl(text).actions,
      [{ id: 'micro.play', microId: id }], text);
    const item = mod.MICRO_BY_ID.get(id);
    assert.equal(item.category, 'diagnostica-sistema', text);
    assert.equal(item.lot, 'E', text);
    assert.ok(item.object !== 'none', text);
  }
  // Duplicati concettuali restano distinti e onesti.
  assert.equal(mod.parseMicroInteraction('Mostra offline').interaction.id, 'ai.offline');
  assert.equal(mod.parseMicroInteraction('Mostra aggiornamento').interaction.id, 'system.update');
  assert.equal(mod.parseMicroInteraction('Anteprima sincronizzazione').interaction.id, 'ai.sync-preview');
  assert.match(mod.MICRO_BY_ID.get('system.battery-preview').description, /nessuna percentuale/);
  assert.match(mod.MICRO_BY_ID.get('system.wifi-weak').description, /non misura/);
  assert.match(mod.MICRO_BY_ID.get('system.sensors-preview').description, /non legge sensori/);
  assert.match(mod.MICRO_BY_ID.get('system.camera-ready').description, /non accende mai/);
  assert.match(mod.MICRO_BY_ID.get('system.secure-key').description, /non crea, legge o salva/);
});

check('lotto E negazioni ambiguità sequenza e annulla', () => {
  for (const text of ['Non mostra sistema pronto', 'Non batteria anteprima', 'Mai mostra errore rete']) {
    assert.equal(mod.parseVoiceControl(text).status, 'negated', text);
  }
  assert.match(mod.parseVoiceControl('Aggiornamento').reply, /pronto, in corso o completato/);
  assert.match(mod.parseVoiceControl('Batteria').reply, /anteprime oneste/);
  assert.match(mod.parseVoiceControl('Errore').reply, /recuperabile, rete o voce/);
  assert.match(mod.parseVoiceControl('Backup').reply, /posa backup pronto.*aprire Dati/);
  assert.match(mod.parseVoiceControl('Diagnostica').reply, /controllo sistema.*archivio diagnostica/);
  const seq = mod.parseVoiceControl('Tuta rossa, mostra sistema pronto e balla');
  assert.equal(seq.status, 'actions', JSON.stringify(seq));
  assert.deepEqual(seq.actions.map((a) => a.id),
    ['personalization.color', 'micro.play', 'motion.play']);
  assert.deepEqual(mod.parseVoiceControl('Annulla', { hasUndo: true }).actions,
    [{ id: 'context.undo' }]);
  const bad = mod.parseVoiceControl('Mostra sistema pronto, fai una cosa impossibile');
  assert.equal(bad.status, 'clarify');
  assert.match(bad.reply, /non eseguo/);
});

check('circostanze lotto E solo eventi reali o anteprime esplicite', () => {
  assert.equal(mod.microForCircumstances({ online: true }).id, 'system.online');
  assert.equal(mod.microForCircumstances({ offline: true }).id, 'system.offline-pose');
  assert.equal(mod.microForCircumstances({ connectionReturned: true }).id, 'system.connection-returned');
  assert.equal(mod.microForCircumstances({ updateInProgress: true }).id, 'system.update-progress');
  assert.equal(mod.microForCircumstances({ updateCompleted: true }).id, 'system.update-complete');
  assert.equal(mod.microForCircumstances({ systemCheckChosen: true }).id, 'system.check');
  assert.equal(mod.microForCircumstances({ cameraReady: true }).id, 'system.camera-ready');
  assert.equal(mod.microForCircumstances({ microphoneDenied: true }).id, 'system.microphone-denied');
  assert.equal(mod.microForCircumstances({ localMemorySaved: true }).id, 'system.local-memory');
  assert.equal(mod.microForCircumstances({ backupReady: true }).id, 'system.backup-ready');
  assert.equal(mod.microForCircumstances({ importing: true }).id, 'system.importing');
  assert.equal(mod.microForCircumstances({ exporting: true }).id, 'system.exporting');
  assert.equal(mod.microForCircumstances({ storageSpace: true }).id, 'system.storage-space');
  assert.equal(mod.microForCircumstances({ networkError: true }).id, 'system.network-error');
  assert.equal(mod.microForCircumstances({ voiceError: true }).id, 'system.voice-error');
  assert.equal(mod.microForCircumstances({ retryAvailable: true }).id, 'system.retry');
  assert.equal(mod.microForCircumstances({ recoveryComplete: true }).id, 'system.recovery-complete');
  assert.equal(mod.microForCircumstances({ appInstallAvailable: true }).id, 'system.app-install');
  assert.equal(mod.microForCircumstances({ localSyncComplete: true }).id, 'system.local-sync');
  assert.equal(mod.microForCircumstances({ accessDenied: true }).id, 'system.access-denied');
  assert.equal(mod.microForCircumstances({ longLoading: true }).id, 'system.long-loading');
  assert.equal(mod.microForCircumstances({ systemReady: true }).id, 'system.ready');
  assert.equal(mod.microForCircumstances({ speaking: true, offline: true }), null);
});

check('archivio F filtri ricerca preferiti recenti e comandi', () => {
  assert.equal(mod.filterMicroArchive().length, 158);
  assert.equal(mod.filterMicroArchive({ lot: 'E' }).length, 32);
  assert.equal(mod.filterMicroArchive({ category: 'diagnostica-sistema' }).length, 32);
  assert.equal(mod.filterMicroArchive({ category: 'ia-voce', lot: 'D' }).length, 16);
  assert.equal(mod.filterMicroArchive({ query: 'sistema pronto' })[0].id, 'system.ready');
  assert.ok(mod.filterMicroArchive({ query: 'lotto e' }).length >= 32);
  assert.deepEqual(
    mod.filterMicroArchive({ view: 'favorites', favorites: ['system.ready', 'sleep.lying'] })
      .map((item) => item.id),
    ['sleep.lying', 'system.ready'],
  );
  assert.deepEqual(
    mod.filterMicroArchive({ view: 'recent', recent: ['system.ready', 'sleep.lying'] })
      .map((item) => item.id),
    ['system.ready', 'sleep.lying'],
  );
  assert.deepEqual(mod.parseVoiceControl('Apri archivio movimenti').actions,
    [{ id: 'micro.archive', category: 'all', lot: 'all', view: 'all' }]);
  assert.deepEqual(mod.parseVoiceControl('Filtra diagnostica').actions,
    [{ id: 'micro.archive', category: 'diagnostica-sistema', lot: 'all', view: 'all' }]);
  assert.deepEqual(mod.parseVoiceControl('Mostra lotto E').actions,
    [{ id: 'micro.archive', category: 'all', lot: 'E', view: 'all' }]);
  assert.deepEqual(mod.parseVoiceControl('Mostra preferiti movimenti').actions,
    [{ id: 'micro.archive', view: 'favorites' }]);
  assert.deepEqual(mod.parseVoiceControl('Mostra recenti movimenti').actions,
    [{ id: 'micro.archive', view: 'recent' }]);
  assert.equal(mod.validateVoiceAction({ id: 'micro.archive', lot: 'E', view: 'recent' }).ok, true);
  assert.equal(mod.validateVoiceAction({ id: 'micro.archive', lot: 'Z' }).ok, false);
  assert.equal(mod.parseVoiceControl('Non apri archivio movimenti').status, 'negated');
  const seq = mod.parseVoiceControl('Apri archivio movimenti e mostra sistema pronto');
  assert.equal(seq.status, 'actions', JSON.stringify(seq));
  assert.deepEqual(seq.actions.map((a) => a.id), ['micro.archive', 'micro.play']);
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
  assert.match(mod.parseVoiceControl('Cosa posso dire qui?', { currentTopic: 'movimenti' }).reply, /158 stati/);
});

const failed = results.filter((item) => !item.ok);
console.log(`Micro-interazioni: ${results.length - failed.length}/${results.length} PASS`);
if (failed.length) process.exit(1);
