// Test del motore booleano del personaggio Robottino (27 dicembre 2026).
// Regole e criteri: docs/PARAMETRI-MOTORE-BOOLEANO.md.
// Solo logica pura: nessun browser, nessun Three.js, nessuna rete.
import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
import { mkdtempSync, readFileSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';

const dir = mkdtempSync(join(tmpdir(), 'robottino-motore-test-'));
const entry = join(dir, 'entry.ts');
const bundle = join(dir, 'bundle.mjs');
writeFileSync(
  entry,
  `export * from ${JSON.stringify(join(process.cwd(), 'app/src/assistant/motorePersonaggio.ts'))};\n` +
    `export { AZIONI_STANZA, STANZE, azioneStanzaById } from ${JSON.stringify(join(process.cwd(), 'app/src/assistant/stanze.ts'))};\n`
);
execFileSync('./node_modules/.bin/esbuild', [entry, '--bundle', '--format=esm', `--outfile=${bundle}`], { stdio: 'inherit' });
const mod = await import(bundle);
// Catalogo rigenerato qui dalle schede: serve a verificare che quello su
// disco (e iniettato nella scena) non sia rimasto indietro.
const { generaCatalogoStanze } = await import('../scripts/genera-catalogo-stanze.mjs');
const { js: catalogoFresco } = await generaCatalogoStanze();

let passed = 0;
const check = (name, fn) => {
  fn();
  passed += 1;
  console.log('PASS', name);
};

const PG = { x: 0, z: -0.9 };
const ostacoloPalla = [{ id: 'palla', x: -1.05, z: -0.72, r: mod.raggioOstacolo() }];
const base = () => mod.STATO_INIZIALE;

/** Avvia un'azione valida e restituisce l'esito. */
function avvia(azioneId = 'giocare', oggettoId = 'palla', extra = {}) {
  return mod.riduci(base(), {
    toccoOggetto: true,
    oggettoAmmesso: true,
    azioneId,
    oggettoId,
    oggettoPosizione: PG,
    ...extra,
  });
}

/** Porta un'azione fino al gesto (P6 → P9). */
function alGesto(azioneId, oggettoId) {
  const a = avvia(azioneId, oggettoId);
  const b = mod.riduci(a.stato, { obiettivoRaggiunto: true, oggettoPosizione: PG });
  assert.equal(b.uscite.regola, 'P9');
  return b;
}

check('motore: stato iniziale, interruttori e parametri numerici del documento', () => {
  const s = base();
  assert.equal(s.fase, 'fermo');
  assert.equal(s.posa, 'idle');
  assert.equal(s.espressione, 'felice');
  assert.deepEqual(s.posizione, { x: 0, z: 0 });
  assert.equal(s.destinazione, null);
  assert.deepEqual(mod.INTERRUTTORI_DEFAULT, {
    collisioni: true, unaSolaAzione: true, toccoNonInterrompe: true, toccoLibero: true,
    tornaAlCentro: true, annullaSuBackground: true, guardaDoveVa: true, seguiCamera: true,
    esprimeEmozioni: true, scalaRidotta: true, parla: true, salvaRicordi: false,
  });
  assert.equal(mod.SCALA_STANZE, 0.32);
  assert.equal(mod.scalaPersonaggio(), 0.32);
  assert.equal(mod.scalaPersonaggio({ ...mod.INTERRUTTORI_DEFAULT, scalaRidotta: false }), 1);
  assert.ok(Math.abs(mod.raggioOstacolo() - (0.22 * 0.32 + 0.26)) < 1e-12);
  assert.ok(Math.abs(mod.raggioOstacolo() - 0.3304) < 1e-12);
  assert.deepEqual(mod.LIMITI_PAVIMENTO, { minX: -1.95, maxX: 1.95, minZ: -2.25, maxZ: 0.65 });
  assert.equal(mod.DURATA_ANDATA_MS, 900);
  assert.equal(mod.DURATA_RITORNO_MS, 900);
  assert.equal(mod.SOGLIA_TRASCINAMENTO_PX, 8);
  // Il motore non modifica mai lo stato ricevuto.
  const prima = JSON.stringify(base());
  mod.riduci(base(), { richiestaCentro: true });
  assert.equal(JSON.stringify(base()), prima);
});

check('P1 FERMO_SICURO: fuori scena è nascosto, nessuna posa', () => {
  const esito = mod.riduci(base(), { inScena: false, toccoOggetto: true, oggettoAmmesso: true, azioneId: 'giocare' });
  assert.equal(esito.uscite.regola, 'P1');
  assert.equal(esito.uscite.nascosto, true);
  assert.equal(esito.uscite.posa, 'idle');
  assert.equal(esito.uscite.fase, 'fermo');
  assert.equal(esito.stato.contesto.inScena, false);
});

check('P2 IGNORA_ROBOT: toccarsi addosso non è un comando', () => {
  const esito = mod.riduci(base(), { toccoRobot: true, toccoOggetto: true, oggettoAmmesso: true, azioneId: 'giocare' });
  assert.equal(esito.uscite.regola, 'P2');
  assert.equal(esito.uscite.ignorato, true);
  assert.equal(esito.uscite.fase, 'fermo');
  assert.equal(esito.stato.azioneId, null);
});

check('P3 IGNORA_SECONDO_TOCCO: tocco oggetto, pavimento o comando durante azione rifiutati, stato invariato', () => {
  const azione = avvia().stato;
  assert.equal(azione.fase, 'andata');
  for (const ev of [
    { toccoOggetto: true, oggettoAmmesso: true, azioneId: 'bere', oggettoId: 'bicchiere' },
    { toccoPavimento: true, puntoTocco: { x: 0.8, z: -0.2 } },
    { comandoValido: true, azioneId: 'dormire', oggettoId: 'letto', oggettoAmmesso: true },
  ]) {
    const esito = mod.riduci(azione, ev);
    assert.equal(esito.uscite.regola, 'P3', JSON.stringify(ev));
    assert.equal(esito.uscite.ignorato, true);
    assert.deepEqual(esito.uscite.avvisi, ['azione-in-corso']);
    // Lo stato di fatto non cambia: solo la regola applicata (ultimaRegola).
    assert.deepEqual({ ...esito.stato, ultimaRegola: azione.ultimaRegola }, azione, 'nessun cambiamento di stato');
  }
  // Anche durante il gesto e il ritorno il tocco viene ignorato.
  const gesto = alGesto('giocare', 'palla').stato;
  assert.equal(mod.riduci(gesto, { toccoOggetto: true, oggettoAmmesso: true, azioneId: 'bere' }).uscite.regola, 'P3');
});

check('P4 ANNULLA: cambio stanza, scheda chiusa, Ferma azione, background e trascinamento oltre 8 px', () => {
  const casi = [
    [{ cambiaStanza: true }, 'cambia-stanza'],
    [{ schedaChiusa: true }, 'scheda-chiusa'],
    [{ annullaRichiesto: true }, 'annulla-richiesto'],
    [{ appVisibile: false }, 'background'],
    [{ trascinamento: true }, 'trascinamento'],
    [{ spostamentoPx: 9 }, 'trascinamento'],
  ];
  for (const [evento, motivo] of casi) {
    // Partiamo da un'azione già avanzata, con posizione diversa dal centro.
    const azione = alGesto('giocare', 'palla').stato;
    assert.ok(Math.hypot(azione.posizione.x, azione.posizione.z) > 0.2);
    const esito = mod.riduci(azione, evento);
    assert.equal(esito.uscite.regola, 'P4', JSON.stringify(evento));
    assert.equal(esito.uscite.annulla, true);
    assert.equal(esito.uscite.motivoAnnullo, motivo);
    assert.equal(esito.uscite.posa, 'idle');
    assert.equal(esito.uscite.espressione, 'felice');
    assert.deepEqual(esito.uscite.posizione, { x: 0, z: 0 });
    assert.equal(esito.uscite.fase, 'fermo');
    assert.equal(esito.uscite.azioneId, null);
    assert.equal(esito.uscite.oggettoId, null);
    assert.equal(esito.uscite.destinazione, null);
    assert.equal(esito.uscite.oggettiAttivi, true);
    assert.ok(esito.uscite.avvisi.includes('azione-annullata'));
    assert.deepEqual(esito.stato.posizione, { x: 0, z: 0 });
  }
  // Sotto la soglia di 8 px non c'è trascinamento.
  const azione = avvia().stato;
  const quasi = mod.riduci(azione, { spostamentoPx: 8 });
  assert.notEqual(quasi.uscite.regola, 'P4');
  assert.equal(quasi.uscite.annulla, false);
  // Tocco durante azione e annullo insieme: vince P4.
  const insieme = mod.riduci(azione, { toccoOggetto: true, oggettoAmmesso: true, cambiaStanza: true });
  assert.equal(insieme.uscite.regola, 'P4');
  // Con annullaSuBackground spento il background non annulla.
  const spento = mod.riduci(azione, { appVisibile: false, interruttori: { annullaSuBackground: false } });
  assert.notEqual(spento.uscite.regola, 'P4');
  // Il ritorno in primo piano NON annulla: conta solo l'ingresso in background.
  const nascosto = mod.riduci(base(), { appVisibile: false }).stato;
  const azioneInBackground = mod.riduci(nascosto, {
    toccoOggetto: true, oggettoAmmesso: true, azioneId: 'giocare', oggettoId: 'palla', oggettoPosizione: PG,
  });
  assert.equal(azioneInBackground.uscite.regola, 'P6');
  const ritorno = mod.riduci(azioneInBackground.stato, { appVisibile: true });
  assert.notEqual(ritorno.uscite.regola, 'P4');
  assert.equal(ritorno.uscite.annulla, false);
  assert.equal(ritorno.uscite.fase, 'andata');
  // Soglia di trascinamento: 8 px non basta, 9 sì (in entrambi i versi).
  assert.equal(mod.oltreSogliaTrascinamento(8), false);
  assert.equal(mod.oltreSogliaTrascinamento(-8), false);
  assert.equal(mod.oltreSogliaTrascinamento(8.2), true);
  assert.equal(mod.oltreSogliaTrascinamento(-12), true);
  const quasiNegativo = mod.riduci(azione, { spostamentoPx: -8 });
  assert.notEqual(quasiNegativo.uscite.regola, 'P4');
  const trascinato = mod.riduci(azione, { spostamentoPx: -12 });
  assert.equal(trascinato.uscite.regola, 'P4');
  assert.equal(trascinato.uscite.motivoAnnullo, 'trascinamento');
});

check('P5 FINE_SICUREZZA: allo scadere del timer l\'azione si annulla e il pannello viene avvisato', () => {
  const azione = alGesto('leggere', 'libro').stato;
  const esito = mod.riduci(azione, { tempoScaduto: true });
  assert.equal(esito.uscite.regola, 'P5');
  assert.equal(esito.uscite.annulla, true);
  assert.equal(esito.uscite.motivoAnnullo, 'tempo-scaduto');
  assert.equal(esito.uscite.posa, 'idle');
  assert.deepEqual(esito.uscite.posizione, { x: 0, z: 0 });
  assert.ok(esito.uscite.avvisi.includes('tempo-scaduto'));
  assert.ok(esito.uscite.avvisi.includes('azione-annullata'));

  // P5 viene prima di P3: se il timer scade nella stessa chiamata di un
  // secondo tocco o comando, l'azione si annulla lo stesso (progetto §5.1).
  const misto = mod.riduci(azione, {
    tempoScaduto: true, toccoOggetto: true, toccoPavimento: true, comandoValido: true,
  });
  assert.equal(misto.uscite.regola, 'P5', 'timer e tocco insieme: vince P5');
  assert.equal(misto.uscite.annulla, true);
  assert.equal(misto.uscite.motivoAnnullo, 'tempo-scaduto');
  assert.ok(misto.uscite.avvisi.includes('azione-annullata'));
  assert.equal(misto.stato.fase, 'fermo');
  assert.equal(misto.stato.azioneId, null);
  assert.deepEqual(misto.uscite.posizione, { x: 0, z: 0 });
  // Anche durante l'andata (P6 in corso) il timer vince sul secondo tocco.
  const inAndata = avvia().stato;
  assert.equal(inAndata.fase, 'andata');
  const mistoAndata = mod.riduci(inAndata, { tempoScaduto: true, toccoOggetto: true });
  assert.equal(mistoAndata.uscite.regola, 'P5');
  assert.equal(mistoAndata.stato.fase, 'fermo');
  // Se c'è anche un annullo esplicito, resta P4 prima di P5.
  const esplicito = mod.riduci(azione, { tempoScaduto: true, annullaRichiesto: true });
  assert.equal(esplicito.uscite.regola, 'P4');
  assert.equal(esplicito.uscite.motivoAnnullo, 'annulla-richiesto');
});

check('P6-P13: per tutte le 9 stanze e i 17 oggetti andata, gesto, ritorno e fine senza due azioni insieme', () => {
  const posaAttesa = {
    deveSedersi: ['mangiare', 'dormire', 'usare_bagno', 'leggere'],
    devePrendere: ['costruire', 'annaffiare', 'raccogliere', 'ordinare', 'riparare', 'fare_castello'],
    deveBallare: ['lavarsi', 'navigare'],
    deveSaltare: ['giocare'],
    deveSalutare: ['esplorare', 'salutare_aliene'],
    deveEssereBravo: ['bere', 'dipingere'],
  };
  const espressioneAttesa = {
    deveEssereFelice: ['mangiare', 'bere', 'giocare', 'lavarsi', 'annaffiare', 'ordinare', 'dipingere', 'fare_castello', 'navigare', 'salutare_aliene'],
    deveStareCalmo: ['dormire', 'usare_bagno'],
    deveEssereSorpreso: ['costruire', 'raccogliere', 'riparare', 'esplorare'],
    deveAscoltare: ['leggere'],
  };
  const posaDa = (id) => Object.entries(posaAttesa).find(([, ids]) => ids.includes(id))?.[0];
  const espressioneDa = (id) => Object.entries(espressioneAttesa).find(([, ids]) => ids.includes(id))?.[0];
  assert.equal(Object.values(posaAttesa).flat().length, 17);
  assert.equal(Object.values(espressioneAttesa).flat().length, 17);
  assert.equal(new Set(Object.values(posaAttesa).flat()).size, 17);
  assert.equal(new Set(Object.values(espressioneAttesa).flat()).size, 17);

  let oggettiVisti = 0;
  for (const stanza of mod.STANZE) {
    for (const oggetto of stanza.oggetti) {
      oggettiVisti += 1;
      const azione = mod.AZIONI_STANZA.find((a) => a.id === oggetto.azioneId);
      assert.ok(azione, `azione ${oggetto.azioneId} esiste`);
      const posaParam = posaDa(azione.id);
      const espParam = espressioneDa(azione.id);
      assert.ok(posaParam && espParam, `parametri di posa/espressione per ${azione.id}`);
      const p = mod.parametriPosa(azione.id);
      assert.equal(p[posaParam], true);
      assert.equal(Object.values(p).filter(Boolean).length, 1);
      const e = mod.parametriEspressione(azione.id);
      assert.equal(e[espParam], true);
      assert.equal(Object.values(e).filter(Boolean).length, 1);

      // P6 INIZIA_AZIONE: parte verso il punto davanti all'oggetto.
      const avvio = mod.riduci(base(), {
        toccoOggetto: true, oggettoAmmesso: true, azioneId: azione.id, oggettoId: oggetto.id, oggettoPosizione: PG,
      });
      assert.equal(avvio.uscite.regola, 'P6', azione.id);
      assert.equal(avvio.uscite.fase, 'andata');
      assert.equal(avvio.uscite.posa, 'walking');
      assert.equal(avvio.uscite.azioneId, azione.id);
      assert.equal(avvio.uscite.oggettoId, oggetto.id);
      assert.equal(avvio.uscite.oggettiAttivi, false);
      assert.ok(avvio.uscite.destinazione);
      assert.ok(avvio.uscite.destinazione.z > PG.z, 'punto davanti all\'oggetto');
      assert.equal(avvio.uscite.cameraSegue, true);

      // Nessuna seconda azione mentre è in corso (P3).
      const secondo = mod.riduci(avvio.stato, {
        comandoValido: true, oggettoAmmesso: true, azioneId: 'bere', oggettoId: 'bicchiere',
      });
      assert.equal(secondo.uscite.regola, 'P3');
      assert.deepEqual({ ...secondo.stato, ultimaRegola: avvio.stato.ultimaRegola }, avvio.stato);

      // P9 ARRIVO: posa ed espressione della tabella.
      const arrivo = mod.riduci(avvio.stato, { obiettivoRaggiunto: true });
      assert.equal(arrivo.uscite.regola, 'P9');
      assert.equal(arrivo.uscite.fase, 'gesto');
      assert.equal(arrivo.uscite.posa, azione.movimento);
      assert.equal(arrivo.uscite.espressione, azione.espressione);
      assert.equal(arrivo.uscite.oggettiAttivi, false);
      assert.deepEqual(arrivo.stato.posizione, avvio.uscite.destinazione);

      // P10 GESTO_IN_CORSO: tiene posa ed espressione.
      const gesto = mod.riduci(arrivo.stato, { gestoInCorso: true });
      assert.equal(gesto.uscite.regola, 'P10');
      assert.equal(gesto.uscite.posa, azione.movimento);
      assert.equal(gesto.uscite.espressione, azione.espressione);

      // P11 FINE_GESTO: ritorno al centro camminando.
      const ritorno = mod.riduci(arrivo.stato, { gestoFinito: true });
      assert.equal(ritorno.uscite.regola, 'P11');
      assert.equal(ritorno.uscite.fase, 'ritorno');
      assert.equal(ritorno.uscite.posa, 'walking');
      assert.deepEqual(ritorno.uscite.destinazione, { x: 0, z: 0 });

      // P12 RIENTRO: azione finita, idle, avviso al pannello.
      const fine = mod.riduci(ritorno.stato, { ritornoFinito: true, dentroLimiti: true });
      assert.equal(fine.uscite.regola, 'P12');
      assert.equal(fine.uscite.fase, 'fermo');
      assert.equal(fine.uscite.posa, 'idle');
      assert.equal(fine.uscite.espressione, 'felice');
      assert.equal(fine.uscite.azioneId, null);
      assert.equal(fine.uscite.oggettoId, null);
      assert.equal(fine.uscite.oggettiAttivi, true);
      assert.ok(fine.uscite.avvisi.includes('azione-conclusa'));
      assert.deepEqual(fine.uscite.posizione, { x: 0, z: 0 });
    }
  }
  assert.equal(oggettiVisti, 17);
  assert.equal(mod.STANZE.length, 9);
});

check('P6-P8 e P13: comando Centro, tocco pavimento e fine cammino', () => {
  // P8 TORNA_AL_CENTRO da una posizione spostata.
  const via = mod.riduci(base(), { toccoPavimento: true, puntoTocco: { x: 0.6, z: -0.3 } });
  assert.equal(via.uscite.regola, 'P7');
  assert.equal(via.uscite.fase, 'cammino');
  assert.equal(via.uscite.posa, 'walking');
  assert.deepEqual(via.uscite.destinazione, { x: 0.6, z: -0.3 });
  const passo1 = mod.riduci(via.stato, { cambiaPosizione: true, passo: { x: 0.6, z: -0.3 } });
  assert.equal(passo1.uscite.regola, 'P14');
  assert.deepEqual(passo1.uscite.posizione, { x: 0.6, z: -0.3 });
  const centro = mod.riduci(passo1.stato, { richiestaCentro: true });
  assert.equal(centro.uscite.regola, 'P8');
  assert.equal(centro.uscite.fase, 'cammino');
  assert.deepEqual(centro.uscite.destinazione, { x: 0, z: 0 });
  // P13 FINE_CAMMINO: posa idle.
  const fine = mod.riduci(centro.stato, { camminoFinito: true });
  assert.equal(fine.uscite.regola, 'P13');
  assert.equal(fine.uscite.posa, 'idle');
  assert.equal(fine.uscite.fase, 'fermo');
  // P16 SGUARDO: mentre cammina guarda la destinazione.
  const sguardo = mod.riduci(via.stato, {});
  assert.equal(sguardo.uscite.regola, 'P16');
  assert.deepEqual(sguardo.uscite.sguardo, { x: 0.6, z: -0.3 });
  assert.equal(sguardo.uscite.guardaVerso, 'destinazione');
  assert.equal(sguardo.uscite.girato, true);
  assert.equal(sguardo.uscite.cameraSegue, true);
  // ToccoLibero spento: il pavimento non avvia nulla.
  const spento = mod.riduci(base(), { toccoPavimento: true, puntoTocco: { x: 0.3, z: -0.3 }, interruttori: { toccoLibero: false } });
  assert.equal(spento.uscite.ignorato, true);
  assert.equal(spento.uscite.fase, 'fermo');
  // Punto non valido: nessun movimento.
  const rotto = mod.riduci(base(), { toccoPavimento: true, puntoTocco: { x: Number.NaN, z: 0 } });
  assert.equal(rotto.uscite.ignorato, true);
  assert.deepEqual(rotto.uscite.posizione, { x: 0, z: 0 });
});

check('P14-P16: passo libero, respinto al bordo dell\'ostacolo, limiti e mai dentro un cerchio', () => {
  // P14 PASSO_LIBERO dentro i limiti.
  const libero = mod.riduci(base(), { cambiaPosizione: true, passo: { x: 0.5, z: -0.2 }, ostacoli: ostacoloPalla });
  assert.equal(libero.uscite.regola, 'P14');
  assert.deepEqual(libero.uscite.posizione, { x: 0.5, z: -0.2 });

  // Fuori dai limiti: la posizione viene riportata sul pavimento.
  const oltre = mod.riduci(base(), { cambiaPosizione: true, passo: { x: 9, z: -9 } });
  assert.equal(oltre.uscite.regola, 'P14');
  assert.equal(oltre.uscite.posizione.x, 1.95);
  assert.equal(oltre.uscite.posizione.z, -2.25);

  // P15 PASSO_RESPIINTO: con viaLibera falso ci si ferma al bordo, mai dentro il cerchio.
  const respinto = mod.riduci(base(), {
    cambiaPosizione: true, passo: { x: -1.05, z: -0.72 }, viaLibera: false, ostacoli: ostacoloPalla,
  });
  assert.equal(respinto.uscite.regola, 'P15');
  assert.equal(respinto.uscite.ignorato, true);
  assert.ok(respinto.uscite.avvisi.includes('via-ostruita'));
  assert.equal(mod.puntoDentroOstacolo(respinto.uscite.posizione, ostacoloPalla[0]), false);
  assert.equal(mod.posizioneDentroLimiti(respinto.uscite.posizione), true);

  // Ostacolo lungo la linea ma spazio laterale: deviazione (S6 durante il cammino).
  const inCammino = { ...base(), posizione: { x: 0, z: -0.4 }, fase: 'cammino', posa: 'walking', destinazione: { x: -0.9, z: -0.62 } };
  const devia = mod.riduci(inCammino, {
    cambiaPosizione: true, passo: { x: -0.9, z: -0.62 }, ostacoli: ostacoloPalla,
  });
  assert.equal(devia.uscite.regola, 'S6', 'S6 è la stessa deviazione di P15, non una seconda regola');
  assert.notEqual(devia.uscite.deviazione, 'nessuna');
  // Stesso calcolo unico: il risultato coincide con calcolaPasso.
  const passoAtteso = mod.calcolaPasso(inCammino.posizione, { x: -0.9, z: -0.62 }, ostacoloPalla, null, undefined);
  assert.deepEqual(devia.uscite.posizione, passoAtteso.posizione);
  assert.equal(passoAtteso.libero, true);
  assert.equal(mod.puntoDentroOstacolo(devia.uscite.posizione, ostacoloPalla[0]), false);
  assert.equal(mod.posizioneDentroLimiti(devia.uscite.posizione), true);

  // Nessuna posizione, su una griglia di passi, finisce dentro un ostacolo o fuori dai limiti.
  const ostacoli = [
    { id: 'palla', x: -1.05, z: -0.72, r: mod.raggioOstacolo() },
    { id: 'blocchi', x: 1.05, z: -0.72, r: mod.raggioOstacolo() },
    { id: 'piatto', x: 0, z: -0.78, r: mod.raggioOstacolo() },
  ];
  for (let x = -2.2; x <= 2.2; x += 0.4) {
    for (let z = -2.5; z <= 0.9; z += 0.4) {
      for (const viaLibera of [true, false]) {
        const esito = mod.riduci(base(), {
          cambiaPosizione: true, passo: { x, z }, ostacoli, viaLibera,
        });
        assert.equal(mod.posizioneDentroLimiti(esito.uscite.posizione), true, `limiti ${x},${z}`);
        for (const o of ostacoli) {
          assert.equal(mod.puntoDentroOstacolo(esito.uscite.posizione, o), false, `ostacolo ${o.id} per ${x},${z}`);
        }
      }
    }
  }
});

check('S1 PERCEZIONE_SPENTA: nessuno sguardo automatico', () => {
  const spenta = mod.riduci(
    { ...base(), contesto: { ...base().contesto, percezioneAttiva: false } },
    { oggettoInVista: true, oggettoVicino: true, oggettoDietro: true, oggettoPosizione: { x: 0.4, z: -0.5 } }
  );
  assert.equal(spenta.uscite.regola, 'S1');
  assert.equal(spenta.uscite.sguardo, null);
  assert.equal(spenta.uscite.guardaVerso, 'nessuno');
  assert.equal(spenta.uscite.girato, false);
  assert.equal(spenta.uscite.posa, 'idle');
});

check('S2-S5: guarda chi lo tocca, oggetto in vista, vicino e dietro', () => {
  const oggetto = { x: 0.5, z: -0.6 };
  // S2: tocco oggetto → si volta verso l'oggetto prima di incamminarsi.
  const s2 = avvia('giocare', 'palla', { oggettoPosizione: oggetto });
  assert.equal(s2.uscite.regola, 'P6');
  assert.deepEqual(s2.uscite.sguardo, oggetto);
  assert.equal(s2.uscite.guardaVerso, 'oggetto');
  assert.equal(s2.uscite.girato, true);
  // S3: oggetto in vista mentre è fermo.
  const s3 = mod.riduci(base(), { oggettoInVista: true, oggettoPosizione: oggetto });
  assert.equal(s3.uscite.regola, 'S3');
  assert.deepEqual(s3.uscite.sguardo, oggetto);
  assert.equal(s3.uscite.guardaVerso, 'oggetto');
  assert.equal(s3.uscite.posa, 'idle');
  assert.equal(s3.uscite.fase, 'fermo');
  // S4: oggetto vicino mentre si sposta.
  const cammino = mod.riduci(base(), { toccoPavimento: true, puntoTocco: { x: 0.6, z: -0.3 } }).stato;
  const s4 = mod.riduci(cammino, { cambiaPosizione: true, passo: { x: 0.3, z: -0.15 }, oggettoVicino: true, oggettoPosizione: oggetto });
  assert.equal(s4.uscite.regola, 'P14');
  assert.deepEqual(s4.uscite.sguardo, oggetto);
  assert.equal(s4.uscite.guardaVerso, 'oggetto');
  const s4fermo = mod.riduci(base(), { oggettoVicino: true, oggettoPosizione: oggetto });
  assert.equal(s4fermo.uscite.regola, 'S4');
  assert.deepEqual(s4fermo.uscite.sguardo, oggetto);
  // S5: oggetto dietro (non davanti) → si gira verso chi lo chiama.
  const s5 = mod.riduci(base(), { oggettoDietro: true, oggettoDavanti: false, oggettoPosizione: oggetto });
  assert.equal(s5.uscite.regola, 'S5');
  assert.equal(s5.uscite.girato, true);
  assert.equal(s5.uscite.guardaVerso, 'dietro');
  // Se è anche davanti, S5 non si applica.
  const davanti = mod.riduci(base(), { oggettoDietro: true, oggettoDavanti: true, oggettoPosizione: oggetto });
  assert.notEqual(davanti.uscite.regola, 'S5');
});

check('S7-S8 e S7b: senza spazio non parte, oggetto sconosciuto/senza azione ignorato, meta non raggiungibile senza cicli', () => {
  // S7 SENZA_SPAZIO: nessun giro contro un mobile.
  const s7 = avvia('giocare', 'palla', { spazioLibero: false });
  assert.equal(s7.uscite.regola, 'S7');
  assert.equal(s7.uscite.ignorato, true);
  assert.deepEqual(s7.uscite.avvisi, ['spazio-insufficiente']);
  assert.equal(s7.uscite.fase, 'fermo');

  // S8 NON_AMMESSO: oggetto sconosciuto o senza azione → nessuna azione, nessun messaggio.
  for (const ev of [{ oggettoSconosciuto: true }, { oggettoSenzaAzione: true }]) {
    const s8 = mod.riduci(base(), { toccoOggetto: true, oggettoAmmesso: true, azioneId: 'giocare', oggettoPosizione: PG, ...ev });
    assert.equal(s8.uscite.regola, 'S8');
    assert.equal(s8.uscite.ignorato, true);
    assert.deepEqual(s8.uscite.avvisi, [], 'nessun messaggio al pannello');
    assert.equal(s8.uscite.fase, 'fermo');
    assert.equal(s8.uscite.azioneId, null);
  }
  // Geometria senza scheda: tocco ignorato, nessuno sguardo.
  const sconosciuto = mod.riduci(base(), { toccoOggetto: true, oggettoSconosciuto: true, oggettoPosizione: PG });
  assert.equal(sconosciuto.uscite.sguardo, null);
  assert.equal(sconosciuto.uscite.girato, false);
  // Scheda senza azione: si può guardare, ma non parte nulla e nessun messaggio.
  const senzaAzione = mod.riduci(base(), { toccoOggetto: true, oggettoSenzaAzione: true, oggettoPosizione: PG });
  assert.deepEqual(senzaAzione.uscite.sguardo, PG);
  assert.equal(senzaAzione.uscite.guardaVerso, 'oggetto');
  assert.equal(senzaAzione.uscite.girato, true);
  assert.equal(senzaAzione.uscite.ignorato, true);
  assert.deepEqual(senzaAzione.uscite.avvisi, []);
  // Azione non prevista per l'oggetto: avviso, nessuna azione.
  const nonAmmesso = avvia('giocare', 'palla', { oggettoAmmesso: false });
  assert.equal(nonAmmesso.uscite.ignorato, true);
  assert.deepEqual(nonAmmesso.uscite.avvisi, ['oggetto-non-ammesso']);
  assert.equal(nonAmmesso.uscite.fase, 'fermo');
  // Senza oggettoAmmesso (parametro mancante = FALSO) l'azione non parte.
  const mancante = mod.riduci(base(), { toccoOggetto: true, azioneId: 'giocare', oggettoId: 'palla', oggettoPosizione: PG });
  assert.equal(mancante.uscite.ignorato, true);
  assert.equal(mancante.uscite.fase, 'fermo');

  // S7b META_NON_RAGGIUNGIBILE: si ferma nel punto libero più vicino e torna idle.
  const cammino = mod.riduci(base(), { toccoPavimento: true, puntoTocco: { x: -1.05, z: -0.72 }, ostacoli: ostacoloPalla }).stato;
  const s7b = mod.riduci(cammino, { destinazioneNonRaggiungibile: true, ostacoli: ostacoloPalla });
  assert.equal(s7b.uscite.regola, 'S7b');
  assert.equal(s7b.uscite.fase, 'fermo');
  assert.equal(s7b.uscite.posa, 'idle');
  assert.equal(s7b.uscite.destinazione, null);
  assert.equal(mod.puntoDentroOstacolo(s7b.uscite.posizione, ostacoloPalla[0]), false);
  assert.equal(mod.posizioneDentroLimiti(s7b.uscite.posizione), true);
  assert.ok(s7b.uscite.avvisi.includes('destinazione-non-raggiungibile'));
});

check('interruttori: esprimeEmozioni, tornaAlCentro, guardaDoveVa e seguiCamera', () => {
  const senzaEmozioni = alGesto('dormire', 'letto');
  assert.equal(senzaEmozioni.uscite.espressione, 'calmo');
  const avvioSpento = avvia('dormire', 'letto', { interruttori: { esprimeEmozioni: false } });
  const arrivoSpento = mod.riduci(
    { ...avvioSpento.stato, interruttori: { ...avvioSpento.stato.interruttori, esprimeEmozioni: false } },
    { obiettivoRaggiunto: true }
  );
  assert.equal(arrivoSpento.uscite.posa, 'sitting');
  assert.equal(arrivoSpento.uscite.espressione, 'felice', 'senza emozioni l\'espressione resta quella di prima');

  // tornaAlCentro spento: l'azione finisce sul posto.
  const gesto = alGesto('giocare', 'palla');
  const senzaRitorno = mod.riduci(
    { ...gesto.stato, interruttori: { ...gesto.stato.interruttori, tornaAlCentro: false } },
    { gestoFinito: true }
  );
  assert.equal(senzaRitorno.uscite.fase, 'fermo');
  assert.equal(senzaRitorno.uscite.posa, 'idle');
  assert.ok(senzaRitorno.uscite.avvisi.includes('azione-conclusa'));
  assert.deepEqual(senzaRitorno.uscite.posizione, gesto.uscite.posizione);

  // guardaDoveVa e seguiCamera spenti.
  const cammino = mod.riduci(base(), {
    toccoPavimento: true, puntoTocco: { x: 0.6, z: -0.3 },
    interruttori: { guardaDoveVa: false, seguiCamera: false },
  });
  assert.equal(cammino.uscite.sguardo, null);
  assert.equal(cammino.uscite.cameraSegue, false);
});

check('modulo puro: nessun browser, nessuna rete, nessun dato personale', () => {
  const src = readFileSync(join(process.cwd(), 'app/src/assistant/motorePersonaggio.ts'), 'utf8');
  for (const vietato of ['fetch(', 'XMLHttpRequest', 'localStorage', 'sessionStorage', 'document.', 'window.', 'navigator.', 'from \'three', 'from "three']) {
    assert.equal(src.includes(vietato), false, `niente ${vietato} nel motore`);
  }
  for (const fn of ['riduci', 'parametriPosa', 'parametriEspressione', 'azioneStanzaValida', 'posizioneDentroLimiti', 'posizioneLibera', 'respingiOstacoli', 'puntoDavantiOggetto', 'calcolaPasso', 'scalaPersonaggio', 'raggioOstacolo']) {
    assert.equal(typeof mod[fn], 'function', `esporta ${fn}`);
  }
  // Deterministico: stessi ingressi → stesse uscite.
  const a = mod.riduci(base(), { toccoOggetto: true, oggettoAmmesso: true, azioneId: 'giocare', oggettoId: 'palla', oggettoPosizione: PG });
  const b = mod.riduci(base(), { toccoOggetto: true, oggettoAmmesso: true, azioneId: 'giocare', oggettoId: 'palla', oggettoPosizione: PG });
  assert.deepEqual(a, b);
});


check('parametri numerici esatti: raggi 0,0704 e 0,3304, punto davanti a 0,3704', () => {
  assert.ok(Math.abs(mod.RAGGIO_ROBOT_STANZE - 0.0704) < 1e-12);
  assert.ok(Math.abs(mod.raggioOstacolo(0.32) - 0.3304) < 1e-12);
  assert.ok(Math.abs(mod.raggioOstacolo(1) - 0.48) < 1e-12);
  assert.equal(mod.PUNTO_DAVANTI_MARGINE, 0.04);
  const oggetto = { x: 0.42, z: -0.78 };
  const davanti = mod.puntoDavantiOggetto(oggetto);
  assert.ok(Math.abs(davanti.x - oggetto.x) < 1e-9);
  assert.ok(Math.abs(davanti.z - (oggetto.z + 0.3304 + 0.04)) < 1e-9);
  // Con l'ostacolo dell'oggetto (ignorato) il punto resta a 0,3704 dal centro dell'oggetto.
  const conOstacolo = mod.puntoDavantiOggetto(oggetto, [{ id: 'bicchiere', ...oggetto, r: 0.3304 }], 'bicchiere');
  assert.ok(Math.abs(Math.hypot(conOstacolo.x - oggetto.x, conOstacolo.z - oggetto.z) - 0.3704) < 1e-9);
  // Un ostacolo vicino diverso sposta il punto quel tanto che basta a non entrarci.
  const altro = [{ id: 'altro', x: 0.42, z: -0.5, r: 0.3304 }];
  const spostato = mod.puntoDavantiOggetto(oggetto, altro);
  assert.equal(mod.puntoDentroOstacolo(spostato, altro[0]), false);
  assert.equal(mod.posizioneDentroLimiti(spostato), true);
});

check('percezione 2D (approssimazione da posizione e sguardo): in vista, vicino, davanti, dietro', () => {
  const qui = { x: 0, z: 0 };
  // Convenzione: 0° = sguardo verso z positivo; un oggetto a z negativo è a 180°.
  // Sguardo a 180° (verso z negativo): l'oggetto a z -0,5 è davanti e vicino.
  const davanti = mod.percezione2D(qui, 180, { x: 0, z: -0.5 });
  assert.equal(davanti.davanti, true);
  assert.equal(davanti.inVista, true);
  assert.equal(davanti.vicino, true);
  assert.equal(davanti.dietro, false);
  assert.ok(Math.abs(davanti.angoloRelativo) < 1e-9);
  // Stesso oggetto con sguardo a 0° (verso z positivo): è alle spalle.
  const dietro = mod.percezione2D(qui, 0, { x: 0, z: -0.5 });
  assert.equal(dietro.dietro, true);
  assert.equal(dietro.davanti, false);
  assert.equal(dietro.inVista, false);
  // Oltre il raggio di percezione (1,5) non è in vista ma resta davanti.
  const lontano = mod.percezione2D(qui, 180, { x: 0, z: -2 });
  assert.equal(lontano.inVista, false);
  assert.equal(lontano.davanti, true);
  assert.equal(lontano.vicino, false);
  // Fuori dal cono di 120° (±60°): a circa 72° non è davanti e non è in vista.
  const lato = mod.percezione2D(qui, 180, { x: 0.6, z: -0.2 });
  assert.equal(lato.davanti, false);
  assert.equal(lato.inVista, false);
  assert.equal(lato.dietro, false);
  // A circa 143° è alle spalle.
  const spalle = mod.percezione2D(qui, 180, { x: 0.3, z: 0.4 });
  assert.equal(spalle.dietro, true);
  // Oltre la distanza ravvicinata (0,8): in vista ma non vicino.
  const medio = mod.percezione2D(qui, 180, { x: 0, z: -1.2 });
  assert.equal(medio.inVista, true);
  assert.equal(medio.vicino, false);
  assert.equal(mod.RAGGIO_PERCEZIONE, 1.5);
  assert.equal(mod.CONO_VISIVO_GRADI, 120);
  assert.equal(mod.DISTANZA_VICINA, 0.8);
});

check('catalogo coerente (N5): ogni oggetto e azione esiste in app, catalogo generato, ponte e scena 3D', () => {
  const html = readFileSync(join(process.cwd(), 'app/src/avatar/scheda-animazioni-v4.html'), 'utf8');
  const bridge = readFileSync(join(process.cwd(), 'app/src/avatar/AvatarFrame.tsx'), 'utf8');
  const catalogoJs = readFileSync(join(process.cwd(), 'app/src/avatar/catalogo-stanze.generato.js'), 'utf8');
  const catalogo = JSON.parse(catalogoJs.slice(catalogoJs.indexOf('= ') + 2).replace(/;\s*$/, ''));

  // Unico sorgente: stanze.ts. Il catalogo generato non deve essere rimasto indietro.
  assert.equal(catalogoFresco, catalogoJs, 'catalogo generato allineato a stanze.ts (npm run build:characters)');

  assert.deepEqual(
    catalogo.stanze.map((s) => s.id),
    mod.STANZE.map((s) => s.id),
    'stesse 9 stanze in sorgente e nel catalogo generato'
  );
  const azioniCatalogo = new Map();
  const oggettiCatalogo = new Map();
  for (const o of catalogo.oggetti) {
    assert.equal(oggettiCatalogo.has(o.id), false, `oggetto doppio ${o.id}`);
    oggettiCatalogo.set(o.id, o);
    const stanza = catalogo.stanze.find((s) => s.id === o.stanza);
    assert.ok(stanza, `stanza valida per ${o.id}`);
    assert.ok(stanza.oggetti.includes(o.id), `${o.id} elencato nella sua stanza`);
    for (const k of ['x', 'y', 'z', 'w', 'h', 'd']) {
      assert.equal(Number.isFinite(o.tocco[k]), true, `tocco.${k} numerico per ${o.id}`);
    }
    assert.ok(o.tocco.w > 0 && o.tocco.h > 0 && o.tocco.d > 0, `volume tocco positivo per ${o.id}`);
    assert.ok(Number.isFinite(o.punto.x) && Number.isFinite(o.punto.z), `punto valido per ${o.id}`);
    assert.equal(typeof o.ostacolo, 'boolean');
    assert.equal(typeof o.sguardo, 'boolean');
    assert.ok(['disegno', 'box'].includes(o.disegno));
    if (o.azione) {
      assert.equal(azioniCatalogo.has(o.azione.id), false, `azione doppia ${o.azione.id}`);
      azioniCatalogo.set(o.azione.id, o.azione);
    }
  }

  let oggetti = 0;
  for (const stanza of mod.STANZE) {
    const catStanza = catalogo.stanze.find((s) => s.id === stanza.id);
    assert.ok(catStanza, `stanza ${stanza.id} nel catalogo`);
    assert.equal(catStanza.sceneId, stanza.sceneId);
    assert.equal(catStanza.label, stanza.label);
    assert.ok(catStanza.parole.length > 0, `parole della stanza ${stanza.id}`);
    for (const oggetto of stanza.oggetti) {
      oggetti += 1;
      const o = oggettiCatalogo.get(oggetto.id);
      assert.ok(o, `oggetto ${oggetto.id} nel catalogo generato`);
      assert.equal(o.stanza, stanza.id);
      assert.equal(o.nome, oggetto.label);
      assert.deepEqual(o.tocco, oggetto.tocco, `tocco di ${oggetto.id}`);
      assert.deepEqual(o.punto, oggetto.punto, `punto di ${oggetto.id}`);
      assert.ok(mod.azioneStanzaValida(oggetto.azioneId));
      const azione = mod.azioneStanzaById(oggetto.azioneId);
      assert.ok(o.azione, `azione di ${oggetto.id}`);
      assert.equal(o.azione.id, azione.id);
      assert.equal(o.azione.etichetta, azione.label);
      assert.equal(o.azione.frase, azione.frase);
      assert.equal(o.azione.posa, azione.movimento);
      assert.equal(o.azione.espressione, azione.espressione);
      assert.equal(o.azione.durataMs, azione.durataMs);
      assert.ok(o.azione.parole.length > 0, `parole dell'azione ${azione.id}`);
      // N5: presente anche nel ponte (liste derivate da stanze.ts, niente hardcoded).
      assert.ok(bridge.includes(`import { AZIONI_STANZA, STANZE } from '../assistant/stanze';`));
      assert.match(bridge, /STANZA_OBJECTS\[oggetto\.id\] = 1;/);
      assert.match(bridge, /STANZA_ACTIONS\[azione\.id\] = 1;/);
      assert.match(bridge, /STANZA_OGGETTI_AZIONE\[objectId\] === azioneId/);
      // N5: presente nella scena 3D, che legge solo il catalogo iniettato.
      assert.match(html, /globalThis\.__ROBOTTINO_CATALOGO_STANZE__/);
      assert.match(html, /studioAddTap\(o\.id, o\.tocco\.x/);
      assert.match(html, /if \(o\.azione\) \{/);
    }
  }
  assert.equal(oggetti, 17);
  assert.equal(catalogo.oggetti.length, 17);
  assert.equal(azioniCatalogo.size, 17);
  assert.equal(azioniCatalogo.size, mod.AZIONI_STANZA.length);

  // Le tre sedi generate: catalogo e motore iniettati nel prototipo prima
  // dello script principale della scena (catalogo -> motore -> scena).
  for (const file of ['app/src/avatar/prototipo-personaggi-3d.html', 'app/public/prototipi/personaggi-3d.html']) {
    const proto = readFileSync(join(process.cwd(), file), 'utf8');
    const iCatalogo = proto.indexOf('globalThis.__ROBOTTINO_CATALOGO_STANZE__ = ');
    const iMotore = proto.indexOf('var RobottinoMotoreStanza = ');
    const iScena = proto.indexOf('<script>\n(function(){\n  "use strict";');
    assert.ok(iCatalogo > 0, `${file}: catalogo iniettato`);
    assert.ok(iMotore > iCatalogo, `${file}: motore dopo il catalogo`);
    assert.ok(iScena > iMotore, `${file}: scena dopo il motore`);
  }
  // Stessa scena nei due prototipi.
  assert.equal(
    readFileSync(join(process.cwd(), 'app/src/avatar/prototipo-personaggi-3d.html'), 'utf8'),
    readFileSync(join(process.cwd(), 'app/public/prototipi/personaggi-3d.html'), 'utf8')
  );
});

console.log(`\n${passed} test del motore booleano superati.`);
