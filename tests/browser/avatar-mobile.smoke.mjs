import assert from 'node:assert/strict';
import { spawn } from 'node:child_process';
import { mkdir } from 'node:fs/promises';
import { chromium } from 'playwright';

const baseURL = 'http://127.0.0.1:4179';
const server = spawn(process.execPath, ['node_modules/vite/bin/vite.js', '--host', '127.0.0.1', '--port', '4179', '--strictPort'], {
  stdio: 'ignore',
  env: { ...process.env, CI: '1' }
});

let browser;
try {
  let ready = false;
  for (let attempt = 0; attempt < 60; attempt += 1) {
    if (server.exitCode !== null) throw new Error('Il server Vite si è chiuso prima di avviarsi.');
    try {
      const response = await fetch(baseURL);
      if (response.ok) { ready = true; break; }
    } catch { /* Vite non è ancora pronto. */ }
    await new Promise((resolve) => setTimeout(resolve, 500));
  }
  assert.equal(ready, true, 'Vite deve avviarsi entro 30 secondi.');

  browser = await chromium.launch({
    headless: true,
    args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-webgl', '--ignore-gpu-blocklist']
  });
  const page = await browser.newPage({
    viewport: { width: 390, height: 844 },
    deviceScaleFactor: 2,
    isMobile: true,
    hasTouch: true
  });
  const pageErrors = [];
  page.on('pageerror', (error) => pageErrors.push(error.message));

  const response = await page.goto(baseURL, { waitUntil: 'domcontentloaded' });
  assert.equal(response?.ok(), true, 'La pagina iniziale deve rispondere correttamente.');
  assert.equal(await page.title(), 'Robottino Adult', 'Il titolo dell’app deve essere presente.');

  const avatar = page.frameLocator('iframe[title="Robottino — animazioni"]');
  const canvas = avatar.locator('canvas');
  await canvas.waitFor({ state: 'visible', timeout: 30000 });
  await avatar.locator('body').waitFor();
  await page.waitForFunction(() => {
    const frame = document.querySelector('iframe[title="Robottino — animazioni"]');
    return frame?.contentWindow?.__robottinoCharacters &&
      frame.contentDocument?.body?.dataset.character === 'robottino';
  }, null, { timeout: 30000 });

  const initialCanvas = await canvas.evaluate((element) => ({
    width: element.width,
    height: element.height,
    cssWidth: element.clientWidth,
    cssHeight: element.clientHeight,
    transformedWidth: element.getBoundingClientRect().width,
    webgl: Boolean(element.getContext('webgl') || element.getContext('webgl2'))
  }));
  console.log('Canvas mobile diagnostics:', JSON.stringify({ ...initialCanvas, devicePixelRatio: await canvas.evaluate(() => window.devicePixelRatio), innerWidth: await canvas.evaluate(() => window.innerWidth) }));
  await mkdir('test-results', { recursive: true });
  await page.screenshot({ path: 'test-results/avatar-mobile-initial.png', fullPage: true });
  assert.equal(initialCanvas.webgl, true, 'Il canvas deve avere un contesto WebGL attivo.');
  assert.ok(initialCanvas.width > 0 && initialCanvas.height > 0, 'Il canvas deve avere dimensioni reali.');
  assert.ok(initialCanvas.width <= initialCanvas.cssWidth * 1.12,
    'Su telefono il pixel ratio del canvas deve restare entro il limite mobile previsto.');

  await page.getByRole('button', { name: 'Personaggi', exact: true }).click();
  const catButton = page.getByRole('button', { name: /Gattino/ });
  await catButton.waitFor({ state: 'visible' });
  const characters = [
    ['Gattino', 'gattino'], ['Orsetto', 'orsetto'], ['Coniglietto', 'coniglietto'],
    ['Principessa', 'principessa'], ['Unicorno', 'unicorno'], ['Dinosauro', 'dinosauro'],
    ['Leoncino', 'leoncino'], ['Cagnolino', 'cagnolino'], ['Pulcino', 'pulcino'],
    ['Gattino', 'gattino']
  ];
  for (const [label, id] of characters) {
    await page.getByRole('button', { name: new RegExp(label) }).click();
    await page.waitForFunction((expected) => {
      const frame = document.querySelector('iframe[title="Robottino — animazioni"]');
      return frame?.contentDocument?.body?.dataset.character === expected;
    }, id, { timeout: 15000 });
    assert.equal(
      await page.getByRole('button', { name: new RegExp(label) }).getAttribute('aria-pressed'),
      'true',
      `${label} deve risultare selezionato nell’interfaccia.`
    );
  }
  await page.waitForFunction(() => {
    const status = document.querySelector('.character-status');
    return status?.textContent?.includes('Gattino attivo');
  }, null, { timeout: 15000 });

  await mkdir('test-results', { recursive: true });
  await page.screenshot({ path: 'test-results/avatar-android-390x844.png', fullPage: true });
  assert.deepEqual(pageErrors, [], 'L’app non deve generare eccezioni JavaScript non gestite.');

  console.log('PASS avvio app mobile e titolo');
  console.log('PASS caricamento iframe, canvas WebGL e Robottino iniziale');
  console.log(`PASS limite pixel ratio mobile: canvas ${initialCanvas.width}×${initialCanvas.height} su ${initialCanvas.cssWidth}×${initialCanvas.cssHeight} CSS px`);
  console.log('PASS apertura pannello Personaggi e cambio reale Robottino → Gattino');
  console.log('PASS nessuna eccezione JavaScript non gestita');
  console.log('Screenshot: test-results/avatar-android-390x844.png');
} finally {
  if (browser) await browser.close();
  server.kill('SIGTERM');
}
