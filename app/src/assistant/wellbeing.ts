import { normalizeMemoryText, sensitiveReason } from './memory.ts';

/* Fase 7 — personalità e benessere, tutto locale/offline.
   Dati in IndexedDB separato (fallback localStorage dichiarato in UI):
   non tocca memoria, organizzatore, personalizzazione o sfondi. */

export type Tone = 'dolce' | 'allegro' | 'calmo' | 'professionale';
export type JokeLevel = 0 | 1 | 2 | 3; // nessuna / poche / normale / tante

export interface WellbeingSettings {
  tone: Tone;
  jokeLevel: JokeLevel;
  breathingVoice: boolean;
  waterOptIn: boolean;
  waterEveryMin: number;
  movementOptIn: boolean;
  movementEveryMin: number;
}

export interface RoutineItem { id: string; text: string }
export interface MoodEntry {
  id: string;
  date: string; // YYYY-MM-DD locale
  mood: 1 | 2 | 3 | 4 | 5;
  note?: string;
  createdAt: number;
}
export interface GameScores {
  numberGames: number; numberWins: number; numberBestAttempts?: number;
  quizTotal: number; quizCorrect: number;
  wordGames: number; wordWins: number;
}
export interface WellbeingState {
  settings: WellbeingSettings;
  morning: RoutineItem[];
  evening: RoutineItem[];
  checklistDate: string;
  checklistDone: string[];
  streakLastDate: string;
  streakCount: number;
  streakTotalDays: number;
  mood: MoodEntry[];
  scores: GameScores;
  backend: 'indexeddb' | 'localstorage';
}

export const MAX_ROUTINE_ITEMS = 20;
export const MAX_MOOD_ENTRIES = 365;
export const MAX_WELLBEING_IMPORT_BYTES = 512 * 1024;
export const WATER_REMINDER_TEXT = 'Bere un bicchiere d’acqua';
export const MOVEMENT_REMINDER_TEXT = 'Alzarsi e muoversi un po’';

const DB_NAME = 'robottino-adult-benessere';
const FALLBACK_KEY = 'robottino-adult-benessere-v1';
const TONES: Tone[] = ['dolce', 'allegro', 'calmo', 'professionale'];

export const DEFAULT_SETTINGS: WellbeingSettings = {
  tone: 'dolce', jokeLevel: 2, breathingVoice: false,
  waterOptIn: false, waterEveryMin: 60,
  movementOptIn: false, movementEveryMin: 45,
};
export const DEFAULT_MORNING: RoutineItem[] = [
  { id: 'm-acqua', text: 'Bere un bicchiere d’acqua' },
  { id: 'm-luce', text: 'Aprire le tende e prendere luce' },
  { id: 'm-oggi', text: 'Guardare cosa c’è da fare oggi' },
];
export const DEFAULT_EVENING: RoutineItem[] = [
  { id: 's-domani', text: 'Preparare una cosa per domani' },
  { id: 's-schermo', text: 'Pausa dagli schermi' },
  { id: 's-grata', text: 'Pensare a una cosa bella della giornata' },
];
export const EMPTY_SCORES: GameScores = {
  numberGames: 0, numberWins: 0, quizTotal: 0, quizCorrect: 0, wordGames: 0, wordWins: 0,
};

export function dateKey(d = new Date()): string {
  const p = (n: number) => String(n).padStart(2, '0');
  return `${d.getFullYear()}-${p(d.getMonth() + 1)}-${p(d.getDate())}`;
}
function shiftKey(key: string, days: number): string {
  const [y, m, dd] = key.split('-').map(Number);
  const d = new Date(y, m - 1, dd + days);
  return dateKey(d);
}
function newId(): string {
  return typeof crypto !== 'undefined' && 'randomUUID' in crypto
    ? crypto.randomUUID()
    : `w-${Date.now()}-${Math.random().toString(36).slice(2, 9)}`;
}
const clean = (text: string, max: number) => text.replace(/\s+/g, ' ').trim().slice(0, max);

