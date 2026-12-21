import {
  buildExport, normalizeMemoryText, parseImport, sensitiveReason,
  type MemoryRecord, type MemorySettings,
} from './memory.ts';
import {
  buildOrganizerExport, parseOrganizerImport,
  type OrganizerItem, type OrganizerSettings,
} from './organizer.ts';
import {
  MAX_MOOD_ENTRIES, MAX_ROUTINE_ITEMS, buildWellbeingExport, dateKey,
  parseWellbeingImport, sanitizeState,
  type MoodEntry, type RoutineItem, type WellbeingState,
} from './wellbeing.ts';
import { normalizeVoiceSettings, type VoiceSettings } from './speech.ts';

/* Fase 9 — backup unico locale.
   Il file contiene solo dati strutturati già presenti sul dispositivo.
   Esclude sempre: foto fotocamera (solo sessione), immagine personale di
   sfondo, testi delle nuvolette, cronologia chat, audio e permessi. */

export const MAX_BACKUP_BYTES = 2 * 1024 * 1024;
export const MAX_CONFIGURATIONS = 200;

export type PersonalizationChoices = Record<string, string | number | boolean | string[]>;
export interface NamedConfiguration {
  nome: string;
  data: string;
  dati: PersonalizationChoices;
}
export interface PersonalizationSnapshot {
  current: PersonalizationChoices;
  currentPresent: boolean;
  configurations: NamedConfiguration[];
  personalImagePresent: boolean;
  personalImageBytes: number;
  comicTextsPresent: boolean;
  backend: 'indexeddb' | 'localstorage';
}
export interface BackupCurrent {
  memories: MemoryRecord[];
  memorySettings: MemorySettings;
  organizerItems: OrganizerItem[];
  organizerSettings: OrganizerSettings;
  wellbeing: WellbeingState;
  voice: VoiceSettings;
  personalization: PersonalizationSnapshot;
}
export interface UnifiedBackup {
  app: 'robottino-adult';
  tipo: 'backup-unico-locale';
  versione: 1;
  esportatoIl: string;
  esclusioni: string[];
  memoria: ReturnType<typeof buildExport>;
  organizzatore: ReturnType<typeof buildOrganizerExport>;
  benessere: ReturnType<typeof buildWellbeingExport>;
  voce: VoiceSettings;
  personalizzazione: {
    scelteAttuali: PersonalizationChoices;
    configurazioni: NamedConfiguration[];
  };
}
export interface BackupPreview {
  backup: UnifiedBackup;
  counts: {
    memoriesIncoming: number; memoriesAdded: number; memoriesSkipped: number;
    organizerIncoming: number; organizerAdded: number; organizerSkipped: number;
    routineIncoming: number; routineAdded: number;
    moodIncoming: number; moodAdded: number; moodSkipped: number;
    configurationsIncoming: number; configurationsAdded: number;
    configurationsRenamed: number; configurationsSkipped: number;
  };
  memoryAdded: MemoryRecord[];
  organizerAdded: OrganizerItem[];
  configurationsToAdd: NamedConfiguration[];
  mergedWellbeing: WellbeingState;
  settingsNote: string;
}

