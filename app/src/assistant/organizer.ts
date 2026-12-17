import { normalizeMemoryText, sensitiveReason, validateMemoryText } from './memory.ts';

export type OrganizerKind = 'promemoria' | 'nota' | 'compito' | 'spesa' | 'timer';

export interface OrganizerItem {
  id: string;
  kind: OrganizerKind;
  text: string;
  listName?: string;
  dueAt?: number;
  durationSec?: number;
  pausedRemainingSec?: number;
  done: boolean;
  createdAt: number;
  updatedAt: number;
  notifiedAt?: number;
}

export interface OrganizerSettings {
  notificationsEnabled: boolean;
}

export interface OrganizerState {
  items: OrganizerItem[];
  settings: OrganizerSettings;
  backend: 'indexeddb' | 'localstorage';
}

export const MAX_ORGANIZER_ITEMS = 200;
export const MAX_ORGANIZER_TEXT = 240;
export const MAX_LIST_NAME = 40;
export const MAX_ORGANIZER_IMPORT_BYTES = 512 * 1024;

const DB_NAME = 'robottino-adult-organizzatore';
const DB_VERSION = 1;
const FALLBACK_KEY = 'robottino-adult-organizzatore-v1';
const KINDS: OrganizerKind[] = ['promemoria', 'nota', 'compito', 'spesa', 'timer'];

export const DEFAULT_ORGANIZER_SETTINGS: OrganizerSettings = { notificationsEnabled: false };

function cleanText(text: string, max: number): string {
  return text.replace(/\s+/g, ' ').trim().slice(0, max);
}

export function normalizeOrganizerText(text: string): string {
  return normalizeMemoryText(text);
}

export function validateOrganizerText(raw: string): { ok: true; text: string } | { ok: false; error: string } {
  const valid = validateMemoryText(raw);
  if (!valid.ok) {
    return {
      ok: false,
      error: valid.error.replace('Il ricordo', 'Il testo').replace('ricordi', 'elementi'),
    };
  }
  return valid;
}

function newId(): string {
  const cryptoObj = globalThis.crypto as Crypto | undefined;
  if (cryptoObj?.randomUUID) return cryptoObj.randomUUID();
  return `org-${Date.now()}-${Math.random().toString(36).slice(2, 10)}`;
}

export function makeOrganizerItem(
  kind: OrganizerKind,
  text: string,
  extra: Partial<OrganizerItem> = {},
  now = Date.now(),
): OrganizerItem {
  return {
    id: newId(),
    kind,
    text: cleanText(text, MAX_ORGANIZER_TEXT),
    listName: extra.listName ? cleanText(extra.listName, MAX_LIST_NAME) : undefined,
    dueAt: extra.dueAt,
    durationSec: extra.durationSec,
    pausedRemainingSec: extra.pausedRemainingSec,
    done: Boolean(extra.done),
    createdAt: now,
    updatedAt: now,
    notifiedAt: extra.notifiedAt,
  };
}

function finiteNumber(value: unknown): number | undefined {
  return typeof value === 'number' && Number.isFinite(value) ? value : undefined;
}

export function sanitizeOrganizerItem(item: Partial<OrganizerItem>): OrganizerItem | null {
  if (!item || !KINDS.includes(item.kind as OrganizerKind) || typeof item.text !== 'string') return null;
  const valid = validateOrganizerText(item.text);
  if (!valid.ok) return null;
  const now = Date.now();
  const dueAt = finiteNumber(item.dueAt);
  const durationSec = finiteNumber(item.durationSec);
  const pausedRemainingSec = finiteNumber(item.pausedRemainingSec);
  if ((item.kind === 'promemoria' || item.kind === 'timer') && !dueAt && !pausedRemainingSec) return null;
  if (durationSec !== undefined && (durationSec <= 0 || durationSec > 7 * 24 * 3600)) return null;
  return {
    id: typeof item.id === 'string' && item.id ? item.id.slice(0, 80) : newId(),
    kind: item.kind as OrganizerKind,
    text: valid.text,
    listName: typeof item.listName === 'string' && item.listName.trim()
      ? cleanText(item.listName, MAX_LIST_NAME) : undefined,
    dueAt,
    durationSec,
    pausedRemainingSec,
    done: Boolean(item.done),
    createdAt: finiteNumber(item.createdAt) ?? now,
    updatedAt: finiteNumber(item.updatedAt) ?? now,
    notifiedAt: finiteNumber(item.notifiedAt),
  };
}

/* ---------------- Italian numbers, dates and durations ---------------- */

