// Motore booleano del personaggio Robottino (27 dicembre 2026).
// Modulo puro e deterministico: nessun browser, nessun Three.js, nessuna rete,
// nessun dato personale. Regole: docs/PARAMETRI-MOTORE-BOOLEANO.md.
//
// Ogni chiamata a riduci(stato, evento) applica le regole in quest'ordine:
//   sicurezza P1-P5, percezione S1-S8, movimento P6-P8 e P14-P16,
//   gesto P9-P13, riposo P17.
// I parametri VERO/FALSO mancanti nell'evento valgono FALSO, tranne i
// parametri di sicurezza (viaLibera, dentroLimiti, spazioLibero) che valgono
// VERO finché non vengono passati esplicitamente a falso. Il contesto
// persistente (inScena, inStanza, appVisibile, percezioneAttiva) vive nello
// stato e può essere aggiornato con l'evento.

import {
  AZIONI_STANZA,
  type AzioneStanzaId,
  type StanzaExpression,
  type StanzaMotion,
} from './stanze';

export interface Posizione {
  x: number;
  z: number;
}

// ---------------------------------------------------------------------------
// Interruttori del motore (impostazioni generali del personaggio).
// ---------------------------------------------------------------------------

export interface InterruttoriMotore {
  collisioni: boolean;
  unaSolaAzione: boolean;
  toccoNonInterrompe: boolean;
  toccoLibero: boolean;
  tornaAlCentro: boolean;
  annullaSuBackground: boolean;
  guardaDoveVa: boolean;
  seguiCamera: boolean;
  esprimeEmozioni: boolean;
  scalaRidotta: boolean;
  parla: boolean;
  salvaRicordi: boolean;
}

export const INTERRUTTORI_DEFAULT: InterruttoriMotore = {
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
  salvaRicordi: false,
};

// ---------------------------------------------------------------------------
// Parametri numerici del personaggio (già in uso nell'app).
// ---------------------------------------------------------------------------

export const LIMITI_PAVIMENTO = { minX: -1.95, maxX: 1.95, minZ: -2.25, maxZ: 0.65 } as const;
export const CENTRO: Posizione = { x: 0, z: 0 };
export const SCALA_STANZE = 0.32;
export const RAGGIO_INGOMBRO_BASE = 0.22;
export const MARGINE_OGGETTO = 0.26;
export const DURATA_ANDATA_MS = 900;
export const DURATA_RITORNO_MS = 900;
export const RAGGIO_PERCEZIONE = 1.5;
export const CONO_VISIVO_GRADI = 120;
export const DISTANZA_VICINA = 0.8;
export const DEVIAZIONE_LATERALE = 0.45;
export const SOGLIA_TRASCINAMENTO_PX = 8;
export const PUNTO_DAVANTI_MARGINE = 0.04;

// ---------------------------------------------------------------------------
// Contesto persistente e parametri di stato VERO/FALSO.
// ---------------------------------------------------------------------------

export interface ContestoMotore {
  /** Robottino è visibile e la scena 3D è pronta. */
  inScena: boolean;
  /** La scena attiva è una delle 9 Stanze. */
  inStanza: boolean;
  /** La scheda del browser è in primo piano. */
  appVisibile: boolean;
  /** L'interruttore della consapevolezza della stanza è acceso. */
  percezioneAttiva: boolean;
}

export const CONTESTO_DEFAULT: ContestoMotore = {
  inScena: true,
  inStanza: true,
  appVisibile: true,
  percezioneAttiva: true,
};

/** Tutti i parametri VERO/FALSO della situazione in questo istante. */
export interface ParametriStato {
  inScena: boolean;
  inStanza: boolean;
  azioneInCorso: boolean;
  camminataInCorso: boolean;
  toccoOggetto: boolean;
  toccoPavimento: boolean;
  toccoRobot: boolean;
  comandoValido: boolean;
  oggettoAmmesso: boolean;
  cambiaStanza: boolean;
  schedaChiusa: boolean;
  appVisibile: boolean;
  annullaRichiesto: boolean;
  trascinamento: boolean;
  obiettivoRaggiunto: boolean;
  gestoFinito: boolean;
  tempoScaduto: boolean;
  viaLibera: boolean;
  dentroLimiti: boolean;
  // Parametri usati dalle regole P8, P10, P12, P13, P14.
  richiestaCentro: boolean;
  gestoInCorso: boolean;
  ritornoFinito: boolean;
  cambiaPosizione: boolean;
  camminoFinito: boolean;
  // Percezione della stanza (S1-S8).
  percezioneAttiva: boolean;
  oggettoInVista: boolean;
  oggettoVicino: boolean;
  oggettoDavanti: boolean;
  oggettoDietro: boolean;
  viaOstruita: boolean;
  spazioLibero: boolean;
  oggettoSconosciuto: boolean;
  oggettoSenzaAzione: boolean;
  destinazioneNonRaggiungibile: boolean;
}

// ---------------------------------------------------------------------------
// Tipi di stato, evento, regole e uscite.
// ---------------------------------------------------------------------------

/** Fase della macchina a stati del personaggio. */
export type FaseMotore = 'fermo' | 'andata' | 'gesto' | 'ritorno' | 'cammino' | 'rientro';

