// Stanze Robottino (22 dic 2026): nove stanze con oggetti 3D toccabili e
// sedici azioni, una alla volta. Logica pura, nessuna rete e nessun dato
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
  azioneId: AzioneStanzaId;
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
      { id: 'piatto', label: 'Piatto', azioneId: 'mangiare' },
      { id: 'bicchiere', label: 'Bicchiere', azioneId: 'bere' },
    ],
  },
  {
    id: 'gioco', label: 'Sala giochi', sceneId: 'gioco', background: 'salotto-moderno',
    intro: 'Siamo in sala giochi: tocca la palla per giocare o i blocchi per costruire.',
    oggetti: [
      { id: 'palla', label: 'Palla', azioneId: 'giocare' },
      { id: 'blocchi', label: 'Blocchi', azioneId: 'costruire' },
    ],
  },
  {
    id: 'bagno', label: 'Bagno', sceneId: 'bagno', background: 'studio-domestico',
    intro: 'Siamo in bagno: tocca il gabinetto per fare il bagno o il lavandino per lavarti le mani.',
    oggetti: [
      { id: 'gabinetto', label: 'Gabinetto', azioneId: 'usare_bagno' },
      { id: 'lavandino', label: 'Lavandino', azioneId: 'lavarsi' },
    ],
  },
  {
    id: 'camera', label: 'Camera', sceneId: 'camera-stanze', background: 'camera-letto',
    intro: 'Siamo in camera: tocca il letto per dormire.',
    oggetti: [
      { id: 'letto', label: 'Letto', azioneId: 'dormire' },
    ],
  },
  {
    id: 'giardino', label: 'Giardino', sceneId: 'giardino-stanze', background: 'giardino-parco',
    intro: 'Siamo in giardino: tocca l’annaffiatoio o l’albero di mele.',
    oggetti: [
      { id: 'annaffiatoio', label: 'Annaffiatoio', azioneId: 'annaffiare' },
      { id: 'albero', label: 'Albero di mele', azioneId: 'raccogliere' },
    ],
  },
  {
    id: 'biblioteca', label: 'Biblioteca', sceneId: 'biblioteca-stanze', background: 'biblioteca-elegante',
    intro: 'Siamo in biblioteca: tocca il libro per leggere o lo scaffale per ordinare.',
    oggetti: [
      { id: 'libro', label: 'Libro', azioneId: 'leggere' },
      { id: 'scaffale', label: 'Scaffale', azioneId: 'ordinare' },
    ],
  },
  {
    id: 'officina', label: 'Officina', sceneId: 'officina-stanze', background: 'studio-domestico',
    intro: 'Siamo in officina: tocca il piccolo robot per ripararlo o il tavolo per dipingere.',
    oggetti: [
      { id: 'robot-Officina', label: 'Piccolo robot', azioneId: 'riparare' },
      { id: 'tavolo-pittura', label: 'Tavolo da pittura', azioneId: 'dipingere' },
    ],
  },
  {
    id: 'spiaggia', label: 'Spiaggia', sceneId: 'spiaggia-stanze', background: 'spiaggia-tropicale',
    intro: 'Siamo in spiaggia: tocca la sabbia per fare un castello o la barchetta per navigare.',
    oggetti: [
      { id: 'sabbia-castello', label: 'Sabbia', azioneId: 'fare_castello' },
      { id: 'barchetta', label: 'Barchetta', azioneId: 'navigare' },
    ],
  },
  {
    id: 'spazio', label: 'Spazio', sceneId: 'spazio-stanze', background: 'ambiente-spaziale',
    intro: 'Siamo nello spazio: tocca il pianeta per esplorare o l’alieno per salutare.',
    oggetti: [
      { id: 'pianeta', label: 'Pianeta', azioneId: 'esplorare' },
      { id: 'alieno', label: 'Alieno', azioneId: 'salutare_aliene' },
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

const PAROLE_AZIONE: Record<AzioneStanzaId, string[]> = {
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

const PAROLE_STANZA: Record<StanzaId, string[]> = {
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
