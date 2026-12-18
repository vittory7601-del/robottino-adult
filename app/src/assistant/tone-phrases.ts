import type { Tone, ToneResponseKind, ToneSelection } from './tone.ts';

/**
 * Short Italian wording variants for circumstantial tone.
 *
 * Pure and deterministic. Applying a phrase only prepends a short opener
 * when it is clearly appropriate; it never rewrites names, numbers, quoted
 * user data, lists or long answers. This is wording variation, not a real
 * emotion and not mood detection.
 */

export type TonePhraseKind = ToneResponseKind;

export const TONE_PHRASES: Readonly<Record<Tone, Readonly<Partial<Record<TonePhraseKind, readonly string[]>>>>> =
  Object.freeze({
    neutro: Object.freeze({
      information: Object.freeze(['Ecco le informazioni.', 'Ti dico subito.', 'Va bene.']),
      command: Object.freeze(['Va bene.', 'Fatto.', 'Ecco fatto.']),
      conversation: Object.freeze(['Certo.', 'Va bene.', 'Ti ascolto.']),
    }),
    allegro: Object.freeze({
      greeting: Object.freeze(['Che bello vederti!', 'Ciao, che piacere!', 'Eccomi, con un sorriso!']),
      conversation: Object.freeze(['Che bello!', 'Volentieri!', 'Mi piace questa idea!']),
      completed: Object.freeze(['Ottimo!', 'Benissimo!', 'Evviva, fatto!']),
    }),
    calmo: Object.freeze({
      greeting: Object.freeze(['Ciao, con calma.', 'Eccomi, tranquillo con te.', 'Buonasera, senza fretta.']),
      conversation: Object.freeze(['Con calma.', 'Va bene, senza fretta.', 'Sono qui con te.']),
      wellbeing: Object.freeze(['Con calma.', 'Respiriamo piano.', 'Un passo alla volta.']),
    }),
    incoraggiante: Object.freeze({
      error: Object.freeze([
        'Nessun problema.',
        'Proviamo insieme.',
        'Va bene così, riproviamo.',
      ]),
      conversation: Object.freeze(['Possiamo riprovare.', 'Nessun problema.', 'Andiamo con calma.']),
    }),
    serio: Object.freeze({
      'irreversible-confirmation': Object.freeze([
        'Importante:',
        'Attenzione:',
        'Prima di continuare:',
      ]),
      'due-alert': Object.freeze(['Importante:', 'È il momento:', 'Promemoria:']),
      information: Object.freeze(['Importante:', 'Attenzione:', 'Da ricordare:']),
    }),
  });

export interface ApplyToneOptions {
  enabled?: boolean;
  seed?: number | string;
  /** Set false for user data, quotations, lists and long AI answers. */
  transformText?: boolean;
}

const normalizeOpening = (text: string) => text
  .toLowerCase()
  .normalize('NFD')
  .replace(/[\u0300-\u036f]/g, '')
  .replace(/[^a-z0-9 ]+/g, ' ')
  .replace(/\s+/g, ' ')
  .trim();

function seedIndex(seed: number | string | undefined, length: number): number {
  if (length <= 1) return 0;
  let hash = 0;
  const value = String(seed ?? 0);
  for (let i = 0; i < value.length; i += 1) {
    hash = ((hash << 5) - hash + value.charCodeAt(i)) | 0;
  }
  return Math.abs(hash) % length;
}

export function tonePhrase(
  tone: Tone,
  kind: TonePhraseKind,
  seed: number | string = 0,
): string {
  const variants = TONE_PHRASES[tone]?.[kind]
    ?? TONE_PHRASES[tone]?.conversation
    ?? TONE_PHRASES.neutro.information
    ?? [];
  return variants[seedIndex(seed, variants.length)] ?? '';
}

function alreadyHasOpener(text: string, tone: Tone, kind: TonePhraseKind): boolean {
  const opening = normalizeOpening(text.slice(0, 90));
  const variants = [
    ...(TONE_PHRASES[tone]?.[kind] ?? []),
    ...(TONE_PHRASES[tone]?.conversation ?? []),
  ];
  if (variants.some((variant) => opening.startsWith(normalizeOpening(variant)))) return true;

  // Existing app replies often already carry the right wording. Do not stack
  // another opener on top of them.
  const knownOpenings = [
    'ciao', 'buongiorno', 'buonasera', 'buon pomeriggio', 'salve', 'ehi',
    'fatto', 'bravo', 'ottimo', 'benissimo', 'evviva', 'esatto', 'giusto',
    'confermi', 'vuoi che', 'timer finito', 'promemoria', 'importante',
    'attenzione', 'nessun problema', 'proviamo insieme', 'va bene cosi',
    'con calma', 'respiriamo piano', 'un passo alla volta',
  ];
  return knownOpenings.some((known) => opening === known || opening.startsWith(`${known} `));
}

function shouldTransform(text: string, tone: Tone, kind: TonePhraseKind): boolean {
  const clean = text.trim();
  if (!clean || tone === 'neutro') return false;
  // Never decorate lists, notes, quotations or long answers. The speech
  // parameters can still carry the selected tone in those cases.
  if (clean.length > 220 || clean.includes('\n') || /(^|\s)[•\-*]\s/.test(clean)) return false;
  if (kind === 'information' || kind === 'command' || kind === 'unknown') return false;
  if (kind === 'wellbeing' && clean.length < 45) return false; // breathing labels
  if (alreadyHasOpener(clean, tone, kind)) return false;
  return true;
}

/**
 * Apply the selected tone to a short app-authored reply.
 * Disabled adaptation and neutral tone return the original text unchanged.
 */
export function applyToneToText(
  text: string,
  selection: ToneSelection,
  kind: TonePhraseKind,
  options: ApplyToneOptions = {},
): string {
  if (options.enabled === false || options.transformText === false) return text;
  if (!selection || typeof selection !== 'object') return text;
  const tone = selection.tone;
  if (!shouldTransform(text, tone, kind)) return text;
  const phrase = tonePhrase(tone, kind, options.seed ?? 0);
  if (!phrase) return text;
  const clean = text.trim();
  return phrase.endsWith(':') ? `${phrase} ${clean}` : `${phrase} ${clean}`;
}