/** Posa/motion richiesta: idle, walking oppure la posa dell'azione. */
export type PosaMotore = 'idle' | StanzaMotion;

export type RegolaMotore =
  | 'P1' | 'P2' | 'P3' | 'P4' | 'P5' | 'P6' | 'P7' | 'P8' | 'P9' | 'P10'
  | 'P11' | 'P12' | 'P13' | 'P14' | 'P15' | 'P16' | 'P17'
  | 'S1' | 'S2' | 'S3' | 'S4' | 'S5' | 'S6' | 'S7' | 'S7b' | 'S8';

export type AvvisoMotore =
  | 'azione-annullata'
  | 'tempo-scaduto'
  | 'azione-in-corso'
  | 'oggetto-non-ammesso'
  | 'via-ostruita'
  | 'limite-pavimento'
  | 'spazio-insufficiente'
  | 'destinazione-non-raggiungibile'
  | 'azione-conclusa';

export type MotivoAnnullo =
  | 'cambia-stanza'
  | 'scheda-chiusa'
  | 'annulla-richiesto'
  | 'background'
  | 'trascinamento'
  | 'tempo-scaduto';

export type GuardaVerso = 'nessuno' | 'oggetto' | 'destinazione' | 'dietro';
export type Deviazione = 'nessuna' | 'sinistra' | 'destra';

export interface StatoMotore {
  interruttori: InterruttoriMotore;
  contesto: ContestoMotore;
  posizione: Posizione;
  destinazione: Posizione | null;
  fase: FaseMotore;
  azioneId: AzioneStanzaId | null;
  oggettoId: string | null;
  posa: PosaMotore;
  espressione: StanzaExpression;
  ultimaRegola: RegolaMotore | null;
}

/**
 * Evento in ingresso: i parametri VERO/FALSO della situazione (solo quelli
 * veri o esplicitamente falsi) più i dati del comando o del passo.
 */
export interface EventoMotore {
  // Contesto persistente (se presente aggiorna lo stato).
  inScena?: boolean;
  inStanza?: boolean;
  appVisibile?: boolean;
  percezioneAttiva?: boolean;
  // Tocchi e richieste.
  toccoOggetto?: boolean;
  toccoPavimento?: boolean;
  toccoRobot?: boolean;
  comandoValido?: boolean;
  oggettoAmmesso?: boolean;
  cambiaStanza?: boolean;
  schedaChiusa?: boolean;
  annullaRichiesto?: boolean;
  /** Il dito si è spostato di oltre SOGLIA_TRASCINAMENTO_PX sulla scena. */
  trascinamento?: boolean;
  /** Spostamento del dito in pixel (alternativa booleana a trascinamento). */
  spostamentoPx?: number;
  /** Il punto toccato non è un oggetto registrato (nessuna scheda). */
  oggettoSconosciuto?: boolean;
  /** L'oggetto esiste ma non ha un'azione collegata. */
  oggettoSenzaAzione?: boolean;
  /** Dopo le deviazioni il punto di arrivo non è libero. */
  destinazioneNonRaggiungibile?: boolean;
  // Avanzamento azione e cammino.
  obiettivoRaggiunto?: boolean;
  gestoInCorso?: boolean;
  gestoFinito?: boolean;
  tempoScaduto?: boolean;
  richiestaCentro?: boolean;
  ritornoFinito?: boolean;
  cambiaPosizione?: boolean;
  camminoFinito?: boolean;
  // Percezione (S1-S8).
  oggettoInVista?: boolean;
  oggettoVicino?: boolean;
  oggettoDavanti?: boolean;
  oggettoDietro?: boolean;
  viaOstruita?: boolean;
  spazioLibero?: boolean;
  // Movimento e collisioni.
  viaLibera?: boolean;
  dentroLimiti?: boolean;
  /** Posizione candidata del prossimo passo (P14/P15). */
  passo?: Posizione;
  /** Cerchi degli ostacoli della stanza (P14/P15, S6). */
  ostacoli?: readonly Ostacolo[];
  /** Oggetto da ignorare nel calcolo del passo (quello dell'azione). */
  ignoraOstacoloId?: string | null;
  // Dati del comando, dell'oggetto e del tocco.
  azioneId?: AzioneStanzaId;
  oggettoId?: string;
  destinazione?: Posizione;
  puntoTocco?: Posizione;
  oggettoPosizione?: Posizione;
  latoDeviazione?: 'sinistra' | 'destra';
  // Interruttori aggiornabili con lo stesso passo.
  interruttori?: Partial<InterruttoriMotore>;
}

export interface UsciteMotore {
  posa: PosaMotore;
  espressione: StanzaExpression;
  destinazione: Posizione | null;
  annulla: boolean;
  avvisi: AvvisoMotore[];
  regola: RegolaMotore | null;
  ignorato: boolean;
  nascosto: boolean;
  oggettiAttivi: boolean;
  sguardo: Posizione | null;
  guardaVerso: GuardaVerso;
  girato: boolean;
  deviazione: Deviazione;
  posizione: Posizione;
  azioneId: AzioneStanzaId | null;
  oggettoId: string | null;
  fase: FaseMotore;
  motivoAnnullo: MotivoAnnullo | null;
  cameraSegue: boolean;
}

