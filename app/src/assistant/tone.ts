/**
 * Circumstantial voice/text tone.
 *
 * Pure module: no React, DOM, storage, network or logging. The tone is
 * selected only from objective circumstances supplied by the app (hour,
 * response kind and action outcome). It never inspects the user's mood,
 * camera or microphone, and it is not a real emotion: it only chooses
 * wording plus speech-synthesis parameters.
 */

export type Tone = 'neutro' | 'allegro' | 'calmo' | 'incoraggiante' | 'serio';

export type ToneResponseKind =
  | 'irreversible-confirmation'
  | 'due-alert'
  | 'error'
  | 'wellbeing'
  | 'completed'
  | 'greeting'
  | 'conversation'
  | 'information'
  | 'command'
  | 'unknown';

/** Backwards-friendly alias used in the project brief. */
export type ToneKind = ToneResponseKind;

export type ToneOutcome =
  | 'confirmation-required'
  | 'due'
  | 'failure'
  | 'completed'
  | 'success'
  | 'normal'
  | 'unknown';

export interface ToneParameters {
  rate: number;
  pitch: number;
  volume: number;
}

export interface ToneInput {
  /** Defaults to true; only an explicit false disables adaptation. */
  enabled?: boolean;
  /** Local hour, 0–23. Fractional values are accepted for boundary tests. */
  hour?: number;
  kind?: ToneResponseKind | string;
  outcome?: ToneOutcome | string;
}

export interface ToneSelection {
  tone: Tone;
  params: ToneParameters;
}

export const TONE_PARAMETERS: Readonly<Record<Tone, Readonly<ToneParameters>>> = Object.freeze({
  neutro: Object.freeze({ rate: 1, pitch: 1, volume: 1 }),
  allegro: Object.freeze({ rate: 1.1, pitch: 1.1, volume: 1 }),
  calmo: Object.freeze({ rate: 0.9, pitch: 0.95, volume: 0.9 }),
  incoraggiante: Object.freeze({ rate: 1, pitch: 1.05, volume: 1 }),
  serio: Object.freeze({ rate: 0.95, pitch: 0.9, volume: 1 }),
});

const RESPONSE_KINDS = new Set<string>([
  'irreversible-confirmation',
  'due-alert',
  'error',
  'wellbeing',
  'completed',
  'greeting',
  'conversation',
  'information',
  'command',
  'unknown',
]);

const OUTCOMES = new Set<string>([
  'confirmation-required',
  'due',
  'failure',
  'completed',
  'success',
  'normal',
  'unknown',
]);

function selection(tone: Tone): ToneSelection {
  // Return a copy so callers can never mutate the shared table.
  return { tone, params: { ...TONE_PARAMETERS[tone] } };
}

function validHour(hour: unknown): hour is number {
  return typeof hour === 'number'
    && Number.isFinite(hour)
    && hour >= 0
    && hour < 24;
}

/**
 * Deterministic priority:
 * 1. irreversible confirmation -> serio
 * 2. due reminder/timer -> serio
 * 3. error/failure -> incoraggiante
 * 4. wellbeing/pause -> calmo
 * 5. completed activity -> allegro
 * 6. greeting/conversation -> allegro 06:00–17:59, calmo 18:00–05:59
 * 7. everything else, including invalid input -> neutro
 */
export function selectTone(input: ToneInput = {}): ToneSelection {
  if (!input || typeof input !== 'object' || input.enabled === false) {
    return selection('neutro');
  }

  const kind = typeof input.kind === 'string' && RESPONSE_KINDS.has(input.kind)
    ? input.kind as ToneResponseKind
    : 'unknown';
  const outcome = typeof input.outcome === 'string' && OUTCOMES.has(input.outcome)
    ? input.outcome as ToneOutcome
    : 'unknown';

  if (kind === 'irreversible-confirmation' || outcome === 'confirmation-required') {
    return selection('serio');
  }
  if (kind === 'due-alert' || outcome === 'due') {
    return selection('serio');
  }
  if (kind === 'error' || outcome === 'failure') {
    return selection('incoraggiante');
  }
  if (kind === 'wellbeing') {
    return selection('calmo');
  }
  if (kind === 'completed' || outcome === 'completed' || outcome === 'success') {
    return selection('allegro');
  }
  if (kind === 'greeting' || kind === 'conversation') {
    if (!validHour(input.hour)) return selection('neutro');
    return selection(input.hour >= 6 && input.hour < 18 ? 'allegro' : 'calmo');
  }
  return selection('neutro');
}

export function neutralToneSelection(): ToneSelection {
  return selection('neutro');
}