const GALLERY = [
  'studio-moderno', 'salotto-moderno', 'studio-domestico', 'camera-letto', 'giardino-parco',
  'spiaggia-tropicale', 'montagna-natura', 'paesaggio-invernale',
  'ambiente-spaziale', 'aula-scolastica', 'castello-fantasy',
  'caffetteria', 'biblioteca-elegante',
];
export const PERSONALIZATION_DEFAULTS: PersonalizationChoices = {
  name: 'Robottino', bodyColor: '#7babfb', maskColor: '#1447c8',
  borderColor: '#7babfb', borderInvisible: false, eyeColor: '#22d3ee',
  headScale: 1, bodyScale: 1, armLength: 1,
  legLength: 1, legWidth: 1, footSize: 1,
  personality: 'Dolce', voice: 'Dolce', greeting: 'Ciao! Sono felice di vederti.',
  bow: false, cap: false, glasses: false, star: false, heart: false,
  headphones: false, scarf: false,
  bowColor: '#f472b6', capColor: '#ef4444', glassesColor: '#1f2937',
  starColor: '#facc15', heartColor: '#fb7185', headphonesColor: '#8b5cf6',
  scarfColor: '#14b8a6', recentColors: [],
  roundEyes: false, maskFace: false,
  maskType: 'classica', irisColor: '#2563eb', hairColor: '#241a16',
  mouthType: 'sorrisetto', expression: 'felice',
  backgroundPreset: 'azzurro', backgroundMode: 'preset', backgroundFit: 'cover',
  backgroundGallery: 'salotto-moderno', sceneSize: 'automatica',
  roomLight: 'giorno', roomVariant: 'azzurra',
  comicEnabled: false, comicSize: 'media', comicPosition: 'alto',
  comicUserEnabled: false, emotionSymbol: 'nessuno',
};
const STRING_RULES: Record<string, number | string[]> = {
  name: 60, greeting: 140,
  personality: ['Dolce', 'Divertente', 'Calmo', 'Curioso'],
  voice: ['Dolce', 'Allegra', 'Calma', 'Profonda'],
  maskType: ['classica', 'viso', 'dolce', 'umana'],
  mouthType: ['cuoricino', 'sorrisetto', 'gattino'],
  expression: ['felice', 'calmo', 'sorpreso', 'triste', 'ascolta', 'parla'],
  backgroundPreset: ['azzurro', 'rosa', 'notte', 'verde', 'tramonto'],
  backgroundMode: ['preset', 'personale', 'stanza', 'galleria'],
  backgroundGallery: GALLERY,
  backgroundFit: ['cover', 'contain'],
  roomLight: ['giorno', 'notte'],
  roomVariant: ['azzurra', 'rosa'],
  sceneSize: ['automatica', 'grande', 'media', 'piccola'],
  comicSize: ['piccola', 'media', 'grande'],
  comicPosition: ['sinistra', 'alto', 'destra'],
  emotionSymbol: ['nessuno', 'felicita', 'curiosita', 'sorpresa', 'pensiero',
    'affetto', 'sonno', 'ascolto', 'comprensione', 'tristezza'],
};
const COLOR_KEYS = new Set(['bodyColor', 'maskColor', 'borderColor', 'eyeColor',
  'bowColor', 'capColor', 'glassesColor', 'starColor', 'heartColor',
  'headphonesColor', 'scarfColor', 'irisColor', 'hairColor']);
const NUMBER_RULES: Record<string, [number, number]> = {
  headScale: [0.85, 1.15], bodyScale: [0.85, 1.15],
  armLength: [0.8, 1.25], legLength: [0.8, 1.25],
  legWidth: [0.8, 1.2], footSize: [0.8, 1.25],
};
const BOOLEAN_KEYS = new Set(['bow', 'cap', 'glasses', 'star', 'heart',
  'headphones', 'scarf', 'roundEyes', 'maskFace', 'borderInvisible',
  'comicEnabled', 'comicUserEnabled']);
const isObject = (v: unknown): v is Record<string, unknown> =>
  Boolean(v) && typeof v === 'object' && !Array.isArray(v);
const isHex = (v: unknown) => typeof v === 'string'
  && /^#(?:[0-9a-f]{3}|[0-9a-f]{6})$/i.test(v);

