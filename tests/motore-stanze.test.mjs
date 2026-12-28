// Test del modulo che gira davvero nella scena 3D: app/src/avatar/motore-stanze.js
// (script classico generato da app/src/assistant/motorePersonaggio.ts) insieme
// al catalogo iniettato app/src/avatar/catalogo-stanze.generato.js.
// Qui si prova il giro completo come lo fa l'adattatore della scheda:
// comando -> andata -> gesto -> ritorno -> centro, per tutte le 9 stanze e 17 oggetti.
// Solo logica pura: nessun browser, nessuna rete.
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { generaMotoreStanza } from '../scripts/genera-motore-stanze.mjs';

const catalogoJs = readFileSync(join(process.cwd(), 'app/src/avatar/catalogo-stanze.generato.js'), 'utf8');
const motoreJs = readFileSync(join(process.cwd(), 'app/src/avatar/motore-stanze.js'), 'utf8');
const motoreFresco = await generaMotoreStanza();

// Esegue i due script classici esattamente come li esegue la pagina:
// il catalogo riempie globalThis.__ROBOTTINO_CATALOGO_STANZE__, il motore
// legge quello e pubblica globalThis.RobottinoMotoreStanza.
function caricaMotore(conCatalogo = true) {
  delete globalThis.RobottinoMotoreStanza;
  delete globalThis.__ROBOTTINO_CATALOGO_STANZE__;
  const codice = (conCatalogo ? catalogoJs + '\n' : '') + motoreJs +
    '\nreturn globalThis.RobottinoMotoreStanza;';
  return new Function(codice)();
}

const M = caricaMotore(true);
const catalogo = JSON.parse(catalogoJs.slice(catalogoJs.indexOf('= ') + 2).replace(/;\s*$/, ''));

let passed = 0;
const check = (name, fn) => {
  fn();
  passed += 1;
  console.log('PASS', name);
};

const R = M.raggioOstacolo(M.SCALA_STANZE);
const ostacoliDi = (stanzaId) => catalogo.oggetti
  .filter((o) => o.stanza === stanzaId && o.ostacolo)
  .map((o) => ({ id: o.id, x: o.punto.x, z: o.punto.z, r: R }));
const dentroQualcuno = (p, ostacoli, ignoraId) => ostacoli.some((o) => o.id !== ignoraId &&
  (p.x - o.x) ** 2 + (p.z - o.z) ** 2 < o.r * o.r - 1e-9);
const passa = (stato, evento) => M.riduci(stato, evento);
const inScena = () => passa(M.STATO_INIZIALE, { inScena: true, inStanza: true, appVisibile: true, percezioneAttiva: false });

check('modulo classico: caricabile dalla scena, aggiornato e senza dipendenze vietate', () => {
  assert.equal(motoreFresco, motoreJs, 'motore-stanze.js allineato a motorePersonaggio.ts (npm run build:characters)');
  for (const nome of ['riduci', 'calcolaPasso', 'respingiOstacoli', 'puntoDavantiOggetto', 'raggioOstacolo', 'oltreSogliaTrascinamento', 'percezione2D', 'posizioneLibera', 'azioneStanzaValida']) {
    assert.equal(typeof M[nome], 'function', `funzione ${nome}`);
  }
  assert.equal(M.RAGGIO_ROBOT_STANZE, 0.0704);
  assert.equal(Math.round(R * 10000) / 10000, 0.3304);
  assert.equal(M.PUNTO_DAVANTI_MARGINE, 0.04);
  assert.equal(M.SOGLIA_TRASCINAMENTO_PX, 8);
  assert.equal(M.oltreSogliaTrascinamento(8), false);
  assert.equal(M.oltreSogliaTrascinamento(9), true);
  assert.equal(M.oltreSogliaTrascinamento(-9), true);
  assert.equal(motoreJs.includes('</script'), false, 'nessuna chiusura di tag dentro il modulo iniettato');
  const soloCodice = motoreJs.replace(/^\s*\/\/.*$/gm, '');
  assert.equal(/\bTHREE\b/.test(soloCodice), false, 'niente Three.js');
  assert.equal(/\b(window|document|fetch|XMLHttpRequest|localStorage|sessionStorage)\b/.test(soloCodice), false, 'niente browser, rete o memoria');
});