export function defaultState(backend: WellbeingState['backend'] = 'localstorage'): WellbeingState {
  return {
    settings: { ...DEFAULT_SETTINGS },
    morning: DEFAULT_MORNING.map((i) => ({ ...i })),
    evening: DEFAULT_EVENING.map((i) => ({ ...i })),
    checklistDate: dateKey(), checklistDone: [],
    streakLastDate: '', streakCount: 0, streakTotalDays: 0,
    mood: [], scores: { ...EMPTY_SCORES }, backend,
  };
}

/* ---------------- sanitize ---------------- */

function sanitizeSettings(raw: Partial<WellbeingSettings> | undefined): WellbeingSettings {
  const s = raw ?? {};
  const clampMin = (v: unknown, fallback: number) =>
    typeof v === 'number' && Number.isFinite(v) ? Math.min(480, Math.max(5, Math.round(v))) : fallback;
  return {
    tone: TONES.includes(s.tone as Tone) ? (s.tone as Tone) : DEFAULT_SETTINGS.tone,
    jokeLevel: [0, 1, 2, 3].includes(s.jokeLevel as number) ? (s.jokeLevel as JokeLevel) : 2,
    breathingVoice: Boolean(s.breathingVoice),
    waterOptIn: Boolean(s.waterOptIn),
    waterEveryMin: clampMin(s.waterEveryMin, 60),
    movementOptIn: Boolean(s.movementOptIn),
    movementEveryMin: clampMin(s.movementEveryMin, 45),
  };
}
function sanitizeRoutine(raw: unknown, fallback: RoutineItem[]): RoutineItem[] {
  if (!Array.isArray(raw)) return fallback.map((i) => ({ ...i }));
  const seen = new Set<string>();
  const out: RoutineItem[] = [];
  for (const item of raw as Partial<RoutineItem>[]) {
    if (!item || typeof item.text !== 'string') continue;
    const text = clean(item.text, 90);
    if (!text || sensitiveReason(text)) continue;
    const key = normalizeMemoryText(text);
    if (seen.has(key)) continue;
    seen.add(key);
    out.push({ id: typeof item.id === 'string' && item.id ? item.id.slice(0, 80) : newId(), text });
    if (out.length >= MAX_ROUTINE_ITEMS) break;
  }
  return out;
}
function sanitizeMood(raw: unknown): MoodEntry[] {
  if (!Array.isArray(raw)) return [];
  const out: MoodEntry[] = [];
  for (const e of raw as Partial<MoodEntry>[]) {
    if (!e || typeof e.date !== 'string' || !/^\d{4}-\d{2}-\d{2}$/.test(e.date)) continue;
    if (![1, 2, 3, 4, 5].includes(e.mood as number)) continue;
    const note = typeof e.note === 'string' ? clean(e.note, 160) : undefined;
    if (note && sensitiveReason(note)) continue;
    out.push({
      id: typeof e.id === 'string' && e.id ? e.id.slice(0, 80) : newId(),
      date: e.date, mood: e.mood as MoodEntry['mood'],
      note: note || undefined,
      createdAt: typeof e.createdAt === 'number' ? e.createdAt : Date.now(),
    });
    if (out.length >= MAX_MOOD_ENTRIES) break;
  }
  return out.sort((a, b) => b.createdAt - a.createdAt);
}
function sanitizeScores(raw: Partial<GameScores> | undefined): GameScores {
  const n = (v: unknown) => (typeof v === 'number' && Number.isFinite(v) && v >= 0 ? Math.floor(v) : 0);
  return {
    numberGames: n(raw?.numberGames), numberWins: n(raw?.numberWins),
    numberBestAttempts: raw?.numberBestAttempts ? n(raw.numberBestAttempts) : undefined,
    quizTotal: n(raw?.quizTotal), quizCorrect: n(raw?.quizCorrect),
    wordGames: n(raw?.wordGames), wordWins: n(raw?.wordWins),
  };
}
export function sanitizeState(
  raw: Partial<WellbeingState> | null | undefined,
  backend: WellbeingState['backend'],
  today = dateKey(),
): WellbeingState {
  const base = defaultState(backend);
  if (!raw) return base;
  const morning = sanitizeRoutine(raw.morning, DEFAULT_MORNING);
  const evening = sanitizeRoutine(raw.evening, DEFAULT_EVENING);
  const validIds = new Set([...morning, ...evening].map((i) => i.id));
  const sameDay = raw.checklistDate === today;
  return {
    settings: sanitizeSettings(raw.settings),
    morning, evening,
    checklistDate: today,
    checklistDone: sameDay && Array.isArray(raw.checklistDone)
      ? raw.checklistDone.filter((id) => typeof id === 'string' && validIds.has(id))
      : [],
    streakLastDate: typeof raw.streakLastDate === 'string' ? raw.streakLastDate : '',
    streakCount: typeof raw.streakCount === 'number' ? Math.max(0, Math.floor(raw.streakCount)) : 0,
    streakTotalDays: typeof raw.streakTotalDays === 'number' ? Math.max(0, Math.floor(raw.streakTotalDays)) : 0,
    mood: sanitizeMood(raw.mood),
    scores: sanitizeScores(raw.scores),
    backend,
  };
}

