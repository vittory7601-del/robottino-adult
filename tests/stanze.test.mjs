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
  // I 17 bersagli toccabili non sono più scritti a mano nella scena: li monta
  // il catalogo unico (stanzaMontaOggetti) con i dati di tocco di stanze.ts.
  const catalogo = readFileSync(join(process.cwd(), 'app/src/avatar/catalogo-stanze.generato.js'), 'utf8');
  assert.match(html, /globalThis\.__ROBOTTINO_CATALOGO_STANZE__/, 'la scena legge il catalogo iniettato');
  assert.match(html, /studioAddTap\(o\.id, o\.tocco\.x, o\.tocco\.y, o\.tocco\.z, o\.tocco\.w, o\.tocco\.h, o\.tocco\.d\)/);
  assert.match(html, /if \(inStanze\) stanzaMontaOggetti\(\);/);
  for (const oggetto of [
    'piatto', 'bicchiere', 'palla', 'blocchi', 'lavandino', 'gabinetto', 'letto',
    'annaffiatoio', 'albero', 'libro', 'scaffale', 'robot-Officina', 'tavolo-pittura',
    'sabbia-castello', 'barchetta', 'pianeta', 'alieno',
  ]) {
    assert.ok(catalogo.includes(`"id":"${oggetto}"`), `oggetto ${oggetto} nel catalogo`);
    // 5 id sono anche oggetti decorativi delle stanze base condivise
    // (es. lavandino in Bagno): restano lì per gli ambienti normali, mentre
    // in modalità Stanze il bersaglio dell'azione arriva dal catalogo.
    if (!['lavandino', 'albero', 'libro', 'pianeta', 'barchetta'].includes(oggetto)) {
      assert.doesNotMatch(html, new RegExp(`studioAddTap\\(["']${oggetto}["']`), `tap ${oggetto} solo dal catalogo`);
    }
  }
  assert.match(html, /window\.__robottinoStanzaAction\s*=/);
  assert.match(html, /window\.__robottinoAnnullaStanza\s*=/);
  assert.match(html, /window\.__robottinoVaiA\s*=/);
  assert.match(html, /window\.__robottinoCentro\s*=/);
  assert.match(html, /type\s*:\s*['"]stanza-sposta['"]/);
  assert.match(html, /if \(!stanzaProntaScena\(\) \|\| stanzaInAzione\(\)\) return false;/, 'azione in corso: il tocco non la interrompe');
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
  assert.match(html, /stanzaFerma\(true, \{ cambiaStanza: true \}\);\s*stanzaReset\(\);/, 'cambio stanza annulla e riporta al centro');
  assert.match(html, /function stanzaReset\(\)\{[\s\S]{0,220}stanzaOffset\.x = 0; stanzaOffset\.z = 0;/, 'reset al centro');
  assert.match(html, /pose\.rootX \* stanzaScala \+ stanzaOffset\.x/, 'posa orizzontale scalata e somma allo spostamento nella stanza');
  assert.match(html, /STUDIO_FLOOR_Y \+\s*stanzaScala \* \(ROBOT_FOOT_DEPTH \+ legGroundOffset\)/, 'piedi appoggiati al pavimento a qualunque scala');
  assert.match(html, /type\s*:\s*['"]stanza-finita['"]/);
  assert.match(bridge, /import \{ AZIONI_STANZA, STANZE \} from '\.\.\/assistant\/stanze'/);
  assert.match(bridge, /const STANZA_OBJECTS: Record<string, 1> = \{\};/);
  assert.match(bridge, /for \(const stanza of STANZE\)/);
  assert.match(bridge, /var STANZA_OBJECTS = \$\{JSON\.stringify\(STANZA_OBJECTS\)\}/);
  assert.match(bridge, /var STANZA_ACTIONS = \$\{JSON\.stringify\(STANZA_ACTIONS\)\}/);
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
  // La scena usa l'id base (senza "-stanze") per il colore; il letto in
  // Camera ha il suo bersaglio toccabile perché tutti gli oggetti della
  // stanza attiva arrivano dal catalogo (anche nelle varianti "-stanze").
  assert.match(html, /var p = palettes\[baseId\];/);
  assert.doesNotMatch(html, /palettes\[id\]/);
  for (const stanza of mod.STANZE) {
    const base = stanza.sceneId.replace(/-stanze$/, '');
    assert.match(html, new RegExp(`\\b${base}:\\s*\\{ wall:`), `palette base ${base}`);
  }
  const camera = mod.STANZE.find((s) => s.id === 'camera');
  assert.ok(camera.oggetti.some((o) => o.id === 'letto' && o.tocco), 'letto in Camera con dati di tocco');
  assert.match(html, /CATALOGO_STANZE\.oggetti\.forEach\(function\(o\)\{[\s\S]{0,320}studioAddTap\(o\.id/);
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
  // Ostacoli e movimento: un solo punto di verità nel motore booleano
  // (RobottinoMotoreStanza.riduci con calcolaPasso), filtro per stanza attiva.
  assert.match(html, /if \(o\.stanza !== stanza\.id\) return;/);
  assert.match(html, /if \(o\.ostacolo\) \{[\s\S]{0,260}STANZA_OSTACOLI\.push\(/);
  assert.match(html, /var Motore = \(typeof globalThis !== 'undefined' && globalThis\.RobottinoMotoreStanza\) \|\| null;/);
  assert.match(html, /Motore\.riduci\(stanzaStato, evento\)/);
  assert.match(html, /cambiaPosizione: true, passo: candidato, ostacoli: ostacoli/);
  assert.match(html, /toccoPavimento: true, puntoTocco: \{ x: x, z: z \}/);
  assert.match(html, /obiettivoRaggiunto: true/);
  assert.match(html, /destinazioneNonRaggiungibile: true/);
  assert.equal((html.match(/stanzaRiduci\(/g) || []).length >= 8, true, 'tutti i comandi passano dal motore');
  // Raggio degli ostacoli calcolato dal motore: niente 0.26 duplicato nella scena.
  assert.match(html, /Motore\.raggioOstacolo\(stanzaScala\)/);
  assert.doesNotMatch(html, /STANZA_RAGGIO_ROBOT \+ 0\.26\)/);
  // P3: durante un'azione il tocco sulla scena non manda comandi al ponte.
  assert.match(html, /if \(stanzaInAzione\(\)\) return;\s*var rect = el\.getBoundingClientRect\(\);/);
  // P4 background: listener visibilitychange nella scena, cosi' l'annullo
  // parte anche se il ciclo di disegno e' fermo.
  assert.match(html, /document\.addEventListener\('visibilitychange', function\(\)\{[\s\S]{0,400}appVisibile: false, percezioneAttiva: false, ostacoli: stanzaOstacoliMotore\(\)/);
  // P1: la scena 'off' e' fuori scena per il motore.
  assert.match(html, /stanzaInScena = id !== 'off';/);
  assert.match(html, /inScena: stanzaInScena, inStanza: Boolean\(stanzaAttiva\)/);
  // Fuori dalle Stanze (o a fase fermo) il motore non tocca il movimento manuale.
  assert.match(html, /function stanzaStep\(dt\)\{\s*\/\/[^\n]*\n\s*\/\/[^\n]*\n\s*if \(!stanzaProntaScena\(\)\) return;/);
  assert.match(html, /function stanzaApplicaPosa\(\)\{[\s\S]{0,300}if \(!stanzaStato \|\| !stanzaAttiva\) return;/);
  assert.match(html, /if \(esito\) stanzaSincronizza\(esito\);/, 'a fase fermo non si impone la posa idle a ogni frame');
  // P5: il timer del pannello arriva alla scena con tempoScaduto, non come P4.
  assert.match(html, /window\.__robottinoTempoScaduto = function\(\)\{/);
  assert.match(html, /tempoScaduto: true, ostacoli: stanzaOstacoliMotore\(\)/);
  // stanzaFerma manda un solo motivo specifico (non sempre annullaRichiesto).
  assert.match(html, /if \(extra\.cambiaStanza\) annullaEvento\.cambiaStanza = true;\s*else if \(extra\.schedaChiusa\) annullaEvento\.schedaChiusa = true;\s*else if \(extra\.trascinamento\) annullaEvento\.trascinamento = true;\s*else annullaEvento\.annullaRichiesto = true;/);
  assert.equal((html.match(/stanzaPostaAnnullata\(\)/g) || []).length >= 4, true, 'avviso di annullo in tutte le vie');
  // P7/P8 ammessi anche mentre cammina: basta non essere dentro un'azione.
  assert.equal((html.match(/if \(!stanzaProntaScena\(\) \|\| stanzaInAzione\(\)\) return false;/g) || []).length >= 2, true, 'VaiA e Centro consentiti durante il cammino');
  // Nessuna regola o geometria duplicata nella scena.
  for (const nome of ['stanzaLibera', 'stanzaRespingi', 'stanzaPuntoDavanti', 'stanzaPassoLibero']) {
    assert.doesNotMatch(html, new RegExp(`function ${nome}\\(`), `${nome} vive solo nel motore`);
  }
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
  assert.match(css, /@media \(max-width:699px\)\{[\s\S]{0,500}\.studio-panel-stanze\{max-height:46dvh/);
  // Il tocco sulla scheda Stanze aggiorna il messaggio con l'intro della stanza.
  assert.match(panel, /const apriScheda = \(id: Tab\) => \{/);
});

check('durate, movimenti ed espressioni coincidono tra TS e scena 3D', () => {
  const html = readFileSync(join(process.cwd(), 'app/src/avatar/scheda-animazioni-v4.html'), 'utf8');
  // La scena non tiene più una tabella sua: azioni, pose, espressioni e
  // durate arrivano dal catalogo generato da stanze.ts.
  const catalogo = readFileSync(join(process.cwd(), 'app/src/avatar/catalogo-stanze.generato.js'), 'utf8');
  const dati = JSON.parse(catalogo.slice(catalogo.indexOf('= ') + 2).replace(/;\s*$/, ''));
  const mappaHtml = new Map();
  for (const o of dati.oggetti) {
    if (!o.azione) continue;
    assert.equal(mappaHtml.has(o.azione.id), false, `azione doppia ${o.azione.id}`);
    mappaHtml.set(o.azione.id, o.azione);
  }
  assert.equal(mappaHtml.size, mod.AZIONI_STANZA.length);
  for (const azione of mod.AZIONI_STANZA) {
    const scena = mappaHtml.get(azione.id);
    assert.ok(scena, `azione ${azione.id} presente nel catalogo della scena`);
    assert.equal(scena.posa, azione.movimento, `movimento ${azione.id}`);
    assert.equal(scena.espressione, azione.espressione, `espressione ${azione.id}`);
    assert.equal(scena.durataMs, azione.durataMs, `durata ${azione.id}`);
    assert.equal(scena.etichetta, azione.label, `etichetta ${azione.id}`);
    assert.equal(scena.frase, azione.frase, `frase ${azione.id}`);
  }
  assert.match(html, /var def = STANZA_AZIONI\[o\.azione\.id\]/);
  assert.match(html, /motion: o\.azione\.posa, expression: o\.azione\.espressione/);
  assert.equal(mod.azioneStanzaById('giocare')?.durataMs, 1800);
});

check('rete di sicurezza: annulla nella scena e reset in background', () => {
  const panel = readFileSync(join(process.cwd(), 'app/src/assistant/StudioPanel.tsx'), 'utf8');
  // Timer di sicurezza: ferma anche la scena 3D e torna allo stato iniziale.
  // Il timer di sicurezza passa dal motore con P5 (tempo scaduto), non con P4.
  assert.match(panel, /stanzaTimerRef\.current = window\.setTimeout\(\(\) => \{[\s\S]{0,400}stanzaCbRef\.current\.onStanzaTimeout\(\);[\s\S]{0,400}statoStanzaRef\.current = STATO_INIZIALE;[\s\S]{0,200}concludiAzione\(corrente, azioneId\)/);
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
  // Le liste ammesse del ponte sono derivate da stanze.ts (catalogo unico),
  // non più scritte a mano: tutti gli oggetti e le azioni dichiarati passano.
  const catalogo = readFileSync(join(process.cwd(), 'app/src/avatar/catalogo-stanze.generato.js'), 'utf8');
  assert.doesNotMatch(bridge, /var STANZA_OBJECTS = \{\s*piatto:1/, 'nessuna lista letterale nel ponte');
  assert.match(bridge, /for \(const stanza of STANZE\) \{\s*for \(const oggetto of stanza\.oggetti\) \{\s*STANZA_OBJECTS\[oggetto\.id\] = 1;\s*if \(oggetto\.azioneId\) STANZA_OGGETTI_AZIONE\[oggetto\.id\] = oggetto\.azioneId;/);
  assert.match(bridge, /for \(const azione of AZIONI_STANZA\) STANZA_ACTIONS\[azione\.id\] = 1;/);
  assert.match(bridge, /STANZA_OGGETTI_AZIONE\[objectId\] === azioneId/);
  let oggetti = 0;
  const azioni = new Set();
  for (const stanza of mod.STANZE) {
    for (const oggetto of stanza.oggetti) {
      assert.ok(catalogo.includes(`"id":"${oggetto.id}"`), `oggetto ${oggetto.id} nel catalogo`);
      if (oggetto.azioneId) azioni.add(oggetto.azioneId);
      oggetti += 1;
    }
  }
  assert.equal(oggetti, 17);
  assert.equal(azioni.size, 17);
});

check('finestra unica Stanze: scena 3D ed elenco oggetti agganciati', () => {
  const app = readFileSync(join(process.cwd(), 'app/src/App.tsx'), 'utf8');
  const panel = readFileSync(join(process.cwd(), 'app/src/assistant/StudioPanel.tsx'), 'utf8');
  const css = readFileSync(join(process.cwd(), 'app/src/styles.css'), 'utf8');
  // La scheda Stanze avvisa il genitore; l'app apre la finestra unica con cornice.
  assert.match(panel, /onStanzeWindowChange\?: \(open: boolean\) => void;/);
  assert.match(panel, /onStanzeWindowChangeRef\.current\?\.\(tab === 'stanze'\)/);
  assert.match(app, /panel === 'studio' && studioStanzeWindow \? ' stanze-aperte' : ''/);
  assert.match(app, /panel === 'studio' && studioStanzeWindow && \(\s*<div className="stanze-frame"/);
  // La scena viene ritagliata fino alla cima misurata del pannello (bordi combacianti).
  assert.match(panel, /--stanze-clip-bottom/);
  assert.match(panel, /bar\.getBoundingClientRect\(\)\.top/);
  assert.match(css, /\.app\.stanze-aperte \.avatar-stage\{[\s\S]{0,200}height:calc\(100% - var\(--stanze-clip-bottom,45dvh\)\)/);
  assert.match(css, /\.app\.stanze-aperte \.avatar-stage\{[\s\S]{0,600}clip-path:inset\([^;]*round 20px 20px 0 0\)/);
  assert.match(css, /\.app\.stanze-aperte \.stanze-frame\{[\s\S]{0,500}bottom:var\(--stanze-clip-bottom,45dvh\)/);
  assert.match(css, /\.app\.stanze-aperte \.studio-panel-stanze\{[\s\S]{0,200}border-radius:0 0 19px 19px/);
  // L'elenco resta dentro il pannello, la scena resta l'iframe del palcoscenico.
  assert.match(panel, /tab === 'stanze' && \(/);
  assert.match(panel, /className="studio-grid studio-rooms"/);
  assert.match(panel, /className="studio-grid studio-objects"/);
});

check('finestra unica Stanze: la scena riempie lo spazio e vive solo nella scheda Stanze', () => {
  const bridge = readFileSync(join(process.cwd(), 'app/src/avatar/AvatarFrame.tsx'), 'utf8');
  const app = readFileSync(join(process.cwd(), 'app/src/App.tsx'), 'utf8');
  const panel = readFileSync(join(process.cwd(), 'app/src/assistant/StudioPanel.tsx'), 'utf8');
  const css = readFileSync(join(process.cwd(), 'app/src/styles.css'), 'utf8');
  // Niente rialzo ne' rimpicciolimento nella finestra unica: la scena riempie
  // tutta l'area sopra il pannello, senza fasce vuote sotto la stanza.
  assert.match(bridge, /body\.app-stanze-open #app\{bottom:0!important;transform:none!important\}/);
  assert.match(bridge, /body\.app-stanze-open #app canvas\{transform:none!important;transform-origin:50% 50%!important\}/);
  assert.match(bridge, /classList\.toggle\('app-stanze-open', data\.value === 'stanze'\)/);
  assert.match(app, /studioStanzeWindow \? 'stanze' :/);
  // Fuori dalla scheda Stanze la stanza 3D lascia il posto allo sfondo
  // personale: altrimenti Robottino piccolo resterebbe dietro al pannello.
  assert.match(app, /const stanzaSoloInScheda = studioSceneStanzaMode && !studioStanzeWindow;/);
  assert.match(app, /else if \(panel !== 'studio' \|\| stanzaSoloInScheda\)/);
  assert.match(panel, /tab === 'stanze' && id !== 'stanze' && azioneInCorso\(statoStanzaRef\.current\)/);
  // Su schermi bassi e in orizzontale l'avviso ridondante non taglia i comandi.
  assert.match(css, /@media \(max-width:699px\) and \(max-height:760px\), \(orientation:landscape\) and \(max-height:540px\)\{\s*\.studio-panel-stanze \.studio-note-fermo\{display:none\}/);
});

console.log(`\n${passed} test Stanze superati.`);
