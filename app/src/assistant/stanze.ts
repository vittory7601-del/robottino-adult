// Stanze Robottino (22 dic 2026): nove stanze con oggetti 3D toccabili e
// diciassette azioni, una alla volta. Questo file è il catalogo unico: da
// qui vengono generati l'elenco per il ponte e quello iniettato nella scena 3D. Logica pura, nessuna rete e nessun dato
// personale salvato. Il prototipo originale non era disponibile nel
// repository: stanze, oggetti e frasi sono ricostruiti dal piano
// docs/STANZE-ROBOTTINO-ANALISI.md e restano facili da cambiare qui.

export type StanzaId =
  | 'cucina' | 'gioco' | 'bagno' | 'camera'
  | 'giardino' | 'biblioteca' | 'officina' | 'spiaggia' | 'spazio';

export type AzioneStanzaId =
  | 'mangiare' | 'bere' | 'giocare' | 'costruire' | 'lavarsi' | 'dormire' | 'usare_bagno'
  | 'annaffiare' | 'raccogliere' | 'leggere' | 'ordinare'
  | 'riparare' | 'dipingere' | 'fare_castello' | 'navigare'
  | 'esplorare' | 'salutare_aliene';

export type StanzaExpression = 'felice' | 'calmo' | 'sorpreso' | 'ascolta' | 'parla';

export type StanzaMotion =
  | 'wave' | 'dance' | 'jump' | 'bow' | 'bravo' | 'hug'
  | 'walking' | 'sitting' | 'pick_object';

export interface AzioneStanza {
  id: AzioneStanzaId;
  label: string;
  /** Frase breve detta quando Robottino arriva all'oggetto. */
  frase: string;
  espressione: StanzaExpression;
  movimento: StanzaMotion;
  /** Durata dell'azione sul posto, in millisecondi. */
  durataMs: number;
}

export interface OggettoStanza {
  id: string;
  label: string;
  /** Assente = oggetto senza azione (si può guardare, non parte nulla). */
  azioneId?: AzioneStanzaId;
  /**
   * Riquadro toccabile in 3D (centro x/y/z e dimensioni w/h/d): è il
   * bersaglio del raycaster e, per i nuovi oggetti, anche il riquadro
   * colorato disegnato dal catalogo. Per i 17 esistenti corrisponde al
   * volume invisibile che avvolge la geometria scritta a mano nella stanza.
   */
  tocco: ToccoOggettoStanza;
  /**
   * Centro dell'ingombro (cerchio ostacolo) e riferimento per il punto di
   * arrivo davanti all'oggetto. Se manca si usa il centro del tocco.
   */
  punto?: { x: number; z: number };
  /** 'disegno' (default) = geometria scritta a mano nella stanza; 'box' = riquadro colorato generato dal catalogo. */
  disegno?: 'disegno' | 'box';
  colore?: string;
  /** Se vero (default) è un ostacolo per il movimento: raggio 0.22*scala + 0.26. */
  ostacolo?: boolean;
  /** Se vero (default) Robottino lo guarda quando è nel suo campo visivo. */
  sguardo?: boolean;
}

export interface ToccoOggettoStanza {
  x: number;
  y: number;
  z: number;
  w: number;
  h: number;
  d: number;
}

export interface Stanza {
  id: StanzaId;
  label: string;
  /** Identificativo della scena 3D disegnata dalla scheda avatar. */
  sceneId: string;
  /** Sfondo galleria esistente, usato dietro la scena 3D. */
  background: string;
  intro: string;
  oggetti: OggettoStanza[];
}