/* ---------------- routine / streak logic ---------------- */

export function allRoutineItems(state: WellbeingState): RoutineItem[] {
  return [...state.morning, ...state.evening];
}
export function routineProgress(state: WellbeingState): { done: number; total: number } {
  const ids = new Set(allRoutineItems(state).map((i) => i.id));
  return {
    done: state.checklistDone.filter((id) => ids.has(id)).length,
    total: ids.size,
  };
}
/** Toggle one checklist item for today; completing the whole list once
 *  per day grows the streak (consecutive days), never twice in a day. */
export function toggleChecklist(
  state: WellbeingState, itemId: string, today = dateKey(),
): WellbeingState {
  const fresh = state.checklistDate === today
    ? state
    : { ...state, checklistDate: today, checklistDone: [] };
  const done = fresh.checklistDone.includes(itemId)
    ? fresh.checklistDone.filter((id) => id !== itemId)
    : [...fresh.checklistDone, itemId];
  const next = { ...fresh, checklistDone: done };
  const { done: doneCount, total } = routineProgress(next);
  if (total > 0 && doneCount >= total && next.streakLastDate !== today) {
    const consecutive = next.streakLastDate === shiftKey(today, -1);
    next.streakCount = consecutive ? next.streakCount + 1 : 1;
    next.streakTotalDays = next.streakTotalDays + 1;
    next.streakLastDate = today;
  }
  return next;
}
export function describeRoutine(state: WellbeingState, when: 'mattina' | 'sera' | 'oggi'): string {
  const list = when === 'mattina' ? state.morning : when === 'sera' ? state.evening : allRoutineItems(state);
  if (!list.length) return `La routine ${when === 'oggi' ? 'di oggi' : `del${when === 'mattina' ? 'la mattina' : 'la sera'}`} è vuota: puoi aggiungere voci in Benessere → Routine.`;
  const lines = list.map((i) => `${state.checklistDone.includes(i.id) ? '✓' : '○'} ${i.text}`);
  const { done, total } = routineProgress(state);
  return `Routine ${when === 'oggi' ? 'di oggi' : when} (${done}/${total} fatte, serie ${state.streakCount} giorn${state.streakCount === 1 ? 'o' : 'i'}):\n${lines.join('\n')}`;
}

/* ---------------- mood ---------------- */

export const MOOD_LABELS = ['', 'molto giù', 'giù', 'così così', 'bene', 'molto bene'];
export function addMood(
  state: WellbeingState, mood: MoodEntry['mood'], note?: string, now = new Date(),
): { state: WellbeingState; error?: string } {
  const cleanNote = note ? clean(note, 160) : undefined;
  if (cleanNote && sensitiveReason(cleanNote)) {
    return { state, error: 'Non salvo la nota: sembra contenere dati sensibili.' };
  }
  const entry: MoodEntry = {
    id: newId(), date: dateKey(now), mood,
    note: cleanNote || undefined, createdAt: now.getTime(),
  };
  return { state: { ...state, mood: [entry, ...state.mood].slice(0, MAX_MOOD_ENTRIES) } };
}
export function describeMood(state: WellbeingState): string {
  if (!state.mood.length) {
    return 'Il diario umore è vuoto ed è facoltativo: se vuoi, dimmi “registra umore bene” oppure usa Benessere → Diario. Resta solo su questo dispositivo.';
  }
  const recent = state.mood.slice(0, 7);
  const avg = recent.reduce((s, e) => s + e.mood, 0) / recent.length;
  const last = state.mood[0];
  return `Ultimo umore registrato (${last.date}): ${MOOD_LABELS[last.mood]}. Media delle ultime ${recent.length} registrazioni: ${avg.toFixed(1)}/5. È solo un diario personale locale, non una valutazione medica.`;
}

