#!/usr/bin/env node
/*
 * Genera il catalogo della scena 3D dalle schede in app/src/assistant/stanze.ts
 * (sorgente unica). Il file prodotto, app/src/avatar/catalogo-stanze.generato.js,
 * viene iniettato nel prototipo da scripts/build-character-prototype.mjs come
 * globalThis.__ROBOTTINO_CATALOGO_STANZE__: la scena legge solo quello.
 * Nessun dato personale, nessuna rete: solo un passaggio di compilazione.
 */
import { build } from 'esbuild';
import { mkdtemp, rm, writeFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import path from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
export const outPath = path.join(root, 'app/src/avatar/catalogo-stanze.generato.js');
export const CATALOGO_MARCATORE = '/* Generato da scripts/genera-catalogo-stanze.mjs: non modificare a mano. */';

/** Costruisce il catalogo serializzabile dalle esportazioni di stanze.ts. */
export function costruisciCatalogo(mod) {
  const azioni = new Map(mod.AZIONI_STANZA.map((azione) => [azione.id, azione]));
  const stanze = mod.STANZE.map((stanza) => ({
    id: stanza.id,
    label: stanza.label,
    sceneId: stanza.sceneId,
    parole: [...(mod.PAROLE_STANZA[stanza.id] || [])],
    oggetti: stanza.oggetti.map((oggetto) => oggetto.id),
  }));
  const oggetti = [];
  for (const stanza of mod.STANZE) {
    for (const oggetto of stanza.oggetti) {
      const azione = oggetto.azioneId ? azioni.get(oggetto.azioneId) : undefined;
      const tocco = oggetto.tocco;
      const punto = oggetto.punto || { x: tocco.x, z: tocco.z };
      oggetti.push({
        id: oggetto.id,
        stanza: stanza.id,
        nome: oggetto.label,
        azione: azione ? {
          id: azione.id,
          etichetta: azione.label,
          frase: azione.frase,
          posa: azione.movimento,
          espressione: azione.espressione,
          durataMs: azione.durataMs,
          parole: [
            ...(mod.PAROLE_AZIONE[azione.id] || []),
            ...(mod.PAROLE_STANZA[stanza.id] || []),
          ],
        } : null,
        tocco: { x: tocco.x, y: tocco.y, z: tocco.z, w: tocco.w, h: tocco.h, d: tocco.d },
        punto: { x: punto.x, z: punto.z },
        disegno: oggetto.disegno === 'box' ? 'box' : 'disegno',
        colore: oggetto.colore || '#9ca3af',
        ostacolo: oggetto.ostacolo !== false,
        sguardo: oggetto.sguardo !== false,
      });
    }
  }
  return { sorgente: 'app/src/assistant/stanze.ts', stanze, oggetti };
}

export async function generaCatalogoStanze() {
  const tmp = await mkdtemp(path.join(tmpdir(), 'robottino-catalogo-'));
  const bundle = path.join(tmp, 'stanze.mjs');
  try {
    await build({
      entryPoints: [path.join(root, 'app/src/assistant/stanze.ts')],
      bundle: true,
      format: 'esm',
      platform: 'node',
      outfile: bundle,
      logLevel: 'silent',
    });
    const mod = await import(`${pathToFileURL(bundle).href}?t=${Date.now()}`);
    const catalogo = costruisciCatalogo(mod);
    const js = `${CATALOGO_MARCATORE}\nglobalThis.__ROBOTTINO_CATALOGO_STANZE__ = ${JSON.stringify(catalogo)};\n`;
    await writeFile(outPath, js);
    return { js, catalogo };
  } finally {
    await rm(tmp, { recursive: true, force: true });
  }
}

if (process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  const { catalogo } = await generaCatalogoStanze();
  console.log(`Catalogo Stanze generato: ${catalogo.stanze.length} stanze, ${catalogo.oggetti.length} oggetti -> ${path.relative(root, outPath)}`);
}
