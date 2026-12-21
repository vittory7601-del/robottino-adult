import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
import { mkdtempSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';

const dir = mkdtempSync(join(tmpdir(), 'robottino-voice-test-'));
const entry = join(dir, 'entry.ts');
const bundle = join(dir, 'bundle.mjs');
writeFileSync(entry, `
export * from ${JSON.stringify(join(process.cwd(), 'app/src/assistant/action-registry.ts'))};
export { validateChoices, PERSONALIZATION_DEFAULTS } from ${JSON.stringify(join(process.cwd(), 'app/src/assistant/backup.ts'))};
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
const actions = (text, context = {}) => {
  const parsed = mod.parseVoiceControl(text, context);
  assert.equal(parsed.status, 'actions', `${text}: ${JSON.stringify(parsed)}`);
  return parsed.actions;
};

check('registro completo con rischio e reversibilità', () => {
  assert.ok(mod.ACTION_REGISTRY.length >= 30);
  for (const item of mod.ACTION_REGISTRY) {
    assert.ok(item.id && item.description && item.parameters);
    assert.ok(['safe', 'confirm', 'touch'].includes(item.risk));
    assert.equal(typeof item.reversible, 'boolean');
  }
  assert.equal(mod.ACTION_BY_ID.get('configuration.delete').risk, 'confirm');
  assert.equal(mod.ACTION_BY_ID.get('camera.activate').risk, 'touch');
});

check('validazione pura azioni e sequenze', () => {
  assert.equal(mod.validateVoiceAction({ id: 'personalization.color', part: 'body', color: '#ff0000', label: 'rosso' }).ok, true);
  assert.equal(mod.validateVoiceAction({ id: 'personalization.color', part: 'body', color: 'red', label: 'rosso' }).ok, false);
  assert.equal(mod.validateVoiceAction({ id: 'evil', selector: '#x' }).ok, false);
  assert.equal(mod.validateVoiceAction({ id: 'personalization.proportion', key: 'headScale', value: 2 }).ok, false);
  assert.equal(mod.validateVoiceSequence([{ id: 'motion.play', motion: 'dance' }]).ok, true);
  assert.equal(mod.validateVoiceSequence(Array(4).fill({ id: 'motion.play', motion: 'dance' })).ok, false);
  assert.equal(mod.validateVoiceSequence([{ id: 'camera.activate' }]).requiresTouch, true);
});

check('navigazione sezioni e pannelli', () => {
  assert.deepEqual(actions('Apri Personalizza, sezione Accessori'),
    [{ id: 'navigation.open', target: 'personalizza', section: 'accessori' }]);
  assert.deepEqual(actions('Apri Organizza'), [{ id: 'navigation.open', target: 'organizza' }]);
  assert.deepEqual(actions('Apri Fotocamera'), [{ id: 'navigation.open', target: 'fotocamera' }]);
  assert.deepEqual(actions('Mostra solo Robottino'), [{ id: 'navigation.home' }]);
  assert.deepEqual(actions('Torna indietro'), [{ id: 'navigation.back' }]);
  assert.deepEqual(actions('Chiudi Chat'), [{ id: 'navigation.close', target: 'chat' }]);
});

check('aiuto contestuale senza routine', () => {
  const parsed = mod.parseVoiceControl('Cosa posso dire qui?', { currentTopic: 'accessori' });
  assert.equal(parsed.status, 'actions');
  assert.match(parsed.reply, /fiocco rosa/);
  assert.doesNotMatch(parsed.reply, /routine/i);
  assert.match(mod.parseVoiceControl('Aiuto timer').reply, /Fase 12B/);
});

check('colori nominati tuta maschera occhi bordo pelle', () => {
  const parsed = actions('Maschera blu notte, occhi ciano e cappellino nero');
  assert.equal(parsed.length, 3);
  assert.deepEqual(parsed[0], { id: 'personalization.color', part: 'mask', color: '#07182e', label: 'blu notte' });
  assert.deepEqual(parsed[1], { id: 'personalization.color', part: 'eyes', color: '#22d3ee', label: 'ciano' });
  assert.equal(parsed[2].accessory, 'cap');
  assert.equal(actions('Tuta rosso corallo')[0].color, '#ff6b5e');
  assert.equal(actions('Bordo oro')[0].part, 'border');
  assert.equal(actions('Pelle media')[0].part, 'skin');
  assert.equal(actions('Tuta verde salvia')[0].label, 'verde salvia');
});

check('accessori on off colore solo e tutti', () => {
  assert.deepEqual(actions('Metti occhiali neri')[0],
    { id: 'personalization.accessory', accessory: 'glasses', enabled: true, color: '#111827', label: 'nero' });
  assert.equal(actions('Togli la sciarpa')[0].enabled, false);
  assert.equal(actions('Non voglio gli occhiali')[0].enabled, false);
  assert.equal(actions('Solo occhiali neri')[0].id, 'personalization.accessory-only');
  assert.equal(actions('Togli tutti gli accessori')[0].id, 'personalization.accessories-off');
});

check('maschera occhi iride capelli bocca espressione', () => {
  assert.deepEqual(actions('Maschera Dolce')[0], { id: 'personalization.mask', maskType: 'dolce' });
  assert.deepEqual(actions('Occhi tondi')[0], { id: 'personalization.eye-shape', roundEyes: true });
  assert.equal(actions('Iride verde')[0].id, 'personalization.iris');
  assert.equal(actions('Capelli rosa')[0].id, 'personalization.hair');
  assert.deepEqual(actions('Bocca a gattino')[0], { id: 'personalization.mouth', mouthType: 'gattino' });
  assert.deepEqual(actions('Faccia sorpresa')[0], { id: 'personalization.expression', expression: 'sorpreso' });
});

check('proporzioni percentuali e più meno clamp', () => {
  assert.deepEqual(actions('Testa al 110 per cento')[0],
    { id: 'personalization.proportion', key: 'headScale', value: 1.1 });
  assert.equal(actions('Testa al 200 per cento')[0].value, 1.15);
  assert.deepEqual(actions('Gambe più lunghe')[0],
    { id: 'personalization.proportion', key: 'legLength', delta: 0.05 });
  assert.equal(actions('Piedi più piccoli')[0].delta, -0.05);
});

check('ambienti Studio moderno stanza preset scena fumetto', () => {
  assert.deepEqual(actions('Vai allo Studio moderno')[0],
    { id: 'personalization.background', background: 'studio-moderno' });
  assert.equal(actions('Ambiente spiaggia')[0].background, 'spiaggia-tropicale');
  assert.deepEqual(actions('Stanza di notte rosa')[0],
    { id: 'personalization.room', light: 'notte', variant: 'rosa' });
  assert.equal(actions('Sfondo Notte stellata')[0].preset, 'notte');
  assert.equal(actions('Grandezza in scena media')[0].size, 'media');
  assert.equal(actions('Accendi il fumetto')[0].enabled, true);
  assert.equal(actions('Simbolo cuore')[0].emotion, 'affetto');
});

check('look coordinati', () => {
  for (const look of ['elegante', 'sportivo', 'notturno', 'pastello']) {
    assert.deepEqual(actions(`Look ${look}`)[0], { id: 'personalization.look', look });
    assert.ok(Object.keys(mod.LOOKS[look].patch).length >= 8);
  }
});

check('configurazioni nominate', () => {
  assert.deepEqual(actions('Salva questo look come Sera')[0],
    { id: 'configuration.save', name: 'Sera' });
  assert.deepEqual(actions('Richiama configurazione Sera')[0],
    { id: 'configuration.recall', name: 'Sera' });
  assert.equal(actions('Duplica configurazione Sera')[0].id, 'configuration.duplicate');
  assert.deepEqual(actions('Rinomina configurazione Sera in Notte')[0],
    { id: 'configuration.rename', name: 'Sera', newName: 'Notte' });
  const del = mod.parseVoiceControl('Elimina configurazione Sera');
  assert.equal(del.toneKind, 'confirmation');
});

check('contesto annulla più scuro ancora correzione', () => {
  assert.equal(actions('Annulla', { hasUndo: true })[0].id, 'context.undo');
  assert.equal(mod.parseVoiceControl('Annulla').status, 'clarify');
  assert.deepEqual(actions('Più scuro', { lastColorPart: 'body' })[0],
    { id: 'context.adjust-color', adjustment: 'darker' });
  assert.equal(actions('Ancora', { hasRepeatable: true })[0].id, 'context.again');
  assert.deepEqual(actions('No, intendevo blu', { lastColorPart: 'body' })[0],
    { id: 'personalization.color', part: 'body', color: '#2563eb', label: 'blu' });
  assert.notEqual(mod.adjustColor('#dc2626', 'darker'), '#dc2626');
  assert.notEqual(mod.adjustColor('#dc2626', 'lighter'), '#dc2626');
});

check('sequenze tre azioni e rifiuto parziale', () => {
  const parsed = actions('Metti tuta rossa, occhiali neri e balla');
  assert.equal(parsed.length, 3);
  assert.equal(parsed[2].id, 'motion.play');
  assert.equal(actions('Vai allo Studio moderno e saluta').length, 2);
  const bad = mod.parseVoiceControl('Tuta rossa e fai una cosa strana');
  assert.equal(bad.status, 'clarify');
  assert.match(bad.reply, /non eseguo/i);
  const tooMany = mod.parseVoiceControl('Tuta rossa, occhiali neri, cappellino blu e balla');
  assert.equal(tooMany.status, 'clarify');
});

check('negazioni e ambiguità', () => {
  assert.equal(mod.parseVoiceControl('Non ballare').status, 'negated');
  assert.equal(mod.parseVoiceControl('Non mettere gli occhiali').status, 'negated');
  assert.equal(mod.parseVoiceControl('Metti rosso').status, 'clarify');
  assert.equal(mod.parseVoiceControl('Apri studio').status, 'clarify');
  assert.equal(mod.parseVoiceControl('Apri maschera').status, 'clarify');
  assert.equal(mod.parseVoiceControl('Cambia colore').status, 'clarify');
});

check('refusi ragionevoli e non-comandi', () => {
  assert.equal(actions('Apri personalizazione sezione acessori')[0].section, 'accessori');
  assert.equal(actions('Metti capellino azzuro')[0].accessory, 'cap');
  assert.equal(mod.parseVoiceControl('Timer pasta otto minuti').status, 'none');
  assert.equal(mod.parseVoiceControl('Perché il cielo è azzurro?').status, 'none');
});

check('bordo maschera invisibile e visibile', () => {
  assert.deepEqual(actions('Bordo invisibile')[0],
    { id: 'personalization.border-invisible', enabled: true });
  assert.deepEqual(actions('Nascondi il bordo della maschera')[0],
    { id: 'personalization.border-invisible', enabled: true });
  assert.deepEqual(actions('Togli il bordo')[0],
    { id: 'personalization.border-invisible', enabled: true });
  assert.deepEqual(actions('Mostra il bordo')[0],
    { id: 'personalization.border-invisible', enabled: false });
  assert.deepEqual(actions('Bordo della maschera visibile')[0],
    { id: 'personalization.border-invisible', enabled: false });
  assert.equal(actions('Bordo oro')[0].part, 'border');
  assert.equal(mod.validateVoiceAction({ id: 'personalization.border-invisible', enabled: true }).ok, true);
  assert.equal(mod.validateVoiceAction({ id: 'personalization.border-invisible', enabled: 'sì' }).ok, false);
  const valid = mod.validateChoices({ ...mod.PERSONALIZATION_DEFAULTS, borderInvisible: true });
  assert.ok(valid);
  assert.equal(valid.borderInvisible, true);
});

check('backup accetta Studio moderno', () => {
  const valid = mod.validateChoices({
    ...mod.PERSONALIZATION_DEFAULTS,
    backgroundMode: 'galleria', backgroundGallery: 'studio-moderno',
  });
  assert.ok(valid);
  assert.equal(valid.backgroundGallery, 'studio-moderno');
});

const failed = results.filter((r) => !r.ok);
console.log(`\nVoice control tests: ${results.length - failed.length}/${results.length} PASS`);
if (failed.length) process.exit(1);