/* ---------------- personality ---------------- */

export function pickAvoid(list: string[], seed: number, avoid?: string): string {
  if (!list.length) return '';
  let idx = Math.abs(seed) % list.length;
  if (list.length > 1 && list[idx] === avoid) idx = (idx + 1) % list.length;
  return list[idx];
}

const GREETINGS: Record<Tone, string[]> = {
  dolce: ['Ciao{name}! Che bello vederti.', 'Ciao{name}, eccomi qui con te.', 'Ciao{name}! Come stai oggi?'],
  allegro: ['Ciao{name}! Pronto a sorridere?', 'Ehilà{name}! Che si fa di bello?', 'Ciao ciao{name}! Energia accesa!'],
  calmo: ['Ciao{name}. Prendiamoci un momento tranquillo.', 'Ciao{name}, sono qui con calma.', 'Ciao{name}. Respiriamo e partiamo piano.'],
  professionale: ['Buongiorno{name}. Come posso aiutarti?', 'Ciao{name}. Dimmi pure cosa ti serve.', 'Eccomi{name}: agenda, note o comandi?'],
};
export function greetingFor(
  settings: WellbeingSettings, hour: number, name: string | undefined,
  seed: number, avoid?: string, extra?: string,
): string {
  const part = hour < 5 ? 'È notte fonda' : hour < 12 ? 'Buongiorno'
    : hour < 18 ? 'Buon pomeriggio' : hour < 23 ? 'Buonasera' : 'È quasi notte';
  const base = pickAvoid(GREETINGS[settings.tone], seed, avoid)
    .replace('{name}', name ? ` ${name}` : '');
  // Keep the tone line, but lead with the time-of-day greeting.
  const tail = base.replace(/^[^!?.]*[!?.]\s*/, '');
  const greeting = tail
    ? `${part}${name ? ` ${name}` : ''}! ${tail}`
    : base;
  return extra ? `${greeting} ${extra}` : greeting;
}

export const TONE_LABELS: Record<Tone, string> = {
  dolce: 'Dolce', allegro: 'Allegro', calmo: 'Calmo', professionale: 'Professionale',
};
export const JOKE_LABELS = ['Nessuna battuta', 'Poche battute', 'Battute normali', 'Tante battute'];

export const JOKES7 = [
  'Perché il robot non si perde mai? Perché segue sempre il suo programma… e chiede indicazioni a te!',
  'Cosa dice un robot innamorato? “Hai acceso tutti i miei circuiti!”',
  'Perché Robottino porta gli occhiali da sole in spiaggia? Per non abbagliare nessuno con il suo sorriso!',
  'Come si chiama un robot che balla? Robo-groove!',
  'Perché il computer è andato dal dottore? Aveva un virus… ma io resto offline e tranquillo!',
  'Cosa fa una stella quando è contenta? Brilla un po’ di più, come i miei occhi!',
];
export const STORIES7 = [
  'C’era una piccola luce blu che ogni sera cercava una stella da salutare. Una notte trovò Robottino, e da allora non si sentì più sola. Fine.',
  'Un mattino Robottino piantò un semino nel giardino. Lo annaffiò con pazienza e, quando spuntò il primo fiore, fece un piccolo inchino di gioia. Fine.',
  'La nuvoletta Piuma aveva paura del vento. Robottino le insegnò a ballare con lui, e Piuma scoprì che muoversi insieme è più bello che stare fermi. Fine.',
  'Nel castello dei cuscini viveva un topolino bibliotecario. Ogni sera leggeva una pagina a Robottino, e i sogni arrivavano puntuali e gentili. Fine.',
];

