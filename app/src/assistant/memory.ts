import type { ChatMessage } from './types';

export type MemoryKind = 'nome' | 'preferenza' | 'ricordo';

export interface MemoryRecord {
  id: string;
  kind: MemoryKind;
  text: string;
  createdAt: number;
  updatedAt: number;
}

export interface MemorySettings {
  historyEnabled: boolean;
}

export interface MemoryState {
  messages: ChatMessage[];
  memories: MemoryRecord[];
  settings: MemorySettings;
  backend: 'indexeddb' | 'localstorage';
}

export const MAX_MESSAGES = 100;
export const MAX_MEMORIES = 50;
export const MAX_MEMORY_TEXT = 240;
export const MAX_MESSAGE_TEXT = 500;
export const MAX_IMPORT_BYTES = 256 * 1024;

const DB_NAME = 'robottino-adult-assistente';
const DB_VERSION = 1;
const FALLBACK_KEY = 'robottino-adult-assistente-v1';

export const DEFAULT_MEMORY_SETTINGS: MemorySettings = { historyEnabled: false };

function cleanText(text: string, max: number): string {
  return text.replace(/\s+/g, ' ').trim().slice(0, max);
}

export function normalizeMemoryText(text: string): string {
  return text.toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '')
    .replace(/[^a-z0-9]+/g, ' ').trim();
}

/**
 * Refuses obvious secrets. This is a safety net, not a guarantee: the UI
 * also tells the user never to save passwords, codes or documents.
 */
export function sensitiveReason(raw: string): string | null {
  const text = raw.trim();
  const lower = ` ${normalizeMemoryText(text)} `;
  const keywordWithValue =
    /\b(password|passwd|passcode|pin|codice otp|otp|codice di verifica|codice segreto|api key|apikey|token|secret|chiave segreta|iban|carta di credito|numero carta|cvv|codice fiscale|documento|passaporto|carta d identita)\b\s*(e|is|:|=)?\s*\S+/i;
  if (keywordWithValue.test(normalizeMemoryText(text)) && !/\b(cos e|cosa e|che cos e)\b/.test(normalizeMemoryText(text))) {
    return 'sembra contenere una password, un codice o un dato sensibile';
  }
  if (/\b(sk-[a-z0-9_-]{12,}|ghp_[a-z0-9]{12,}|github_pat_[a-z0-9_]{12,})\b/i.test(text)) {
    return 'sembra contenere una chiave o un token';
  }
  if (/\b[A-Z]{2}\d{2}[A-Z0-9]{11,30}\b/.test(text.replace(/\s+/g, ''))) {
    return 'sembra contenere un IBAN';
  }
  const digits = text.replace(/[^\d]/g, '');
  if (/(?:\d[ -]?){13,19}/.test(text) && digits.length >= 13 && digits.length <= 19) {
    return 'sembra contenere un numero di carta o un codice lungo';
  }
  if (/\b[A-Z]{6}\d{2}[A-Z]\d{2}[A-Z]\d{3}[A-Z]\b/i.test(text)) {
    return 'sembra contenere un codice fiscale';
  }
  if (lower.includes(' la mia password ') || lower.includes(' il mio pin ')) {
    return 'sembra contenere una password o un PIN';
  }
  return null;
}

export function validateMemoryText(raw: string): { ok: true; text: string } | { ok: false; error: string } {
  const text = cleanText(raw, MAX_MEMORY_TEXT + 1);
  if (!text) return { ok: false, error: 'Il ricordo è vuoto.' };
  if (text.length > MAX_MEMORY_TEXT) {
    return { ok: false, error: `Il ricordo è troppo lungo: massimo ${MAX_MEMORY_TEXT} caratteri.` };
  }
  const sensitive = sensitiveReason(text);
  if (sensitive) {
    return { ok: false, error: `Non lo salvo: ${sensitive}. Non darmi mai password, codici o documenti.` };
  }
  return { ok: true, text };
}

export type MemoryCommand =
  | { type: 'propose'; kind: MemoryKind; text: string }
  | { type: 'query-name' }
  | { type: 'query-all' }
  | { type: 'forget-name' }
  | { type: 'forget-matching'; text: string }
  | { type: 'clear-history' }
  | { type: 'clear-all' }
  | { type: 'history'; enabled: boolean };