export function validateChoices(raw: unknown): PersonalizationChoices | null {
  if (!isObject(raw) || !Object.keys(raw).length) return null;
  const clean: PersonalizationChoices = {
    ...PERSONALIZATION_DEFAULTS, recentColors: [],
  };
  for (const [key, value] of Object.entries(raw)) {
    if (!(key in PERSONALIZATION_DEFAULTS)) return null;
    if (key in STRING_RULES) {
      const rule = STRING_RULES[key];
      if (typeof value !== 'string') return null;
      if (Array.isArray(rule) ? !rule.includes(value) : value.length > rule) return null;
      if ((key === 'name' || key === 'greeting') && sensitiveReason(value)) return null;
    } else if (COLOR_KEYS.has(key)) {
      if (!isHex(value)) return null;
    } else if (key in NUMBER_RULES) {
      const [min, max] = NUMBER_RULES[key];
      if (typeof value !== 'number' || !Number.isFinite(value)
        || value < min || value > max) return null;
    } else if (BOOLEAN_KEYS.has(key)) {
      if (typeof value !== 'boolean') return null;
    } else if (key === 'recentColors') {
      if (!Array.isArray(value) || value.length > 24 || !value.every(isHex)) return null;
    } else return null;
    clean[key] = Array.isArray(value) ? [...value] as string[]
      : value as string | number | boolean;
  }
  return clean;
}
export function validateConfiguration(raw: unknown): NamedConfiguration | null {
  if (!isObject(raw)) return null;
  if (Object.keys(raw).some((k) => !['nome', 'data', 'dati'].includes(k))) return null;
  const nome = typeof raw.nome === 'string'
    ? raw.nome.trim().replace(/\s+/g, ' ') : '';
  const dati = validateChoices(raw.dati);
  if (!nome || nome.length > 40 || nome === '__precedente__' || !dati
    || sensitiveReason(nome)) return null;
  if (raw.data !== undefined
    && (typeof raw.data !== 'string' || Number.isNaN(Date.parse(raw.data)))) return null;
  return { nome, data: typeof raw.data === 'string' ? raw.data : new Date().toISOString(), dati };
}

export function buildUnifiedBackup(
  current: BackupCurrent, now = new Date(),
): UnifiedBackup {
  return {
    app: 'robottino-adult',
    tipo: 'backup-unico-locale',
    versione: 1,
    esportatoIl: now.toISOString(),
    esclusioni: [
      'foto della fotocamera', 'immagine personale di sfondo',
      'testi delle nuvolette', 'cronologia chat', 'audio', 'permessi',
    ],
    memoria: buildExport(current.memories, current.memorySettings, now),
    organizzatore: buildOrganizerExport(
      current.organizerItems, current.organizerSettings, now),
    benessere: buildWellbeingExport(current.wellbeing, now),
    voce: normalizeVoiceSettings(current.voice),
    personalizzazione: {
      scelteAttuali: validateChoices(current.personalization.current)
        ?? { ...PERSONALIZATION_DEFAULTS },
      configurazioni: current.personalization.configurations
        .map(validateConfiguration).filter(Boolean)
        .slice(0, MAX_CONFIGURATIONS) as NamedConfiguration[],
    },
  };
}

function rejectEmbeddedOrSensitive(value: unknown, key = ''): string | null {
  if (/^(foto|photo|image|immagine|blob|dataurl|data_url|audio|base64)$/i.test(key)) {
    return 'Il backup contiene un campo immagine/audio non ammesso: import annullato.';
  }
  if (typeof value === 'string') {
    if (/^data:(image|audio)\//i.test(value) || value.length > 2000) {
      return 'Il backup contiene dati incorporati troppo grandi: import annullato.';
    }
    if (sensitiveReason(value)) {
      return 'Il backup sembra contenere dati sensibili: import annullato, nulla è cambiato.';
    }
    return null;
  }
  if (Array.isArray(value)) {
    for (const item of value) {
      const error = rejectEmbeddedOrSensitive(item);
      if (error) return error;
    }
  } else if (isObject(value)) {
    for (const [childKey, child] of Object.entries(value)) {
      const error = rejectEmbeddedOrSensitive(child, childKey);
      if (error) return error;
    }
  }
  return null;
}