/* ---------------- games data ---------------- */

export interface QuizQuestion { q: string; options: string[]; answer: number; why: string }
export const QUIZ: QuizQuestion[] = [
  { q: 'Qual è la capitale dell’Italia?', options: ['Milano', 'Roma', 'Napoli'], answer: 1, why: 'Roma è la capitale dal 1871.' },
  { q: 'Quanti minuti ci sono in due ore?', options: ['60', '100', '120'], answer: 2, why: 'Ogni ora ha 60 minuti: 60 × 2 = 120.' },
  { q: 'Quale pianeta è chiamato “pianeta rosso”?', options: ['Venere', 'Marte', 'Giove'], answer: 1, why: 'Marte appare rossastro per la polvere di ferro.' },
  { q: 'Chi ha dipinto la Gioconda?', options: ['Leonardo da Vinci', 'Michelangelo', 'Raffaello'], answer: 0, why: 'È l’opera più famosa di Leonardo.' },
  { q: 'Quanti lati ha un esagono?', options: ['5', '6', '8'], answer: 1, why: '“Esa” significa sei.' },
  { q: 'Qual è il fiume più lungo d’Italia?', options: ['Tevere', 'Arno', 'Po'], answer: 2, why: 'Il Po è lungo circa 652 km.' },
  { q: 'A quanti gradi bolle l’acqua al livello del mare?', options: ['90 °C', '100 °C', '120 °C'], answer: 1, why: 'A pressione normale bolle a 100 °C.' },
  { q: 'Quale animale è un mammifero?', options: ['Squalo', 'Delfino', 'Polpo'], answer: 1, why: 'Il delfino respira aria e allatta i piccoli.' },
  { q: 'In che anno l’uomo è arrivato sulla Luna?', options: ['1959', '1969', '1979'], answer: 1, why: 'Apollo 11, 20 luglio 1969.' },
  { q: 'Qual è il colore che si ottiene mescolando blu e giallo?', options: ['Verde', 'Viola', 'Arancione'], answer: 0, why: 'Blu + giallo = verde.' },
  { q: 'Quante regioni ha l’Italia?', options: ['18', '20', '22'], answer: 1, why: 'Sono 20, di cui 5 a statuto speciale.' },
  { q: 'Quale strumento misura la temperatura?', options: ['Barometro', 'Termometro', 'Altimetro'], answer: 1, why: 'Il termometro misura la temperatura.' },
];
export interface MysteryWord { word: string; hint: string }
export const MYSTERY_WORDS: MysteryWord[] = [
  { word: 'arcobaleno', hint: 'Appare dopo la pioggia, con tanti colori.' },
  { word: 'biblioteca', hint: 'Un posto pieno di libri da prendere in prestito.' },
  { word: 'farfalla', hint: 'Prima era un bruco, poi vola leggera.' },
  { word: 'telescopio', hint: 'Serve per guardare stelle e pianeti.' },
  { word: 'cioccolato', hint: 'Dolce, marrone, viene dal cacao.' },
  { word: 'ombrello', hint: 'Ti ripara quando piove.' },
  { word: 'vulcano', hint: 'Una montagna che può eruttare lava.' },
  { word: 'girasole', hint: 'Un fiore giallo che segue il sole.' },
];
export function maskWord(word: string, guessed: string[]): string {
  return word.split('').map((ch) => (guessed.includes(ch) ? ch : '•')).join(' ');
}

/* ---------------- wellbeing exercises ---------------- */

export const BREATHING_PHASES = [
  { label: 'Inspira piano…', seconds: 4 },
  { label: 'Trattieni dolcemente…', seconds: 4 },
  { label: 'Espira lentamente…', seconds: 6 },
];
export const STRETCH_STEPS = [
  'Alzati in piedi se puoi, con calma. Se preferisci, resta seduta/o.',
  'Ruota lentamente le spalle indietro, 5 volte, senza forzare.',
  'Allunga le braccia verso l’alto come per toccare una stella, 5 secondi.',
  'Guarda lontano da una finestra per qualche secondo e sbatti le palpebre.',
  'Scuoti delicatamente mani e braccia e fai un bel respiro. Fatto!',
];
export const WELLBEING_DISCLAIMER =
  'Benessere generale e rilassamento: non è un consiglio medico. Se hai dolori, vertigini o malessere, fermati e rivolgiti a un professionista.';