export function parseMemoryCommand(raw: string): MemoryCommand | null {
  const original = raw.trim().replace(/[.!?]+$/, '');
  const t = ` ${normalizeMemoryText(original)} `;

  if (/\b(come mi chiamo|qual e il mio nome|il mio nome qual e|ricordi il mio nome)\b/.test(t)) {
    return { type: 'query-name' };
  }
  if (/\b(cosa ricordi|cose ricordi|cosa sai di me|che cosa ricordi|mostra la memoria|apri la memoria)\b/.test(t)) {
    return { type: 'query-all' };
  }
  if (/\b(dimentica il mio nome|cancella il mio nome|rimuovi il mio nome)\b/.test(t)) {
    return { type: 'forget-name' };
  }
  if (/\b(cancella la conversazione|cancella la cronologia|dimentica la conversazione|svuota la cronologia)\b/.test(t)) {
    return { type: 'clear-history' };
  }
  if (/\b(dimentica tutto|cancella tutta la memoria|cancella la memoria|svuota la memoria)\b/.test(t)) {
    return { type: 'clear-all' };
  }
  if (/\b(attiva|accendi) (la )?(cronologia|memoria conversazione|memoria della conversazione)\b/.test(t)) {
    return { type: 'history', enabled: true };
  }
  if (/\b(disattiva|spegni) (la )?(cronologia|memoria conversazione|memoria della conversazione)\b/.test(t)) {
    return { type: 'history', enabled: false };
  }

  const forget = original.match(/^(?:dimentica|cancella|rimuovi)(?:\s+che)?\s+(.+)$/i);
  if (forget && !/^(tutto|la memoria|la conversazione|la cronologia|il mio nome)$/i.test(forget[1].trim())) {
    return { type: 'forget-matching', text: forget[1].trim() };
  }

  const namePatterns = [
    /^(?:ricorda(?:ti)?\s+che\s+)?chiamami\s+(.+)$/i,
    /^(?:ricorda(?:ti)?\s+che\s+)?il mio nome (?:è|e)\s+(.+)$/i,
    /^mi chiamo\s+(.+)$/i,
  ];
  for (const pattern of namePatterns) {
    const match = original.match(pattern);
    if (match) {
      const name = cleanText(match[1].replace(/^(?:è|e)\s+/i, ''), 60);
      if (name) return { type: 'propose', kind: 'nome', text: name };
    }
  }

  const remember = original.match(/^ricorda(?:ti)?\s+che\s+(.+)$/i);
  if (remember) {
    const text = remember[1].trim();
    const kind: MemoryKind = /^(mi piace|mi piacciono|adoro|amo|preferisco|il mio colore preferito|la mia .+ preferita|il mio .+ preferito)\b/i.test(text)
      ? 'preferenza' : 'ricordo';
    return { type: 'propose', kind, text };
  }
  return null;
}

export function memoryLabel(record: MemoryRecord): string {
  if (record.kind === 'nome') return `Il tuo nome: ${record.text}`;
  if (record.kind === 'preferenza') return `Preferenza: ${record.text}`;
  return `Ricordo: ${record.text}`;
}

export function describeMemories(memories: MemoryRecord[]): string {
  if (memories.length === 0) {
    return 'Non ho ricordi salvati. Puoi dirmi “Ricorda che…” e ti chiederò conferma prima di salvare.';
  }
  const lines = memories.map((record) => `• ${memoryLabel(record)}`);
  return `Ecco cosa ricordo, solo su questo dispositivo:\n${lines.join('\n')}`;
}

export interface MemoryExport {
  app: 'robottino-adult';
  tipo: 'memoria-assistente';
  versione: 1;
  esportatoIl: string;
  impostazioni: MemorySettings;
  ricordi: MemoryRecord[];
}

export function buildExport(memories: MemoryRecord[], settings: MemorySettings, now = new Date()): MemoryExport {
  return {
    app: 'robottino-adult',
    tipo: 'memoria-assistente',
    versione: 1,
    esportatoIl: now.toISOString(),
    impostazioni: { historyEnabled: settings.historyEnabled },
    ricordi: memories.slice(0, MAX_MEMORIES),
  };
}

