import { normalizeMemoryText, type MemoryRecord } from './memory.ts';
import {
  describeDay, formatDuration, itemLabel, parseItalianNumber,
  type OrganizerItem,
} from './organizer.ts';
import type { AssistantResult } from './types.ts';

function result(reply: string): AssistantResult {
  return {
    reply,
    actions: [{ type: 'emotion', value: 'comprensione' }],
    expression: 'felice',
    needsPersonalisation: true,
  };
}

function formatNumber(value: number): string {
  if (!Number.isFinite(value)) return 'un numero troppo grande';
  const rounded = Math.abs(value - Math.round(value)) < 1e-9
    ? Math.round(value)
    : Math.round(value * 10000) / 10000;
  return new Intl.NumberFormat('it-IT', { maximumFractionDigits: 4 }).format(rounded);
}

/* Safe arithmetic: recursive descent over numbers and + - * / ^ ( ) only.
   User text is never evaluated as code. */
class ArithmeticParser {
  private pos = 0;
  private readonly input: string;
  constructor(input: string) { this.input = input; }

  parse(): number | null {
    const value = this.expression();
    this.skip();
    if (value === null || this.pos !== this.input.length || !Number.isFinite(value)) return null;
    return value;
  }

  private skip() { while (this.input[this.pos] === ' ') this.pos++; }

  private expression(): number | null {
    let value = this.term();
    if (value === null) return null;
    for (;;) {
      this.skip();
      const op = this.input[this.pos];
      if (op !== '+' && op !== '-') return value;
      this.pos++;
      const next = this.term();
      if (next === null) return null;
      value = op === '+' ? value + next : value - next;
    }
  }

  private term(): number | null {
    let value = this.factor();
    if (value === null) return null;
    for (;;) {
      this.skip();
      const op = this.input[this.pos];
      if (op !== '*' && op !== '/') return value;
      this.pos++;
      const next = this.factor();
      if (next === null || (op === '/' && next === 0)) return null;
      value = op === '*' ? value * next : value / next;
    }
  }

  private factor(): number | null {
    let value = this.unary();
    if (value === null) return null;
    this.skip();
    if (this.input[this.pos] === '^') {
      this.pos++;
      const exponent = this.factor();
      if (exponent === null || Math.abs(exponent) > 12) return null;
      value = value ** exponent;
    }
    return value;
  }

  private unary(): number | null {
    this.skip();
    if (this.input[this.pos] === '-') { this.pos++; const v = this.unary(); return v === null ? null : -v; }
    if (this.input[this.pos] === '+') { this.pos++; return this.unary(); }
    return this.atom();
  }

  private atom(): number | null {
    this.skip();
    if (this.input[this.pos] === '(') {
      this.pos++;
      const value = this.expression();
      this.skip();
      if (value === null || this.input[this.pos] !== ')') return null;
      this.pos++;
      return value;
    }
    const match = this.input.slice(this.pos).match(/^\d+(?:[.,]\d+)?/);
    if (!match) return null;
    this.pos += match[0].length;
    let value = Number(match[0].replace(',', '.'));
    this.skip();
    if (this.input[this.pos] === '%') { this.pos++; value /= 100; }
    return value;
  }
}

export function calculate(raw: string): string | null {
  const original = raw.trim().replace(/[?]+$/, '');
  const t = normalizeMemoryText(original);

  const percent = original.toLowerCase().match(/^(?:quanto fa|calcola)?\s*(\d+(?:[.,]\d+)?)\s*(?:per cento|percento|%)\s+di\s+(\d+(?:[.,]\d+)?)$/);
  if (percent) {
    const value = Number(percent[1].replace(',', '.')) / 100
      * Number(percent[2].replace(',', '.'));
    return `Il ${percent[1]}% di ${percent[2]} è ${formatNumber(value)}.`;
  }
  const root = t.match(/radice quadrata di\s+(\d+(?:[.,]\d+)?)/);
  if (root) {
    const value = Number(root[1].replace(',', '.'));
    return `La radice quadrata di ${root[1]} è ${formatNumber(Math.sqrt(value))}.`;
  }

  let expression = original
    .replace(/^(?:quanto fa|calcola|calcolami|risolvi)\s+/i, '')
    .replace(/\bpiù\b/gi, '+')
    .replace(/\bmeno\b/gi, '-')
    .replace(/\bper\b/gi, '*')
    .replace(/\bdiviso(?:\s+per)?\b/gi, '/')
    .replace(/\belevato(?:\s+alla|\s+a)?\b/gi, '^')
    .replace(/[x×]/gi, '*')
    .replace(/÷/g, '/')
    .trim();
  if (!/^[\d\s.,+\-*/^()%]+$/.test(expression) || !/\d/.test(expression)) return null;
  if (!/[+\-*/^%]/.test(expression.replace(/^-/, ''))) return null;
  expression = expression.replace(/\s+/g, ' ');
  const value = new ArithmeticParser(expression).parse();
  if (value === null) return 'Non riesco a calcolare questa espressione in modo sicuro. Prova per esempio “quanto fa (12 + 3) × 4?”';
  return `${expression.replace(/\*/g, '×').replace(/\//g, '÷')} = ${formatNumber(value)}.`;
}