function mergeRoutine(current: RoutineItem[], incoming: RoutineItem[]) {
  const seen = new Set(current.map((i) => normalizeMemoryText(i.text)));
  const usedIds = new Set(current.map((i) => i.id));
  const merged = [...current];
  let added = 0;
  for (const item of incoming) {
    const key = normalizeMemoryText(item.text);
    if (seen.has(key) || merged.length >= MAX_ROUTINE_ITEMS) continue;
    seen.add(key);
    let id = item.id;
    if (usedIds.has(id)) id = `${id}-importata-${added + 1}`.slice(0, 80);
    usedIds.add(id);
    merged.push({ id, text: item.text });
    added++;
  }
  return { merged, added };
}
function mergeMood(current: MoodEntry[], incoming: MoodEntry[]) {
  const key = (e: MoodEntry) => [e.date, e.mood, normalizeMemoryText(e.note ?? ''),
    e.createdAt].join(':');
  const seen = new Set(current.map(key));
  const usedIds = new Set(current.map((e) => e.id));
  const merged = [...current];
  let added = 0; let skipped = 0;
  for (const entry of incoming) {
    if (seen.has(key(entry)) || merged.length >= MAX_MOOD_ENTRIES) {
      skipped++; continue;
    }
    seen.add(key(entry));
    let id = entry.id;
    if (usedIds.has(id)) id = `${id}-importata-${added + 1}`.slice(0, 80);
    usedIds.add(id);
    merged.push({ ...entry, id });
    added++;
  }
  return { merged: merged.sort((a, b) => b.createdAt - a.createdAt), added, skipped };
}
export function mergeWellbeing(
  current: WellbeingState, incoming: WellbeingState,
): { state: WellbeingState; routineAdded: number; moodAdded: number; moodSkipped: number } {
  const morning = mergeRoutine(current.morning, incoming.morning);
  const evening = mergeRoutine(current.evening, incoming.evening);
  const mood = mergeMood(current.mood, incoming.mood);
  const today = dateKey();
  const checklist = new Set([
    ...(current.checklistDate === today ? current.checklistDone : []),
    ...(incoming.checklistDate === today ? incoming.checklistDone : []),
  ]);
  const maxScore = (a: number, b: number) => Math.max(a, b);
  const bestAttempts = [current.scores.numberBestAttempts,
    incoming.scores.numberBestAttempts].filter((v): v is number => Boolean(v));
  const state = sanitizeState({
    ...current,
    // Impostazioni/personalità del file: applicate solo dopo anteprima+conferma.
    settings: incoming.settings,
    morning: morning.merged,
    evening: evening.merged,
    checklistDate: today,
    checklistDone: [...checklist],
    streakLastDate: current.streakLastDate > incoming.streakLastDate
      ? current.streakLastDate : incoming.streakLastDate,
    streakCount: Math.max(current.streakCount, incoming.streakCount),
    streakTotalDays: Math.max(current.streakTotalDays, incoming.streakTotalDays),
    mood: mood.merged,
    scores: {
      numberGames: maxScore(current.scores.numberGames, incoming.scores.numberGames),
      numberWins: maxScore(current.scores.numberWins, incoming.scores.numberWins),
      numberBestAttempts: bestAttempts.length ? Math.min(...bestAttempts) : undefined,
      quizTotal: maxScore(current.scores.quizTotal, incoming.scores.quizTotal),
      quizCorrect: maxScore(current.scores.quizCorrect, incoming.scores.quizCorrect),
      wordGames: maxScore(current.scores.wordGames, incoming.scores.wordGames),
      wordWins: maxScore(current.scores.wordWins, incoming.scores.wordWins),
    },
  }, current.backend);
  return {
    state, routineAdded: morning.added + evening.added,
    moodAdded: mood.added, moodSkipped: mood.skipped,
  };
}

