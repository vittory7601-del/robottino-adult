// Motore booleano del personaggio Robottino 3D (27 dicembre 2026).
// Modulo unico della scena: regole P1-P17, S1-S8, S7b, N1-N4, funzione pura riduci(stato, evento).
// Nessun THREE, nessun DOM, nessuna rete, nessun dato personale. Le azioni arrivano
// dal catalogo unico (globalThis.__ROBOTTINO_CATALOGO_STANZE__).
// Generato da app/src/assistant/motorePersonaggio.ts con scripts/genera-motore-stanze.mjs:
// non modificare a mano. Test: tests/motore-personaggio.test.mjs e tests/motore-stanze.test.mjs.
var RobottinoMotoreStanza = (() => {
  var __defProp = Object.defineProperty;
  var __getOwnPropDesc = Object.getOwnPropertyDescriptor;
  var __getOwnPropNames = Object.getOwnPropertyNames;
  var __hasOwnProp = Object.prototype.hasOwnProperty;
  var __export = (target, all) => {
    for (var name in all)
      __defProp(target, name, { get: all[name], enumerable: true });
  };
  var __copyProps = (to, from, except, desc) => {
    if (from && typeof from === "object" || typeof from === "function") {
      for (let key of __getOwnPropNames(from))
        if (!__hasOwnProp.call(to, key) && key !== except)
          __defProp(to, key, { get: () => from[key], enumerable: !(desc = __getOwnPropDesc(from, key)) || desc.enumerable });
    }
    return to;
  };
  var __toCommonJS = (mod) => __copyProps(__defProp({}, "__esModule", { value: true }), mod);

  // <stdin>
  var stdin_exports = {};
  __export(stdin_exports, {
    CENTRO: () => CENTRO,
    CONO_VISIVO_GRADI: () => CONO_VISIVO_GRADI,
    CONTESTO_DEFAULT: () => CONTESTO_DEFAULT,
    DEVIAZIONE_LATERALE: () => DEVIAZIONE_LATERALE,
    DISTANZA_VICINA: () => DISTANZA_VICINA,
    DURATA_ANDATA_MS: () => DURATA_ANDATA_MS,
    DURATA_RITORNO_MS: () => DURATA_RITORNO_MS,
    INTERRUTTORI_DEFAULT: () => INTERRUTTORI_DEFAULT,
    LIMITI_PAVIMENTO: () => LIMITI_PAVIMENTO,
    MARGINE_OGGETTO: () => MARGINE_OGGETTO,
    PUNTO_DAVANTI_MARGINE: () => PUNTO_DAVANTI_MARGINE,
    RAGGIO_INGOMBRO_BASE: () => RAGGIO_INGOMBRO_BASE,
    RAGGIO_PERCEZIONE: () => RAGGIO_PERCEZIONE,
    RAGGIO_ROBOT_STANZE: () => RAGGIO_ROBOT_STANZE,
    SCALA_STANZE: () => SCALA_STANZE,
    SOGLIA_TRASCINAMENTO_PX: () => SOGLIA_TRASCINAMENTO_PX,
    STATO_INIZIALE: () => STATO_INIZIALE,
    azioneStanzaValida: () => azioneStanzaValida,
    calcolaPasso: () => calcolaPasso,
    oltreSogliaTrascinamento: () => oltreSogliaTrascinamento,
    parametriEspressione: () => parametriEspressione,
    parametriPosa: () => parametriPosa,
    percezione2D: () => percezione2D,
    posizioneDentroLimiti: () => posizioneDentroLimiti,
    posizioneLibera: () => posizioneLibera,
    puntoDavantiOggetto: () => puntoDavantiOggetto,
    puntoDentroOstacolo: () => puntoDentroOstacolo,
    raggioOstacolo: () => raggioOstacolo,
    respingiOstacoli: () => respingiOstacoli,
    riduci: () => riduci,
    scalaPersonaggio: () => scalaPersonaggio
  });

  // shim:stanze-catalogo-scena
  var AZIONI_STANZA = (function() {
    var catalogo = typeof globalThis !== "undefined" && globalThis.__ROBOTTINO_CATALOGO_STANZE__;
    if (!catalogo || !Array.isArray(catalogo.oggetti)) return [];
    var viste = {};
    var lista = [];
    catalogo.oggetti.forEach(function(o) {
      if (!o.azione || viste[o.azione.id]) return;
      viste[o.azione.id] = true;
      lista.push({
        id: o.azione.id,
        label: o.azione.etichetta,
        frase: o.azione.frase,
        espressione: o.azione.espressione,
        movimento: o.azione.posa,
        durataMs: o.azione.durataMs
      });
    });
    return lista;
  })();

  // app/src/assistant/motorePersonaggio.ts
  var INTERRUTTORI_DEFAULT = {
    collisioni: true,
    unaSolaAzione: true,
    toccoNonInterrompe: true,
    toccoLibero: true,
    tornaAlCentro: true,
    annullaSuBackground: true,
    guardaDoveVa: true,
    seguiCamera: true,
    esprimeEmozioni: true,
    scalaRidotta: true,
    parla: true,
    salvaRicordi: false
  };
  var LIMITI_PAVIMENTO = { minX: -1.95, maxX: 1.95, minZ: -2.25, maxZ: 0.65 };
  var CENTRO = { x: 0, z: 0 };
  var SCALA_STANZE = 0.32;
  var RAGGIO_INGOMBRO_BASE = 0.22;
  var MARGINE_OGGETTO = 0.26;
  var DURATA_ANDATA_MS = 900;
  var DURATA_RITORNO_MS = 900;
  var RAGGIO_PERCEZIONE = 1.5;
  var CONO_VISIVO_GRADI = 120;
  var DISTANZA_VICINA = 0.8;
  var DEVIAZIONE_LATERALE = 0.45;
  var SOGLIA_TRASCINAMENTO_PX = 8;
  var PUNTO_DAVANTI_MARGINE = 0.04;
  var CONTESTO_DEFAULT = {
    inScena: true,
    inStanza: true,
    appVisibile: true,
    percezioneAttiva: true
  };
  var STATO_INIZIALE = {
    interruttori: INTERRUTTORI_DEFAULT,
    contesto: CONTESTO_DEFAULT,
    posizione: CENTRO,
    destinazione: null,
    fase: "fermo",
    azioneId: null,
    oggettoId: null,
    posa: "idle",
    espressione: "felice",
    ultimaRegola: null
  };
  function azioneDi(id) {
    if (!id) return void 0;
    return AZIONI_STANZA.find((azione) => azione.id === id);
  }
  function azioneStanzaValida(id) {
    return AZIONI_STANZA.some((azione) => azione.id === id);
  }
  function parametriPosa(azioneId) {
    var _a;
    const movimento = (_a = azioneDi(azioneId)) == null ? void 0 : _a.movimento;
    return {
      deveSedersi: movimento === "sitting",
      devePrendere: movimento === "pick_object",
      deveBallare: movimento === "dance",
      deveSaltare: movimento === "jump",
      deveSalutare: movimento === "wave",
      deveEssereBravo: movimento === "bravo"
    };
  }
  function parametriEspressione(azioneId) {
    var _a;
    const espressione = (_a = azioneDi(azioneId)) == null ? void 0 : _a.espressione;
    return {
      deveEssereFelice: espressione === "felice",
      deveStareCalmo: espressione === "calmo",
      deveEssereSorpreso: espressione === "sorpreso",
      deveAscoltare: espressione === "ascolta"
    };
  }
  function copiaPosizione(p) {
    return { x: p.x, z: p.z };
  }
  function posizioneFinita(p) {
    return Number.isFinite(p.x) && Number.isFinite(p.z);
  }
  function posizioneDentroLimiti(p) {
    return posizioneFinita(p) && p.x >= LIMITI_PAVIMENTO.minX && p.x <= LIMITI_PAVIMENTO.maxX && p.z >= LIMITI_PAVIMENTO.minZ && p.z <= LIMITI_PAVIMENTO.maxZ;
  }
  function limitaPosizione(p) {
    if (!posizioneFinita(p)) return copiaPosizione(CENTRO);
    return {
      x: Math.max(LIMITI_PAVIMENTO.minX, Math.min(LIMITI_PAVIMENTO.maxX, p.x)),
      z: Math.max(LIMITI_PAVIMENTO.minZ, Math.min(LIMITI_PAVIMENTO.maxZ, p.z))
    };
  }
  function stessaPosizione(a, b) {
    return a.x === b.x && a.z === b.z;
  }
  var RAGGIO_ROBOT_STANZE = RAGGIO_INGOMBRO_BASE * SCALA_STANZE;
  function raggioOstacolo(scala = SCALA_STANZE) {
    return RAGGIO_INGOMBRO_BASE * scala + MARGINE_OGGETTO;
  }
  function puntoDentroOstacolo(p, o) {
    const dx = p.x - o.x;
    const dz = p.z - o.z;
    return dx * dx + dz * dz < o.r * o.r;
  }
  function posizioneLibera(p, ostacoli = [], ignoraId) {
    if (!posizioneDentroLimiti(p)) return false;
    return ostacoli.every((o) => ignoraId && o.id === ignoraId || !puntoDentroOstacolo(p, o));
  }
  function respingiOstacoli(p, ostacoli = [], ignoraId) {
    const limitato = limitaPosizione(p);
    let px = limitato.x;
    let pz = limitato.z;
    for (let pass = 0; pass < 6; pass++) {
      let mosso = false;
      for (const o of ostacoli) {
        if (ignoraId && o.id === ignoraId) continue;
        let dx = px - o.x;
        let dz = pz - o.z;
        const d2 = dx * dx + dz * dz;
        if (d2 < o.r * o.r) {
          let d = Math.sqrt(d2);
          if (d < 1e-4) {
            dx = 0;
            dz = 1;
            d = 1;
          }
          const rb = o.r + 1e-6;
          px = Math.max(LIMITI_PAVIMENTO.minX, Math.min(LIMITI_PAVIMENTO.maxX, o.x + dx / d * rb));
          pz = Math.max(LIMITI_PAVIMENTO.minZ, Math.min(LIMITI_PAVIMENTO.maxZ, o.z + dz / d * rb));
          mosso = true;
        }
      }
      if (!mosso) break;
    }
    return { x: px, z: pz };
  }
  function puntoDavantiOggetto(oggettoPosizione, ostacoli = [], oggettoId, scala = SCALA_STANZE) {
    const r = raggioOstacolo(scala);
    return respingiOstacoli(
      { x: oggettoPosizione.x, z: oggettoPosizione.z + r + PUNTO_DAVANTI_MARGINE },
      ostacoli,
      oggettoId
    );
  }
  function calcolaPasso(da, verso, ostacoli = [], ignoraId, latoPreferito) {
    if (!posizioneFinita(verso)) {
      return { libero: false, posizione: copiaPosizione(da), deviazione: "nessuna", motivo: "fuori-limiti" };
    }
    const limitato = limitaPosizione(verso);
    const fuori = !stessaPosizione(limitato, verso);
    if (posizioneLibera(limitato, ostacoli, ignoraId)) {
      return {
        libero: true,
        posizione: limitato,
        deviazione: "nessuna",
        motivo: fuori ? "fuori-limiti" : "libero"
      };
    }
    const dx = limitato.x - da.x;
    const dz = limitato.z - da.z;
    const lunghezza = Math.hypot(dx, dz);
    if (lunghezza > 1e-4) {
      const ordine = latoPreferito === "destra" ? ["destra", "sinistra"] : ["sinistra", "destra"];
      for (const lato of ordine) {
        const segno = lato === "sinistra" ? 1 : -1;
        const candidato = {
          x: limitato.x + -dz / lunghezza * DEVIAZIONE_LATERALE * segno,
          z: limitato.z + dx / lunghezza * DEVIAZIONE_LATERALE * segno
        };
        if (posizioneLibera(candidato, ostacoli, ignoraId)) {
          return { libero: true, posizione: candidato, deviazione: lato, motivo: "deviazione" };
        }
      }
    }
    return {
      libero: false,
      posizione: respingiOstacoli(limitato, ostacoli, ignoraId),
      deviazione: "nessuna",
      motivo: "ostacolo"
    };
  }
  function oltreSogliaTrascinamento(spostamentoPx) {
    return Number.isFinite(spostamentoPx) && Math.abs(spostamentoPx) > SOGLIA_TRASCINAMENTO_PX;
  }
  function percezione2D(posizione, direzioneGradi, oggetto) {
    const dx = oggetto.x - posizione.x;
    const dz = oggetto.z - posizione.z;
    const distanza = Math.hypot(dx, dz);
    let angoloRelativo = 0;
    if (distanza > 1e-4) {
      const versoOggetto = Math.atan2(dx, dz) * 180 / Math.PI;
      angoloRelativo = (versoOggetto - direzioneGradi + 540) % 360 - 180;
    }
    const metaCono = CONO_VISIVO_GRADI / 2;
    const assoluto = Math.abs(angoloRelativo);
    return {
      distanza,
      angoloRelativo,
      inVista: distanza <= RAGGIO_PERCEZIONE && assoluto <= metaCono,
      vicino: distanza <= DISTANZA_VICINA,
      davanti: assoluto <= metaCono,
      dietro: assoluto > CONO_VISIVO_GRADI
    };
  }
  function scalaPersonaggio(interruttori = INTERRUTTORI_DEFAULT) {
    return interruttori.scalaRidotta ? SCALA_STANZE : 1;
  }
  function posaPerAzione(azioneId) {
    var _a, _b;
    if (!azioneId) return "idle";
    return (_b = (_a = azioneDi(azioneId)) == null ? void 0 : _a.movimento) != null ? _b : "idle";
  }
  function espressionePerAzione(azioneId, attuale, esprimeEmozioni) {
    var _a, _b;
    if (!esprimeEmozioni || !azioneId) return attuale;
    return (_b = (_a = azioneDi(azioneId)) == null ? void 0 : _a.espressione) != null ? _b : attuale;
  }
  function riduci(stato, evento = {}) {
    var _a, _b, _c, _d, _e, _f, _g, _h, _i, _j, _k, _l, _m, _n, _o;
    const interruttori = { ...stato.interruttori, ...(_a = evento.interruttori) != null ? _a : {} };
    const contesto = {
      inScena: (_b = evento.inScena) != null ? _b : stato.contesto.inScena,
      inStanza: (_c = evento.inStanza) != null ? _c : stato.contesto.inStanza,
      appVisibile: (_d = evento.appVisibile) != null ? _d : stato.contesto.appVisibile,
      percezioneAttiva: (_e = evento.percezioneAttiva) != null ? _e : stato.contesto.percezioneAttiva
    };
    const s = {
      interruttori,
      contesto,
      posizione: copiaPosizione(stato.posizione),
      destinazione: stato.destinazione ? copiaPosizione(stato.destinazione) : null,
      fase: stato.fase,
      azioneId: stato.azioneId,
      oggettoId: stato.oggettoId,
      posa: stato.posa,
      espressione: stato.espressione,
      ultimaRegola: stato.ultimaRegola
    };
    const azioneInCorso = s.fase === "andata" || s.fase === "gesto" || s.fase === "ritorno";
    const camminataInCorso = s.fase === "cammino" || s.fase === "rientro";
    const cammina = camminataInCorso || s.fase === "andata" || s.fase === "ritorno";
    const percezione = contesto.percezioneAttiva;
    const ostacoliAttivi = interruttori.collisioni;
    const vista = {
      sguardo: null,
      guardaVerso: "nessuno",
      girato: false,
      regola: null
    };
    const creaEsito = (regola, extra = {}) => {
      s.ultimaRegola = regola;
      const inAzione = s.fase === "andata" || s.fase === "gesto" || s.fase === "ritorno";
      const inCammino = s.fase === "cammino" || s.fase === "rientro" || s.fase === "andata" || s.fase === "ritorno";
      let sguardo = vista.sguardo ? copiaPosizione(vista.sguardo) : null;
      let guardaVerso = vista.guardaVerso;
      let girato = vista.girato;
      if (!sguardo && inCammino && s.destinazione && interruttori.guardaDoveVa) {
        sguardo = copiaPosizione(s.destinazione);
        guardaVerso = "destinazione";
        girato = true;
      }
      const uscite = {
        posa: s.posa,
        espressione: s.espressione,
        destinazione: s.destinazione ? copiaPosizione(s.destinazione) : null,
        annulla: false,
        avvisi: [],
        regola,
        ignorato: false,
        nascosto: false,
        oggettiAttivi: !inAzione,
        sguardo,
        guardaVerso,
        girato,
        deviazione: "nessuna",
        posizione: copiaPosizione(s.posizione),
        azioneId: s.azioneId,
        oggettoId: s.oggettoId,
        fase: s.fase,
        motivoAnnullo: null,
        cameraSegue: interruttori.seguiCamera && inCammino,
        ...extra
      };
      return { stato: s, uscite };
    };
    const azzeraAzione = (versoCentro) => {
      s.fase = "fermo";
      s.azioneId = null;
      s.oggettoId = null;
      s.destinazione = null;
      s.posa = "idle";
      s.espressione = "felice";
      if (versoCentro) s.posizione = copiaPosizione(CENTRO);
    };
    if (!contesto.inScena) {
      azzeraAzione(true);
      return creaEsito("P1", { nascosto: true, annulla: true });
    }
    if (evento.toccoRobot) {
      return creaEsito("P2", { ignorato: true });
    }
    const trascina = evento.trascinamento === true || evento.spostamentoPx !== void 0 && oltreSogliaTrascinamento(evento.spostamentoPx);
    const vaInBackground = stato.contesto.appVisibile && !contesto.appVisibile;
    const motivo = evento.cambiaStanza ? "cambia-stanza" : evento.schedaChiusa ? "scheda-chiusa" : evento.annullaRichiesto ? "annulla-richiesto" : vaInBackground && interruttori.annullaSuBackground ? "background" : trascina ? "trascinamento" : null;
    if (azioneInCorso && motivo) {
      azzeraAzione(true);
      return creaEsito("P4", {
        annulla: true,
        motivoAnnullo: motivo,
        avvisi: ["azione-annullata"],
        oggettiAttivi: true
      });
    }
    if (camminataInCorso && motivo) {
      azzeraAzione(true);
      return creaEsito("P4", {
        annulla: true,
        motivoAnnullo: motivo,
        avvisi: ["azione-annullata"],
        oggettiAttivi: true
      });
    }
    if (azioneInCorso && evento.tempoScaduto) {
      azzeraAzione(true);
      return creaEsito("P5", {
        annulla: true,
        motivoAnnullo: "tempo-scaduto",
        avvisi: ["tempo-scaduto", "azione-annullata"],
        oggettiAttivi: true
      });
    }
    if (azioneInCorso && (evento.toccoOggetto || evento.toccoPavimento || evento.comandoValido)) {
      if (!motivo) {
        return creaEsito("P3", { ignorato: true, avvisi: ["azione-in-corso"] });
      }
    }
    const ostacoli = (_f = evento.ostacoli) != null ? _f : [];
    const ignoraId = (_g = evento.ignoraOstacoloId) != null ? _g : null;
    const posizioneOggetto = (_h = evento.oggettoPosizione) != null ? _h : null;
    const guardaOggetto = posizioneOggetto ? copiaPosizione(posizioneOggetto) : null;
    if (percezione && evento.oggettoSconosciuto) {
      return creaEsito("S8", { ignorato: true });
    }
    if (percezione && evento.oggettoSenzaAzione) {
      return creaEsito("S8", {
        ignorato: true,
        ...guardaOggetto ? { sguardo: guardaOggetto, guardaVerso: "oggetto", girato: true } : {}
      });
    }
    if (percezione) {
      if (evento.toccoOggetto && guardaOggetto) {
        vista.sguardo = guardaOggetto;
        vista.guardaVerso = "oggetto";
        vista.girato = true;
        vista.regola = "S2";
      } else if (!azioneInCorso && !camminataInCorso && evento.oggettoInVista && guardaOggetto) {
        vista.sguardo = guardaOggetto;
        vista.guardaVerso = "oggetto";
        vista.regola = "S3";
      } else if (evento.oggettoVicino && !azioneInCorso && guardaOggetto) {
        vista.sguardo = guardaOggetto;
        vista.guardaVerso = "oggetto";
        vista.regola = "S4";
      } else if (evento.oggettoDietro && !evento.oggettoDavanti) {
        vista.sguardo = guardaOggetto;
        vista.guardaVerso = "dietro";
        vista.girato = true;
        vista.regola = "S5";
      }
    } else if (evento.oggettoInVista || evento.oggettoVicino || evento.oggettoDavanti || evento.oggettoDietro || evento.oggettoInVista === false || evento.toccoOggetto) {
      vista.sguardo = null;
      vista.guardaVerso = "nessuno";
      vista.girato = false;
      vista.regola = "S1";
    }
    if (camminataInCorso && evento.destinazioneNonRaggiungibile) {
      const punto = s.destinazione ? respingiOstacoli(s.destinazione, ostacoli, ignoraId) : copiaPosizione(s.posizione);
      azzeraAzione(false);
      s.posizione = punto;
      return creaEsito("S7b", {
        ignorato: true,
        avvisi: ["destinazione-non-raggiungibile"],
        oggettiAttivi: true
      });
    }
    const chiedeAzione = !azioneInCorso && (evento.toccoOggetto === true || evento.comandoValido === true);
    const chiedeCammino = !azioneInCorso && !chiedeAzione && evento.toccoPavimento === true && !evento.toccoOggetto;
    const chiedeCentro = !azioneInCorso && !chiedeAzione && !chiedeCammino && evento.richiestaCentro === true;
    const vuoleIniziare = chiedeAzione || chiedeCammino || chiedeCentro;
    if (percezione && vuoleIniziare && evento.spazioLibero === false) {
      return creaEsito("S7", { ignorato: true, avvisi: ["spazio-insufficiente"] });
    }
    if (chiedeAzione) {
      const idAzione = evento.azioneId;
      const ammesso = evento.oggettoAmmesso === true && idAzione !== void 0 && azioneStanzaValida(idAzione);
      if (!ammesso) {
        return creaEsito(null, { ignorato: true, avvisi: ["oggetto-non-ammesso"] });
      }
      const destinazione = evento.destinazione ? respingiOstacoli(evento.destinazione, ostacoli, (_i = evento.oggettoId) != null ? _i : null) : posizioneOggetto ? puntoDavantiOggetto(posizioneOggetto, ostacoli, (_j = evento.oggettoId) != null ? _j : null) : copiaPosizione(s.posizione);
      s.fase = "andata";
      s.azioneId = idAzione;
      s.oggettoId = (_k = evento.oggettoId) != null ? _k : s.oggettoId;
      s.destinazione = destinazione;
      s.posa = "walking";
      if (interruttori.esprimeEmozioni) s.espressione = "felice";
      return creaEsito("P6");
    }
    if (chiedeCammino) {
      if (!interruttori.toccoLibero) {
        return creaEsito(null, { ignorato: true });
      }
      const puntoTocco = (_m = (_l = evento.puntoTocco) != null ? _l : evento.destinazione) != null ? _m : copiaPosizione(s.posizione);
      if (!posizioneFinita(puntoTocco)) {
        return creaEsito(null, { ignorato: true, avvisi: ["limite-pavimento"] });
      }
      const esitoPasso = calcolaPasso(
        s.posizione,
        puntoTocco,
        interruttori.collisioni ? ostacoli : [],
        ignoraId,
        evento.latoDeviazione
      );
      s.fase = "cammino";
      s.azioneId = null;
      s.oggettoId = null;
      s.destinazione = copiaPosizione(esitoPasso.posizione);
      s.posa = "walking";
      return creaEsito("P7", {
        deviazione: esitoPasso.deviazione,
        ignorato: !esitoPasso.libero,
        avvisi: esitoPasso.libero ? [] : ["via-ostruita"]
      });
    }
    if (chiedeCentro) {
      const centro = copiaPosizione(CENTRO);
      const esitoPasso = calcolaPasso(
        s.posizione,
        centro,
        interruttori.collisioni ? ostacoli : [],
        ignoraId,
        evento.latoDeviazione
      );
      s.fase = "cammino";
      s.azioneId = null;
      s.oggettoId = null;
      s.destinazione = esitoPasso.libero ? centro : copiaPosizione(esitoPasso.posizione);
      s.posa = "walking";
      return creaEsito("P8", {
        deviazione: esitoPasso.deviazione,
        ignorato: !esitoPasso.libero,
        avvisi: esitoPasso.libero ? [] : ["via-ostruita"]
      });
    }
    if (evento.cambiaPosizione === true) {
      const candidato = evento.passo ? copiaPosizione(evento.passo) : copiaPosizione(s.posizione);
      const ostacoliPasso = interruttori.collisioni ? ostacoli : [];
      let esitoPasso = calcolaPasso(s.posizione, candidato, ostacoliPasso, ignoraId, evento.latoDeviazione);
      if (evento.viaLibera === false) {
        esitoPasso = {
          libero: false,
          posizione: posizioneDentroLimiti(candidato) ? respingiOstacoli(candidato, ostacoliPasso, ignoraId) : respingiOstacoli(s.posizione, ostacoliPasso, ignoraId),
          deviazione: "nessuna",
          motivo: "ostacolo"
        };
      }
      s.posizione = copiaPosizione(esitoPasso.posizione);
      if (esitoPasso.libero) {
        const regola = camminataInCorso && esitoPasso.deviazione !== "nessuna" ? "S6" : "P14";
        return creaEsito(regola, { deviazione: esitoPasso.deviazione });
      }
      return creaEsito("P15", {
        deviazione: esitoPasso.deviazione,
        ignorato: true,
        avvisi: ["via-ostruita"]
      });
    }
    if (s.fase === "andata" && evento.obiettivoRaggiunto) {
      s.fase = "gesto";
      if (s.destinazione) s.posizione = copiaPosizione(s.destinazione);
      s.destinazione = null;
      s.posa = posaPerAzione(s.azioneId);
      s.espressione = espressionePerAzione(s.azioneId, s.espressione, interruttori.esprimeEmozioni);
      if (percezione && guardaOggetto) {
        vista.sguardo = guardaOggetto;
        vista.guardaVerso = "oggetto";
        vista.girato = true;
      }
      return creaEsito("P9");
    }
    if (s.fase === "gesto" && evento.gestoInCorso) {
      return creaEsito("P10");
    }
    if (s.fase === "gesto" && evento.gestoFinito) {
      if (!interruttori.tornaAlCentro) {
        s.fase = "fermo";
        s.azioneId = null;
        s.oggettoId = null;
        s.destinazione = null;
        s.posa = "idle";
        if (interruttori.esprimeEmozioni) s.espressione = "felice";
        return creaEsito("P12", { avvisi: ["azione-conclusa"], oggettiAttivi: true });
      }
      s.fase = "ritorno";
      s.destinazione = copiaPosizione(CENTRO);
      s.posa = "walking";
      if (interruttori.esprimeEmozioni) s.espressione = "felice";
      return creaEsito("P11");
    }
    if (s.fase === "ritorno" && evento.ritornoFinito && evento.dentroLimiti !== false) {
      azzeraAzione(true);
      return creaEsito("P12", { avvisi: ["azione-conclusa"], oggettiAttivi: true });
    }
    if (camminataInCorso && evento.camminoFinito) {
      s.fase = "fermo";
      s.destinazione = null;
      s.posa = "idle";
      return creaEsito("P13");
    }
    if (camminataInCorso && s.destinazione && interruttori.guardaDoveVa && !evento.camminoFinito) {
      return creaEsito("P16");
    }
    if (s.fase === "gesto") {
      return creaEsito("P10");
    }
    if (azioneInCorso || camminataInCorso) {
      return creaEsito((_n = vista.regola) != null ? _n : "P17");
    }
    s.posa = "idle";
    if (interruttori.esprimeEmozioni && !vista.regola) s.espressione = "felice";
    return creaEsito((_o = vista.regola) != null ? _o : "P17");
  }
  return __toCommonJS(stdin_exports);
})();
if (typeof globalThis !== "undefined") globalThis.RobottinoMotoreStanza = RobottinoMotoreStanza;
