import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';

const app = await readFile(new URL('../app/src/App.tsx', import.meta.url), 'utf8');
const panel = await readFile(new URL('../app/src/assistant/AssistantPanel.tsx', import.meta.url), 'utf8');
const camera = await readFile(new URL('../app/src/assistant/CameraPanel.tsx', import.meta.url), 'utf8');
const frame = await readFile(new URL('../app/src/avatar/AvatarFrame.tsx', import.meta.url), 'utf8');
const prototype = await readFile(new URL('../app/src/avatar/prototipo-personaggi-3d.html', import.meta.url), 'utf8');
const sw = await readFile(new URL('../scripts/generate-service-worker.mjs', import.meta.url), 'utf8');

// Avvio prudente e gate adulto con PIN.
assert.match(app, /initialAppMode\(\)/, 'app deve aprirsi in Insieme');
assert.match(app, /ADULT_PIN_STORAGE_KEY/, 'PIN adulto salvato (hash)');
assert.match(app, /crypto\.subtle\.digest/, 'PIN mai in chiaro');
assert.match(app, /adultGateOpen/, 'gate adulto presente');

// Transizione sicura verso Insieme.
assert.match(app, /enterTogetherMode/, 'transizione sicura dedicata');
assert.match(app, /isSensitivePanel/, 'pannelli sensibili bloccati in Insieme');
assert.match(app, /isSensitiveInTogetherMode/, 'comandi locali sensibili rimandati');
assert.match(app, /aiGenerationRef/, 'risposte IA tardive ignorate dopo cambio modalità');

// In Insieme niente memoria/impostazioni nella chat.
assert.match(panel, /sensitiveSettingsAllowed \? \(/, 'sezioni sensibili condizionate');
assert.ok(!panel.includes('<MemoryPanel\n        memories') || panel.includes('sensitiveSettingsAllowed &&'),
  'MemoryPanel non deve essere incondizionato');

// Fotocamera: locale e Gemini separati, niente invio automatico.
assert.match(camera, /Cosa vedi\? \(locale\)/, 'azione locale esplicita');
assert.match(camera, /Descrivi con Gemini/, 'azione Gemini esplicita');
assert.match(camera, /invia.*Google/i, 'avviso invio foto a Google');

// Stanze/movimenti nella scheda realmente caricata.
assert.match(frame, /prototipo-personaggi-3d\.html/, 'scheda animazioni caricata');
assert.match(prototype, /__robottinoSetStudioScene/, 'stanze 3D nella scheda caricata');
for (const motion of ['look_left', 'look_right', 'think', 'come_here', 'pick_object', 'umbrella']) {
  assert.ok(prototype.includes(motion), `movimento ${motion} nella scheda caricata`);
}

// Offline: precache delle schede avatar reali.
assert.match(sw, /prototipo-personaggi-3d/, 'precache scheda animazioni reale');
assert.match(sw, /scheda-personalizzazione/, 'precache scheda personalizzazione');

console.log('App mode / 0.20 priorities: PASS');