export interface EsitoMotore {
  stato: StatoMotore;
  uscite: UsciteMotore;
}

export const STATO_INIZIALE: Readonly<StatoMotore> = {
  interruttori: INTERRUTTORI_DEFAULT,
  contesto: CONTESTO_DEFAULT,
  posizione: CENTRO,
  destinazione: null,
  fase: 'fermo',
  azioneId: null,
  oggettoId: null,
  posa: 'idle',
  espressione: 'felice',
  ultimaRegola: null,
};

// ---------------------------------------------------------------------------
// Parametri booleani derivati dall'azione (sezioni 5 e 6 del documento).
// ---------------------------------------------------------------------------

export interface ParametriPosa {
  deveSedersi: boolean;
  devePrendere: boolean;
  deveBallare: boolean;
  deveSaltare: boolean;
  deveSalutare: boolean;
  deveEssereBravo: boolean;
}

export interface ParametriEspressione {
  deveEssereFelice: boolean;
  deveStareCalmo: boolean;
  deveEssereSorpreso: boolean;
  deveAscoltare: boolean;
}

function azioneDi(id: AzioneStanzaId | null | undefined) {
  if (!id) return undefined;
  return AZIONI_STANZA.find((azione) => azione.id === id);
}

/** VERO se l'id è una delle 17 azioni delle Stanze. */
export function azioneStanzaValida(id: string): id is AzioneStanzaId {
  return AZIONI_STANZA.some((azione) => azione.id === id);
}

/** Parametri VERO/FALSO della posa per l'azione scelta. */
export function parametriPosa(azioneId: AzioneStanzaId): ParametriPosa {
  const movimento = azioneDi(azioneId)?.movimento;
  return {
    deveSedersi: movimento === 'sitting',
    devePrendere: movimento === 'pick_object',
    deveBallare: movimento === 'dance',
    deveSaltare: movimento === 'jump',
    deveSalutare: movimento === 'wave',
    deveEssereBravo: movimento === 'bravo',
  };
}

/** Parametri VERO/FALSO dell'espressione per l'azione scelta. */
export function parametriEspressione(azioneId: AzioneStanzaId): ParametriEspressione {
  const espressione = azioneDi(azioneId)?.espressione;
  return {
    deveEssereFelice: espressione === 'felice',
    deveStareCalmo: espressione === 'calmo',
    deveEssereSorpreso: espressione === 'sorpreso',
    deveAscoltare: espressione === 'ascolta',
  };
}

// ---------------------------------------------------------------------------
// Piccoli aiutanti puri (nessuna mutazione dell'input).
// ---------------------------------------------------------------------------

function copiaPosizione(p: Posizione): Posizione {
  return { x: p.x, z: p.z };
}

function posizioneFinita(p: Posizione): boolean {
  return Number.isFinite(p.x) && Number.isFinite(p.z);
}

/** VERO se il punto resta nel pavimento della stanza. */
export function posizioneDentroLimiti(p: Posizione): boolean {
  return (
    posizioneFinita(p) &&
    p.x >= LIMITI_PAVIMENTO.minX && p.x <= LIMITI_PAVIMENTO.maxX &&
    p.z >= LIMITI_PAVIMENTO.minZ && p.z <= LIMITI_PAVIMENTO.maxZ
  );
}

function limitaPosizione(p: Posizione): Posizione {
  if (!posizioneFinita(p)) return copiaPosizione(CENTRO);
  return {
    x: Math.max(LIMITI_PAVIMENTO.minX, Math.min(LIMITI_PAVIMENTO.maxX, p.x)),
    z: Math.max(LIMITI_PAVIMENTO.minZ, Math.min(LIMITI_PAVIMENTO.maxZ, p.z)),
  };
}

function stessaPosizione(a: Posizione, b: Posizione): boolean {
  return a.x === b.x && a.z === b.z;
}

// ---------------------------------------------------------------------------
// Geometria della stanza: ostacoli, limiti, punto davanti all'oggetto, passo.
// Lo stesso calcolo (calcolaPasso) serve P14/P15 e S6: un solo punto di verità.
// ---------------------------------------------------------------------------

export interface Ostacolo {
  id?: string;
  x: number;
  z: number;
  r: number;
}

export const RAGGIO_ROBOT_STANZE = RAGGIO_INGOMBRO_BASE * SCALA_STANZE;

/** Raggio del cerchio di ingombro (robot + oggetto) per la scala indicata. */
export function raggioOstacolo(scala: number = SCALA_STANZE): number {
  return RAGGIO_INGOMBRO_BASE * scala + MARGINE_OGGETTO;
}

/** VERO se il punto cade dentro il cerchio dell'ostacolo. */
export function puntoDentroOstacolo(p: Posizione, o: Ostacolo): boolean {
  const dx = p.x - o.x;
  const dz = p.z - o.z;
  return dx * dx + dz * dz < o.r * o.r;
}