export const AZIONI_STANZA: AzioneStanza[] = [
  {
    id: 'mangiare', label: 'Mangiare', frase: 'Buon appetito! Mi siedo a tavola e mangio piano.',
    espressione: 'felice', movimento: 'sitting', durataMs: 2600,
  },
  {
    id: 'bere', label: 'Bere', frase: 'Bevo un sorso d’acqua: fa bene alla giornata.',
    espressione: 'felice', movimento: 'bravo', durataMs: 2600,
  },
  {
    id: 'giocare', label: 'Giocare', frase: 'Che bello giocare! Lancia la palla e ridiamo insieme.',
    espressione: 'felice', movimento: 'jump', durataMs: 1800,
  },
  {
    id: 'costruire', label: 'Costruire', frase: 'Impilo i blocchi piano, uno sopra l’altro.',
    espressione: 'sorpreso', movimento: 'pick_object', durataMs: 2800,
  },
  {
    id: 'lavarsi', label: 'Lavarsi', frase: 'Acqua e sapone: laviamoci bene le mani.',
    espressione: 'felice', movimento: 'dance', durataMs: 3000,
  },
  {
    id: 'dormire', label: 'Dormire', frase: 'È ora di riposare: faccio la nanna e chiudo gli occhi.',
    espressione: 'calmo', movimento: 'sitting', durataMs: 2800,
  },
  {
    id: 'usare_bagno', label: 'Fare il bagno', frase: 'Vado nel gabinetto: faccio il bagno con calma e poi mi lavo le mani.',
    espressione: 'calmo', movimento: 'sitting', durataMs: 2800,
  },
  {
    id: 'annaffiare', label: 'Annaffiare', frase: 'Do un po’ d’acqua ai fiori: crescano belli e verdi.',
    espressione: 'felice', movimento: 'pick_object', durataMs: 2600,
  },
  {
    id: 'raccogliere', label: 'Raccogliere', frase: 'Raccolgo una mela matta dal albero, con calma.',
    espressione: 'sorpreso', movimento: 'pick_object', durataMs: 2400,
  },
  {
    id: 'leggere', label: 'Leggere', frase: 'Apro un libro e leggo una pagina tranquilla.',
    espressione: 'ascolta', movimento: 'sitting', durataMs: 3000,
  },
  {
    id: 'ordinare', label: 'Ordinare', frase: 'Rimmetto i libri a posto, uno accanto all’altro.',
    espressione: 'felice', movimento: 'pick_object', durataMs: 2600,
  },
  {
    id: 'riparare', label: 'Riparare', frase: 'Stringo una vite e il piccolo robot torna a funzionare.',
    espressione: 'sorpreso', movimento: 'pick_object', durataMs: 2800,
  },
  {
    id: 'dipingere', label: 'Dipingere', frase: 'Dipinggo un colore chiaro sul legno, piano piano.',
    espressione: 'felice', movimento: 'bravo', durataMs: 2600,
  },
  {
    id: 'fare_castello', label: 'Fare il castello', frase: 'Costruisco un castello di sabbia con due torricelle.',
    espressione: 'felice', movimento: 'pick_object', durataMs: 3000,
  },
  {
    id: 'navigare', label: 'Navigare', frase: 'Salgo sulla barchetta e navigo vicino alla riva.',
    espressione: 'felice', movimento: 'dance', durataMs: 2600,
  },
  {
    id: 'esplorare', label: 'Esplorare', frase: 'Guardo le stelle e esploro il pianeta con curiosità.',
    espressione: 'sorpreso', movimento: 'wave', durataMs: 2800,
  },
  {
    id: 'salutare_aliene', label: 'Salutare gli alieni', frase: 'Ciao, amici delle stelle! Saluto con la mano.',
    espressione: 'felice', movimento: 'wave', durataMs: 2400,
  },
];