function uniqueConfigurationName(base: string, taken: Set<string>) {
  const fit = (suffix: string) => `${base.slice(0, Math.max(1, 40 - suffix.length)).trim()}${suffix}`;
  let candidate = fit(' (importata)');
  for (let n = 2; taken.has(candidate.toLocaleLowerCase('it-IT')); n++) {
    candidate = fit(` (importata ${n})`);
  }
  return candidate;
}

export function parseUnifiedBackup(
  raw: string, current: BackupCurrent,
): { ok: true; preview: BackupPreview } | { ok: false; error: string } {
  if (new TextEncoder().encode(raw).length > MAX_BACKUP_BYTES) {
    return { ok: false, error: 'File troppo grande: massimo 2 MB. Import annullato.' };
  }
  let data: unknown;
  try { data = JSON.parse(raw); } catch {
    return { ok: false, error: 'Il file non è JSON valido: import annullato.' };
  }
  if (!isObject(data) || data.app !== 'robottino-adult'
    || data.tipo !== 'backup-unico-locale' || data.versione !== 1) {
    return { ok: false, error: 'Formato backup unico non riconosciuto: import annullato.' };
  }
  const allowed = ['app', 'tipo', 'versione', 'esportatoIl', 'esclusioni',
    'memoria', 'organizzatore', 'benessere', 'voce', 'personalizzazione'];
  if (Object.keys(data).some((k) => !allowed.includes(k))) {
    return { ok: false, error: 'Il backup contiene sezioni sconosciute: import annullato.' };
  }
  const embedded = rejectEmbeddedOrSensitive(data);
  if (embedded) return { ok: false, error: embedded };

  const memory = parseImport(JSON.stringify(data.memoria), current.memories);
  if (!memory.ok) return { ok: false, error: `Memoria non valida: ${memory.error}` };
  const organizer = parseOrganizerImport(
    JSON.stringify(data.organizzatore), current.organizerItems);
  if (!organizer.ok) return { ok: false, error: `Organizzatore non valido: ${organizer.error}` };
  const organizerRaw = data.organizzatore as Record<string, unknown>;
  if (!isObject(organizerRaw.impostazioni)
    || typeof organizerRaw.impostazioni.notificationsEnabled !== 'boolean') {
    return { ok: false, error: 'Impostazioni organizzatore non valide: import annullato.' };
  }
  const wellbeing = parseWellbeingImport(
    JSON.stringify(data.benessere), current.wellbeing.backend);
  if (!wellbeing.ok) return { ok: false, error: `Benessere non valido: ${wellbeing.error}` };
  const wellbeingRaw = (data.benessere as Record<string, unknown>).stato as Record<string, unknown>;
  if (!Array.isArray(wellbeingRaw.morning) || wellbeingRaw.morning.length > MAX_ROUTINE_ITEMS
    || !Array.isArray(wellbeingRaw.evening) || wellbeingRaw.evening.length > MAX_ROUTINE_ITEMS
    || !Array.isArray(wellbeingRaw.mood) || wellbeingRaw.mood.length > MAX_MOOD_ENTRIES) {
    return { ok: false, error: 'Benessere oltre i limiti: import annullato.' };
  }
  if (!isObject(data.voce)
    || typeof data.voce.enabled !== 'boolean'
    || typeof data.voce.rate !== 'number' || typeof data.voce.pitch !== 'number'
    || typeof data.voce.voiceURI !== 'string' || data.voce.voiceURI.length > 300
    // Old backups may omit these preferences; normalizeVoiceSettings fills
    // continuousListening=false and adaptiveTone=true. If present, validate.
    || (data.voce.continuousListening !== undefined
      && typeof data.voce.continuousListening !== 'boolean')
    || (data.voce.adaptiveTone !== undefined
      && typeof data.voce.adaptiveTone !== 'boolean')) {
    return { ok: false, error: 'Impostazioni voce non valide: import annullato.' };
  }
  if (!isObject(data.personalizzazione)
    || !Array.isArray(data.personalizzazione.configurazioni)
    || data.personalizzazione.configurazioni.length > MAX_CONFIGURATIONS) {
    return { ok: false, error: 'Personalizzazione non valida o oltre i limiti: import annullato.' };
  }
  const currentChoices = validateChoices(data.personalizzazione.scelteAttuali);
  if (!currentChoices) {
    return { ok: false, error: 'Scelte personalizzazione non valide: import annullato.' };
  }
  const incomingConfigs: NamedConfiguration[] = [];
  for (const row of data.personalizzazione.configurazioni) {
    const valid = validateConfiguration(row);
    if (!valid) return { ok: false, error: 'Una configurazione non è valida: import annullato.' };
    incomingConfigs.push(valid);
  }

  const existingByName = new Map(current.personalization.configurations
    .map((c) => [c.nome.toLocaleLowerCase('it-IT'), c]));
  const taken = new Set(existingByName.keys());
  const configurationsToAdd: NamedConfiguration[] = [];
  let configurationsRenamed = 0; let configurationsSkipped = 0;
  for (const config of incomingConfigs) {
    const key = config.nome.toLocaleLowerCase('it-IT');
    const existing = existingByName.get(key)
      ?? configurationsToAdd.find((c) => c.nome.toLocaleLowerCase('it-IT') === key);
    if (existing && JSON.stringify(existing.dati) === JSON.stringify(config.dati)) {
      configurationsSkipped++; continue;
    }
    if (current.personalization.configurations.length
      + configurationsToAdd.length >= MAX_CONFIGURATIONS) {
      configurationsSkipped++; continue;
    }
    if (taken.has(key)) {
      const renamed = uniqueConfigurationName(config.nome, taken);
      configurationsToAdd.push({ ...config, nome: renamed });
      taken.add(renamed.toLocaleLowerCase('it-IT'));
      configurationsRenamed++;
    } else {
      configurationsToAdd.push(config);
      taken.add(key);
    }
  }
  const merged = mergeWellbeing(current.wellbeing, wellbeing.state);
  const backup: UnifiedBackup = {
    app: 'robottino-adult', tipo: 'backup-unico-locale', versione: 1,
    esportatoIl: typeof data.esportatoIl === 'string' ? data.esportatoIl : '',
    esclusioni: Array.isArray(data.esclusioni)
      ? data.esclusioni.filter((v): v is string => typeof v === 'string').slice(0, 12) : [],
    memoria: data.memoria as UnifiedBackup['memoria'],
    organizzatore: data.organizzatore as UnifiedBackup['organizzatore'],
    benessere: data.benessere as UnifiedBackup['benessere'],
    voce: normalizeVoiceSettings(data.voce),
    personalizzazione: {
      scelteAttuali: currentChoices, configurazioni: incomingConfigs,
    },
  };
  return {
    ok: true,
    preview: {
      backup,
      counts: {
        memoriesIncoming: backup.memoria.ricordi.length,
        memoriesAdded: memory.added.length, memoriesSkipped: memory.skipped,
        organizerIncoming: backup.organizzatore.elementi.length,
        organizerAdded: organizer.added.length, organizerSkipped: organizer.skipped,
        routineIncoming: wellbeing.state.morning.length + wellbeing.state.evening.length,
        routineAdded: merged.routineAdded,
        moodIncoming: wellbeing.state.mood.length,
        moodAdded: merged.moodAdded, moodSkipped: merged.moodSkipped,
        configurationsIncoming: incomingConfigs.length,
        configurationsAdded: configurationsToAdd.length,
        configurationsRenamed, configurationsSkipped,
      },
      memoryAdded: memory.added,
      organizerAdded: organizer.added,
      configurationsToAdd,
      mergedWellbeing: merged.state,
      settingsNote: 'Dopo la conferma verranno applicate anche impostazioni memoria, '
        + 'notifiche, voce, personalità/routine e scelte attuali di personalizzazione. '
        + 'Il permesso notifiche del browser non viene concesso dal file.',
    },
  };
}