/* ---------------- commands ---------------- */

export type WellbeingCommand =
  | { type: 'tone'; tone: Tone }
  | { type: 'jokes'; level: JokeLevel }
  | { type: 'routine-query'; when: 'mattina' | 'sera' | 'oggi' }
  | { type: 'routine-add'; when: 'mattina' | 'sera'; text: string }
  | { type: 'routine-remove'; text: string }
  | { type: 'habit'; habit: 'water' | 'movement'; enabled: boolean; everyMin?: number }
  | { type: 'breathing' } | { type: 'eye-pause' } | { type: 'stretching' }
  | { type: 'mood-add'; mood: MoodEntry['mood']; note?: string }
  | { type: 'mood-query' }
  | { type: 'game-number' } | { type: 'game-quiz' } | { type: 'game-word' }
  | { type: 'game-stop' } | { type: 'scores' }
  | { type: 'joke' } | { type: 'story' }
  | { type: 'open-panel' };

const MOOD_WORDS: [RegExp, MoodEntry['mood']][] = [
  [/\b(molto bene|benissimo|alla grande|felicissim[oa])\b/, 5],
  [/\b(bene|content[oa]|seren[oa]|tranquill[oa])\b/, 4],
  [/\b(cosi cosi|normale|neutr[oa])\b/, 3],
  [/\b(molto giu|malissimo|tristissim[oa])\b/, 1],
  [/\b(giu|male|triste|stanc[oa]|ansios[oa])\b/, 2],
];