export const STANZE: Stanza[] = [
  {
    id: 'cucina', label: 'Cucina', sceneId: 'cucina-stanze', background: 'caffetteria',
    intro: 'Siamo in cucina: tocca il piatto per mangiare o il bicchiere per bere.',
    oggetti: [
      { id: 'piatto', label: 'Piatto', azioneId: 'mangiare',
        tocco: { x: 0.0, y: -0.72, z: -1.72, w: 0.52, h: 0.34, d: 0.46 }, punto: { x: 0.0, z: -0.78 } },
      { id: 'bicchiere', label: 'Bicchiere', azioneId: 'bere',
        tocco: { x: 0.42, y: -0.64, z: -1.74, w: 0.30, h: 0.42, d: 0.34 }, punto: { x: 0.42, z: -0.78 } },
    ],
  },
  {
    id: 'gioco', label: 'Sala giochi', sceneId: 'gioco', background: 'salotto-moderno',
    intro: 'Siamo in sala giochi: tocca la palla per giocare o i blocchi per costruire.',
    oggetti: [
      { id: 'palla', label: 'Palla', azioneId: 'giocare',
        tocco: { x: -1.05, y: -0.93, z: -1.88, w: 0.70, h: 0.70, d: 0.70 }, punto: { x: -1.05, z: -0.72 } },
      { id: 'blocchi', label: 'Blocchi', azioneId: 'costruire',
        tocco: { x: 1.05, y: -0.75, z: -1.88, w: 0.95, h: 0.95, d: 0.65 }, punto: { x: 1.05, z: -0.72 } },
    ],
  },
  {
    id: 'bagno', label: 'Bagno', sceneId: 'bagno', background: 'studio-domestico',
    intro: 'Siamo in bagno: tocca il gabinetto per fare il bagno o il lavandino per lavarti le mani.',
    oggetti: [
      { id: 'gabinetto', label: 'Gabinetto', azioneId: 'usare_bagno',
        tocco: { x: 0.15, y: -0.62, z: -2.05, w: 0.58, h: 0.86, d: 0.58 }, punto: { x: 0.15, z: -0.78 } },
      { id: 'lavandino', label: 'Lavandino', azioneId: 'lavarsi',
        tocco: { x: -1.15, y: -0.62, z: -2.05, w: 1.00, h: 0.80, d: 0.70 }, punto: { x: -1.15, z: -0.72 } },
    ],
  },
  {
    id: 'camera', label: 'Camera', sceneId: 'camera-stanze', background: 'camera-letto',
    intro: 'Siamo in camera: tocca il letto per dormire.',
    oggetti: [
      { id: 'letto', label: 'Letto', azioneId: 'dormire',
        tocco: { x: 1.12, y: -0.82, z: -1.72, w: 1.50, h: 0.36, d: 0.42 }, punto: { x: 1.10, z: -0.72 } },
    ],
  },
  {
    id: 'giardino', label: 'Giardino', sceneId: 'giardino-stanze', background: 'giardino-parco',
    intro: 'Siamo in giardino: tocca l’annaffiatoio o l’albero di mele.',
    oggetti: [
      { id: 'annaffiatoio', label: 'Annaffiatoio', azioneId: 'annaffiare',
        tocco: { x: 0.65, y: -0.82, z: -1.85, w: 0.60, h: 0.55, d: 0.55 }, punto: { x: 0.65, z: -0.78 } },
      { id: 'albero', label: 'Albero di mele', azioneId: 'raccogliere',
        tocco: { x: 1.35, y: -0.55, z: -1.85, w: 0.95, h: 1.10, d: 0.80 }, punto: { x: 1.35, z: -0.85 } },
    ],
  },
  {
    id: 'biblioteca', label: 'Biblioteca', sceneId: 'biblioteca-stanze', background: 'biblioteca-elegante',
    intro: 'Siamo in biblioteca: tocca il libro per leggere o lo scaffale per ordinare.',
    oggetti: [
      { id: 'libro', label: 'Libro', azioneId: 'leggere',
        tocco: { x: 0.85, y: -0.64, z: -1.78, w: 0.65, h: 0.35, d: 0.55 }, punto: { x: 0.85, z: -0.75 } },
      { id: 'scaffale', label: 'Scaffale', azioneId: 'ordinare',
        tocco: { x: -1.05, y: -0.42, z: -2.00, w: 1.80, h: 1.20, d: 0.60 }, punto: { x: -1.05, z: -0.95 } },
    ],
  },
  {
    id: 'officina', label: 'Officina', sceneId: 'officina-stanze', background: 'studio-domestico',
    intro: 'Siamo in officina: tocca il piccolo robot per ripararlo o il tavolo per dipingere.',
    oggetti: [
      { id: 'robot-Officina', label: 'Piccolo robot', azioneId: 'riparare',
        tocco: { x: -0.75, y: -0.52, z: -1.80, w: 0.70, h: 0.75, d: 0.60 }, punto: { x: -0.75, z: -0.78 } },
      { id: 'tavolo-pittura', label: 'Tavolo da pittura', azioneId: 'dipingere',
        tocco: { x: 0.85, y: -0.60, z: -1.80, w: 0.65, h: 0.55, d: 0.55 }, punto: { x: 0.85, z: -0.78 } },
    ],
  },
  {
    id: 'spiaggia', label: 'Spiaggia', sceneId: 'spiaggia-stanze', background: 'spiaggia-tropicale',
    intro: 'Siamo in spiaggia: tocca la sabbia per fare un castello o la barchetta per navigare.',
    oggetti: [
      { id: 'sabbia-castello', label: 'Sabbia', azioneId: 'fare_castello',
        tocco: { x: -1.05, y: -0.92, z: -1.75, w: 0.85, h: 0.65, d: 0.80 }, punto: { x: -1.05, z: -0.72 } },
      { id: 'barchetta', label: 'Barchetta', azioneId: 'navigare',
        tocco: { x: 1.00, y: -0.82, z: -1.85, w: 0.95, h: 0.70, d: 0.70 }, punto: { x: 1.00, z: -0.78 } },
    ],
  },
  {
    id: 'spazio', label: 'Spazio', sceneId: 'spazio-stanze', background: 'ambiente-spaziale',
    intro: 'Siamo nello spazio: tocca il pianeta per esplorare o l’alieno per salutare.',
    oggetti: [
      { id: 'pianeta', label: 'Pianeta', azioneId: 'esplorare',
        tocco: { x: -1.05, y: -0.38, z: -1.90, w: 1.00, h: 1.00, d: 0.90 }, punto: { x: -1.05, z: -0.85 } },
      { id: 'alieno', label: 'Alieno', azioneId: 'salutare_aliene',
        tocco: { x: 1.00, y: -0.45, z: -1.80, w: 0.80, h: 0.95, d: 0.70 }, punto: { x: 1.00, z: -0.78 } },
    ],
  },
];

