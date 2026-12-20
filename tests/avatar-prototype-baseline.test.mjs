import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';

const html = await readFile(new URL('../app/src/avatar/prototipo-personaggi-3d.html', import.meta.url), 'utf8');
const systemSource = await readFile(new URL('../app/src/avatar/character-system.js', import.meta.url), 'utf8');

const checks = [
  ['il prototipo è un documento HTML autonomo', /<!doctype html>/i.test(html)],
  ['il motore Three.js è incorporato nel prototipo', /THREE\.WebGLRenderer/.test(html) && /Copyright 2010-2022 Three\.js Authors/.test(html)],
  ['il prototipo costruisce il manager personaggi', /RobottinoCharacterSystem\.createCharacterManager\(/.test(html)],
  ['il cambio personaggio passa dal manager', /function setPrototypeCharacter\(id\)[\s\S]*?characterManager\.setCharacter\(id\)/.test(html)],
  ['il prototipo espone una superficie diagnostica', /window\.__robottinoCharacters\s*=/.test(html)],
  ['il prototipo seleziona Robottino all’avvio', /setPrototypeCharacter\('robottino'\)/.test(html)],
  ['il rendering 3D usa un ciclo di animazione', /requestAnimationFrame\(animate\)/.test(html)],
  ['il sistema personaggi resta un modulo separato', /global\.RobottinoCharacterSystem\s*=\s*api/.test(systemSource)],
  ['il sistema gestisce slot e rimozione delle geometrie', /function clearSlots\(\)/.test(systemSource) && /geometry\.dispose\(\)/.test(systemSource)],
];

let passed = 0;
for (const [name, ok] of checks) {
  assert.equal(ok, true, name);
  passed += 1;
  console.log(`PASS ${name}`);
}
console.log(`\\n${passed}/${checks.length} controlli statici del prototipo superati.`);
