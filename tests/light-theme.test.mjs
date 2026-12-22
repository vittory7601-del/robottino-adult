import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

const read = (path) => readFileSync(new URL(`../${path}`, import.meta.url), 'utf8');
const styles = read('app/src/styles.css');
const avatar = read('app/src/avatar/AvatarFrame.tsx');
const index = read('index.html');
const manifest = JSON.parse(read('app/public/manifest.webmanifest'));
const offline = read('app/public/offline.html');
const pkg = JSON.parse(read('package.json'));

assert.equal(pkg.version, '0.20.0');
assert.match(styles, /color-scheme:\s*light/);
assert.match(styles, /--glass:rgba\(255,255,255,\.94\)/);
assert.match(styles, /\.bottom-bar\{[^}]*background:rgba\(255,255,255,\.92\)/s);
assert.match(styles, /\.chat-bubble\.robot\{background:#fff/);
assert.match(avatar, /stile chiaro anche nelle schede avatar/);
assert.match(avatar, /section\.panel\{background:rgba\(255,255,255,\.94\)!important/);
assert.match(index, /theme-color" content="#eaf3fc"/);
assert.equal(manifest.theme_color, '#eaf3fc');
assert.equal(manifest.background_color, '#eaf3fc');
assert.match(offline, /linear-gradient\(160deg, #dceeff, #f7fbff\)/);
console.log('Light theme: 10/10 PASS');
