import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
import { mkdtempSync, readFileSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';

const dir = mkdtempSync(join(tmpdir(), 'robottino-stanze-test-'));
const entry = join(dir, 'entry.ts');
const bundle = join(dir, 'bundle.mjs');
writeFileSync(entry, `export * from ${JSON.stringify(join(process.cwd(), 'app/src/assistant/stanze.ts'))};`);
execFileSync('./node_modules/.bin/esbuild', [entry, '--bundle', '--format=esm', `--outfile=${bundle}`], { stdio: 'inherit' });
const mod = await import(bundle);
let passed = 0;
const check = (name, fn) => {
  fn();
  passed += 1;
  console.log('PASS', name);
};

check('nove stanze con oggetti e diciassette azioni', () => {
  assert.deepEqual(mod.STANZE.map((s) => s.id), [
    'cucina', 'gioco', 'bagno', 'camera', 'giardino', 'biblioteca', 'officina', 'spiaggia', 'spazio',
  ]);
  assert.equal(mod.AZIONI_STANZA.length, 17);
  const objectIds = new Set();
  const azioniUsate = new Set();
  for (const stanza of mod.STANZE) {
    assert.ok(stanza.label && stanza.sceneId && stanza.background && stanza.intro);
    assert.ok(stanza.oggetti.length >= 1, stanza.id);
    for (const oggetto of stanza.oggetti) {
      assert.ok(oggetto.label, oggetto.id);
      const azione = mod.azioneStanzaById(oggetto.azioneId);
      assert.ok(azione, `${oggetto.id} -> ${oggetto.azioneId}`);
      assert.ok(azione.frase.length > 10);
      assert.ok(azione.durataMs >= 1500 && azione.durataMs <= 6000);
      assert.equal(objectIds.has(oggetto.id), false, `oggetto doppio ${oggetto.id}`);
      objectIds.add(oggetto.id);
      azioniUsate.add(azione.id);
    }
  }
  assert.equal(azioniUsate.size, 17, 'tutte e diciassette le azioni hanno un oggetto');
});

check('macchina a stati: una azione alla volta', () => {
  const inizio = mod.STATO_INIZIALE;
  assert.equal(inizio.status, 'idle');
  const primo = mod.avviaAzione(inizio, 'mangiare', 'cucina', 1000);
  assert.equal(primo.ok, true);
  assert.equal(primo.stato.status, 'running');
  assert.equal(primo.stato.oggettoId, 'piatto');

  const secondo = mod.avviaAzione(primo.stato, 'bere', 'cucina', 1100);
  assert.equal(secondo.ok, false);
  assert.equal(secondo.motivo, 'occupato');
  assert.match(secondo.messaggio, /Mangiare/);
  assert.equal(secondo.stato, primo.stato, 'lo stato non cambia');

  const sbagliata = mod.avviaAzione(inizio, 'dormire', 'cucina', 1200);
  assert.equal(sbagliata.ok, false);
  assert.equal(sbagliata.motivo, 'non-valida');

  const chiuso = mod.concludiAzione(primo.stato, 'bere');
  assert.equal(chiuso.status, 'running', 'azione diversa: non chiude');
  const fine = mod.concludiAzione(primo.stato, 'mangiare');
  assert.equal(fine.status, 'idle');
  assert.equal(mod.concludiAzione(mod.STATO_INIZIALE).status, 'idle');
  assert.equal(mod.annullaAzione(primo.stato).status, 'idle');
  assert.equal(mod.azioneInCorso(primo.stato).label, 'Mangiare');
  assert.equal(mod.azioneInCorso(inizio), undefined);
  assert.ok(mod.durataTotaleMs('mangiare') > mod.azioneStanzaById('mangiare').durataMs);
  assert.equal(mod.durataTotaleMs('sconosciuta'), 0);
});

check('comando locale in italiano: stanze, azioni, ferma', () => {
  const p = (t, prefisso = false) => mod.parseStanzaCommand(t, prefisso);
  assert.deepEqual(p('Vai in cucina'), { tipo: 'vai', stanzaId: 'cucina' });
  assert.deepEqual(p('vai in bagno!'), { tipo: 'vai', stanzaId: 'bagno' });
  assert.deepEqual(p('Vai in camera da letto'), { tipo: 'vai', stanzaId: 'camera' });
  assert.deepEqual(p('sala giochi'), { tipo: 'vai', stanzaId: 'gioco' });
  assert.deepEqual(p('mangiamo'), { tipo: 'azione', azioneId: 'mangiare' });
  assert.deepEqual(p('prendi il piatto'), { tipo: 'azione', azioneId: 'mangiare' });
  assert.deepEqual(p('bevi un bicchiere'), { tipo: 'azione', azioneId: 'bere' });
  assert.deepEqual(p('giochiamo con la palla'), { tipo: 'azione', azioneId: 'giocare' });
  assert.deepEqual(p('costruisci una torre'), { tipo: 'azione', azioneId: 'costruire' });
  assert.deepEqual(p('laviamoci le mani'), { tipo: 'azione', azioneId: 'lavarsi' });
  assert.deepEqual(p('fai la nanna'), { tipo: 'azione', azioneId: 'dormire' });
  assert.deepEqual(p('ferma tutto'), { tipo: 'annulla' });
  assert.deepEqual(p('mangia e bevi'), { tipo: 'ambiguo', azioni: ['mangiare', 'bere'] });
  assert.equal(p('che bella giornata'), null);
  assert.equal(p(''), null);

  // Comandi globali dalla Chat: solo con prefisso esplicito.
  assert.equal(p('dormi', true), null, 'non ruba il comando di micro-interazione');
  assert.deepEqual(p('stanza, dormi', true), { tipo: 'azione', azioneId: 'dormire' });
  assert.deepEqual(p('robottino, laviamoci le mani', true), { tipo: 'azione', azioneId: 'lavarsi' });
  assert.deepEqual(p('vai in cucina', true), { tipo: 'vai', stanzaId: 'cucina' });
  assert.deepEqual(p('vai in camera da letto', true), { tipo: 'vai', stanzaId: 'camera' });
  assert.deepEqual(p('stanza, ferma', true), { tipo: 'annulla' });
  assert.deepEqual(p('stanza, gioca con la palla', true), { tipo: 'azione', azioneId: 'giocare' });
  assert.equal(p('stanza, che bella giornata', true), null);

  // Nuove stanze e nuove azioni.
  assert.deepEqual(p('vai in giardino'), { tipo: 'vai', stanzaId: 'giardino' });
  assert.deepEqual(p('vai in biblioteca'), { tipo: 'vai', stanzaId: 'biblioteca' });
  assert.deepEqual(p('vai in officina'), { tipo: 'vai', stanzaId: 'officina' });
  assert.deepEqual(p('vai in spiaggia'), { tipo: 'vai', stanzaId: 'spiaggia' });
  assert.deepEqual(p('vai nello spazio'), { tipo: 'vai', stanzaId: 'spazio' });
  assert.deepEqual(p('annaffia i fiori'), { tipo: 'azione', azioneId: 'annaffiare' });
  assert.deepEqual(p('raccogli le mele'), { tipo: 'azione', azioneId: 'raccogliere' });
  assert.deepEqual(p('leggi un libro'), { tipo: 'azione', azioneId: 'leggere' });
  assert.deepEqual(p('ordina lo scaffale'), { tipo: 'azione', azioneId: 'ordinare' });
  assert.deepEqual(p('ripara il piccolo robot'), { tipo: 'azione', azioneId: 'riparare' });
  assert.deepEqual(p('dipingi con il pennello'), { tipo: 'azione', azioneId: 'dipingere' });
  assert.deepEqual(p('fai un castello di sabbia'), { tipo: 'azione', azioneId: 'fare_castello' });
  assert.deepEqual(p('naviga con la barchetta'), { tipo: 'azione', azioneId: 'navigare' });
  assert.deepEqual(p('esplora il pianeta'), { tipo: 'azione', azioneId: 'esplorare' });
  assert.deepEqual(p('saluta gli alieni'), { tipo: 'azione', azioneId: 'salutare_aliene' });
});

check('scena 3D e ponte: oggetti toccabili e azioni ammesse', () => {
  const html = readFileSync(join(process.cwd(), 'app/src/avatar/scheda-animazioni-v4.html'), 'utf8');
  const bridge = readFileSync(join(process.cwd(), 'app/src/avatar/AvatarFrame.tsx'), 'utf8');
  for (const id of ['gioco', 'bagno']) {
    assert.match(html, new RegExp(`baseId === ["']${id}["']`), `stanza 3D ${id}`);
    assert.match(html, new RegExp(`\\b${id}:\\s*\\{ wall:`), `palette ${id}`);
  }
  for (const oggetto of [
    'piatto', 'bicchiere', 'palla', 'blocchi', 'lavandino', 'gabinetto', 'letto',
    'annaffiatoio', 'albero', 'libro', 'scaffale', 'robot-Officina', 'tavolo-pittura',
    'sabbia-castello', 'barchetta', 'pianeta', 'alieno',
  ]) {
    assert.match(html, new RegExp(`studioAddTap\\(["']${oggetto}["']`), `tap 3D ${oggetto}`);
  }
  assert.match(html, /window\.__robottinoStanzaAction\s*=/);
  assert.match(html, /window\.__robottinoAnnullaStanza\s*=/);
  assert.match(html, /window\.__robottinoVaiA\s*=/);
  assert.match(html, /window\.__robottinoCentro\s*=/);
  assert.match(html, /type\s*:\s*['"]stanza-sposta['"]/);
  assert.match(html, /if \(stanzaAzione\) return false;/, 'azione in corso: il tocco non la interrompe');
  assert.match(html, /stanzaStep\(dt\)/);
  // Movimento nella stanza: il tocco sullo sfondo non chiude il pannello
  // (altrimenti la stanza sparirebbe al primo tocco), le coordinate sono
  // sempre dentro i bordi prima del ponte, la telecamera segue Robottino.
  assert.match(html, /classList\.toggle\('studio-scene-on', id !== 'off'\)/);
  assert.match(bridge, /classList\.contains\('studio-scene-on'\)/);
  assert.match(bridge, /interactive \|\| inStanzeScene \? 'activity' : 'outside'/);
  assert.match(html, /Math\.max\(-1\.95, Math\.min\(1\.95, targetX\)\)/);
  assert.match(html, /Math\.max\(-2\.25, Math\.min\(0\.65, targetZ\)\)/);
  assert.match(html, /intersectObject\(rig\.root, true\)/, 'tocco su Robottino ignorato');
  assert.match(html, /wallPlane/, 'tocco su pareti/sfondo in verticale');
  assert.match(html, /var followX = stanzaOffset\.x \*/, 'telecamera segue Robottino');
  assert.match(html, /camera\.position\.x = followX/);
  assert.match(html, /stanzaGiro/, 'Robottino guarda dove cammina');
  assert.match(html, /stanzaFerma\(true\);[\s\S]{0,80}stanzaOffset\.x = 0/, 'cambio stanza riporta al centro');
  assert.match(html, /pose\.rootX \+ stanzaOffset\.x/);
  assert.match(html, /type\s*:\s*['"]stanza-finita['"]/);
  assert.match(bridge, /STANZA_OBJECTS/);
  assert.match(bridge, /STANZA_ACTIONS/);
  assert.match(bridge, /stanza-azione/);
  assert.match(bridge, /stanza-vai-a/);
  assert.match(bridge, /stanza-centro/);
  for (const sceneId of mod.STANZE.map((s) => s.sceneId)) {
    assert.ok(bridge.includes(`'${sceneId}': 1`) || bridge.includes(`${sceneId}: 1`), `ponte scena ${sceneId}`);
  }
  assert.deepEqual(
    mod.STANZE.map((s) => s.sceneId),
    ['cucina-stanze', 'gioco', 'bagno', 'camera-stanze',
      'giardino-stanze', 'biblioteca-stanze', 'officina-stanze', 'spiaggia-stanze', 'spazio-stanze'],
  );
  // La scena usa l'id base (senza "-stanze") per il colore e il letto in
  // Camera deve avere il suo bersaglio toccabile anche nella variante.
  assert.match(html, /var p = palettes\[baseId\];/);
  assert.doesNotMatch(html, /palettes\[id\]/);
  for (const stanza of mod.STANZE) {
    const base = stanza.sceneId.replace(/-stanze$/, '');
    assert.match(html, new RegExp(`\\b${base}:\\s*\\{ wall:`), `palette base ${base}`);
  }
  assert.match(html, /baseId === 'camera'[\s\S]{0,120}studioAddTap\('letto'/);
});

check('scala piccola in Stanze (0.32, proporzionata ai mobili), ripristino a 1.0 fuori e nessuna intersezione', () => {
  const html = readFileSync(join(process.cwd(), 'app/src/avatar/scheda-animazioni-v4.html'), 'utf8');
  const bridge = readFileSync(join(process.cwd(), 'app/src/avatar/AvatarFrame.tsx'), 'utf8');
  // Riconoscimento esplicito delle 9 scene Stanze, incluse 'gioco' e 'bagno'
  // senza suffisso, più passaggio del flag stanzaMode dal ponte.
  assert.match(html, /var STANZA_SCENE_IDS = \{[\s\S]*?'gioco': 1, 'bagno': 1/);
  assert.match(html, /var inStanze = Boolean\(stanzaMode\) && Boolean\(STANZA_SCENE_IDS\[id\]\)/);
  assert.match(html, /var STANZA_SCALA_ROBOT = 0\.32;/);
  assert.match(html, /stanzaScala = inStanze \? STANZA_SCALA_ROBOT : 1;/);
  assert.match(html, /stanzaScala \* \(1 \+ squash \* 0\.45\)/);
  assert.match(html, /STANZA_RAGGIO_ROBOT = 0\.22 \* stanzaScala/);
  assert.match(bridge, /stanzaMode\?: boolean/);
  assert.match(bridge, /renderStudioScene\(command\.value, command\.stanzaMode\)/);
  assert.match(bridge, /stanzaMode: data\.stanzaMode === true/);
  // Ostacoli derivati da STANZA_TAP, usati in tocco libero, andata e ritorno.
  assert.match(html, /STANZA_OSTACOLI = Object\.keys\(STANZA_TAP\)\.map/);
  assert.match(html, /function stanzaLibera\(x, z, ignoraId\)/);
  assert.match(html, /function stanzaRespingi\(x, z, ignoraId\)/);
  assert.match(html, /function stanzaPuntoDavanti\(objectId\)/);
  assert.match(html, /function stanzaPassoLibero\(from, to, ignoraId, frazione\)/);
  assert.match(html, /var dest = stanzaRespingi\(x, z, null\);/);
  assert.match(html, /to:\s*stanzaPuntoDavanti\(objectId\)/);
  assert.equal((html.match(/stanzaPassoLibero\(/g) || []).length >= 4, true, 'cammino libero, andata e ritorno protetti');
});

check('gabinetto in Bagno e frasi contestuali senza prefisso', () => {
  const bagno = mod.STANZE.find((s) => s.id === 'bagno');
  assert.equal(bagno.oggetti.some((o) => o.id === 'gabinetto' && o.azioneId === 'usare_bagno'), true);
  assert.equal(mod.azioneStanzaById('usare_bagno')?.label, 'Fare il bagno');
  const p = (t) => mod.parseStanzaCommand(t, true);
  assert.deepEqual(p('fai il bagno'), { tipo: 'azione', azioneId: 'usare_bagno' });
  assert.deepEqual(p('stanza, fai il bagno'), { tipo: 'azione', azioneId: 'usare_bagno' });
  assert.deepEqual(p('vai nel gabinetto'), { tipo: 'azione', azioneId: 'usare_bagno' });
  assert.deepEqual(p('vai in bagno'), { tipo: 'vai', stanzaId: 'bagno' });
  assert.deepEqual(p('dormi nel letto'), { tipo: 'azione', azioneId: 'dormire' });
  assert.deepEqual(p('mangia in cucina'), { tipo: 'azione', azioneId: 'mangiare' });
  assert.equal(p('dormi'), null, 'dormi da solo resta micro-interazione');
  assert.equal(p('stanza di notte'), null, 'stanza di notte resta personalizzazione');
  const app = readFileSync(join(process.cwd(), 'app/src/App.tsx'), 'utf8');
  assert.match(app, /contestoStanza/);
  assert.match(app, /stanzaPrefissata/);
});

check('Studio e Stanze: la stanza 3D resta nella scheda Animazioni', () => {
  const app = readFileSync(join(process.cwd(), 'app/src/App.tsx'), 'utf8');
  const panel = readFileSync(join(process.cwd(), 'app/src/assistant/StudioPanel.tsx'), 'utf8');
  assert.match(app, /panel === 'studio' && view !== 'animazioni'/);
  assert.match(panel, /\['stanze', 'Stanze'\]/);
  assert.match(panel, /onStanzaAction/);
  assert.match(panel, /onStanzaCenter/);
  assert.match(panel, /fermaAzioneStanza/);
  assert.match(panel, /stanzaCbRef\.current\.onStanzaCancel\(\)/);
  assert.doesNotMatch(panel, /setView\('personalizzazione'\)/, 'il pannello Studio non cambia scheda');
  // I comandi espliciti "stanza, ..." / "robottino, ..." passano prima del
  // registro vocale (che altrimenti legge "stanza" come cambio stanza).
  assert.match(app, /const stanzaPrefissata = [\s\S]{0,200}parseStanzaCommand\(text, true\)/);
  assert.match(app, /if \(!memoryResult && !stanzaPrefissata && !sensitiveReason\(text\)\)/);
  assert.match(app, /stanzaPrefissata \?\? parseStanzaCommand\(text, true\)/);
  assert.match(app, /setStudioSceneEnvironment\(target\.sceneId\)/);
});

check('pannello Studio compatto nella scheda Stanze', () => {
  const panel = readFileSync(join(process.cwd(), 'app/src/assistant/StudioPanel.tsx'), 'utf8');
  const css = readFileSync(join(process.cwd(), 'app/src/styles.css'), 'utf8');
  assert.match(panel, /studio-panel\$\{tab === 'stanze' \? ' studio-panel-stanze' : ''\}/);
  assert.match(panel, /studio-rooms/);
  assert.match(panel, /studio-objects/);
  assert.match(panel, /hint-short/);
  assert.match(panel, /studio-note-help/);
  assert.match(css, /\.studio-panel-stanze \.studio-rooms\{[^}]*overflow-x:auto/);
  assert.match(css, /\.studio-panel-stanze \.studio-tabs\{[^}]*overflow-x:auto/);
  assert.match(css, /\.studio-panel-stanze \.studio-note-help\{display:none\}/);
  assert.match(css, /@media \(max-width:699px\)\{[\s\S]{0,500}\.studio-panel-stanze\{max-height:42dvh/);
  // Il tocco sulla scheda Stanze aggiorna il messaggio con l'intro della stanza.
  assert.match(panel, /const apriScheda = \(id: Tab\) => \{/);
});

check('durate, movimenti ed espressioni coincidono tra TS e scena 3D', () => {
  const html = readFileSync(join(process.cwd(), 'app/src/avatar/scheda-animazioni-v4.html'), 'utf8');
  const mappaHtml = new Map();
  for (const m of html.matchAll(/^\s*([a-z_]+):\s*\{\s*motion:'([a-z_]+)',\s*expression:'([a-z_]+)',\s*duration:([\d.]+)/gm)) {
    mappaHtml.set(m[1], { movimento: m[2], espressione: m[3], durataMs: Math.round(Number(m[4]) * 1000) });
  }
  assert.equal(mappaHtml.size, mod.AZIONI_STANZA.length);
  for (const azione of mod.AZIONI_STANZA) {
    const scena = mappaHtml.get(azione.id);
    assert.ok(scena, `azione ${azione.id} presente nella scena 3D`);
    assert.equal(scena.movimento, azione.movimento, `movimento ${azione.id}`);
    assert.equal(scena.espressione, azione.espressione, `espressione ${azione.id}`);
    assert.equal(scena.durataMs, azione.durataMs, `durata ${azione.id}`);
  }
  assert.equal(mod.azioneStanzaById('giocare')?.durataMs, 1800);
});

check('rete di sicurezza: annulla nella scena e reset in background', () => {
  const panel = readFileSync(join(process.cwd(), 'app/src/assistant/StudioPanel.tsx'), 'utf8');
  // Timer di sicurezza: ferma anche la scena 3D e torna allo stato iniziale.
  assert.match(panel, /stanzaTimerRef\.current = window\.setTimeout\(\(\) => \{[\s\S]{0,400}stanzaCbRef\.current\.onStanzaCancel\(\);[\s\S]{0,400}statoStanzaRef\.current = STATO_INIZIALE;[\s\S]{0,200}concludiAzione\(corrente, azioneId\)/);
  // Uscita dall'app / schermo spento: l'azione in corso si annulla.
  assert.match(panel, /document\.visibilityState === 'visible'\) return;[\s\S]{0,400}annullaAzione\(corrente\)/);
  assert.match(panel, /document\.addEventListener\('visibilitychange', onVisibility\)/);
  // Il timer viene fermato in ogni percorso (fine, annulla, uscita, background).
  assert.ok((panel.match(/fermaTimerStanza\(\)/g) || []).length >= 4);
});

check('ponte Stanze: i comandi rifiutati non restano in coda', () => {
  const bridge = readFileSync(join(process.cwd(), 'app/src/avatar/AvatarFrame.tsx'), 'utf8');
  assert.match(bridge, /if \(window\.__robottinoStanzaAction\(objectId, azioneId\)\) return true;/);
  assert.match(bridge, /reportFailed\('rejected'/);
  assert.doesNotMatch(bridge, /return !!window\.__robottinoStanzaAction/);
  assert.doesNotMatch(bridge, /return !!window\.__robottinoVaiA/);
  assert.doesNotMatch(bridge, /return !!window\.__robottinoCentro/);
  // Le liste ammesse del ponte devono contenere TUTTI gli oggetti e le azioni
  // dichiarati in stanze.ts (altrimenti il comando viene scartato in silenzio).
  const blocco = (nome) => {
    const m = bridge.match(new RegExp(`var ${nome} = \\{([\\s\\S]*?)\\};`));
    assert.ok(m, `${nome} presente nel ponte`);
    const chiavi = new Set();
    for (const k of m[1].matchAll(/(?:'([^']+)'|([a-zA-Z_][\w]*))\s*:\s*1/g)) chiavi.add(k[1] ?? k[2]);
    return chiavi;
  };
  const oggetti = blocco('STANZA_OBJECTS');
  const azioni = blocco('STANZA_ACTIONS');
  for (const stanza of mod.STANZE) {
    for (const oggetto of stanza.oggetti) {
      assert.ok(oggetti.has(oggetto.id), `oggetto ${oggetto.id} ammesso dal ponte`);
      assert.ok(azioni.has(oggetto.azioneId), `azione ${oggetto.azioneId} ammessa dal ponte`);
    }
  }
  assert.equal(oggetti.size, 17);
  assert.equal(azioni.size, 17);
});

console.log(`\n${passed} test Stanze superati.`);