check('senza catalogo il modulo non si rompe: nessuna azione ammessa', () => {
  const senza = caricaMotore(false);
  const stato = senza.riduci(senza.STATO_INIZIALE, { inScena: true, inStanza: true });
  const esito = senza.riduci(stato.stato, {
    toccoOggetto: true, comandoValido: true, oggettoAmmesso: true,
    oggettoId: 'piatto', azioneId: 'mangiare', oggettoPosizione: { x: 0, z: -0.78 },
  });
  assert.equal(esito.uscite.ignorato, true);
  assert.equal(esito.stato.fase, 'fermo');
  assert.deepEqual(esito.uscite.avvisi, ['oggetto-non-ammesso']);
});

let azioniProvate = 0;
check('giro completo in tutte le 9 stanze e i 17 oggetti: andata, gesto, ritorno, centro', () => {
  for (const stanza of catalogo.stanze) {
    const ostacoli = ostacoliDi(stanza.id);
    const oggetti = catalogo.oggetti.filter((o) => o.stanza === stanza.id);
    for (const o of oggetti) {
      assert.ok(o.azione, `${o.id} ha un'azione`);
      let s = inScena().stato;
      // P6: parte l'azione e si incammina verso il punto davanti all'oggetto.
      let e = passa(s, {
        toccoOggetto: true, comandoValido: true, oggettoAmmesso: true,
        oggettoId: o.id, azioneId: o.azione.id, oggettoPosizione: o.punto,
        ostacoli, ignoraOstacoloId: o.id, percezioneAttiva: false,
      });
      assert.equal(e.uscite.regola, 'P6', `${stanza.id}/${o.id}`);
      assert.equal(e.stato.fase, 'andata');
      assert.equal(e.stato.posa, 'walking');
      s = e.stato;
      const atteso = M.puntoDavantiOggetto(o.punto, ostacoli, o.id, M.SCALA_STANZE);
      assert.ok(Math.abs(e.stato.destinazione.x - atteso.x) < 1e-9 && Math.abs(e.stato.destinazione.z - atteso.z) < 1e-9, `destinazione di ${o.id}`);
      assert.equal(dentroQualcuno(e.stato.destinazione, ostacoli, o.id), false, `destinazione di ${o.id} fuori dagli altri ostacoli`);

      // P3: mentre cammina, un secondo tocco o comando viene ignorato e non cambia nulla.
      const altro = oggetti.find((x) => x.id !== o.id);
      if (altro) {
        const p3 = passa(s, {
          toccoOggetto: true, comandoValido: true, oggettoAmmesso: true,
          oggettoId: altro.id, azioneId: altro.azione.id, oggettoPosizione: altro.punto,
          ostacoli, ignoraOstacoloId: altro.id, percezioneAttiva: false,
        });
        assert.equal(p3.uscite.regola, 'P3', `seconda azione ignorata (${stanza.id}/${o.id})`);
        assert.equal(p3.uscite.ignorato, true);
        assert.equal(p3.stato.fase, 'andata');
        assert.equal(p3.stato.azioneId, o.azione.id);
        assert.equal(p3.stato.oggettoId, o.id);
      }

      // Andata: 12 passi interpolati come l'adattatore; mai dentro un ostacolo.
      const da = { ...s.posizione };
      const a = { ...s.destinazione };
      for (let i = 1; i <= 12; i++) {
        const k = i / 12;
        const passo = { x: da.x + (a.x - da.x) * k, z: da.z + (a.z - da.z) * k };
        e = passa(s, { cambiaPosizione: true, passo, ostacoli, ignoraOstacoloId: o.id, percezioneAttiva: false });
        assert.equal(dentroQualcuno(e.stato.posizione, ostacoli, o.id), false, `passo ${i} di ${o.id} fuori dagli altri ostacoli`);
        assert.equal(M.posizioneDentroLimiti(e.stato.posizione), true);
        s = e.stato;
      }
      // P9: arriva, parte il gesto con posa ed espressione dell'azione.
      e = passa(s, { obiettivoRaggiunto: true, ostacoli, ignoraOstacoloId: o.id, percezioneAttiva: false });
      assert.equal(e.uscite.regola, 'P9');
      assert.equal(e.stato.fase, 'gesto');
      assert.equal(e.stato.posa, o.azione.posa);
      assert.equal(e.stato.espressione, o.azione.espressione);
      assert.ok(o.azione.durataMs >= 1500 && o.azione.durataMs <= 6000);
      s = e.stato;
      // P10: il gesto resta in corso; un tocco non lo interrompe (P3).
      e = passa(s, { gestoInCorso: true, percezioneAttiva: false });
      assert.equal(e.uscite.regola, 'P10');
      assert.equal(e.stato.posa, o.azione.posa);
      s = e.stato;
      e = passa(s, { toccoOggetto: true, toccoPavimento: true, comandoValido: true, percezioneAttiva: false });
      assert.equal(e.uscite.regola, 'P3');
      assert.equal(e.stato.fase, 'gesto');
      s = e.stato;
      // P11: fine gesto -> ritorno al centro.
      e = passa(s, { gestoFinito: true, dentroLimiti: true, percezioneAttiva: false });
      assert.equal(e.uscite.regola, 'P11');
      assert.equal(e.stato.fase, 'ritorno');
      assert.deepEqual(e.stato.destinazione, { x: 0, z: 0 });
      assert.equal(e.stato.posa, 'walking');
      s = e.stato;
      const r0 = { ...s.posizione };
      for (let i = 1; i <= 12; i++) {
        const k = i / 12;
        e = passa(s, { cambiaPosizione: true, passo: { x: r0.x * (1 - k), z: r0.z * (1 - k) }, ostacoli, percezioneAttiva: false });
        assert.equal(dentroQualcuno(e.stato.posizione, ostacoli, null), false, `ritorno ${i} di ${o.id}`);
        s = e.stato;
      }
      // P12: a casa, fermo, avviso di fine azione.
      e = passa(s, { ritornoFinito: true, dentroLimiti: true, percezioneAttiva: false });
      assert.equal(e.uscite.regola, 'P12');
      assert.equal(e.stato.fase, 'fermo');
      assert.equal(e.stato.posa, 'idle');
      assert.equal(e.stato.azioneId, null);
      assert.equal(e.stato.oggettoId, null);
      assert.deepEqual(e.stato.posizione, { x: 0, z: 0 });
      assert.deepEqual(e.uscite.avvisi, ['azione-conclusa']);
      assert.equal(e.uscite.oggettiAttivi, true);
      azioniProvate += 1;
    }
  }
  assert.equal(azioniProvate, 17);
});