export const jsonBytes = (value: unknown) =>
  new TextEncoder().encode(JSON.stringify(value)).length;
export function formatBytes(bytes: number): string {
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1).replace('.', ',')} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(2).replace('.', ',')} MB`;
}

/* -------- personalizzazione: lettura/scrittura sicura degli archivi -------- */
const CHOICES_KEY = 'robottino-adult-personalizzazione-v1';
const BACKGROUND_KEY = 'robottino-adult-sfondo-v1';
const COMIC_KEY = 'robottino-adult-fumetto-v1';
const COMIC_TEXT_KEY = 'robottino-adult-fumetto-testi-v1';
const CONFIG_FALLBACK = 'robottino-adult-varianti';
const IMAGE_FALLBACK = 'robottino-adult-sfondo-personale';

function openIdb(name: string, store: string): Promise<IDBDatabase> {
  return new Promise((resolve, reject) => {
    if (typeof indexedDB === 'undefined') { reject(new Error('no-idb')); return; }
    const req = indexedDB.open(name, 1);
    req.onupgradeneeded = () => {
      if (!req.result.objectStoreNames.contains(store)) {
        req.result.createObjectStore(store, {
          keyPath: store === 'configurazioni' ? 'nome' : 'id',
        });
      }
    };
    req.onsuccess = () => resolve(req.result);
    req.onerror = () => reject(req.error);
    req.onblocked = () => reject(new Error('idb-blocked'));
  });
}
function idbAll(db: IDBDatabase, store: string): Promise<unknown[]> {
  return new Promise((resolve, reject) => {
    const req = db.transaction(store, 'readonly').objectStore(store).getAll();
    req.onsuccess = () => resolve(req.result as unknown[]);
    req.onerror = () => reject(req.error);
  });
}
function idbWrite(
  db: IDBDatabase, store: string, rows: unknown[], clearFirst = false,
): Promise<void> {
  return new Promise((resolve, reject) => {
    const tx = db.transaction(store, 'readwrite');
    const objectStore = tx.objectStore(store);
    if (clearFirst) objectStore.clear();
    rows.forEach((row) => objectStore.put(row));
    tx.oncomplete = () => resolve();
    tx.onerror = () => reject(tx.error);
    tx.onabort = () => reject(tx.error);
  });
}
function fallbackConfigurations(): NamedConfiguration[] {
  try {
    const raw = JSON.parse(localStorage.getItem(CONFIG_FALLBACK) || '{}') as Record<string, unknown>;
    return Object.values(raw).map(validateConfiguration).filter(Boolean) as NamedConfiguration[];
  } catch { return []; }
}
export async function readPersonalization(): Promise<PersonalizationSnapshot> {
  let current: PersonalizationChoices = { ...PERSONALIZATION_DEFAULTS };
  let currentPresent = false;
  try {
    const raw = localStorage.getItem(CHOICES_KEY);
    const valid = raw ? validateChoices(JSON.parse(raw)) : null;
    if (valid) { current = valid; currentPresent = true; }
  } catch { /* defaults */ }
  let configurations: NamedConfiguration[] = [];
  let backend: PersonalizationSnapshot['backend'] = 'localstorage';
  try {
    const db = await openIdb('robottino-adult', 'configurazioni');
    backend = 'indexeddb';
    configurations = (await idbAll(db, 'configurazioni'))
      .map(validateConfiguration).filter(Boolean) as NamedConfiguration[];
    db.close();
  } catch { configurations = fallbackConfigurations(); }
  let personalImagePresent = false;
  let personalImageBytes = 0;
  try {
    const db = await openIdb('robottino-adult-sfondi', 'immagini');
    const rows = await idbAll(db, 'immagini') as Record<string, unknown>[];
    const row = rows.find((r) => r.id === 'personale');
    const blob = row?.blob;
    if (blob instanceof Blob) {
      personalImagePresent = true; personalImageBytes = blob.size;
    }
    db.close();
  } catch { /* fallback below */ }
  if (!personalImagePresent) {
    try {
      const raw = localStorage.getItem(IMAGE_FALLBACK);
      if (raw) {
        personalImagePresent = true;
        personalImageBytes = new TextEncoder().encode(raw).length;
      }
    } catch { /* ignore */ }
  }
  let comicTextsPresent = false;
  try { comicTextsPresent = Boolean(localStorage.getItem(COMIC_TEXT_KEY)); } catch { /* ignore */ }
  return {
    current, currentPresent, configurations,
    personalImagePresent, personalImageBytes, comicTextsPresent, backend,
  };
}
function writeChoiceKeys(choices: PersonalizationChoices) {
  localStorage.setItem(CHOICES_KEY, JSON.stringify(choices));
  localStorage.setItem(BACKGROUND_KEY, JSON.stringify({
    backgroundPreset: choices.backgroundPreset,
    backgroundMode: choices.backgroundMode,
    backgroundFit: choices.backgroundFit,
    backgroundGallery: choices.backgroundGallery,
    roomLight: choices.roomLight,
    roomVariant: choices.roomVariant,
    sceneSize: choices.sceneSize,
  }));
  localStorage.setItem(COMIC_KEY, JSON.stringify({
    comicEnabled: choices.comicEnabled,
    comicUserEnabled: choices.comicUserEnabled,
    comicSize: choices.comicSize,
    comicPosition: choices.comicPosition,
    emotionSymbol: choices.emotionSymbol,
  }));
}
export async function writePersonalization(
  current: PersonalizationChoices,
  configurationsToAdd: NamedConfiguration[],
  replaceConfigurations = false,
): Promise<void> {
  writeChoiceKeys(current);
  try {
    const db = await openIdb('robottino-adult', 'configurazioni');
    await idbWrite(db, 'configurazioni', configurationsToAdd, replaceConfigurations);
    db.close();
  } catch {
    const existing = replaceConfigurations ? {} : Object.fromEntries(
      fallbackConfigurations().map((c) => [c.nome, c]));
    configurationsToAdd.forEach((c) => { existing[c.nome] = c; });
    localStorage.setItem(CONFIG_FALLBACK, JSON.stringify(existing));
  }
}
export async function clearPersonalization(): Promise<void> {
  [CHOICES_KEY, BACKGROUND_KEY, COMIC_KEY, COMIC_TEXT_KEY, CONFIG_FALLBACK,
    'robottino-adult-studio-moderno-snapshot-v1']
    .forEach((key) => { try { localStorage.removeItem(key); } catch { /* ignore */ } });
  try {
    const db = await openIdb('robottino-adult', 'configurazioni');
    await idbWrite(db, 'configurazioni', [], true);
    db.close();
  } catch { /* fallback already removed */ }
}
export async function clearPersonalImage(): Promise<void> {
  try { localStorage.removeItem(IMAGE_FALLBACK); } catch { /* ignore */ }
  try {
    const db = await openIdb('robottino-adult-sfondi', 'immagini');
    await new Promise<void>((resolve, reject) => {
      const tx = db.transaction('immagini', 'readwrite');
      tx.objectStore('immagini').delete('personale');
      tx.oncomplete = () => resolve();
      tx.onerror = () => reject(tx.error);
    });
    db.close();
  } catch { /* fallback already removed */ }
  // If the current choice pointed to the deleted image, return to a preset
  // instead of leaving a broken reference.
  const snapshot = await readPersonalization();
  if (snapshot.current.backgroundMode === 'personale') {
    writeChoiceKeys({ ...snapshot.current, backgroundMode: 'preset' });
  }
}