export function parseWellbeingCommand(raw: string): WellbeingCommand | null {
  const original = raw.trim().replace(/[.!?]+$/, '');
  const t = ` ${normalizeMemoryText(original)} `;

  const toneMatch = t.match(/\btono\s+(dolce|allegro|calmo|professionale)\b/)
    || t.match(/\b(?:sii|parla|diventa)\s+(?:piu\s+)?(dolce|allegro|calmo|professionale)\b/);
  if (toneMatch) return { type: 'tone', tone: toneMatch[1] as Tone };
  if (/\b(niente battute|nessuna battuta|battute spente|smetti con le battute)\b/.test(t)) return { type: 'jokes', level: 0 };
  if (/\b(poche battute|meno battute)\b/.test(t)) return { type: 'jokes', level: 1 };
  if (/\b(tante battute|piu battute)\b/.test(t)) return { type: 'jokes', level: 3 };
  if (/\b(battute normali)\b/.test(t)) return { type: 'jokes', level: 2 };

  const routineAdd = original.match(/aggiungi\s+(.+?)\s+alla\s+routine\s+(mattina|sera)/i)
    || original.match(/routine\s+(mattina|sera)\s*:\s*aggiungi\s+(.+)/i);
  if (routineAdd) {
    const swapped = /routine/i.test(routineAdd[1]);
    const when = (swapped ? routineAdd[1] : routineAdd[2]).toLowerCase() as 'mattina' | 'sera';
    const text = clean(swapped ? routineAdd[2] : routineAdd[1], 90);
    if (text) return { type: 'routine-add', when, text };
  }
  const routineRemove = original.match(/(?:togli|rimuovi|cancella)\s+(.+?)\s+dalla\s+routine/i);
  if (routineRemove) return { type: 'routine-remove', text: clean(routineRemove[1], 90) };
  if (/\broutine\s+(mattina|del mattino|mattutina)\b/.test(t)) return { type: 'routine-query', when: 'mattina' };
  if (/\broutine\s+(sera|serale|della sera)\b/.test(t)) return { type: 'routine-query', when: 'sera' };
  if (/\b(routine|checklist|abitudini)\b/.test(t)) return { type: 'routine-query', when: 'oggi' };

  const habit = (kind: 'water' | 'movement', words: RegExp): WellbeingCommand | null => {
    if (!words.test(t)) return null;
    const every = t.match(/ogni\s+(\d{1,3})\s*(minuti|min|ore|ora)/);
    const everyMin = every
      ? Number(every[1]) * (every[2].startsWith('or') ? 60 : 1)
      : undefined;
    if (/\b(disattiva|spegni|basta|non ricordarmi|stop)\b/.test(t)) {
      return { type: 'habit', habit: kind, enabled: false };
    }
    if (/\b(attiva|ricordami|promemoria|ogni)\b/.test(t)) {
      return { type: 'habit', habit: kind, enabled: true, everyMin };
    }
    return null;
  };
  const water = habit('water', /\b(acqua|bere|bicchiere)\b/);
  if (water) return water;
  const movement = habit('movement', /\b(movimento|muovermi|alzarmi|stretching promemoria)\b/);
  if (movement && /\b(promemoria|ricordami|attiva|disattiva|ogni)\b/.test(t)) return movement;

  if (/\b(respirazione|respira con me|respiriamo|esercizio di respiro)\b/.test(t)) return { type: 'breathing' };
  if (/\b(pausa occhi|riposa gli occhi|occhi stanchi)\b/.test(t)) return { type: 'eye-pause' };
  if (/\b(stretching|allungamento|mini pausa attiva)\b/.test(t)) return { type: 'stretching' };

  if (/\b(come e il mio umore|diario umore|mio umore|umore registrato)\b/.test(t)) return { type: 'mood-query' };
  const moodNum = t.match(/\b(?:registra\s+)?umore\s+([1-5])\b/);
  if (moodNum) return { type: 'mood-add', mood: Number(moodNum[1]) as MoodEntry['mood'] };
  if (/\b(registra|segna|annota)\b.*\bumore\b|\bumore\b.*\b(registra|segna)\b/.test(t)
    || /\bmi sento\b/.test(t)) {
    for (const [re, mood] of MOOD_WORDS) if (re.test(t)) return { type: 'mood-add', mood };
    if (/\b(registra|segna|annota)\b/.test(t)) return { type: 'mood-query' };
  }

  if (/\b(basta gioco|esci dal gioco|ferma il gioco|stop gioco)\b/.test(t)) return { type: 'game-stop' };
  if (/\b(indovina (il )?numero|gioco del numero|numero misterioso)\b/.test(t)) return { type: 'game-number' };
  if (/\b(quiz|domande di cultura|cultura generale)\b/.test(t)) return { type: 'game-quiz' };
  if (/\b(parola misteriosa|indovina la parola|gioco della parola)\b/.test(t)) return { type: 'game-word' };
  if (/\b(punteggi|punteggio|classifica)\b/.test(t)) return { type: 'scores' };
  if (/\b(giochiamo|un gioco|giochi)\b/.test(t)) return { type: 'open-panel' };
  if (/\b(benessere|personalita)\b/.test(t)) return { type: 'open-panel' };
  if (/\b(battuta|barzelletta|fammi ridere)\b/.test(t)) return { type: 'joke' };
  if (/\b(storia|raccontami qualcosa|raccontami una storia)\b/.test(t)) return { type: 'story' };
  return null;
}

export type ActiveGame =
  | { kind: 'number'; secret: number; attempts: number }
  | { kind: 'quiz'; index: number; asked: number; correct: number }
  | { kind: 'word'; word: string; hint: string; guessed: string[]; wrong: number }
  | null;

export function describeScores(scores: GameScores): string {
  return `Punteggi locali: indovina numero ${scores.numberWins}/${scores.numberGames} vittorie`
    + `${scores.numberBestAttempts ? ` (migliore: ${scores.numberBestAttempts} tentativi)` : ''}; `
    + `quiz ${scores.quizCorrect}/${scores.quizTotal} risposte giuste; `
    + `parola misteriosa ${scores.wordWins}/${scores.wordGames} vittorie.`;
}

/* ---------------- export / import ---------------- */