/** VERO se il punto è nel pavimento e fuori da tutti i cerchi degli ostacoli. */
export function posizioneLibera(
  p: Posizione,
  ostacoli: readonly Ostacolo[] = [],
  ignoraId?: string | null
): boolean {
  if (!posizioneDentroLimiti(p)) return false;
  return ostacoli.every((o) => (ignoraId && o.id === ignoraId) || !puntoDentroOstacolo(p, o));
}

/** Riporta un punto dentro il pavimento e fuori dai cerchi degli ostacoli. */
export function respingiOstacoli(
  p: Posizione,
  ostacoli: readonly Ostacolo[] = [],
  ignoraId?: string | null
): Posizione {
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
        if (d < 0.0001) { dx = 0; dz = 1; d = 1; }
        // Un pelo oltre il bordo: evita che l'arrotondamento lasci il punto
        // matematicamente "sul cerchio" e ancora dentro per il confronto stretto.
        const rb = o.r + 1e-6;
        px = Math.max(LIMITI_PAVIMENTO.minX, Math.min(LIMITI_PAVIMENTO.maxX, o.x + (dx / d) * rb));
        pz = Math.max(LIMITI_PAVIMENTO.minZ, Math.min(LIMITI_PAVIMENTO.maxZ, o.z + (dz / d) * rb));
        mosso = true;
      }
    }
    if (!mosso) break;
  }
  return { x: px, z: pz };
}

/** Punto davanti all'oggetto lato telecamera (z maggiore), fuori dall'ostacolo. */
export function puntoDavantiOggetto(
  oggettoPosizione: Posizione,
  ostacoli: readonly Ostacolo[] = [],
  oggettoId?: string | null,
  scala: number = SCALA_STANZE
): Posizione {
  const r = raggioOstacolo(scala);
  return respingiOstacoli(
    { x: oggettoPosizione.x, z: oggettoPosizione.z + r + PUNTO_DAVANTI_MARGINE },
    ostacoli,
    oggettoId
  );
}

export type MotivoPasso = 'libero' | 'fuori-limiti' | 'ostacolo' | 'deviazione';

export interface EsitoPasso {
  /** VERO se il personaggio può avanzare (anche deviando). */
  libero: boolean;
  /** Posizione raggiunta (sempre dentro i limiti e fuori dagli ostacoli). */
  posizione: Posizione;
  deviazione: Deviazione;
  motivo: MotivoPasso;
}

/**
 * Calcolo unico del passo: limiti del pavimento, respingimento dagli ostacoli
 * e deviazione laterale (prima il lato preferito, poi l'altro).
 */
export function calcolaPasso(
  da: Posizione,
  verso: Posizione,
  ostacoli: readonly Ostacolo[] = [],
  ignoraId?: string | null,
  latoPreferito?: 'sinistra' | 'destra'
): EsitoPasso {
  if (!posizioneFinita(verso)) {
    return { libero: false, posizione: copiaPosizione(da), deviazione: 'nessuna', motivo: 'fuori-limiti' };
  }
  const limitato = limitaPosizione(verso);
  const fuori = !stessaPosizione(limitato, verso);
  if (posizioneLibera(limitato, ostacoli, ignoraId)) {
    return {
      libero: true,
      posizione: limitato,
      deviazione: 'nessuna',
      motivo: fuori ? 'fuori-limiti' : 'libero',
    };
  }
  // Deviazione laterale: perpendicolare alla direzione del passo.
  const dx = limitato.x - da.x;
  const dz = limitato.z - da.z;
  const lunghezza = Math.hypot(dx, dz);
  if (lunghezza > 0.0001) {
    const ordine: Array<'sinistra' | 'destra'> = latoPreferito === 'destra'
      ? ['destra', 'sinistra']
      : ['sinistra', 'destra'];
    for (const lato of ordine) {
      const segno = lato === 'sinistra' ? 1 : -1;
      const candidato = {
        x: limitato.x + (-dz / lunghezza) * DEVIAZIONE_LATERALE * segno,
        z: limitato.z + (dx / lunghezza) * DEVIAZIONE_LATERALE * segno,
      };
      if (posizioneLibera(candidato, ostacoli, ignoraId)) {
        return { libero: true, posizione: candidato, deviazione: lato, motivo: 'deviazione' };
      }
    }
  }
  // Nessuna via libera: si resta al bordo dell'ostacolo, mai dentro.
  return {
    libero: false,
    posizione: respingiOstacoli(limitato, ostacoli, ignoraId),
    deviazione: 'nessuna',
    motivo: 'ostacolo',
  };
}

/**
 * VERO se lo spostamento del dito (in pixel) supera la soglia di 8 px:
 * oltre questa soglia, durante un'azione, scatta P4 (trascinamento).
 */
export function oltreSogliaTrascinamento(spostamentoPx: number): boolean {
  return Number.isFinite(spostamentoPx) && Math.abs(spostamentoPx) > SOGLIA_TRASCINAMENTO_PX;
}

export interface PercezioneOggetto2D {
  /** Distanza in linea d'aria nel piano x/z. */
  distanza: number;
  /** Angolo rispetto alla direzione dello sguardo, in gradi (-180..180). */
  angoloRelativo: number;
  /** Entro il raggio di percezione e dentro il cono visivo (120° in tutto). */
  inVista: boolean;
  /** Entro la distanza ravvicinata (0,8 unità). */
  vicino: boolean;
  /** Nella direzione in cui guarda (metà del cono visivo, ±60°). */
  davanti: boolean;
  /** Alle spalle (oltre 120° dalla direzione dello sguardo). */
  dietro: boolean;
}