const NUMBER_WORDS: Record<string, number> = {
  zero: 0, uno: 1, una: 1, un: 1, due: 2, tre: 3, quattro: 4, cinque: 5,
  sei: 6, sette: 7, otto: 8, nove: 9, dieci: 10, undici: 11, dodici: 12,
  tredici: 13, quattordici: 14, quindici: 15, sedici: 16, diciassette: 17,
  diciotto: 18, diciannove: 19, venti: 20, ventuno: 21, ventidue: 22,
  ventitre: 23, ventiquattro: 24, venticinque: 25, trenta: 30,
  quaranta: 40, cinquanta: 50, sessanta: 60, novanta: 90, cento: 100,
};

export function parseItalianNumber(raw: string): number | null {
  const text = normalizeOrganizerText(raw).replace(/\s+/g, ' ').trim();
  if (/^\d+(?:[.,]\d+)?$/.test(text)) return Number(text.replace(',', '.'));
  if (text in NUMBER_WORDS) return NUMBER_WORDS[text];
  return null;
}

const NUMBER_PATTERN = String.raw`(?:\d+(?:[.,]\d+)?|${Object.keys(NUMBER_WORDS).join('|')})`;

export function parseDurationSeconds(raw: string): number | null {
  const text = ` ${normalizeOrganizerText(raw)} `;
  if (/\bmezz ora\b/.test(text)) return 1800;
  if (/\bun ora\b|\buna ora\b/.test(text)) return 3600;
  if (/\bun minuto\b|\buna minuto\b/.test(text)) return 60;
  let total = 0;
  let found = false;
  const re = new RegExp(String.raw`\b(${NUMBER_PATTERN})\s*(secondi|secondo|sec|minuti|minuto|min|ore|ora|giorni|giorno|settimane|settimana)\b`, 'g');
  for (const match of text.matchAll(re)) {
    const value = parseItalianNumber(match[1]);
    if (value === null) continue;
    const unit = match[2];
    const factor = unit.startsWith('sec') ? 1
      : unit.startsWith('min') ? 60
        : unit.startsWith('or') ? 3600
          : unit.startsWith('giorn') ? 86400 : 604800;
    total += value * factor;
    found = true;
  }
  if (!found || total <= 0 || total > 7 * 24 * 3600) return null;
  return Math.round(total);
}

const MONTHS: Record<string, number> = {
  gennaio: 0, febbraio: 1, marzo: 2, aprile: 3, maggio: 4, giugno: 5,
  luglio: 6, agosto: 7, settembre: 8, ottobre: 9, novembre: 10, dicembre: 11,
};
const WEEKDAYS: Record<string, number> = {
  domenica: 0, lunedi: 1, martedi: 2, mercoledi: 3,
  giovedi: 4, venerdi: 5, sabato: 6,
};

function atTime(base: Date, hour: number, minute: number): Date {
  const date = new Date(base);
  date.setHours(hour, minute, 0, 0);
  return date;
}

function extractTime(text: string): { hour: number; minute: number } | null {
  if (/\bmezzanotte\b/.test(text)) return { hour: 0, minute: 0 };
  if (/\bmezzogiorno\b/.test(text)) return { hour: 12, minute: 0 };
  const match = text.match(new RegExp(
    String.raw`\b(?:alle|ore|h)\s*(${NUMBER_PATTERN})(?:\s*(?::|\.|e)\s*(\d{1,2})|\s+(\d{2}))?\b`,
  )) || text.match(/\b(\d{1,2})[:.](\d{2})\b/);
  if (!match) {
    if (/\bstasera\b|\bsera\b/.test(text)) return { hour: 20, minute: 0 };
    if (/\bstamattina\b|\bmattina\b/.test(text)) return { hour: 9, minute: 0 };
    if (/\bpomeriggio\b/.test(text)) return { hour: 15, minute: 0 };
    return null;
  }
  let hour = parseItalianNumber(match[1]);
  const minute = match[2] || match[3] ? Number(match[2] || match[3]) : 0;
  if (hour === null || minute > 59) return null;
  if (hour <= 12 && /\b(pomeriggio|sera|stasera)\b/.test(text)) hour += 12;
  if (hour === 24) hour = 0;
  if (hour > 23) return null;
  return { hour, minute };
}

export interface ParsedDateTime {
  date: Date;
  explicitPast: boolean;
}

/**
 * Parses common Italian date/time expressions in local device time.
 * Relative expressions always point forward. A weekday whose time has
 * already passed means next week; an explicit calendar date in the past is
 * reported so the caller can ask instead of silently changing it.
 */