interface UnitDef { names: string[]; toBase: number; label: string }
const UNIT_GROUPS: UnitDef[][] = [
  [
    { names: ['mm', 'millimetri', 'millimetro'], toBase: 0.001, label: 'millimetri' },
    { names: ['cm', 'centimetri', 'centimetro'], toBase: 0.01, label: 'centimetri' },
    { names: ['pollici', 'pollice'], toBase: 0.0254, label: 'pollici' },
    { names: ['piedi', 'piede'], toBase: 0.3048, label: 'piedi' },
    { names: ['metri', 'metro', 'm'], toBase: 1, label: 'metri' },
    { names: ['km', 'chilometri', 'chilometro'], toBase: 1000, label: 'chilometri' },
    { names: ['miglia', 'miglio'], toBase: 1609.344, label: 'miglia' },
  ],
  [
    { names: ['grammi', 'grammo', 'g'], toBase: 0.001, label: 'grammi' },
    { names: ['once', 'oncia'], toBase: 0.0283495, label: 'once' },
    { names: ['libbre', 'libbra'], toBase: 0.453592, label: 'libbre' },
    { names: ['kg', 'chilogrammi', 'chilogrammo', 'chili', 'chilo'], toBase: 1, label: 'chilogrammi' },
    { names: ['tonnellate', 'tonnellata'], toBase: 1000, label: 'tonnellate' },
  ],
  [
    { names: ['ml', 'millilitri', 'millilitro'], toBase: 0.001, label: 'millilitri' },
    { names: ['litri', 'litro', 'l'], toBase: 1, label: 'litri' },
    { names: ['galloni', 'gallone'], toBase: 3.78541, label: 'galloni' },
  ],
  [
    { names: ['secondi', 'secondo'], toBase: 1, label: 'secondi' },
    { names: ['minuti', 'minuto'], toBase: 60, label: 'minuti' },
    { names: ['ore', 'ora'], toBase: 3600, label: 'ore' },
    { names: ['giorni', 'giorno'], toBase: 86400, label: 'giorni' },
    { names: ['settimane', 'settimana'], toBase: 604800, label: 'settimane' },
  ],
];

function findUnit(name: string): { group: UnitDef[]; unit: UnitDef } | null {
  for (const group of UNIT_GROUPS) {
    const unit = group.find((u) => u.names.includes(name));
    if (unit) return { group, unit };
  }
  return null;
}

export function convertUnits(raw: string): string | null {
  const t = normalizeMemoryText(raw);
  const temp = t.match(/(-?\d+(?:[.,]\d+)?)\s*(?:gradi\s*)?(celsius|centigradi|fahrenheit)\b.*\b(?:in|a)\s*(celsius|centigradi|fahrenheit)\b/);
  if (temp) {
    const value = Number(temp[1].replace(',', '.'));
    const fromF = temp[2] === 'fahrenheit';
    const toF = temp[3] === 'fahrenheit';
    const converted = fromF === toF ? value : fromF ? (value - 32) * 5 / 9 : value * 9 / 5 + 32;
    return `${formatNumber(value)} °${fromF ? 'F' : 'C'} corrispondono a ${formatNumber(converted)} °${toF ? 'F' : 'C'}.`;
  }
  const match = t.match(/(?:quanto (?:fa|sono)|converti|trasforma)?\s*(-?\d+(?:[.,]\d+)?)\s*([a-z]+)\s+(?:in|a|sono)\s+([a-z]+)/);
  if (!match) return null;
  const from = findUnit(match[2]);
  const to = findUnit(match[3]);
  if (!from || !to || from.group !== to.group) return null;
  const value = Number(match[1].replace(',', '.'));
  const converted = value * from.unit.toBase / to.unit.toBase;
  if (from.unit.label === 'secondi' && to.unit.label === 'minuti') {
    return `${formatNumber(value)} secondi sono ${formatNumber(converted)} minuti (${formatDuration(value)}).`;
  }
  return `${formatNumber(value)} ${from.unit.label} sono circa ${formatNumber(converted)} ${to.unit.label}.`;
}