check('tocco libero (P7), centro (P8), deviazione (S6) e meta irraggiungibile (S7b)', () => {
  const ostacoli = ostacoliDi('gioco');
  let e = inScena();
  let s = e.stato;
  // P7 verso un punto dietro la palla: la linea retta e' bloccata, il motore devia.
  e = passa(s, { toccoPavimento: true, puntoTocco: { x: -1.6, z: -1.6 }, ostacoli, percezioneAttiva: false });
  assert.equal(e.uscite.regola, 'P7');
  assert.equal(e.stato.fase, 'cammino');
  s = e.stato;
  let regole = new Set();
  let giri = 0;
  while (s.fase === 'cammino' && giri < 200) {
    const dx = s.destinazione.x - s.posizione.x;
    const dz = s.destinazione.z - s.posizione.z;
    const distanza = Math.hypot(dx, dz);
    if (distanza < 0.03) {
      e = passa(s, { camminoFinito: true, percezioneAttiva: false });
      break;
    }
    const passoLen = Math.min(0.25, distanza);
    const passo = { x: s.posizione.x + (dx / distanza) * passoLen, z: s.posizione.z + (dz / distanza) * passoLen };
    e = passa(s, { cambiaPosizione: true, passo, ostacoli, percezioneAttiva: false });
    regole.add(e.uscite.regola);
    assert.equal(dentroQualcuno(e.stato.posizione, ostacoli, null), false, 'mai dentro la palla');
    s = e.stato;
    giri += 1;
  }
  assert.ok(giri < 200, 'il cammino termina');
  assert.ok(regole.has('P14') || regole.has('S6'), 'passi liberi o deviati (S6)');
  assert.equal(e.uscite.regola, 'P13');
  assert.equal(e.stato.fase, 'fermo');
  assert.equal(e.stato.posa, 'idle');

  // P8: richiesta centro da fuori.
  s = { ...e.stato, posizione: { x: 0.5, z: -0.5 } };
  e = passa(s, { richiestaCentro: true, ostacoli, percezioneAttiva: false });
  assert.equal(e.uscite.regola, 'P8');
  assert.equal(e.stato.fase, 'cammino');
  assert.deepEqual(e.stato.destinazione, { x: 0, z: 0 });
  e = passa(e.stato, { camminoFinito: true, percezioneAttiva: false });
  assert.equal(e.uscite.regola, 'P13');
  assert.equal(e.stato.fase, 'fermo');

  // S7b: durante il cammino la meta non e' raggiungibile: si ferma nel punto
  // libero piu' vicino, idle, senza riprovare (niente cicli).
  e = passa(inScena().stato, { toccoPavimento: true, puntoTocco: { x: 1.2, z: -0.9 }, ostacoli, percezioneAttiva: false });
  assert.equal(e.stato.fase, 'cammino');
  const s7b = passa(e.stato, { destinazioneNonRaggiungibile: true, ostacoli, percezioneAttiva: false });
  assert.equal(s7b.uscite.regola, 'S7b');
  assert.equal(s7b.stato.fase, 'fermo');
  assert.equal(s7b.stato.posa, 'idle');
  assert.equal(s7b.stato.destinazione, null);
  assert.equal(dentroQualcuno(s7b.stato.posizione, ostacoli, null), false);
  const dopo = passa(s7b.stato, { percezioneAttiva: false });
  assert.equal(dopo.uscite.regola, 'P17', 'dopo S7b resta fermo, nessun nuovo tentativo');
  assert.deepEqual(dopo.stato.posizione, s7b.stato.posizione);

  // S6: stesso calcolo del passo (calcolaPasso) con deviazione durante il cammino.
  // Passo candidato dentro la palla: il calcolo unico devia lateralmente
  // (o si ferma al bordo) e non lascia mai il punto dentro il cerchio.
  const s6 = M.calcolaPasso({ x: -1.05, z: 0.2 }, { x: -1.05, z: -0.72 }, ostacoli, null);
  assert.ok(s6.deviazione !== 'nessuna' || s6.motivo === 'ostacolo', 'devia o si ferma al bordo');
  assert.equal(dentroQualcuno(s6.posizione, ostacoli, null), false);
  assert.equal(M.posizioneDentroLimiti(s6.posizione), true);
});