export function parseItalianDateTime(raw: string, now = new Date()): ParsedDateTime | null {
  const text = ` ${normalizeOrganizerText(raw)} `;

  const relative = text.match(new RegExp(
    String.raw`\b(?:tra|fra|dopo)\s+(${NUMBER_PATTERN}|mezz)\s*(secondi|secondo|minuti|minuto|min|ore|ora|giorni|giorno|settimane|settimana)\b`,
  ));
  if (relative) {
    const seconds = relative[1] === 'mezz' && relative[2].startsWith('or')
      ? 1800
      : parseDurationSeconds(`${relative[1]} ${relative[2]}`);
    if (seconds) return { date: new Date(now.getTime() + seconds * 1000), explicitPast: false };
  }
  if (/\btra mezz ora\b|\bfra mezz ora\b/.test(text)) {
    return { date: new Date(now.getTime() + 1800_000), explicitPast: false };
  }

  const time = extractTime(text);
  const defaultTime = time ?? { hour: 9, minute: 0 };

  const explicit = text.match(new RegExp(
    String.raw`\b(\d{1,2})\s+(${Object.keys(MONTHS).join('|')})(?:\s+(\d{4}))?\b`,
  ));
  const slash = text.match(/\b(\d{1,2})[/-](\d{1,2})(?:[/-](\d{2,4}))?\b/)
    || text.match(/\b(\d{1,2})\s+(\d{1,2})\s+(\d{4})\b/)
    || text.match(/\bil\s+(\d{1,2})\s+(\d{1,2})\b/);
  if (explicit || slash) {
    const day = Number((explicit ?? slash)![1]);
    const month = explicit ? MONTHS[explicit[2]] : Number(slash![2]) - 1;
    let year = explicit?.[3] ? Number(explicit[3]) : slash?.[3] ? Number(slash[3]) : now.getFullYear();
    if (year < 100) year += 2000;
    const date = atTime(new Date(year, month, day), defaultTime.hour, defaultTime.minute);
    if (date.getDate() !== day || date.getMonth() !== month) return null;
    const explicitPast = date.getTime() <= now.getTime();
    if (!explicit?.[3] && !slash?.[3] && explicitPast) {
      // "il 3 gennaio alle 9" said in December naturally means next year.
      date.setFullYear(year + 1);
      return { date, explicitPast: false };
    }
    return { date, explicitPast };
  }

  let dayOffset: number | null = null;
  if (/\bdopodomani\b/.test(text)) dayOffset = 2;
  else if (/\bdomani\b/.test(text)) dayOffset = 1;
  else if (/\boggi\b|\bstasera\b|\bstamattina\b/.test(text)) dayOffset = 0;

  if (dayOffset !== null) {
    const base = new Date(now);
    base.setDate(base.getDate() + dayOffset);
    let date = atTime(base, defaultTime.hour, defaultTime.minute);
    if (dayOffset === 0 && date.getTime() <= now.getTime()) {
      // "alle 9" already passed today: use tomorrow, and the reply shows it.
      date = new Date(date.getTime() + 86400_000);
    }
    return { date, explicitPast: false };
  }

  for (const [name, weekday] of Object.entries(WEEKDAYS)) {
    if (new RegExp(String.raw`\b${name}\b`).test(text)) {
      let offset = (weekday - now.getDay() + 7) % 7;
      if (/\bprossim[oa]\b/.test(text) && offset === 0) offset = 7;
      const base = new Date(now);
      base.setDate(base.getDate() + offset);
      let date = atTime(base, defaultTime.hour, defaultTime.minute);
      if (date.getTime() <= now.getTime()) date = new Date(date.getTime() + 7 * 86400_000);
      return { date, explicitPast: false };
    }
  }

  if (time) {
    let date = atTime(now, time.hour, time.minute);
    if (date.getTime() <= now.getTime()) date = new Date(date.getTime() + 86400_000);
    return { date, explicitPast: false };
  }
  return null;
}

export function formatDueAt(timestamp: number, now = new Date()): string {
  const date = new Date(timestamp);
  const sameDay = date.toDateString() === now.toDateString();
  const tomorrow = new Date(now);
  tomorrow.setDate(tomorrow.getDate() + 1);
  const time = new Intl.DateTimeFormat('it-IT', { hour: '2-digit', minute: '2-digit' }).format(date);
  if (sameDay) return `oggi alle ${time}`;
  if (date.toDateString() === tomorrow.toDateString()) return `domani alle ${time}`;
  const day = new Intl.DateTimeFormat('it-IT', {
    weekday: 'long', day: 'numeric', month: 'long',
    ...(date.getFullYear() !== now.getFullYear() ? { year: 'numeric' as const } : {}),
  }).format(date);
  return `${day} alle ${time}`;
}

export function formatDuration(seconds: number): string {
  const total = Math.max(0, Math.round(seconds));
  if (total < 60) return `${total} second${total === 1 ? 'o' : 'i'}`;
  const hours = Math.floor(total / 3600);
  const minutes = Math.floor((total % 3600) / 60);
  const secs = total % 60;
  const parts: string[] = [];
  if (hours) parts.push(`${hours} or${hours === 1 ? 'a' : 'e'}`);
  if (minutes) parts.push(`${minutes} minut${minutes === 1 ? 'o' : 'i'}`);
  if (secs && !hours) parts.push(`${secs} second${secs === 1 ? 'o' : 'i'}`);
  return parts.join(' e ');
}