/**
 * Approssimazione 2D della percezione: da posizione e direzione dello sguardo
 * (in gradi: 0 = verso z positivo, 90 = verso x positivo) calcola i parametri
 * VERO/FALSO S3-S5 per un oggetto nella stanza. Non è un cono visivo della
 * testa e non conosce i mobili non toccabili.
 */
export function percezione2D(
  posizione: Posizione,
  direzioneGradi: number,
  oggetto: Posizione
): PercezioneOggetto2D {
  const dx = oggetto.x - posizione.x;
  const dz = oggetto.z - posizione.z;
  const distanza = Math.hypot(dx, dz);
  let angoloRelativo = 0;
  if (distanza > 0.0001) {
    const versoOggetto = (Math.atan2(dx, dz) * 180) / Math.PI;
    angoloRelativo = ((versoOggetto - direzioneGradi + 540) % 360) - 180;
  }
  const metaCono = CONO_VISIVO_GRADI / 2;
  const assoluto = Math.abs(angoloRelativo);
  return {
    distanza,
    angoloRelativo,
    inVista: distanza <= RAGGIO_PERCEZIONE && assoluto <= metaCono,
    vicino: distanza <= DISTANZA_VICINA,
    davanti: assoluto <= metaCono,
    dietro: assoluto > CONO_VISIVO_GRADI,
  };
}

/** Scala del personaggio: 0,32 nelle Stanze (se l'interruttore è acceso), 1 altrove. */
export function scalaPersonaggio(interruttori: InterruttoriMotore = INTERRUTTORI_DEFAULT): number {
  return interruttori.scalaRidotta ? SCALA_STANZE : 1;
}

function posaPerAzione(azioneId: AzioneStanzaId | null): PosaMotore {
  if (!azioneId) return 'idle';
  return azioneDi(azioneId)?.movimento ?? 'idle';
}

function espressionePerAzione(
  azioneId: AzioneStanzaId | null,
  attuale: StanzaExpression,
  esprimeEmozioni: boolean
): StanzaExpression {
  if (!esprimeEmozioni || !azioneId) return attuale;
  return azioneDi(azioneId)?.espressione ?? attuale;
}

// ---------------------------------------------------------------------------
// Funzione principale: riduci(stato, evento) -> nuovo stato + uscite.
// ---------------------------------------------------------------------------

