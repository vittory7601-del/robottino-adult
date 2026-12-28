#!/usr/bin/env node
/*
 * Genera app/src/avatar/motore-stanze.js dal modulo TypeScript
 * app/src/assistant/motorePersonaggio.ts (sorgente unica del motore booleano
 * del personaggio). Il file prodotto è uno script classico (IIFE) che espone
 * globalThis.RobottinoMotoreStanza: viene iniettato nel prototipo da
 * scripts/build-character-prototype.mjs dopo il catalogo delle Stanze.
 *
 * Il modulo TypeScript importa AZIONI_STANZA da ./stanze; nel bundle per la
 * scena quella lista arriva dal catalogo generato (globalThis.
 * __ROBOTTINO_CATALOGO_STANZE__), così la scena non porta una copia delle
 * azioni. Nessun THREE, nessun DOM, nessuna rete, nessun dato personale.
 */
import { build } from 'esbuild';
import { readFile, writeFile } from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
export const motorePath = path.join(root, 'app/src/avatar/motore-stanze.js');
const sorgenteMotore = path.join(root, 'app/src/assistant/motorePersonaggio.ts');

const shimCatalogo = `export const AZIONI_STANZA = (function () {
  var catalogo = typeof globalThis !== 'undefined' && globalThis.__ROBOTTINO_CATALOGO_STANZE__;
  if (!catalogo || !Array.isArray(catalogo.oggetti)) return [];
  var viste = {};
  var lista = [];
  catalogo.oggetti.forEach(function (o) {
    if (!o.azione || viste[o.azione.id]) return;
    viste[o.azione.id] = true;
    lista.push({
      id: o.azione.id, label: o.azione.etichetta, frase: o.azione.frase,
      espressione: o.azione.espressione, movimento: o.azione.posa, durataMs: o.azione.durataMs
    });
  });
  return lista;
})();
`;

const banner = `// Motore booleano del personaggio Robottino 3D (27 dicembre 2026).
// Modulo unico della scena: regole P1-P17, S1-S8, S7b, N1-N4, funzione pura riduci(stato, evento).
// Nessun THREE, nessun DOM, nessuna rete, nessun dato personale. Le azioni arrivano
// dal catalogo unico (globalThis.__ROBOTTINO_CATALOGO_STANZE__).
// Generato da app/src/assistant/motorePersonaggio.ts con scripts/genera-motore-stanze.mjs:
// non modificare a mano. Test: tests/motore-personaggio.test.mjs e tests/motore-stanze.test.mjs.`;

export async function generaMotoreStanza() {
  await build({
    stdin: { contents: `export * from ${JSON.stringify(sorgenteMotore)};`, resolveDir: root, loader: 'ts' },
    bundle: true,
    format: 'iife',
    globalName: 'RobottinoMotoreStanza',
    platform: 'browser',
    target: ['es2018'],
    plugins: [{
      name: 'catalogo-scena',
      setup(b) {
        b.onResolve({ filter: /^\.\/stanze$/ }, () => ({ path: 'stanze-catalogo-scena', namespace: 'shim' }));
        b.onLoad({ filter: /.*/, namespace: 'shim' }, () => ({ contents: shimCatalogo, loader: 'js' }));
      },
    }],
    banner: { js: banner },
    footer: { js: 'if (typeof globalThis !== "undefined") globalThis.RobottinoMotoreStanza = RobottinoMotoreStanza;' },
    outfile: motorePath,
    logLevel: 'silent',
  });
  const js = await readFile(motorePath, 'utf8');
  if (/<\/script/i.test(js)) throw new Error('motore-stanze.js contiene </script');
  return js;
}

if (process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  const js = await generaMotoreStanza();
  console.log(`Motore Stanze generato: ${Buffer.byteLength(js)} byte -> ${path.relative(root, motorePath)}`);
}