export function kindLabel(kind: OrganizerKind): string {
  return {
    promemoria: 'Promemoria', nota: 'Nota', compito: 'Compito',
    spesa: 'Spesa', timer: 'Timer',
  }[kind];
}

export function itemLabel(item: OrganizerItem, now = new Date()): string {
  const bits = [item.text];
  if (item.listName && item.kind !== 'spesa') bits.push(`(${item.listName})`);
  if (item.dueAt && item.kind === 'promemoria') bits.push(`— ${formatDueAt(item.dueAt, now)}`);
  if (item.kind === 'timer') {
    if (item.done) bits.push('— finito');
    else if (item.pausedRemainingSec) bits.push(`— in pausa, ${formatDuration(item.pausedRemainingSec)}`);
    else if (item.dueAt) bits.push(`— finisce ${formatDueAt(item.dueAt, now)}`);
  }
  if (item.done && item.kind !== 'timer') bits.push('✓');
  return bits.join(' ');
}

function sameLocalDay(timestamp: number, day: Date): boolean {
  return new Date(timestamp).toDateString() === day.toDateString();
}

export function describeDay(items: OrganizerItem[], dayOffset = 0, now = new Date()): string {
  const day = new Date(now);
  day.setDate(day.getDate() + dayOffset);
  const label = dayOffset === 0 ? 'oggi' : dayOffset === 1 ? 'domani' : formatDueAt(day.getTime(), now);
  const due = items
    .filter((i) => !i.done && i.dueAt && sameLocalDay(i.dueAt, day))
    .sort((a, b) => (a.dueAt ?? 0) - (b.dueAt ?? 0));
  const overdue = dayOffset === 0
    ? items.filter((i) => !i.done && i.kind === 'promemoria' && i.dueAt && i.dueAt < now.getTime()
      && !sameLocalDay(i.dueAt, now))
    : [];
  const openTasks = dayOffset === 0
    ? items.filter((i) => !i.done && (i.kind === 'compito' || i.kind === 'spesa'))
    : [];
  if (!due.length && !overdue.length && !openTasks.length) {
    return `Per ${label} non hai promemoria o compiti aperti nell’organizzatore locale.`;
  }
  const lines: string[] = [];
  if (overdue.length) {
    lines.push(`In ritardo: ${overdue.map((i) => itemLabel(i, now)).join('; ')}.`);
  }
  if (due.length) lines.push(`Per ${label}: ${due.map((i) => itemLabel(i, now)).join('; ')}.`);
  if (openTasks.length) {
    lines.push(`Da fare nelle liste: ${openTasks.slice(0, 12).map((i) => i.text).join(', ')}${openTasks.length > 12 ? '…' : ''}.`);
  }
  return lines.join('\n');
}

export function describeList(items: OrganizerItem[], listName: string): string {
  const wanted = normalizeOrganizerText(listName);
  const list = items.filter((i) => {
    if (wanted === 'spesa') return i.kind === 'spesa';
    if (wanted === 'compiti' || wanted === 'cose da fare') return i.kind === 'compito';
    return normalizeOrganizerText(i.listName ?? '') === wanted;
  });
  if (!list.length) return `La lista ${listName} è vuota.`;
  const open = list.filter((i) => !i.done);
  const done = list.filter((i) => i.done);
  const bits: string[] = [];
  if (open.length) bits.push(`Da fare: ${open.map((i) => i.text).join(', ')}.`);
  if (done.length) bits.push(`Già fatto: ${done.map((i) => i.text).join(', ')}.`);
  return `Lista ${listName}. ${bits.join(' ')}`;
}

export function findItems(items: OrganizerItem[], query: string, kinds?: OrganizerKind[]): OrganizerItem[] {
  const needle = normalizeOrganizerText(query)
    .replace(/^(?:il|lo|la|le|gli|un|una|uno)\s+/, '');
  if (!needle) return [];
  const exact = items.filter((i) => (!kinds || kinds.includes(i.kind))
    && normalizeOrganizerText(i.text) === needle);
  if (exact.length) return exact;
  const containsPhrase = (haystack: string, phrase: string) =>
    ` ${haystack} `.includes(` ${phrase} `)
    || haystack.split(' ').some((word) => word.startsWith(phrase));
  return items.filter((i) => {
    if (kinds && !kinds.includes(i.kind)) return false;
    const text = normalizeOrganizerText(i.text);
    return containsPhrase(text, needle)
      || (text.length >= 3 && containsPhrase(needle, text));
  });
}

/* ---------------- commands ---------------- */