export function parseImport(
  raw: string,
  existing: MemoryRecord[],
): { ok: true; added: MemoryRecord[]; skipped: number; settings: MemorySettings }
  | { ok: false; error: string } {
  if (new TextEncoder().encode(raw).length > MAX_IMPORT_BYTES) {
    return { ok: false, error: 'File troppo grande: massimo 256 KB.' };
  }
  let data: unknown;
  try { data = JSON.parse(raw); } catch { return { ok: false, error: 'Il file non è JSON valido.' }; }
  const obj = data as Partial<MemoryExport>;
  if (!obj || obj.app !== 'robottino-adult' || obj.tipo !== 'memoria-assistente' || obj.versione !== 1
    || !Array.isArray(obj.ricordi) || obj.ricordi.length > MAX_MEMORIES) {
    return { ok: false, error: 'Formato memoria non riconosciuto.' };
  }
  const seen = new Set(existing.map((r) => `${r.kind}:${normalizeMemoryText(r.text)}`));
  const usedIds = new Set(existing.map((r) => r.id));
  const added: MemoryRecord[] = [];
  let skipped = 0;
  for (const item of obj.ricordi as Partial<MemoryRecord>[]) {
    if (!item || !['nome', 'preferenza', 'ricordo'].includes(String(item.kind))
      || typeof item.text !== 'string') {
      return { ok: false, error: 'Un ricordo nel file non è valido: import annullato, nulla è cambiato.' };
    }
    const valid = validateMemoryText(item.text);
    if (!valid.ok) return { ok: false, error: `Import annullato: ${valid.error}` };
    const key = `${item.kind}:${normalizeMemoryText(valid.text)}`;
    if (seen.has(key) || existing.length + added.length >= MAX_MEMORIES) { skipped++; continue; }
    seen.add(key);
    let id = typeof item.id === 'string' && item.id ? item.id.slice(0, 80) : newId();
    if (usedIds.has(id)) id = newId();
    usedIds.add(id);
    const now = Date.now();
    added.push({
      id,
      kind: item.kind as MemoryKind,
      text: valid.text,
      createdAt: typeof item.createdAt === 'number' ? item.createdAt : now,
      updatedAt: typeof item.updatedAt === 'number' ? item.updatedAt : now,
    });
  }
  return {
    ok: true,
    added,
    skipped,
    settings: { historyEnabled: Boolean(obj.impostazioni?.historyEnabled) },
  };
}

function newId(): string {
  const cryptoObj = globalThis.crypto as Crypto | undefined;
  if (cryptoObj?.randomUUID) return cryptoObj.randomUUID();
  return `mem-${Date.now()}-${Math.random().toString(36).slice(2, 10)}`;
}

function sanitizeMessage(message: Partial<ChatMessage>): ChatMessage | null {
  if (!message || (message.role !== 'user' && message.role !== 'robot')
    || typeof message.text !== 'string' || !message.text.trim()) return null;
  if (sensitiveReason(message.text)) return null;
  return {
    id: typeof message.id === 'number' ? message.id : Date.now(),
    role: message.role,
    text: cleanText(message.text, MAX_MESSAGE_TEXT),
    time: typeof message.time === 'string' ? message.time.slice(0, 12) : '',
  };
}

function sanitizeMemory(record: Partial<MemoryRecord>): MemoryRecord | null {
  if (!record || !['nome', 'preferenza', 'ricordo'].includes(String(record.kind))
    || typeof record.text !== 'string') return null;
  const valid = validateMemoryText(record.text);
  if (!valid.ok) return null;
  const now = Date.now();
  return {
    id: typeof record.id === 'string' && record.id ? record.id : newId(),
    kind: record.kind as MemoryKind,
    text: valid.text,
    createdAt: typeof record.createdAt === 'number' ? record.createdAt : now,
    updatedAt: typeof record.updatedAt === 'number' ? record.updatedAt : now,
  };
}

/* ---------------- storage: IndexedDB with localStorage fallback -------- */

interface FallbackData {
  messages: ChatMessage[];
  memories: MemoryRecord[];
  settings: MemorySettings;
}

function readFallback(): FallbackData {
  try {
    const raw = localStorage.getItem(FALLBACK_KEY);
    if (!raw) return { messages: [], memories: [], settings: { ...DEFAULT_MEMORY_SETTINGS } };
    const data = JSON.parse(raw) as Partial<FallbackData>;
    return {
      messages: (data.messages ?? []).map(sanitizeMessage).filter(Boolean).slice(-MAX_MESSAGES) as ChatMessage[],
      memories: (data.memories ?? []).map(sanitizeMemory).filter(Boolean).slice(0, MAX_MEMORIES) as MemoryRecord[],
      settings: { historyEnabled: Boolean(data.settings?.historyEnabled) },
    };
  } catch {
    return { messages: [], memories: [], settings: { ...DEFAULT_MEMORY_SETTINGS } };
  }
}