check('P4: background solo all\'ingresso in secondo piano; trascinamento oltre 8 px; cambio stanza', () => {
  let e = inScena();
  let s = e.stato;
  e = passa(s, { toccoOggetto: true, comandoValido: true, oggettoAmmesso: true, oggettoId: 'piatto', azioneId: 'mangiare', oggettoPosizione: { x: 0, z: -0.78 }, ostacoli: ostacoliDi('cucina'), ignoraOstacoloId: 'piatto', percezioneAttiva: false });
  s = e.stato;
  // Passa in secondo piano: P4 con motivo background, si torna al centro.
  e = passa(s, { appVisibile: false, percezioneAttiva: false });
  assert.equal(e.uscite.regola, 'P4');
  assert.equal(e.uscite.motivoAnnullo, 'background');
  assert.equal(e.uscite.annulla, true);
  assert.equal(e.stato.fase, 'fermo');
  assert.deepEqual(e.stato.posizione, { x: 0, z: 0 });
  assert.deepEqual(e.uscite.avvisi, ['azione-annullata']);
  // Ritorno in primo piano: nessun annullo, resta fermo.
  const ritorno = passa(e.stato, { appVisibile: true, percezioneAttiva: false });
  assert.notEqual(ritorno.uscite.regola, 'P4');
  assert.equal(ritorno.uscite.annulla, false);
  // Trascinamento: 8 px no, 9 px si.
  e = passa(ritorno.stato, { toccoOggetto: true, comandoValido: true, oggettoAmmesso: true, oggettoId: 'piatto', azioneId: 'mangiare', oggettoPosizione: { x: 0, z: -0.78 }, ostacoli: ostacoliDi('cucina'), ignoraOstacoloId: 'piatto', percezioneAttiva: false });
  const otto = passa(e.stato, { spostamentoPx: 8, percezioneAttiva: false });
  assert.notEqual(otto.uscite.regola, 'P4');
  const nove = passa(e.stato, { spostamentoPx: 9, percezioneAttiva: false });
  assert.equal(nove.uscite.regola, 'P4');
  assert.equal(nove.uscite.motivoAnnullo, 'trascinamento');
  assert.equal(nove.stato.fase, 'fermo');
  assert.deepEqual(nove.stato.posizione, { x: 0, z: 0 });
  // Cambio stanza con cambiaStanza.
  const cambio = passa(e.stato, { cambiaStanza: true, percezioneAttiva: false });
  assert.equal(cambio.uscite.regola, 'P4');
  assert.equal(cambio.uscite.motivoAnnullo, 'cambia-stanza');
  assert.equal(cambio.stato.fase, 'fermo');
});

