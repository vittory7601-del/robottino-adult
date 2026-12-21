import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
import { mkdtempSync, readFileSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';

const dir = mkdtempSync(join(tmpdir(), 'robottino-studio-test-'));
const entry = join(dir, 'entry.ts');
const bundle = join(dir, 'bundle.mjs');
writeFileSync(entry, `
export * from ${JSON.stringify(join(process.cwd(), 'app/src/assistant/studio.ts'))};
export * from ${JSON.stringify(join(process.cwd(), 'app/src/assistant/studio-content.ts'))};
export { parseVoiceControl, validateVoiceAction } from ${JSON.stringify(join(process.cwd(), 'app/src/assistant/action-registry.ts'))};
`);
execFileSync('./node_modules/.bin/esbuild', [
  entry, '--bundle', '--format=esm', `--outfile=${bundle}`,
], { stdio: 'inherit' });
const mod = await import(bundle);
let passed = 0;
const check = (name, fn) => {
  fn();
  passed += 1;
  console.log('PASS', name);
};

check('ambienti interattivi completi e oggetti unici', () => {
  assert.deepEqual(
    mod.STUDIO_ENVIRONMENTS.map((env) => env.id),
    ['biblioteca', 'giardino', 'cucina', 'spiaggia', 'spazio', 'aula', 'officina', 'salotto', 'camera', 'castello'],
  );
  for (const env of mod.STUDIO_ENVIRONMENTS) {
    assert.ok(env.objects.length >= 3, env.id);
    assert.equal(new Set(env.objects.map((o) => o.id)).size, env.objects.length);
    for (const object of env.objects) {
      assert.ok(object.label && object.phrase && object.motion && object.expression);
    }
  }
  const biblioteca = mod.studioEnvironmentById('biblioteca');
  assert.deepEqual(
    biblioteca.objects.map((o) => o.action),
    ['storia', 'quiz', 'luce', 'studio'],
  );
});

check('stanze 3D complete e oggetti toccabili senza icone sovrapposte', () => {
  const html = readFileSync(join(process.cwd(), 'app/src/avatar/scheda-animazioni-v4.html'), 'utf8');
  const bridge = readFileSync(join(process.cwd(), 'app/src/avatar/AvatarFrame.tsx'), 'utf8');
  for (const env of mod.STUDIO_ENVIRONMENTS) {
    assert.match(html, new RegExp(`\\b${env.id}:\\s*\\{ wall:`), `stanza 3D ${env.id}`);
    for (const object of env.objects) {
      assert.match(html, new RegExp(`studioAddTap\\('${object.id}'`), `oggetto 3D ${object.id}`);
    }
  }
  for (const id of ['timer5', 'vaiStudio', 'occhi']) {
    assert.match(html, new RegExp(`studioAddTap\\('${id}'`), `oggetto rapido ${id}`);
  }
  assert.match(html, /studioRaycaster\.intersectObjects\(studioTapTargets/);
  assert.match(html, /type: 'studio-object'/);
  assert.doesNotMatch(bridge, /studio-scene-object/);
  assert.doesNotMatch(bridge, /studioSceneObjects/);
  assert.match(bridge, /STUDIO_SCENE_IDS/);
});

check('contenuti Studio: storie, argomenti, quiz, vocaboli validi', () => {
  assert.ok(mod.storie.length >= 6);
  for (const storia of mod.storie) {
    assert.ok(storia.paragrafi.length >= 4 && storia.finaleAlternativo);
    for (const paragrafo of storia.paragrafi) assert.ok(paragrafo.testo.length > 20);
  }
  assert.ok(mod.argomentiStudio.length >= 6);
  for (const topic of mod.argomentiStudio) {
    assert.equal(topic.puntiChiave.length, 3);
    assert.equal(topic.domandeVerifica.length, 3);
  }
  assert.ok(mod.domandeQuiz.length >= 18);
  for (const quiz of mod.domandeQuiz) {
    assert.equal(new Set(quiz.opzioni).size, 3);
    assert.ok(quiz.indiceRispostaCorretta >= 0 && quiz.indiceRispostaCorretta <= 2);
    assert.ok(quiz.spiegazione);
  }
  assert.ok(mod.vocaboli.length >= 20);
});

check('riassunto locale onesto e lettura a blocchi', () => {
  const text = 'Prima frase importante. Seconda frase. Terza frase. Quarta frase finale.';
  const result = mod.summarizeLocalText(text, 2);
  assert.equal(result.summary, 'Prima frase importante. Seconda frase.');
  assert.equal(result.truncated, true);
  assert.deepEqual(mod.summarizeLocalText('   '), { summary: '', sentences: 0, truncated: false });
  const chunks = mod.readingChunks('Parola '.repeat(200).trim(), 120);
  assert.ok(chunks.length > 1 && chunks.every((chunk) => chunk.length <= 120));
});

check('correzione quiz gentile', () => {
  assert.match(mod.quizFeedback(true, 'Roma', 'È la capitale.').message, /^Bravo, giusto!/);
  assert.match(mod.quizFeedback(false, 'Roma', 'È la capitale.').message, /Quasi/);
});

check('comando vocale Studio senza rubare Studio moderno', () => {
  const open = mod.parseVoiceControl('apri studio storie');
  assert.equal(open.status, 'actions');
  assert.deepEqual(open.actions, [{ id: 'navigation.open', target: 'studio' }]);
  assert.equal(mod.validateVoiceAction({ id: 'navigation.open', target: 'studio' }).ok, true);
  const moderno = mod.parseVoiceControl('vai allo studio moderno');
  assert.notDeepEqual(moderno.actions, [{ id: 'navigation.open', target: 'studio' }]);
});

console.log(`Studio: ${passed}/${passed} PASS`);