/** Richiesta di comando recapitata da Chat al pannello Studio (una volta). */
export type RichiestaStanza =
  | { tipo: 'vai'; stanzaId: StanzaId; nonce: number }
  | { tipo: 'azione'; azioneId: AzioneStanzaId; nonce: number }
  | { tipo: 'annulla'; nonce: number };

export const stanzaById = (id: string): Stanza | undefined =>
  STANZE.find((stanza) => stanza.id === id);

export const azioneStanzaById = (id: string): AzioneStanza | undefined =>
  AZIONI_STANZA.find((azione) => azione.id === id);

export function oggettoStanza(stanzaId: string, oggettoId: string): OggettoStanza | undefined {
  return stanzaById(stanzaId)?.oggetti.find((o) => o.id === oggettoId);
}

export function oggettoPerAzione(azioneId: AzioneStanzaId): OggettoStanza | undefined {
  for (const stanza of STANZE) {
    const found = stanza.oggetti.find((o) => o.azioneId === azioneId);
    if (found) return found;
  }
  return undefined;
}

// ---------------------------------------------------------------------------
// Macchina a stati: una sola azione alla volta.
// ---------------------------------------------------------------------------

export type StatoStanza =
  | { status: 'idle' }
  | {
      status: 'running';
      azioneId: AzioneStanzaId;
      stanzaId: StanzaId;
      oggettoId: string;
      avviataIl: number;
    };

export type EsitoAvvio =
  | { ok: true; stato: Extract<StatoStanza, { status: 'running' }> }
  | { ok: false; motivo: 'occupato' | 'non-valida'; messaggio: string; stato: StatoStanza };

export const STATO_INIZIALE: StatoStanza = { status: 'idle' };

/** Tenta di avviare un'azione. Se una è già in corso, la rifiuta e dice quale. */
export function avviaAzione(
  stato: StatoStanza,
  azioneId: AzioneStanzaId,
  stanzaId: StanzaId,
  now: number,
): EsitoAvvio {
  if (stato.status === 'running') {
    const corrente = azioneStanzaById(stato.azioneId);
    return {
      ok: false, motivo: 'occupato', stato,
      messaggio: `Robottino sta già facendo: ${corrente?.label ?? stato.azioneId}. Aspetta che finisca o fermalo.`,
    };
  }
  const azione = azioneStanzaById(azioneId);
  const oggetto = stanzaById(stanzaId)?.oggetti.find((o) => o.azioneId === azioneId);
  if (!azione || !oggetto) {
    return {
      ok: false, motivo: 'non-valida', stato,
      messaggio: 'Questa azione non si può fare in questa stanza.',
    };
  }
  return {
    ok: true,
    stato: { status: 'running', azioneId, stanzaId, oggettoId: oggetto.id, avviataIl: now },
  };
}

/** Chiude l'azione corrente (fine naturale o stop). Idempotente. */
export function concludiAzione(
  stato: StatoStanza,
  azioneId?: AzioneStanzaId,
): StatoStanza {
  if (stato.status !== 'running') return stato;
  if (azioneId && stato.azioneId !== azioneId) return stato;
  return { status: 'idle' };
}

