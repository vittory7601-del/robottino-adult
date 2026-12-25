import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';

const read = (path) => readFile(new URL(path, import.meta.url), 'utf8');
const [packageJson, sourceHtml, publicHtml, sourceModule, publicModule, three, avatarFrame, app] = await Promise.all([
  read('../package.json'),
  read('../app/src/avatar/nuovo-personaggio.html'),
  read('../app/public/nuovo-personaggio.html'),
  read('../app/src/avatar/RobottinoCharacterPrototype.js'),
  read('../app/public/RobottinoCharacterPrototype.js'),
  read('../app/public/three-r147.min.js'),
  read('../app/src/avatar/AvatarFrame.tsx'),
  read('../app/src/App.tsx'),
]);

assert.equal(sourceHtml, publicHtml, 'La demo sorgente e quella pubblica devono essere identiche');
assert.equal(sourceModule, publicModule, 'Il modulo sorgente e quello pubblico devono essere identici');
assert.match(sourceHtml, /<script src="\.\/three-r147\.min\.js"><\/script>/, 'Three.js deve essere caricato dal bundle locale');
assert.match(sourceHtml, /from '\.\/RobottinoCharacterPrototype\.js'/, 'Il modulo del robot deve usare un percorso relativo');
assert.doesNotMatch(sourceHtml, /https?:\/\//, 'La demo non deve dipendere da CDN esterne');
assert.match(three.slice(0, 1000), /globalThis/, 'Il bundle Three.js deve esporre il namespace globale');
assert.match(sourceModule, /export function createRobottinoCharacter\(THREE/, 'Il prototipo deve esportare la factory');
for (const motion of ['idle','wave','walking','dance','jump','yes','no','bow','sitting','bravo','hug']) {
  assert.ok(sourceHtml.includes('data-motion="' + motion + '"'), 'Manca il comando movimento: ' + motion);
}
for (const expression of ['felice','calmo','sorpreso','triste','ascolta','parla']) {
  assert.ok(sourceHtml.includes('data-expression="' + expression + '"'), 'Manca l’espressione: ' + expression);
}
assert.match(avatarFrame, /nuovo-personaggio\.html\?raw/, 'AvatarFrame deve caricare la demo come HTML raw');
assert.match(app, /Nuovo personaggio \(prova\)/, 'L’app deve esporre il comando per aprire il prototipo');

const scripts = packageJson.scripts.test.split('&&').map((part) => part.trim());
assert.ok(scripts.includes('node tests/prototype-integrity.test.mjs'), 'Il test integrità prototipo deve essere incluso in npm test');
console.log('OK: integrità del prototipo 3D, copie pubbliche, asset locali, comandi e collegamento app verificati.');