check('S1, S8 e N1-N4: percezione spenta, oggetti sconosciuti o senza azione, mai due azioni', () => {
  const ostacoli = ostacoliDi('cucina');
  const base = { inScena: true, inStanza: true, appVisibile: true };
  // S1: con percezione spenta nessuno sguardo automatico, ma P6 funziona.
  const s1 = passa(M.STATO_INIZIALE, { ...base, percezioneAttiva: false, oggettoInVista: true, oggettoPosizione: { x: 0, z: -0.78 } });
  assert.equal(s1.uscite.regola, 'S1');
  assert.equal(s1.uscite.sguardo, null);
  const p6 = passa(s1.stato, { ...base, percezioneAttiva: false, toccoOggetto: true, comandoValido: true, oggettoAmmesso: true, oggettoId: 'piatto', azioneId: 'mangiare', oggettoPosizione: { x: 0, z: -0.78 }, ostacoli, ignoraOstacoloId: 'piatto' });
  assert.equal(p6.uscite.regola, 'P6');
  // S8: sconosciuto = ignorato, nessuno sguardo, nessun avviso.
  const sconosciuto = passa(inScena().stato, { ...base, percezioneAttiva: true, oggettoSconosciuto: true, oggettoPosizione: { x: 0, z: -1 } });
  assert.equal(sconosciuto.uscite.regola, 'S8');
  assert.equal(sconosciuto.uscite.ignorato, true);
  assert.equal(sconosciuto.uscite.sguardo, null);
  assert.deepEqual(sconosciuto.uscite.avvisi, []);
  // S8: senza azione = guarda l'oggetto, nessuna azione, nessun avviso.
  const senzaAzione = passa(inScena().stato, { ...base, percezioneAttiva: true, oggettoSenzaAzione: true, oggettoPosizione: { x: 0, z: -1 } });
  assert.equal(senzaAzione.uscite.regola, 'S8');
  assert.equal(senzaAzione.uscite.ignorato, true);
  assert.deepEqual(senzaAzione.uscite.sguardo, { x: 0, z: -1 });
  assert.equal(senzaAzione.uscite.guardaVerso, 'oggetto');
  assert.deepEqual(senzaAzione.uscite.avvisi, []);
  assert.equal(senzaAzione.stato.fase, 'fermo');
  // S8: oggetto non ammesso / azione sbagliata = avviso, nessuna azione.
  const nonAmmesso = passa(inScena().stato, { ...base, percezioneAttiva: true, toccoOggetto: true, comandoValido: true, oggettoAmmesso: false, oggettoId: 'piatto', azioneId: 'dormire' });
  assert.equal(nonAmmesso.uscite.ignorato, true);
  assert.deepEqual(nonAmmesso.uscite.avvisi, ['oggetto-non-ammesso']);
  assert.equal(nonAmmesso.stato.fase, 'fermo');
  // In cucina il letto non esiste: non parte nulla.
  const letto = passa(inScena().stato, { ...base, percezioneAttiva: true, toccoOggetto: true, comandoValido: true, oggettoAmmesso: false, oggettoId: 'letto', azioneId: 'dormire' });
  assert.equal(letto.stato.fase, 'fermo');
  assert.equal(letto.uscite.ignorato, true);
  // Sguardo mentre cammina (P16): guarda la destinazione.
  const cam = passa(inScena().stato, { ...base, percezioneAttiva: false, toccoPavimento: true, puntoTocco: { x: 1, z: -1 }, ostacoli });
  assert.equal(cam.uscite.guardaVerso, 'destinazione');
  assert.equal(cam.uscite.girato, true);
});

console.log(`\n${passed} test del motore nella scena 3D superati.`);
