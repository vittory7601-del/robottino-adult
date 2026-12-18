import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
import { mkdtempSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';

const dir = mkdtempSync(join(tmpdir(), 'robottino-local-ai-test-'));
const entry = join(dir, 'entry.ts');
const bundle = join(dir, 'bundle.mjs');
writeFileSync(entry, `
export * from ${JSON.stringify(join(process.cwd(), 'app/src/assistant/localAi.ts'))};
export * from ${JSON.stringify(join(process.cwd(), 'app/src/assistant/action-registry.ts'))};
`);
execFileSync('./node_modules/.bin/esbuild', [
  entry, '--bundle', '--format=esm', `--outfile=${bundle}`,
], { stdio: 'inherit' });
const mod = await import(bundle);
const results = [];
const check = async (name, fn) => {
  try {
    await fn();
    results.push({ name, ok: true });
    console.log('PASS', name);
  } catch (error) {
    results.push({ name, ok: false, error: String(error) });
    console.log('FAIL', name, error);
  }
};

await check('health success: solo GET loopback /health, nessun dato', async () => {
  const calls = [];
  const result = await mod.checkLocalAiConnection(
    { enabled: false, baseUrl: 'http://127.0.0.1:8080' },
    {
      fetchFn: async (url, init) => {
        calls.push({ url, method: init.method, body: init.body ?? null });
        return new Response(JSON.stringify({ status: 'ok' }), {
          status: 200, headers: { 'content-type': 'application/json' },
        });
      },
    },
  );
  assert.equal(result.healthStatus, 'ok');
  assert.deepEqual(calls, [{ url: 'http://127.0.0.1:8080/health', method: 'GET', body: null }]);
});

await check('health failure: errore onesto non raggiungibile/caricamento', async () => {
  await assert.rejects(
    mod.checkLocalAiConnection(
      { enabled: true, baseUrl: 'http://localhost:8080' },
      { fetchFn: async () => { throw new TypeError('Failed to fetch'); } },
    ),
    /Non riesco a raggiungere/,
  );
  await assert.rejects(
    mod.checkLocalAiConnection(
      { enabled: true, baseUrl: 'http://127.0.0.1:8080' },
      { fetchFn: async () => new Response('{}', { status: 503 }) },
    ),
    /caricando/,
  );
});

await check('endpoint remoto rifiutato prima della rete', async () => {
  let called = false;
  await assert.rejects(
    mod.checkLocalAiConnection(
      { enabled: true, baseUrl: 'https://example.com' },
      { fetchFn: async () => { called = true; return new Response('{}'); } },
    ),
    /solo http:\/\/127\.0\.0\.1/,
  );
  assert.equal(called, false);
});

await check('comando vocale connetti IA locale validato e negazione', async () => {
  assert.deepEqual(mod.parseVoiceControl('Connetti IA locale').actions,
    [{ id: 'local-ai.connect' }]);
  assert.deepEqual(mod.parseVoiceControl('Collega l’IA locale').actions,
    [{ id: 'local-ai.connect' }]);
  assert.equal(mod.validateVoiceAction({ id: 'local-ai.connect' }).ok, true);
  assert.equal(mod.ACTION_BY_ID.get('local-ai.connect').risk, 'safe');
  assert.equal(mod.parseVoiceControl('Non connettere IA locale').status, 'negated');
});

const failed = results.filter((item) => !item.ok);
console.log(`IA locale connect: ${results.length - failed.length}/${results.length} PASS`);
if (failed.length) process.exit(1);