export function riduci(stato: Readonly<StatoMotore>, evento: EventoMotore = {}): EsitoMotore {
  const interruttori: InterruttoriMotore = { ...stato.interruttori, ...(evento.interruttori ?? {}) };
  const contesto: ContestoMotore = {
    inScena: evento.inScena ?? stato.contesto.inScena,
    inStanza: evento.inStanza ?? stato.contesto.inStanza,
    appVisibile: evento.appVisibile ?? stato.contesto.appVisibile,
    percezioneAttiva: evento.percezioneAttiva ?? stato.contesto.percezioneAttiva,
  };

  // Stato di lavoro: copia, così l'input non viene mai modificato.
  const s: StatoMotore = {
    interruttori,
    contesto,
    posizione: copiaPosizione(stato.posizione),
    destinazione: stato.destinazione ? copiaPosizione(stato.destinazione) : null,
    fase: stato.fase,
    azioneId: stato.azioneId,
    oggettoId: stato.oggettoId,
    posa: stato.posa,
    espressione: stato.espressione,
    ultimaRegola: stato.ultimaRegola,
  };

  const azioneInCorso = s.fase === 'andata' || s.fase === 'gesto' || s.fase === 'ritorno';
  const camminataInCorso = s.fase === 'cammino' || s.fase === 'rientro';
  const cammina = camminataInCorso || s.fase === 'andata' || s.fase === 'ritorno';
  const percezione = contesto.percezioneAttiva;
  const ostacoliAttivi = interruttori.collisioni;
  // I parametri di sicurezza mancanti valgono VERO; per bloccarli si passa false.
  const vista = {
    sguardo: null as Posizione | null,
    guardaVerso: 'nessuno' as GuardaVerso,
    girato: false,
    regola: null as RegolaMotore | null,
  };

  const creaEsito = (
    regola: RegolaMotore | null,
    extra: Partial<UsciteMotore> = {}
  ): EsitoMotore => {
    s.ultimaRegola = regola;
    const inAzione = s.fase === 'andata' || s.fase === 'gesto' || s.fase === 'ritorno';
    const inCammino = s.fase === 'cammino' || s.fase === 'rientro' || s.fase === 'andata' || s.fase === 'ritorno';
    // Sguardo: prima la percezione (S2-S5), poi la destinazione se guardaDoveVa.
    let sguardo = vista.sguardo ? copiaPosizione(vista.sguardo) : null;
    let guardaVerso: GuardaVerso = vista.guardaVerso;
    let girato = vista.girato;
    if (!sguardo && inCammino && s.destinazione && interruttori.guardaDoveVa) {
      sguardo = copiaPosizione(s.destinazione);
      guardaVerso = 'destinazione';
      girato = true;
    }
    const uscite: UsciteMotore = {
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
      deviazione: 'nessuna',
      posizione: copiaPosizione(s.posizione),
      azioneId: s.azioneId,
      oggettoId: s.oggettoId,
      fase: s.fase,
      motivoAnnullo: null,
      cameraSegue: interruttori.seguiCamera && inCammino,
      ...extra,
    };
    return { stato: s, uscite };
  };

  const azzeraAzione = (versoCentro: boolean): void => {
    s.fase = 'fermo';
    s.azioneId = null;
    s.oggettoId = null;
    s.destinazione = null;
    s.posa = 'idle';
    s.espressione = 'felice';
    if (versoCentro) s.posizione = copiaPosizione(CENTRO);
  };

  // --- Sicurezza P1-P5 -----------------------------------------------------

  // P1 FERMO_SICURO: fuori scena non si vede nulla.
  if (!contesto.inScena) {
    azzeraAzione(true);
    return creaEsito('P1', { nascosto: true, annulla: true });
  }

  // P2 IGNORA_ROBOT: toccarsi addosso non è un comando.
  if (evento.toccoRobot) {
    return creaEsito('P2', { ignorato: true });
  }

  // P4 ANNULLA: cambio stanza, scheda chiusa, annullo esplicito, background
  // o trascinamento del dito oltre la soglia mentre l'azione è in corso.
  const trascina = evento.trascinamento === true
    || (evento.spostamentoPx !== undefined && oltreSogliaTrascinamento(evento.spostamentoPx));
  // ¬appVisibile conta solo quando la scheda PASSA in secondo piano
  // (visibilityState non visibile), non al ritorno in primo piano.
  const vaInBackground = stato.contesto.appVisibile && !contesto.appVisibile;
  const motivo: MotivoAnnullo | null = evento.cambiaStanza
    ? 'cambia-stanza'
    : evento.schedaChiusa
      ? 'scheda-chiusa'
      : evento.annullaRichiesto
        ? 'annulla-richiesto'
        : (vaInBackground && interruttori.annullaSuBackground)
          ? 'background'
          : trascina
            ? 'trascinamento'
            : null;

  if (azioneInCorso && motivo) {
    azzeraAzione(true);
    return creaEsito('P4', {
      annulla: true,
      motivoAnnullo: motivo,
      avvisi: ['azione-annullata'],
      oggettiAttivi: true,
    });
  }

  // Rete di sicurezza anche per il cammino libero: si torna al centro.
  if (camminataInCorso && motivo) {
    azzeraAzione(true);
    return creaEsito('P4', {
      annulla: true,
      motivoAnnullo: motivo,
      avvisi: ['azione-annullata'],
      oggettiAttivi: true,
    });
  }

  // P5 FINE_SICUREZZA: la rete di sicurezza del timer annulla e avvisa il pannello.
  if (azioneInCorso && evento.tempoScaduto) {
    azzeraAzione(true);
    return creaEsito('P5', {
      annulla: true,
      motivoAnnullo: 'tempo-scaduto',
      avvisi: ['tempo-scaduto', 'azione-annullata'],
      oggettiAttivi: true,
    });
  }

  // P3 IGNORA_SECONDO_TOCCO: durante un'azione un tocco non la interrompe.
  // P4 (annullo esplicito) e P5 (timer di sicurezza) vengono prima: un
  // secondo tocco non deve impedire l'annullo, nemmeno se arriva insieme
  // alla scadenza del timer (vedi progetto §5.1).
  if (azioneInCorso && (evento.toccoOggetto || evento.toccoPavimento || evento.comandoValido)) {
    if (!motivo) {
      return creaEsito('P3', { ignorato: true, avvisi: ['azione-in-corso'] });
    }
  }

  // --- Percezione S1-S8 -----------------------------------------------------

  const ostacoli = evento.ostacoli ?? [];
  const ignoraId = evento.ignoraOstacoloId ?? null;
  const posizioneOggetto = evento.oggettoPosizione ?? null;
  const guardaOggetto = posizioneOggetto ? copiaPosizione(posizioneOggetto) : null;

  // S8 NON_AMMESSO: tre casi distinti.
  // - oggettoSconosciuto: geometria senza scheda → tocco ignorato, nessun messaggio.
  // - oggettoSenzaAzione: la scheda esiste ma senza azione → si può guardare,
  //   nessuna azione e nessun messaggio (il ponte non ha un canale per dirlo).
  if (percezione && evento.oggettoSconosciuto) {
    return creaEsito('S8', { ignorato: true });
  }
  if (percezione && evento.oggettoSenzaAzione) {
    return creaEsito('S8', {
      ignorato: true,
      ...(guardaOggetto
        ? { sguardo: guardaOggetto, guardaVerso: 'oggetto' as GuardaVerso, girato: true }
        : {}),
    });
  }

  if (percezione) {
    if (evento.toccoOggetto && guardaOggetto) {
      // S2 GUARDA_CHI_LO_TOCCA: si volta verso l'oggetto toccato prima di incamminarsi.
      vista.sguardo = guardaOggetto;
      vista.guardaVerso = 'oggetto';
      vista.girato = true;
      vista.regola = 'S2';
    } else if (!azioneInCorso && !camminataInCorso && evento.oggettoInVista && guardaOggetto) {
      // S3 OGGETTO_IN_VISTA: lo guarda restando fermo.
      vista.sguardo = guardaOggetto;
      vista.guardaVerso = 'oggetto';
      vista.regola = 'S3';
    } else if (evento.oggettoVicino && !azioneInCorso && guardaOggetto) {
      // S4 OGGETTO_VICINO: lo segue con lo sguardo mentre si sposta.
      vista.sguardo = guardaOggetto;
      vista.guardaVerso = 'oggetto';
      vista.regola = 'S4';
    } else if (evento.oggettoDietro && !evento.oggettoDavanti) {
      // S5 OGGETTO_DIETRO: si gira verso chi lo chiama.
      vista.sguardo = guardaOggetto;
      vista.guardaVerso = 'dietro';
      vista.girato = true;
      vista.regola = 'S5';
    }
  } else if (
    evento.oggettoInVista || evento.oggettoVicino || evento.oggettoDavanti ||
    evento.oggettoDietro || evento.oggettoInVista === false || evento.toccoOggetto
  ) {
    // S1 PERCEZIONE_SPENTA: resta in idle, nessuno sguardo automatico.
    vista.sguardo = null;
    vista.guardaVerso = 'nessuno';
    vista.girato = false;
    vista.regola = 'S1';
  }

  // S7b META_NON_RAGGIUNGIBILE: si ferma nel punto libero più vicino, senza cicli.
  if (camminataInCorso && evento.destinazioneNonRaggiungibile) {
    const punto = s.destinazione
      ? respingiOstacoli(s.destinazione, ostacoli, ignoraId)
      : copiaPosizione(s.posizione);
    azzeraAzione(false);
    s.posizione = punto;
    return creaEsito('S7b', {
      ignorato: true,
      avvisi: ['destinazione-non-raggiungibile'],
      oggettiAttivi: true,
    });
  }

  // --- Movimento: avvio P6-P8 ----------------------------------------------

  const chiedeAzione = !azioneInCorso && (evento.toccoOggetto === true || evento.comandoValido === true);
  const chiedeCammino = !azioneInCorso && !chiedeAzione && evento.toccoPavimento === true && !evento.toccoOggetto;
  const chiedeCentro = !azioneInCorso && !chiedeAzione && !chiedeCammino && evento.richiestaCentro === true;
  const vuoleIniziare = chiedeAzione || chiedeCammino || chiedeCentro;

  // S7 SENZA_SPAZIO: non inizia un giro che lo farebbe finire contro un mobile.
  if (percezione && vuoleIniziare && evento.spazioLibero === false) {
    return creaEsito('S7', { ignorato: true, avvisi: ['spazio-insufficiente'] });
  }

  // P6 INIZIA_AZIONE
  if (chiedeAzione) {
    const idAzione = evento.azioneId;
    const ammesso = evento.oggettoAmmesso === true && idAzione !== undefined && azioneStanzaValida(idAzione);
    if (!ammesso) {
      return creaEsito(null, { ignorato: true, avvisi: ['oggetto-non-ammesso'] });
    }
    const destinazione = evento.destinazione
      ? respingiOstacoli(evento.destinazione, ostacoli, evento.oggettoId ?? null)
      : posizioneOggetto
        ? puntoDavantiOggetto(posizioneOggetto, ostacoli, evento.oggettoId ?? null)
        : copiaPosizione(s.posizione);
    s.fase = 'andata';
    s.azioneId = idAzione;
    s.oggettoId = evento.oggettoId ?? s.oggettoId;
    s.destinazione = destinazione;
    s.posa = 'walking';
    if (interruttori.esprimeEmozioni) s.espressione = 'felice';
    return creaEsito('P6');
  }

  // P7 INIZIA_CAMMINO
  if (chiedeCammino) {
    if (!interruttori.toccoLibero) {
      return creaEsito(null, { ignorato: true });
    }
    const puntoTocco = evento.puntoTocco ?? evento.destinazione ?? copiaPosizione(s.posizione);
    if (!posizioneFinita(puntoTocco)) {
      return creaEsito(null, { ignorato: true, avvisi: ['limite-pavimento'] });
    }
    const esitoPasso = calcolaPasso(
      s.posizione,
      puntoTocco,
      interruttori.collisioni ? ostacoli : [],
      ignoraId,
      evento.latoDeviazione
    );
    s.fase = 'cammino';
    s.azioneId = null;
    s.oggettoId = null;
    s.destinazione = copiaPosizione(esitoPasso.posizione);
    s.posa = 'walking';
    return creaEsito('P7', {
      deviazione: esitoPasso.deviazione,
      ignorato: !esitoPasso.libero,
      avvisi: esitoPasso.libero ? [] : ['via-ostruita'],
    });
  }

  // P8 TORNA_AL_CENTRO
  if (chiedeCentro) {
    const centro = copiaPosizione(CENTRO);
    const esitoPasso = calcolaPasso(
      s.posizione,
      centro,
      interruttori.collisioni ? ostacoli : [],
      ignoraId,
      evento.latoDeviazione
    );
    s.fase = 'cammino';
    s.azioneId = null;
    s.oggettoId = null;
    s.destinazione = esitoPasso.libero ? centro : copiaPosizione(esitoPasso.posizione);
    s.posa = 'walking';
    return creaEsito('P8', {
      deviazione: esitoPasso.deviazione,
      ignorato: !esitoPasso.libero,
      avvisi: esitoPasso.libero ? [] : ['via-ostruita'],
    });
  }

  // --- Movimento: passo P14, P15 e sguardo P16 -----------------------------

  if (evento.cambiaPosizione === true) {
    const candidato = evento.passo ? copiaPosizione(evento.passo) : copiaPosizione(s.posizione);
    const ostacoliPasso = interruttori.collisioni ? ostacoli : [];
    let esitoPasso = calcolaPasso(s.posizione, candidato, ostacoliPasso, ignoraId, evento.latoDeviazione);
    if (evento.viaLibera === false) {
      // Ostacolo dichiarato dal chiamante: ci si ferma al bordo, senza deviare.
      esitoPasso = {
        libero: false,
        posizione: posizioneDentroLimiti(candidato)
          ? respingiOstacoli(candidato, ostacoliPasso, ignoraId)
          : respingiOstacoli(s.posizione, ostacoliPasso, ignoraId),
        deviazione: 'nessuna',
        motivo: 'ostacolo',
      };
    }
    s.posizione = copiaPosizione(esitoPasso.posizione);
    // S6 VIA_OSTRUITA: stessa deviazione di P15, calcolo unico (calcolaPasso).
    if (esitoPasso.libero) {
      const regola: RegolaMotore = camminataInCorso && esitoPasso.deviazione !== 'nessuna' ? 'S6' : 'P14';
      return creaEsito(regola, { deviazione: esitoPasso.deviazione });
    }
    return creaEsito('P15', {
      deviazione: esitoPasso.deviazione,
      ignorato: true,
      avvisi: ['via-ostruita'],
    });
  }

  // --- Gesto P9-P13 ---------------------------------------------------------

  // P9 ARRIVO_ALL_OGGETTO: posa ed espressione dell'azione scelta.
  if (s.fase === 'andata' && evento.obiettivoRaggiunto) {
    s.fase = 'gesto';
    if (s.destinazione) s.posizione = copiaPosizione(s.destinazione);
    s.destinazione = null;
    s.posa = posaPerAzione(s.azioneId);
    s.espressione = espressionePerAzione(s.azioneId, s.espressione, interruttori.esprimeEmozioni);
    if (percezione && guardaOggetto) {
      vista.sguardo = guardaOggetto;
      vista.guardaVerso = 'oggetto';
      vista.girato = true;
    }
    return creaEsito('P9');
  }

  // P10 GESTO_IN_CORSO: tiene la posa e l'espressione scelta.
  if (s.fase === 'gesto' && evento.gestoInCorso) {
    return creaEsito('P10');
  }

  // P11 FINE_GESTO: posa walking, ritorno verso il centro.
  if (s.fase === 'gesto' && evento.gestoFinito) {
    if (!interruttori.tornaAlCentro) {
      // Interruttore spento: l'azione si conclude sul posto.
      s.fase = 'fermo';
      s.azioneId = null;
      s.oggettoId = null;
      s.destinazione = null;
      s.posa = 'idle';
      if (interruttori.esprimeEmozioni) s.espressione = 'felice';
      return creaEsito('P12', { avvisi: ['azione-conclusa'], oggettiAttivi: true });
    }
    s.fase = 'ritorno';
    s.destinazione = copiaPosizione(CENTRO);
    s.posa = 'walking';
    if (interruttori.esprimeEmozioni) s.espressione = 'felice';
    return creaEsito('P11');
  }

  // P12 RIENTRO: azione finita, posa idle, avvisa il pannello.
  if (s.fase === 'ritorno' && evento.ritornoFinito && evento.dentroLimiti !== false) {
    azzeraAzione(true);
    return creaEsito('P12', { avvisi: ['azione-conclusa'], oggettiAttivi: true });
  }

  // P13 FINE_CAMMINO: posa idle.
  if (camminataInCorso && evento.camminoFinito) {
    s.fase = 'fermo';
    s.destinazione = null;
    s.posa = 'idle';
    return creaEsito('P13');
  }

  // P16 SGUARDO: mentre cammina guarda la destinazione (se guardaDoveVa).
  if (camminataInCorso && s.destinazione && interruttori.guardaDoveVa && !evento.camminoFinito) {
    return creaEsito('P16');
  }

  // --- Riposo P17 -----------------------------------------------------------

  // Nessun nuovo evento durante un gesto o un viaggio: si prosegue.
  if (s.fase === 'gesto') {
    return creaEsito('P10');
  }
  if (azioneInCorso || camminataInCorso) {
    return creaEsito(vista.regola ?? 'P17');
  }
  s.posa = 'idle';
  if (interruttori.esprimeEmozioni && !vista.regola) s.espressione = 'felice';
  return creaEsito(vista.regola ?? 'P17');
}