const MONTHS: Record<string, number> = {
  gennaio: 0, febbraio: 1, marzo: 2, aprile: 3, maggio: 4, giugno: 5,
  luglio: 6, agosto: 7, settembre: 8, ottobre: 9, novembre: 10, dicembre: 11,
};

function parseCalendarDate(text: string, fallbackYear: number): Date | null {
  const named = text.match(new RegExp(
    String.raw`(\d{1,2})\s+(${Object.keys(MONTHS).join('|')})(?:\s+(\d{4}))?`,
  ));
  if (named) {
    const date = new Date(Number(named[3] ?? fallbackYear), MONTHS[named[2]], Number(named[1]));
    return date.getDate() === Number(named[1]) ? date : null;
  }
  const slash = text.match(/(\d{1,2})[/-](\d{1,2})(?:[/-](\d{2,4}))?/)
    || text.match(/(\d{1,2})\s+(\d{1,2})\s+(\d{4})/);
  if (slash) {
    let year = slash[3] ? Number(slash[3]) : fallbackYear;
    if (year < 100) year += 2000;
    const date = new Date(year, Number(slash[2]) - 1, Number(slash[1]));
    return date.getDate() === Number(slash[1]) ? date : null;
  }
  return null;
}

export function daysBetween(raw: string, now = new Date()): string | null {
  const t = normalizeMemoryText(raw);
  if (!/\b(quanti giorni|giorni mancano|giorni ci sono|differenza)\b/.test(t)) return null;
  const parts = t.split(/\b(?:e|al|a|fino al|fino a)\b/).map((p) => p.trim()).filter(Boolean);
  const dates = parts.map((p) => parseCalendarDate(p, now.getFullYear())).filter(Boolean) as Date[];
  if (dates.length === 1 && /\bmancano\b/.test(t)) {
    const start = new Date(now.getFullYear(), now.getMonth(), now.getDate());
    let target = dates[0];
    if (target < start && !/\d{4}/.test(t)) {
      target = new Date(target);
      target.setFullYear(target.getFullYear() + 1);
    }
    const days = Math.round((target.getTime() - start.getTime()) / 86400_000);
    return days === 0 ? 'È oggi.' : `Mancano ${days} giorn${days === 1 ? 'o' : 'i'}.`;
  }
  if (dates.length < 2) return null;
  const days = Math.abs(Math.round((dates[1].getTime() - dates[0].getTime()) / 86400_000));
  return `Tra le due date ci sono ${days} giorn${days === 1 ? 'o' : 'i'} di differenza.`;
}

