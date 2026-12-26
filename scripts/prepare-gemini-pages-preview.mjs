#!/usr/bin/env node
/**
 * Prepare the dedicated GitHub Pages PWA preview package.
 *
 * Build first with:
 *   ROBOTTINO_BASE=/robottino-adult/gemini-modulare/ \
 *   ROBOTTINO_CACHE_PREFIX=robottino-gemini-modulare- npm run build
 * Then:
 *   node scripts/prepare-gemini-pages-preview.mjs <output-dir>
 *
 * The output dir receives ONLY the contents destined for the
 * gemini-modulare/ subfolder of the gh-pages branch. Nothing at the
 * gh-pages root is created, replaced or deleted by this script.
 * The manifest is rewritten with explicit id/start_url/scope and icon
 * URLs rooted at the preview base path, so the installed preview is a
 * distinct PWA from the root one.
 */
import { cp, mkdir, readFile, readdir, rm, stat, writeFile } from 'node:fs/promises';
import { createHash } from 'node:crypto';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const BASE = '/robottino-adult/gemini-modulare/';
const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const dist = path.join(root, 'dist');
const out = path.resolve(process.argv[2] || path.join(root, 'gemini-modulare-preview'));

await rm(out, { recursive: true, force: true });
await mkdir(out, { recursive: true });
await cp(dist, out, { recursive: true });

// --- Manifest: explicit identity rooted at the preview subfolder. ---
const manifestPath = path.join(out, 'manifest.webmanifest');
const manifest = JSON.parse(await readFile(manifestPath, 'utf8'));
manifest.id = BASE;
manifest.start_url = BASE;
manifest.scope = BASE;
manifest.icons = manifest.icons.map((icon) => ({
  ...icon,
  src: BASE + icon.src.replace(/^\.?\//, ''),
}));
await writeFile(manifestPath, JSON.stringify(manifest, null, 2) + '\n');

// --- index.html: manifest/icon links explicit, assets already base-rooted. ---
const indexPath = path.join(out, 'index.html');
let index = await readFile(indexPath, 'utf8');
index = index
  .replaceAll('href="./manifest.webmanifest"', `href="${BASE}manifest.webmanifest"`)
  .replaceAll('href="./icons/', `href="${BASE}icons/`);
await writeFile(indexPath, index);

// --- Verification: fail loudly instead of shipping a broken preview. ---
const errors = [];
if (!index.includes(`${BASE}assets/`)) errors.push('index.html: nessun asset con base path anteprima');
if (/src="\/assets\//.test(index) || /href="\/assets\//.test(index)) {
  errors.push('index.html: riferimento asset alla root (colliderebbe con la PWA esistente)');
}
const sw = await readFile(path.join(out, 'sw.js'), 'utf8');
if (!sw.includes("'robottino-gemini-modulare-precache-'")
    && !sw.includes('"robottino-gemini-modulare-precache-"')) {
  errors.push('sw.js: prefisso cache non dedicato (build senza ROBOTTINO_CACHE_PREFIX?)');
}
const precacheMatch = sw.match(/const PRECACHE_URLS = (\[[\s\S]*?\]);/);
const precache = precacheMatch ? JSON.parse(precacheMatch[1]) : [];
if (!precache.length) errors.push('sw.js: PRECACHE_URLS non trovata');
for (const url of precache) {
  if (url === './') continue;
  try { await stat(path.join(out, url)); }
  catch { errors.push(`sw.js: precache mancante nel pacchetto: ${url}`); }
}
for (const icon of manifest.icons) {
  const rel = icon.src.slice(BASE.length);
  try { await stat(path.join(out, rel)); }
  catch { errors.push(`manifest: icona mancante nel pacchetto: ${icon.src}`); }
}
if (manifest.scope !== BASE || manifest.start_url !== BASE || manifest.id !== BASE) {
  errors.push('manifest: id/start_url/scope non allineati al base path');
}
if (errors.length) {
  console.error('Pacchetto NON valido:\n- ' + errors.join('\n- '));
  process.exit(1);
}

// --- Inventory with hashes, for the deploy handoff. ---
async function walk(dir) {
  const files = [];
  for (const entry of await readdir(dir, { withFileTypes: true })) {
    const full = path.join(dir, entry.name);
    if (entry.isDirectory()) files.push(...await walk(full));
    else if (entry.isFile()) files.push(full);
  }
  return files;
}
const files = (await walk(out)).sort();
let total = 0;
const lines = [];
for (const file of files) {
  const content = await readFile(file);
  total += content.length;
  const rel = path.relative(out, file).split(path.sep).join('/');
  lines.push(`${createHash('sha256').update(content).digest('hex')}  ${content.length}  gemini-modulare/${rel}`);
}
console.log(`Pacchetto anteprima OK: ${files.length} file, ${total} byte, precache ${precache.length} URL`);
console.log(lines.join('\n'));