/** Annulla sempre l'eventuale azione in corso (stop, uscita dalla vista, errore). */
export function annullaAzione(_stato: StatoStanza): StatoStanza {
  return { status: 'idle' };
}

export function azioneInCorso(stato: StatoStanza): AzioneStanza | undefined {
  return stato.status === 'running' ? azioneStanzaById(stato.azioneId) : undefined;
}

/** Durata totale dell'azione: avvicinamento + azione + ritorno. */
export function durataTotaleMs(azioneId: AzioneStanzaId): number {
  const azione = azioneStanzaById(azioneId);
  if (!azione) return 0;
  return 900 + azione.durataMs + 900;
}

// ---------------------------------------------------------------------------
// Comandi locali in italiano (testo e voce, nessun servizio online).
// ---------------------------------------------------------------------------

export type ComandoStanza =
  | { tipo: 'vai'; stanzaId: StanzaId }
  | { tipo: 'azione'; azioneId: AzioneStanzaId }
  | { tipo: 'annulla' }
  | { tipo: 'ambiguo'; azioni: AzioneStanzaId[] };

export function normalizzaTesto(raw: string): string {
  return raw
    .toLowerCase()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/[’']/g, ' ')
    .replace(/[^a-z0-9\s]/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();
}

export const PAROLE_AZIONE: Record<AzioneStanzaId, string[]> = {
  mangiare: ['mangia', 'mangiare', 'mangiamo', 'mangio', 'piatto', 'a tavola', 'buon appetito', 'pranzo', 'cena'],
  bere: ['bevi', 'bere', 'beviamo', 'bevo', 'bicchiere', 'sete'],
  giocare: ['gioca', 'giocare', 'giochiamo', 'palla', 'divertiamoci', 'divertirci'],
  costruire: ['costruisci', 'costruire', 'costruiamo', 'blocchi', 'torre', 'impila', 'impilare'],
  lavarsi: ['lavati', 'lavare', 'laviamoci', 'lavarsi', 'lavandino', 'le mani', 'sapone'],
  dormire: ['dormi', 'dormire', 'dormiamo', 'letto', 'nanna', 'riposa', 'riposare', 'sonno'],
  usare_bagno: ['fare il bagno', 'fai il bagno', 'facciamo il bagno', 'gabinetto', 'wc', 'water', 'toilette', 'nel bagno'],
  annaffiare: ['annaffia', 'annaffiare', 'annaffiamo', 'annaffiatoio', 'acqua ai fiori', 'innaffia'],
  raccogliere: ['raccogli', 'raccogliere', 'raccogliamo', 'mela', 'mele', 'albero'],
  leggere: ['leggi', 'leggere', 'leggiamo', 'libro', 'un libro', 'storia'],
  ordinare: ['ordina', 'ordinare', 'ordiniamo', 'scaffale', 'a posto', 'riordina'],
  riparare: ['ripara', 'riparare', 'ripariamo', 'vite', 'aggiusta'],
  dipingere: ['dipingi', 'dipingere', 'dipingiamo', 'dipingo', 'colore', 'pennello'],
  fare_castello: ['castello di sabbia', 'castello', 'sabbia'],
  navigare: ['naviga', 'navigare', 'navighiamo', 'barchetta', 'barca', 'vela'],
  esplorare: ['esplora', 'esplorare', 'esploriamo', 'pianeta', 'stelle'],
  salutare_aliene: ['alieno', 'alieni', 'saluta gli alieni', 'ciao alieni'],
};

const PAROLE_ANNILLA = ['ferma', 'fermati', 'stop', 'annulla', 'basta', 'lascia perdere', 'interrompi'];

export const PAROLE_STANZA: Record<StanzaId, string[]> = {
  cucina: ['cucina'],
  gioco: ['sala giochi', 'stanza giochi', 'stanza dei giochi', 'angolo giochi', 'giochi'],
  bagno: ['bagno', 'bagnetto'],
  camera: ['camera', 'camera da letto', 'stanza da letto'],
  giardino: ['giardino', 'orto', 'parco'],
  biblioteca: ['biblioteca', 'libreria'],
  officina: ['officina', 'laboratorio', 'garage'],
  spiaggia: ['spiaggia', 'mare', 'riva'],
  spazio: ['spazio', 'astronave', 'luna', 'pianeta'],
};

const VERBI_MOVIMENTO = ['vai', 'entra', 'andiamo', 'portami', 'apri', 'entriamo', 'torna', 'vieni'];

function contieneParola(testo: string, parola: string): boolean {
  return ` ${testo} `.includes(` ${parola} `);
}

function trovaAzioni(testo: string): AzioneStanzaId[] {
  return (Object.keys(PAROLE_AZIONE) as AzioneStanzaId[])
    .filter((id) => PAROLE_AZIONE[id].some((parola) => contieneParola(testo, parola)));
}

function trovaStanza(testo: string): StanzaId | undefined {
  return (Object.keys(PAROLE_STANZA) as StanzaId[])
    .find((id) => PAROLE_STANZA[id].some((parola) => contieneParola(testo, parola)));
}

/**
 * Interpreta un comando per le Stanze. Restituisce null se il testo non
 * riguarda le stanze (così Chat può continuare con le sue regole).
 * Con `soloConPrefisso` accetta il comando globale solo se inizia con
 * "stanza" oppure "vai in ..." per non rubare frasi ad altre funzioni.
 */
export function parseStanzaCommand(raw: string, soloConPrefisso = false): ComandoStanza | null {
  const testo = normalizzaTesto(raw);
  if (!testo) return null;
  if (PAROLE_ANNILLA.some((p) => contieneParole(testo, p))) {
    if (!soloConPrefisso || /^(stanza|robottino)\b/.test(testo)) return { tipo: 'annulla' };
    return null;
  }

  // Azioni contestuali esplicite che nominano l'ambiente ("fai il bagno",
  // "vai nel gabinetto"): valutate prima di togliere il nome della stanza,
  // altrimenti "bagno" verrebbe rimosso e l'azione non sarebbe riconosciuta.
  const AZIONI_CONTESTUALI: Array<[RegExp, AzioneStanzaId]> = [
    [/^(?:stanza\s+)?(?:fai|fare|facciamo) il bagno\b/, 'usare_bagno'],
    [/^(?:stanza\s+)?(?:vai|entra|andiamo|portami)\s+(?:nel|nella|al|alla|in)\s+(?:gabinetto|wc|water|toilette)\b/, 'usare_bagno'],
  ];
  for (const [pattern, azioneId] of AZIONI_CONTESTUALI) {
    if (pattern.test(testo)) return { tipo: 'azione', azioneId };
  }

  if (soloConPrefisso && !/^(?:stanza|robottino|vai|entra|andiamo|portami)\b/.test(testo)) {
    // Frasi contestuali esplicite senza prefisso: "dormi nel letto",
    // "mangia in cucina", "fai il bagno", "vai nel gabinetto".
    // Non rubano "dormi" da solo né "stanza di notte" (personalizzazione).
    if (/stanza di notte|stanza del giorno|stanza luminosa|stanza scura/.test(testo)) return null;
    const contesto = /^(?:dormi|mangia|bevi|gioca|leggi|lavati|fai|fa|vai|entra|andiamo|portami|ripara|dipingi|naviga|esplora)\b/.test(testo)
      && (/(?:\b(?:nel|nella|sul|sulla|in|al|alla|con|il|la|lo|gli|le|un|una)\b)/.test(testo));
    if (!contesto) return null;
  }

  // Togliamo il nome della stanza (es. "camera da letto") prima di cercare
  // le azioni, così "vai in camera da letto" non diventa "dormire".
  let senzaStanza = ` ${testo} `;
  let stanza: StanzaId | undefined;
  for (const id of Object.keys(PAROLE_STANZA) as StanzaId[]) {
    for (const frase of [...PAROLE_STANZA[id]].sort((a, b) => b.length - a.length)) {
      if (contieneParole(testo, frase)) {
        stanza = stanza ?? id;
        senzaStanza = senzaStanza.replace(` ${frase} `, ' ');
      }
    }
  }
  const azioni = trovaAzioni(senzaStanza.trim());
  const haVerbo = VERBI_MOVIMENTO.some((v) => contieneParola(testo, v));

  if (azioni.length > 1) return { tipo: 'ambiguo', azioni };
  if (azioni.length === 1) return { tipo: 'azione', azioneId: azioni[0] };
  if (stanza && (haVerbo || /^(?:stanza|robottino)\b/.test(testo) || !soloConPrefisso)) {
    return { tipo: 'vai', stanzaId: stanza };
  }
  return null;
}

function contieneParole(testo: string, frase: string): boolean {
  return ` ${testo} `.includes(` ${frase} `);
}