const EXPLANATIONS: [string[], string][] = [
  [['fotosintesi'], 'La fotosintesi è il modo in cui molte piante usano luce, acqua e anidride carbonica per produrre zuccheri e rilasciare ossigeno.'],
  [['gravita'], 'La gravità è l’attrazione tra masse: la Terra attira gli oggetti verso il suo centro, ed è per questo che le cose cadono verso il basso.'],
  [['cielo azzurro', 'cielo e azzurro', 'perche il cielo'], 'Il cielo sembra azzurro perché l’aria diffonde soprattutto la luce blu del Sole in tutte le direzioni.'],
  [['acqua bolle', 'ebollizione'], 'L’acqua bolle quando le sue molecole hanno abbastanza energia da formare bolle di vapore in tutto il liquido; a livello del mare accade circa a 100 °C.'],
  [['fasi della luna', 'luna cambia'], 'Le fasi della Luna dipendono da quanta parte illuminata dal Sole vediamo dalla Terra mentre la Luna gira intorno a noi.'],
  [['arcobaleno'], 'L’arcobaleno nasce quando la luce del Sole entra nelle gocce di pioggia, si riflette e si separa nei suoi colori.'],
  [['stagioni'], 'Le stagioni dipendono dall’inclinazione dell’asse terrestre: durante l’anno cambia come i raggi del Sole colpiscono i due emisferi.'],
  [['vulcano'], 'Un vulcano si forma quando magma, gas e rocce fuse salgono da sotto la crosta terrestre ed escono in superficie come lava e cenere.'],
  [['internet'], 'Internet è una rete mondiale di computer collegati: i dati viaggiano in piccoli pacchetti tra dispositivi e server usando regole comuni.'],
  [['intelligenza artificiale', 'ai generativa'], 'Un’intelligenza artificiale è un programma che elabora dati e modelli statistici. Io qui non uso un modello generale online: seguo regole locali semplici e te lo dico onestamente.'],
  [['offline'], 'Offline significa senza connessione a Internet. Dopo il primo caricamento, questa app può riaprirsi dalla copia salvata sul dispositivo; il riconoscimento vocale del browser può però richiedere rete.'],
  [['privacy'], 'Privacy significa controllare quali dati vengono raccolti e dove restano. Qui memoria e organizzatore restano sul dispositivo, salvo il riconoscimento vocale del browser che può usare un servizio online.'],
  [['riciclo', 'riciclare'], 'Riciclare significa separare materiali come carta, vetro, plastica e metalli così possono diventare nuovi oggetti, riducendo rifiuti e consumo di materie prime.'],
  [['piove', 'pioggia'], 'Piove quando le gocce nelle nuvole diventano abbastanza grandi e pesanti da cadere. Per sapere se pioverà davvero serve una previsione meteo, che offline non ho.'],
  [['terremoto'], 'Un terremoto è una vibrazione improvvisa del suolo, spesso causata dal movimento di rocce lungo una faglia sotto la superficie.'],
];

export interface KnowledgeContext {
  items: OrganizerItem[];
  memories: MemoryRecord[];
  now?: Date;
}

export function suggestionReply(context: KnowledgeContext): string {
  const now = context.now ?? new Date();
  const overdue = context.items.filter((i) => !i.done && i.kind === 'promemoria'
    && i.dueAt && i.dueAt < now.getTime());
  if (overdue.length) {
    return `Ti suggerisco di partire da ciò che è in ritardo: ${overdue.slice(0, 3).map((i) => itemLabel(i, now)).join('; ')}. Puoi segnarli come fatti in Organizza.`;
  }
  const today = describeDay(context.items, 0, now);
  if (!/non hai promemoria/.test(today)) {
    return `${today}\nSe vuoi, parti dal primo elemento e poi dimmi “fatto …”.`;
  }
  const preference = context.memories.find((m) => m.kind === 'preferenza');
  if (preference) {
    return `Oggi l’organizzatore è libero. Ricordo che ${preference.text}: potresti dedicargli un piccolo momento, oppure aggiungiamo un promemoria.`;
  }
  return 'Oggi l’organizzatore è libero. Posso aiutarti ad aggiungere un promemoria, una nota o la lista della spesa; oppure chiedimi un calcolo, una conversione o una spiegazione semplice.';
}

export function knowledgeReply(raw: string, context: KnowledgeContext): AssistantResult | null {
  const t = ` ${normalizeMemoryText(raw)} `;
  if (/\b(cosa mi consigli|cosa suggerisci|suggeriscimi|consigliami|da dove comincio|cosa faccio ora|che faccio)\b/.test(t)) {
    return result(suggestionReply(context));
  }
  const days = daysBetween(raw, context.now);
  if (days) return result(days);
  const conversion = convertUnits(raw);
  if (conversion) return result(conversion);
  const calculation = calculate(raw);
  if (calculation) return result(calculation);
  if (/\b(perche|cos e|cosa e|che cos e|spiegami|come funziona)\b/.test(t)) {
    for (const [keys, text] of EXPLANATIONS) {
      if (keys.some((key) => t.includes(` ${key} `) || t.includes(key))) return result(text);
    }
    return {
      reply: 'Su questo non ho una spiegazione locale affidabile e non voglio inventarla. So spiegare in modo semplice, per esempio, fotosintesi, gravità, arcobaleno, stagioni, Internet, offline e privacy.',
      actions: [{ type: 'emotion', value: 'curiosita' }],
      expression: 'ascolta',
      needsPersonalisation: true,
    };
  }
  return null;
}

export { formatNumber, parseItalianNumber };