function writeFallback(data: FallbackData): void {
  try { localStorage.setItem(FALLBACK_KEY, JSON.stringify(data)); } catch { /* quota: app stays usable */ }
}

function openDb(): Promise<IDBDatabase> {
  return new Promise((resolve, reject) => {
    if (typeof indexedDB === 'undefined') { reject(new Error('IndexedDB non disponibile')); return; }
    const request = indexedDB.open(DB_NAME, DB_VERSION);
    request.onupgradeneeded = () => {
      const db = request.result;
      if (!db.objectStoreNames.contains('messaggi')) db.createObjectStore('messaggi', { keyPath: 'id' });
      if (!db.objectStoreNames.contains('ricordi')) db.createObjectStore('ricordi', { keyPath: 'id' });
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

function idbDelete(db: IDBDatabase, store: string, keys: (string | number)[]): Promise<void> {
  return new Promise((resolve, reject) => {
    const tx = db.transaction(store, 'readwrite');
    const objectStore = tx.objectStore(store);
    keys.forEach((key) => objectStore.delete(key));
    tx.oncomplete = () => resolve();
    tx.onerror = () => reject(tx.error);
  });
}

export class MemoryStore {
  private db: IDBDatabase | null = null;
  backend: 'indexeddb' | 'localstorage' = 'localstorage';

  async load(): Promise<MemoryState> {
    try {
      this.db = await openDb();
      this.backend = 'indexeddb';
      const [messages, memories, settingsRows] = await Promise.all([
        idbAll<Partial<ChatMessage>>(this.db, 'messaggi'),
        idbAll<Partial<MemoryRecord>>(this.db, 'ricordi'),
        idbAll<{ key: string; value: Partial<MemorySettings> }>(this.db, 'impostazioni'),
      ]);
      const settingsRow = settingsRows.find((row) => row.key === 'memoria');
      return {
        messages: messages.map(sanitizeMessage).filter(Boolean)
          .sort((a, b) => (a as ChatMessage).id - (b as ChatMessage).id)
          .slice(-MAX_MESSAGES) as ChatMessage[],
        memories: memories.map(sanitizeMemory).filter(Boolean)
          .sort((a, b) => (a as MemoryRecord).createdAt - (b as MemoryRecord).createdAt)
          .slice(0, MAX_MEMORIES) as MemoryRecord[],
        settings: { historyEnabled: Boolean(settingsRow?.value?.historyEnabled) },
        backend: this.backend,
      };
    } catch {
      this.db = null;
      this.backend = 'localstorage';
      return { ...readFallback(), backend: this.backend };
    }
  }

  async saveMessages(messages: ChatMessage[]): Promise<ChatMessage[]> {
    const clean = messages.map(sanitizeMessage).filter(Boolean).slice(-MAX_MESSAGES) as ChatMessage[];
    if (this.db) await idbWrite(this.db, 'messaggi', clean, true);
    else writeFallback({ ...readFallback(), messages: clean });
    return clean;
  }

  async saveMemories(memories: MemoryRecord[]): Promise<MemoryRecord[]> {
    const clean = memories.map(sanitizeMemory).filter(Boolean).slice(0, MAX_MEMORIES) as MemoryRecord[];
    if (this.db) await idbWrite(this.db, 'ricordi', clean, true);
    else writeFallback({ ...readFallback(), memories: clean });
    return clean;
  }

  async saveSettings(settings: MemorySettings): Promise<MemorySettings> {
    const clean = { historyEnabled: Boolean(settings.historyEnabled) };
    if (this.db) await idbWrite(this.db, 'impostazioni', [{ key: 'memoria', value: clean }]);
    else writeFallback({ ...readFallback(), settings: clean });
    return clean;
  }

  async clearHistory(): Promise<void> {
    if (this.db) await idbWrite(this.db, 'messaggi', [], true);
    else writeFallback({ ...readFallback(), messages: [] });
  }

  async clearAll(): Promise<void> {
    if (this.db) {
      await idbWrite(this.db, 'messaggi', [], true);
      await idbWrite(this.db, 'ricordi', [], true);
    } else {
      const current = readFallback();
      writeFallback({ messages: [], memories: [], settings: current.settings });
    }
  }

  async deleteMemory(id: string): Promise<void> {
    if (this.db) await idbDelete(this.db, 'ricordi', [id]);
  }

  makeRecord(kind: MemoryKind, text: string): MemoryRecord {
    const now = Date.now();
    return { id: newId(), kind, text, createdAt: now, updatedAt: now };
  }
}