export interface WellbeingExport {
  app: 'robottino-adult';
  tipo: 'benessere-locale';
  versione: 1;
  esportatoIl: string;
  stato: Omit<WellbeingState, 'backend'>;
}
export function buildWellbeingExport(state: WellbeingState, now = new Date()): WellbeingExport {
  const { backend: _backend, ...rest } = state;
  return {
    app: 'robottino-adult', tipo: 'benessere-locale', versione: 1,
    esportatoIl: now.toISOString(), stato: rest,
  };
}
export function parseWellbeingImport(
  raw: string, backend: WellbeingState['backend'],
): { ok: true; state: WellbeingState } | { ok: false; error: string } {
  if (new TextEncoder().encode(raw).length > MAX_WELLBEING_IMPORT_BYTES) {
    return { ok: false, error: 'File troppo grande: massimo 512 KB.' };
  }
  let data: unknown;
  try { data = JSON.parse(raw); } catch { return { ok: false, error: 'Il file non è JSON valido.' }; }
  const obj = data as Partial<WellbeingExport>;
  if (!obj || obj.app !== 'robottino-adult' || obj.tipo !== 'benessere-locale'
    || obj.versione !== 1 || !obj.stato || typeof obj.stato !== 'object') {
    return { ok: false, error: 'Formato benessere non riconosciuto.' };
  }
  const texts: string[] = [];
  const stato = obj.stato as Partial<WellbeingState>;
  [...(stato.morning ?? []), ...(stato.evening ?? [])].forEach((i) => {
    if (i && typeof i.text === 'string') texts.push(i.text);
  });
  (stato.mood ?? []).forEach((e) => { if (e?.note) texts.push(e.note); });
  if (texts.some((text) => sensitiveReason(text))) {
    return { ok: false, error: 'Import annullato: un testo sembra contenere dati sensibili. Nulla è cambiato.' };
  }
  return { ok: true, state: sanitizeState(stato, backend) };
}

/* ---------------- storage ---------------- */

function readFallback(): Partial<WellbeingState> | null {
  try {
    const raw = localStorage.getItem(FALLBACK_KEY);
    return raw ? (JSON.parse(raw) as Partial<WellbeingState>) : null;
  } catch { return null; }
}
function writeFallback(state: WellbeingState): void {
  try {
    const { backend: _backend, ...rest } = state;
    localStorage.setItem(FALLBACK_KEY, JSON.stringify(rest));
  } catch { /* declared in UI as local-only best effort */ }
}
function openDb(): Promise<IDBDatabase> {
  return new Promise((resolve, reject) => {
    const req = indexedDB.open(DB_NAME, 1);
    req.onupgradeneeded = () => {
      if (!req.result.objectStoreNames.contains('stato')) {
        req.result.createObjectStore('stato', { keyPath: 'key' });
      }
    };
    req.onsuccess = () => resolve(req.result);
    req.onerror = () => reject(req.error);
  });
}
function idbGet(db: IDBDatabase): Promise<Partial<WellbeingState> | null> {
  return new Promise((resolve, reject) => {
    const req = db.transaction('stato', 'readonly').objectStore('stato').get('benessere');
    req.onsuccess = () => resolve(
      (req.result as { value?: Partial<WellbeingState> } | undefined)?.value ?? null);
    req.onerror = () => reject(req.error);
  });
}
function idbPut(db: IDBDatabase, state: WellbeingState): Promise<void> {
  return new Promise((resolve, reject) => {
    const { backend: _backend, ...rest } = state;
    const tx = db.transaction('stato', 'readwrite');
    tx.objectStore('stato').put({ key: 'benessere', value: rest });
    tx.oncomplete = () => resolve();
    tx.onerror = () => reject(tx.error);
  });
}

export class WellbeingStore {
  private db: IDBDatabase | null = null;
  backend: WellbeingState['backend'] = 'localstorage';

  async load(): Promise<WellbeingState> {
    try {
      this.db = await openDb();
      this.backend = 'indexeddb';
      return sanitizeState(await idbGet(this.db), this.backend);
    } catch {
      this.db = null;
      this.backend = 'localstorage';
      return sanitizeState(readFallback(), this.backend);
    }
  }
  async save(state: WellbeingState): Promise<WellbeingState> {
    const cleanState = sanitizeState(state, this.backend);
    if (this.db) await idbPut(this.db, cleanState);
    else writeFallback(cleanState);
    return cleanState;
  }
}