export type OrganizerCommand =
  | { type: 'add'; item: Omit<OrganizerItem, 'id' | 'createdAt' | 'updatedAt'> }
  | { type: 'query-day'; dayOffset: number }
  | { type: 'query-list'; listName: string }
  | { type: 'query-notes'; query?: string }
  | { type: 'complete'; query: string; kinds?: OrganizerKind[] }
  | { type: 'reopen'; query: string }
  | { type: 'delete'; query: string; kinds?: OrganizerKind[]; all?: boolean }
  | { type: 'needs-date'; text: string }
  | { type: 'invalid'; error: string };

function stripDatePhrases(raw: string): string {
  let text = ` ${raw.trim()} `;
  const patterns = [
    /\b(?:tra|fra|dopo)\s+(?:\d+|uno|una|due|tre|quattro|cinque|sei|sette|otto|nove|dieci|quindici|venti|trenta|mezz['’]?\s*ora)\s*(?:secondi|minuti|min|ore|ora|giorni|settimane)?\b/gi,
    /\b(?:oggi|domani|dopodomani|stasera|stamattina)\b/gi,
    /\b(?:lunedì|lunedi|martedì|martedi|mercoledì|mercoledi|giovedì|giovedi|venerdì|venerdi|sabato|domenica)(?:\s+prossim[oa])?\b/gi,
    /\b\d{1,2}\s+(?:gennaio|febbraio|marzo|aprile|maggio|giugno|luglio|agosto|settembre|ottobre|novembre|dicembre)(?:\s+\d{4})?\b/gi,
    /\b\d{1,2}[/-]\d{1,2}(?:[/-]\d{2,4})?\b/g,
    /\b(?:alle|ore|h)\s*(?:\d{1,2}|uno|una|due|tre|quattro|cinque|sei|sette|otto|nove|dieci|undici|dodici)(?:\s*(?::|\.|e)\s*\d{1,2})?(?:\s+(?:di\s+)?(?:mattina|pomeriggio|sera))?\b/gi,
    /\b\d{1,2}[:.]\d{2}\b/g,
    /\b(?:di\s+)?(?:mattina|pomeriggio|sera|mezzogiorno|mezzanotte)\b/gi,
  ];
  patterns.forEach((pattern) => { text = text.replace(pattern, ' '); });
  return text.replace(/\s+/g, ' ').replace(/^[\s,;:.-]+|[\s,;:.-]+$/g, '').trim();
}

function cleanCommandTitle(raw: string): string {
  return stripDatePhrases(raw)
    .replace(/^(?:di|a|per|che|il|la|lo|le|gli)\s+/i, '')
    .replace(/\s+(?:di|a|per)$/i, '')
    .trim();
}

export function parseOrganizerCommand(raw: string, now = new Date()): OrganizerCommand | null {
  const original = raw.trim().replace(/[.!?]+$/, '');
  const t = ` ${normalizeOrganizerText(original)} `;

  if (/\b(cosa devo fare|cosa ho|agenda|promemoria|impegni|compiti)\b.*\bdomani\b/.test(t)
    || /\bdomani\b.*\b(cosa devo fare|cosa ho|agenda)\b/.test(t)) {
    return { type: 'query-day', dayOffset: 1 };
  }
  if (/\b(cosa devo fare oggi|cosa ho oggi|agenda di oggi|promemoria di oggi|impegni di oggi|cosa devo fare)\b/.test(t)) {
    return { type: 'query-day', dayOffset: 0 };
  }
  const listQuery = original.match(/^(?:cosa c['’]?è|cosa ce|mostra|leggi|dimmi|apri)\s+(?:nella\s+|la\s+|il\s+)?lista\s+(?:della\s+|dei\s+|di\s+)?(.+)$/i)
    || original.match(/^(?:mostra|leggi|dimmi)\s+(?:la\s+)?(?:spesa|compiti)$/i);
  if (listQuery) {
    return { type: 'query-list', listName: (listQuery[1] ?? (/\bspesa\b/.test(t) ? 'spesa' : 'compiti')).trim() };
  }
  if (/\b(leggi|mostra|dimmi)\s+(?:le\s+)?note\b/.test(t)) return { type: 'query-notes' };
  const noteSearch = original.match(/^(?:cerca|trova)\s+(?:la\s+)?nota\s+(.+)$/i);
  if (noteSearch) return { type: 'query-notes', query: noteSearch[1].trim() };

  // Timer before generic reminder: "timer pasta 8 minuti".
  if (/\b(timer|contaminuti|conto alla rovescia)\b/.test(t)) {
    const seconds = parseDurationSeconds(original);
    if (!seconds) return { type: 'invalid', error: 'Dimmi anche la durata, per esempio “timer 5 minuti”.' };
    let title = original
      .replace(/^(?:imposta|metti|avvia|fai partire|crea)?\s*(?:un\s+)?(?:timer|contaminuti|conto alla rovescia)\b/i, '')
      .replace(/\b(?:per|di|da)\s+(?:\d+|uno|una|due|tre|quattro|cinque|sei|sette|otto|nove|dieci|quindici|venti|trenta|quaranta|cinquanta|sessanta|novanta)\s*(?:secondi|minuti|min|ore|ora)\b/gi, '')
      .replace(/\b(?:\d+|uno|una|due|tre|quattro|cinque|sei|sette|otto|nove|dieci|quindici|venti|trenta|quaranta|cinquanta|sessanta|novanta)\s*(?:secondi|minuti|min|ore|ora)\b/gi, '')
      .replace(/\s+/g, ' ').replace(/^[\s,;:.-]+|[\s,;:.-]+$/g, '').trim();
    if (!title) title = 'Timer';
    const valid = validateOrganizerText(title);
    if (!valid.ok) return { type: 'invalid', error: valid.error };
    return {
      type: 'add',
      item: {
        kind: 'timer', text: valid.text, dueAt: now.getTime() + seconds * 1000,
        durationSec: seconds, done: false,
      },
    };
  }

  const addList = original.match(/^(?:aggiungi|metti|inserisci|scrivi)\s+(.+?)\s+(?:alla|nella|in|a)\s+lista\s+(?:della\s+|dei\s+|di\s+)?(.+)$/i)
    || original.match(/^(?:aggiungi|metti|inserisci)\s+(.+?)\s+(?:alla|nella)\s+(spesa)$/i)
    || original.match(/^(?:aggiungi|metti|inserisci)\s+(.+?)\s+(?:ai|nei)\s+(compiti)$/i);
  if (addList) {
    const text = addList[1].trim();
    const listName = cleanText(addList[2].trim(), MAX_LIST_NAME);
    const valid = validateOrganizerText(text);
    if (!valid.ok) return { type: 'invalid', error: valid.error };
    const normalizedList = normalizeOrganizerText(listName);
    const kind: OrganizerKind = normalizedList === 'spesa' ? 'spesa' : 'compito';
    return {
      type: 'add',
      item: {
        kind, text: valid.text, done: false,
        listName: kind === 'spesa' ? 'spesa' : normalizedList === 'compiti' ? 'compiti' : listName,
      },
    };
  }
  const addTask = original.match(/^(?:aggiungi|crea|nuovo)\s+(?:un\s+)?compito\s*:?\s*(.+)$/i);
  if (addTask) {
    const valid = validateOrganizerText(addTask[1]);
    if (!valid.ok) return { type: 'invalid', error: valid.error };
    return { type: 'add', item: { kind: 'compito', text: valid.text, listName: 'compiti', done: false } };
  }

  const note = original.match(/^(?:nota|prendi nota|scrivi una nota|aggiungi una nota|annotati|annota)\s*:?\s*(?:che\s+)?(.+)$/i);
  if (note && !/\bnota\b.*\b(?:musicale|scuola|voto)\b/.test(t)) {
    const valid = validateOrganizerText(note[1]);
    if (!valid.ok) return { type: 'invalid', error: valid.error };
    return { type: 'add', item: { kind: 'nota', text: valid.text, done: false } };
  }

  const complete = original.match(/^(?:segna|marca)\s+(.+?)\s+come\s+(?:fatto|fatta|comprato|comprata|completato|completata)$/i)
    || original.match(/^(?:ho comprato|ho fatto|ho completato|fatto|fatta|completato|completata)\s+(.+)$/i)
    || original.match(/^(?:completa|finisci)\s+(?:il\s+compito\s+|la\s+spesa\s+)?(.+)$/i);
  if (complete) return { type: 'complete', query: complete[1].trim() };
  const reopen = original.match(/^(?:riapri|segna da fare|rimetti da fare)\s+(.+)$/i);
  if (reopen) return { type: 'reopen', query: reopen[1].trim() };

  const deleteAll = original.match(/^(?:cancella|elimina|rimuovi|svuota)\s+(?:tutti\s+)?(?:i\s+|le\s+|la\s+)?(promemoria|note|compiti|spesa|timer|lista\s+.+)$/i);
  if (deleteAll && /\b(tutti|tutte|svuota)\b/.test(t)) {
    return { type: 'delete', query: deleteAll[1].trim(), all: true };
  }
  const deleteOne = original.match(/^(?:cancella|elimina|rimuovi|togli)\s+(?:il\s+|la\s+|lo\s+|le\s+|i\s+)?(?:(promemoria|nota|compito|timer)\s+)?(.+?)(?:\s+dalla\s+lista\s+(?:della\s+)?(?:spesa|compiti|.+))?$/i);
  if (deleteOne && !/\b(cronologia|memoria|nome|tutto|simbolo|fumetto|sfondo)\b/.test(t)) {
    const kindWord = deleteOne[1]?.toLowerCase();
    const kinds = kindWord ? [kindWord as OrganizerKind] : undefined;
    return { type: 'delete', query: deleteOne[2].trim(), kinds };
  }

  const reminder = original.match(/^(?:ricordami|avvisami|ricordati|ricorda)\b\s*(.*)$/i)
    || original.match(/^(?:crea|imposta|aggiungi|metti)\s+(?:un\s+)?promemoria\s*:?\s*(.*)$/i)
    || original.match(/^promemoria\s*:?\s*(.+)$/i);
  if (reminder) {
    const rest = reminder[1].trim();
    // "Ricorda che mi piace..." is controllable memory, not a reminder.
    if (/^che\b/i.test(rest)) return null;
    const parsed = parseItalianDateTime(original, now);
    const title = cleanCommandTitle(rest.replace(/^(?:di|a)\s+/i, ''));
    if (!parsed) return { type: 'needs-date', text: title || rest };
    if (parsed.explicitPast) {
      return { type: 'invalid', error: 'Quella data è già passata: dimmi una data futura e imposto il promemoria.' };
    }
    const valid = validateOrganizerText(title || 'Promemoria');
    if (!valid.ok) return { type: 'invalid', error: valid.error };
    return {
      type: 'add',
      item: { kind: 'promemoria', text: valid.text, dueAt: parsed.date.getTime(), done: false },
    };
  }

  // "Tra 10 minuti chiama Marco" is a useful reminder without "ricordami".
  if (/^(?:tra|fra)\b/i.test(original) && parseItalianDateTime(original, now)) {
    const parsed = parseItalianDateTime(original, now)!;
    const title = cleanCommandTitle(original);
    if (title) {
      const valid = validateOrganizerText(title);
      if (!valid.ok) return { type: 'invalid', error: valid.error };
      return {
        type: 'add',
        item: { kind: 'promemoria', text: valid.text, dueAt: parsed.date.getTime(), done: false },
      };
    }
  }
  return null;
}

/* ---------------- export / import ---------------- */

export interface OrganizerExport {
  app: 'robottino-adult';
  tipo: 'organizzatore-locale';
  versione: 1;
  esportatoIl: string;
  impostazioni: OrganizerSettings;
  elementi: OrganizerItem[];
}

export function buildOrganizerExport(
  items: OrganizerItem[],
  settings: OrganizerSettings,
  now = new Date(),
): OrganizerExport {
  return {
    app: 'robottino-adult',
    tipo: 'organizzatore-locale',
    versione: 1,
    esportatoIl: now.toISOString(),
    impostazioni: { notificationsEnabled: settings.notificationsEnabled },
    elementi: items.slice(0, MAX_ORGANIZER_ITEMS),
  };
}

function duplicateKey(item: OrganizerItem): string {
  return [
    item.kind, normalizeOrganizerText(item.text),
    normalizeOrganizerText(item.listName ?? ''), item.dueAt ?? '',
  ].join(':');
}

export function parseOrganizerImport(
  raw: string,
  existing: OrganizerItem[],
): { ok: true; added: OrganizerItem[]; skipped: number }
  | { ok: false; error: string } {
  if (new TextEncoder().encode(raw).length > MAX_ORGANIZER_IMPORT_BYTES) {
    return { ok: false, error: 'File troppo grande: massimo 512 KB.' };
  }
  let data: unknown;
  try { data = JSON.parse(raw); } catch { return { ok: false, error: 'Il file non è JSON valido.' }; }
  const obj = data as Partial<OrganizerExport>;
  if (!obj || obj.app !== 'robottino-adult' || obj.tipo !== 'organizzatore-locale'
    || obj.versione !== 1 || !Array.isArray(obj.elementi)
    || obj.elementi.length > MAX_ORGANIZER_ITEMS) {
    return { ok: false, error: 'Formato organizzatore non riconosciuto.' };
  }
  const seen = new Set(existing.map(duplicateKey));
  const usedIds = new Set(existing.map((i) => i.id));
  const added: OrganizerItem[] = [];
  let skipped = 0;
  for (const rawItem of obj.elementi as Partial<OrganizerItem>[]) {
    if (rawItem && typeof rawItem.text === 'string' && sensitiveReason(rawItem.text)) {
      return { ok: false, error: 'Import annullato: un elemento sembra contenere dati sensibili. Nulla è cambiato.' };
    }
    const item = sanitizeOrganizerItem(rawItem);
    if (!item) return { ok: false, error: 'Un elemento nel file non è valido: import annullato, nulla è cambiato.' };
    const key = duplicateKey(item);
    if (seen.has(key) || existing.length + added.length >= MAX_ORGANIZER_ITEMS) {
      skipped++;
      continue;
    }
    seen.add(key);
    if (usedIds.has(item.id)) item.id = newId();
    usedIds.add(item.id);
    added.push(item);
  }
  return { ok: true, added, skipped };
}

/* ---------------- storage ---------------- */

interface FallbackData {
  items: OrganizerItem[];
  settings: OrganizerSettings;
}

function readFallback(): FallbackData {
  try {
    const raw = localStorage.getItem(FALLBACK_KEY);
    if (!raw) return { items: [], settings: { ...DEFAULT_ORGANIZER_SETTINGS } };
    const data = JSON.parse(raw) as Partial<FallbackData>;
    return {
      items: (data.items ?? []).map(sanitizeOrganizerItem).filter(Boolean)
        .slice(0, MAX_ORGANIZER_ITEMS) as OrganizerItem[],
      settings: { notificationsEnabled: Boolean(data.settings?.notificationsEnabled) },
    };
  } catch {
    return { items: [], settings: { ...DEFAULT_ORGANIZER_SETTINGS } };
  }
}

function writeFallback(data: FallbackData): void {
  try { localStorage.setItem(FALLBACK_KEY, JSON.stringify(data)); } catch { /* quota */ }
}

function openDb(): Promise<IDBDatabase> {
  return new Promise((resolve, reject) => {
    if (typeof indexedDB === 'undefined') { reject(new Error('IndexedDB non disponibile')); return; }
    const request = indexedDB.open(DB_NAME, DB_VERSION);
    request.onupgradeneeded = () => {
      const db = request.result;
      if (!db.objectStoreNames.contains('elementi')) db.createObjectStore('elementi', { keyPath: 'id' });
      if (!db.objectStoreNames.contains('impostazioni')) db.createObjectStore('impostazioni', { keyPath: 'key' });
    };
    request.onsuccess = () => resolve(request.result);
    request.onerror = () => reject(request.error ?? new Error('IndexedDB non disponibile'));
    request.onblocked = () => reject(new Error('IndexedDB bloccato'));
  });
}

function idbAll<T>(db: IDBDatabase, store: string): Promise<T[]> {
  return new Promise((resolve, reject) => {
    const request = db.transaction(store, 'readonly').objectStore(store).getAll();
    request.onsuccess = () => resolve(request.result as T[]);
    request.onerror = () => reject(request.error);
  });
}

function idbWrite(db: IDBDatabase, store: string, values: unknown[], clearFirst = false): Promise<void> {
  return new Promise((resolve, reject) => {
    const tx = db.transaction(store, 'readwrite');
    const objectStore = tx.objectStore(store);
    if (clearFirst) objectStore.clear();
    values.forEach((value) => objectStore.put(value));
    tx.oncomplete = () => resolve();
    tx.onerror = () => reject(tx.error);
    tx.onabort = () => reject(tx.error);
  });
}

export class OrganizerStore {
  private db: IDBDatabase | null = null;
  backend: 'indexeddb' | 'localstorage' = 'localstorage';

  async load(): Promise<OrganizerState> {
    try {
      this.db = await openDb();
      this.backend = 'indexeddb';
      const [items, settingsRows] = await Promise.all([
        idbAll<Partial<OrganizerItem>>(this.db, 'elementi'),
        idbAll<{ key: string; value: Partial<OrganizerSettings> }>(this.db, 'impostazioni'),
      ]);
      const row = settingsRows.find((r) => r.key === 'organizzatore');
      return {
        items: items.map(sanitizeOrganizerItem).filter(Boolean)
          .sort((a, b) => (a as OrganizerItem).createdAt - (b as OrganizerItem).createdAt)
          .slice(0, MAX_ORGANIZER_ITEMS) as OrganizerItem[],
        settings: { notificationsEnabled: Boolean(row?.value?.notificationsEnabled) },
        backend: this.backend,
      };
    } catch {
      this.db = null;
      this.backend = 'localstorage';
      return { ...readFallback(), backend: this.backend };
    }
  }

  async saveItems(items: OrganizerItem[]): Promise<OrganizerItem[]> {
    const clean = items.map(sanitizeOrganizerItem).filter(Boolean)
      .slice(0, MAX_ORGANIZER_ITEMS) as OrganizerItem[];
    if (this.db) await idbWrite(this.db, 'elementi', clean, true);
    else writeFallback({ ...readFallback(), items: clean });
    return clean;
  }

  async saveSettings(settings: OrganizerSettings): Promise<OrganizerSettings> {
    const clean = { notificationsEnabled: Boolean(settings.notificationsEnabled) };
    if (this.db) await idbWrite(this.db, 'impostazioni', [{ key: 'organizzatore', value: clean }]);
    else writeFallback({ ...readFallback(), settings: clean });
    return clean;
  }
}
