import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
import { mkdtempSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';

const dir = mkdtempSync(join(tmpdir(), 'robottino-prompt-test-'));
const entry = join(dir, 'entry.ts');
const bundle = join(dir, 'bundle.mjs');
writeFileSync(entry, `
export * from ${JSON.stringify(join(process.cwd(), 'app/src/assistant/robottinoPrompt.ts'))};
export * from ${JSON.stringify(join(process.cwd(), 'app/src/assistant/localAi.ts'))};
export * from ${JSON.stringify(join(process.cwd(), 'app/src/assistant/geminiAi.ts'))};
`);
execFileSync('./node_modules/.bin/esbuild', [
  entry, '--bundle', '--format=esm', `--outfile=${bundle}`,
], { stdio: 'inherit' });
const mod = await import(bundle);

const adult = mod.buildRobottinoSystemPrompt('adulti');
const together = mod.buildRobottinoSystemPrompt('insieme');

assert.match(adult, /MODALITÀ ADULTI/);
assert.match(adult, /tono adulto, diretto e rispettoso/);
assert.doesNotMatch(adult, /MODALITÀ INSIEME/);
assert.match(together, /MODALITÀ INSIEME/);
assert.match(together, /bambina può ascoltare o leggere/);
assert.match(together, /Non chiederle mai di mantenere un segreto/);
assert.doesNotMatch(together, /MODALITÀ ADULTI/);
assert.equal(mod.normalizeRobottinoAppMode('adulti'), 'adulti');
assert.equal(mod.normalizeRobottinoAppMode('altro'), 'insieme');

// L'IA locale riceve davvero il prompt della modalità scelta.
for (const [mode, marker] of [['adulti', 'MODALITÀ ADULTI'], ['insieme', 'MODALITÀ INSIEME']]) {
  let sent;
  const reply = await mod.askLocalAi(
    { enabled: true, baseUrl: 'http://127.0.0.1:8080' },
    'Ciao Robottino',
    {
      mode,
      fetchFn: async (_url, init) => {
        sent = JSON.parse(init.body);
        return new Response(JSON.stringify({
          choices: [{ message: { content: 'Ciao!' } }],
        }), { status: 200, headers: { 'content-type': 'application/json' } });
      },
    },
  );
  assert.equal(reply, 'Ciao!');
  assert.equal(sent.messages[0].role, 'system');
  assert.match(sent.messages[0].content, new RegExp(marker));
}

// Gemini online non parte mai in modalità Insieme.
const blocked = await mod.askGeminiText(
  'Ciao',
  { enabled: true, apiKey: 'chiave-di-prova' },
  undefined,
  'insieme',
);
assert.equal(blocked.ok, false);
assert.match(blocked.message, /modalità Insieme/);

console.log('Robottino prompt Adulti/Insieme: PASS');
