import type { ToneSelection } from './tone.ts';

export interface VoiceSettings {
  enabled: boolean;
  rate: number;
  pitch: number;
  voiceURI: string;
  /** Remembered preference only: the microphone still needs Betty's tap
   *  after every page opening/reload before continuous listening starts. */
  continuousListening: boolean;
  /** Adapt wording/parameters to objective circumstances; default true.
   *  The calculated tone itself is never saved. */
  adaptiveTone: boolean;
}

export const VOICE_SETTINGS_KEY = 'robottino-adult-voce-v1';
export const DEFAULT_VOICE_SETTINGS: VoiceSettings = {
  enabled: false,
  rate: 1,
  pitch: 1,
  voiceURI: '',
  continuousListening: false,
  adaptiveTone: true,
};

const clamp = (value: unknown, min: number, max: number, fallback: number) => {
  const number = typeof value === 'number' ? value : Number(value);
  return Number.isFinite(number) ? Math.min(max, Math.max(min, number)) : fallback;
};

export function normalizeVoiceSettings(value: unknown): VoiceSettings {
  const raw = value && typeof value === 'object' ? value as Partial<VoiceSettings> : {};
  return {
    enabled: raw.enabled === true,
    rate: clamp(raw.rate, 0.7, 1.3, 1),
    pitch: clamp(raw.pitch, 0.8, 1.2, 1),
    voiceURI: typeof raw.voiceURI === 'string' ? raw.voiceURI.slice(0, 300) : '',
    continuousListening: raw.continuousListening === true,
    // Old saves have no field: adaptation defaults on. Only explicit false off.
    adaptiveTone: raw.adaptiveTone !== false,
  };
}

export function loadVoiceSettings(storage: Pick<Storage, 'getItem'> | undefined =
  typeof window !== 'undefined' ? window.localStorage : undefined): VoiceSettings {
  try {
    const saved = storage?.getItem(VOICE_SETTINGS_KEY);
    return normalizeVoiceSettings(saved ? JSON.parse(saved) : undefined);
  } catch {
    return { ...DEFAULT_VOICE_SETTINGS };
  }
}

export function saveVoiceSettings(
  settings: VoiceSettings,
  storage: Pick<Storage, 'setItem'> | undefined =
    typeof window !== 'undefined' ? window.localStorage : undefined,
): VoiceSettings {
  const clean = normalizeVoiceSettings(settings);
  try {
    storage?.setItem(VOICE_SETTINGS_KEY, JSON.stringify(clean));
  } catch {
    // The setting still applies for this session if storage is unavailable.
  }
  return clean;
}

export interface VoiceLike {
  name: string;
  lang: string;
  voiceURI: string;
  default?: boolean;
  localService?: boolean;
}

export function italianVoices<T extends VoiceLike>(voices: readonly T[]): T[] {
  return voices.filter((voice) => voice.lang.toLowerCase().replace('_', '-').startsWith('it'));
}

export function chooseItalianVoice<T extends VoiceLike>(
  voices: readonly T[],
  preferredURI = '',
): T | undefined {
  const italian = italianVoices(voices);
  return italian.find((voice) => voice.voiceURI === preferredURI)
    ?? italian.find((voice) => voice.lang.toLowerCase().replace('_', '-') === 'it-it' && voice.default)
    ?? italian.find((voice) => voice.lang.toLowerCase().replace('_', '-') === 'it-it')
    ?? italian[0];
}

export interface UtteranceLike {
  text: string;
  lang: string;
  voice: VoiceLike | null;
  rate: number;
  pitch: number;
  volume?: number;
  onstart: (() => void) | null;
  onend: (() => void) | null;
  onerror: ((event?: { error?: string }) => void) | null;
}

export interface SynthesisLike {
  speaking?: boolean;
  pending?: boolean;
  getVoices: () => VoiceLike[];
  speak: (utterance: UtteranceLike) => void;
  cancel: () => void;
  addEventListener?: (type: 'voiceschanged', listener: () => void) => void;
  removeEventListener?: (type: 'voiceschanged', listener: () => void) => void;
}

export interface SpeechCallbacks {
  onStart?: () => void;
  onEnd?: (reason: 'ended' | 'stopped' | 'error' | 'timeout') => void;
  onError?: (message: string) => void;
  onVoices?: (voices: VoiceLike[]) => void;
}

export interface SpeechEnvironment {
  synthesis?: SynthesisLike;
  createUtterance?: (text: string) => UtteranceLike;
  setTimer?: (callback: () => void, ms: number) => number;
  clearTimer?: (id: number) => void;
}

function browserSpeechEnvironment(): SpeechEnvironment {
  if (typeof window === 'undefined') return {};
  return {
    synthesis: 'speechSynthesis' in window
      ? window.speechSynthesis as unknown as SynthesisLike
      : undefined,
    createUtterance: 'SpeechSynthesisUtterance' in window
      ? (text) => new window.SpeechSynthesisUtterance(text) as unknown as UtteranceLike
      : undefined,
  };
}

export interface EffectiveSpeechParameters {
  rate: number;
  pitch: number;
  volume: number;
}

/**
 * Combine Betty's saved rate/pitch with the circumstantial multiplier.
 * Predictable and clamped to the existing UI ranges; volume is tone-only.
 */
export function effectiveSpeechParameters(
  settings: Pick<VoiceSettings, 'rate' | 'pitch'>,
  toneSelection?: ToneSelection | null,
): EffectiveSpeechParameters {
  const tone = toneSelection?.params;
  return {
    rate: clamp(clamp(settings?.rate, 0.7, 1.3, 1) * clamp(tone?.rate, 0.5, 1.5, 1), 0.7, 1.3, 1),
    pitch: clamp(clamp(settings?.pitch, 0.8, 1.2, 1) * clamp(tone?.pitch, 0.5, 1.5, 1), 0.8, 1.2, 1),
    volume: clamp(tone?.volume, 0, 1, 1),
  };
}

function trySetUtteranceValue<K extends 'lang' | 'voice' | 'rate' | 'pitch' | 'volume'>(
  utterance: UtteranceLike,
  key: K,
  value: UtteranceLike[K],
): void {
  try {
    // Some browser/voice implementations expose read-only or unsupported
    // properties. Wording must still be spoken without an error.
    if (key === 'volume' && !(key in utterance)) return;
    utterance[key] = value;
  } catch {
    // Fallback: keep the browser default for this parameter.
  }
}

/**
 * One utterance at a time. A new phrase replaces the old one instead of
 * queueing behind it, so chat commands never overlap or lag behind.
 */
export class SpeechController {
  private generation = 0;
  private active = false;
  private started = false;
  private fallbackTimer: number | undefined;
  private safetyTimer: number | undefined;
  private readonly synthesis?: SynthesisLike;
  private readonly createUtterance?: (text: string) => UtteranceLike;
  private readonly setTimer: (callback: () => void, ms: number) => number;
  private readonly clearTimer: (id: number) => void;

  constructor(
    private readonly callbacks: SpeechCallbacks = {},
    environment: SpeechEnvironment = browserSpeechEnvironment(),
  ) {
    this.synthesis = environment.synthesis;
    this.createUtterance = environment.createUtterance;
    this.setTimer = environment.setTimer ?? ((callback, ms) => window.setTimeout(callback, ms));
    this.clearTimer = environment.clearTimer ?? ((id) => window.clearTimeout(id));
    this.synthesis?.addEventListener?.('voiceschanged', this.handleVoicesChanged);
  }

  get supported(): boolean {
    return Boolean(this.synthesis && this.createUtterance);
  }

  get speaking(): boolean {
    return this.active;
  }

  voices(): VoiceLike[] {
    try {
      return this.synthesis?.getVoices() ?? [];
    } catch {
      return [];
    }
  }

  speak(text: string, settings: VoiceSettings, toneSelection?: ToneSelection | null): boolean {
    const clean = text.replace(/\s+/g, ' ').trim().slice(0, 500);
    if (!clean) return false;
    if (!this.supported || !this.synthesis || !this.createUtterance) {
      this.callbacks.onError?.('La sintesi vocale non è supportata da questo browser. Puoi leggere la risposta in chat.');
      return false;
    }

    this.stop(false);
    const generation = ++this.generation;
    const utterance = this.createUtterance(clean);
    const voice = chooseItalianVoice(this.voices(), settings.voiceURI);
    const parameters = effectiveSpeechParameters(settings, toneSelection);
    trySetUtteranceValue(utterance, 'lang', 'it-IT');
    trySetUtteranceValue(utterance, 'voice', voice ?? null);
    trySetUtteranceValue(utterance, 'rate', parameters.rate);
    trySetUtteranceValue(utterance, 'pitch', parameters.pitch);
    trySetUtteranceValue(utterance, 'volume', parameters.volume);
    this.active = true;
    this.started = false;

    const begin = () => {
      if (generation !== this.generation || !this.active || this.started) return;
      this.started = true;
      this.callbacks.onStart?.();
    };
    const finish = (reason: 'ended' | 'error' | 'timeout', error?: string) => {
      if (generation !== this.generation || !this.active) return;
      this.clearTimers();
      this.active = false;
      this.started = false;
      if (reason === 'error' && error !== 'canceled' && error !== 'interrupted') {
        this.callbacks.onError?.('La voce si è interrotta. La risposta resta scritta in chat.');
      }
      this.callbacks.onEnd?.(reason);
    };

    utterance.onstart = begin;
    utterance.onend = () => finish('ended');
    utterance.onerror = (event) => finish('error', event?.error);

    try {
      this.synthesis.speak(utterance);
    } catch {
      finish('error');
      return false;
    }

    // Some mobile browsers delay or omit onstart. If synthesis reports an
    // active/pending utterance, synchronise the face without waiting forever.
    this.fallbackTimer = this.setTimer(() => {
      if (this.synthesis?.speaking || this.synthesis?.pending) begin();
    }, 650);
    // Safety release if onend never arrives (known mobile speech quirk).
    const estimatedMs = Math.min(45000, Math.max(5000, (clean.length * 95) / parameters.rate + 3500));
    this.safetyTimer = this.setTimer(() => {
      try { this.synthesis?.cancel(); } catch { /* already stopped */ }
      finish('timeout');
    }, estimatedMs);
    return true;
  }

  stop(notify = true): void {
    if (!this.active) return;
    this.generation += 1;
    this.clearTimers();
    this.active = false;
    this.started = false;
    try { this.synthesis?.cancel(); } catch { /* already stopped */ }
    if (notify) this.callbacks.onEnd?.('stopped');
  }

  dispose(): void {
    this.stop(false);
    this.synthesis?.removeEventListener?.('voiceschanged', this.handleVoicesChanged);
  }

  private handleVoicesChanged = () => {
    this.callbacks.onVoices?.(this.voices());
  };

  private clearTimers(): void {
    if (this.fallbackTimer !== undefined) this.clearTimer(this.fallbackTimer);
    if (this.safetyTimer !== undefined) this.clearTimer(this.safetyTimer);
    this.fallbackTimer = undefined;
    this.safetyTimer = undefined;
  }
}

export interface RecognitionAlternativeLike {
  transcript: string;
  confidence?: number;
}

export interface RecognitionResultLike {
  isFinal: boolean;
  length: number;
  [index: number]: RecognitionAlternativeLike;
}

export interface RecognitionEventLike {
  resultIndex: number;
  results: {
    length: number;
    [index: number]: RecognitionResultLike;
  };
}

export interface RecognitionLike {
  lang: string;
  continuous: boolean;
  interimResults: boolean;
  maxAlternatives: number;
  onstart: (() => void) | null;
  onresult: ((event: RecognitionEventLike) => void) | null;
  onerror: ((event: { error?: string }) => void) | null;
  onend: (() => void) | null;
  start: () => void;
  stop: () => void;
  abort?: () => void;
}

export type RecognitionConstructor = new () => RecognitionLike;

export interface RecognitionEndInfo {
  continuous: boolean;
  cancelled: boolean;
  errorCode: string;
  sessionMs: number;
}

export interface RecognitionCallbacks {
  onStart?: () => void;
  onInterim?: (text: string) => void;
  onFinal?: (text: string, confidence: number) => void;
  onError?: (message: string, code: string) => void;
  onEnd?: (info: RecognitionEndInfo) => void;
}

export function recognitionErrorMessage(code = ''): string {
  switch (code) {
    case 'not-allowed':
    case 'service-not-allowed':
      return 'Permesso microfono negato. Puoi scrivere con la tastiera oppure consentire il microfono nelle impostazioni del browser.';
    case 'audio-capture':
      return 'Microfono non trovato o non disponibile. Puoi scrivere con la tastiera.';
    case 'no-speech':
      return 'Non ho sentito una frase. Tocca il microfono e riprova, oppure scrivi.';
    case 'network':
      return 'Il servizio di riconoscimento non è raggiungibile. Controlla la connessione oppure scrivi con la tastiera.';
    case 'language-not-supported':
      return 'Il riconoscimento italiano non è supportato su questo dispositivo. Puoi scrivere con la tastiera.';
    case 'aborted':
      return 'Ascolto annullato.';
    default:
      return 'Il riconoscimento vocale si è interrotto. Puoi riprovare o scrivere con la tastiera.';
  }
}

export function isClearTranscript(text: string, confidence: number): boolean {
  return text.trim().length >= 2 && confidence >= 0.65;
}

const normalizeSpoken = (text: string) => text
  .toLowerCase()
  .normalize('NFD')
  .replace(/[\u0300-\u036f]/g, '')
  .replace(/[^a-z0-9 ]+/g, ' ')
  .replace(/\s+/g, ' ')
  .trim();

const SHORT_CLEAR_COMMANDS = new Set([
  'si', 'no', 'ciao', 'balla', 'salta', 'saluta', 'zitto', 'silenzio',
  'aiuto', 'grazie', 'oggi', 'stanza', 'spiaggia', 'fumetto',
]);

/**
 * Continuous mode is stricter than one-phrase mode: television/noise and
 * one-word fragments must not trigger a stream of replies. Some browsers
 * report confidence 0 for every final; a multi-word final is then accepted.
 */
export function isClearContinuousTranscript(text: string, confidence: number): boolean {
  const clean = normalizeSpoken(text);
  if (clean.length < 2) return false;
  if (SHORT_CLEAR_COMMANDS.has(clean)) return confidence === 0 || confidence >= 0.5;
  const words = clean.split(' ').filter(Boolean);
  if (confidence >= 0.6) return clean.length >= 4;
  return confidence === 0 && words.length >= 2 && clean.length >= 7;
}

export function isStopListeningCommand(text: string): boolean {
  const clean = ` ${normalizeSpoken(text)} `;
  return [
    ' ferma ascolto ',
    ' smetti di ascoltare ',
    ' ascolto continuo off ',
    ' spegni ascolto continuo ',
    ' disattiva ascolto continuo ',
  ].some((phrase) => clean.includes(phrase));
}

export function isStopVoiceCommand(text: string): boolean {
  const clean = ` ${normalizeSpoken(text)} `;
  return [' zitto ', ' silenzio ', ' ferma voce ', ' fermati voce ', ' stop voce ']
    .some((phrase) => clean.includes(phrase));
}

function browserRecognitionConstructor(): RecognitionConstructor | undefined {
  if (typeof window === 'undefined') return undefined;
  const candidate = window as unknown as {
    SpeechRecognition?: RecognitionConstructor;
    webkitSpeechRecognition?: RecognitionConstructor;
  };
  return candidate.SpeechRecognition ?? candidate.webkitSpeechRecognition;
}

/**
 * Explicit recognition, either one phrase or continuous. It never starts
 * or restarts itself: App owns the desired/paused state and restart policy.
 * Final result indexes are delivered once per recognition session, even if
 * Chrome repeats an event or sends several finals in one event.
 */
export class RecognitionController {
  private recognition: RecognitionLike | null = null;
  private active = false;
  private cancelled = false;
  private continuous = false;
  private finalSent = false;
  private deliveredFinalIndexes = new Set<number>();
  private lastErrorCode = '';
  private startedAt = 0;

  constructor(
    private readonly callbacks: RecognitionCallbacks = {},
    private readonly Constructor: RecognitionConstructor | undefined =
      browserRecognitionConstructor(),
  ) {}

  get supported(): boolean {
    return Boolean(this.Constructor);
  }

  get listening(): boolean {
    return this.active;
  }

  get continuousMode(): boolean {
    return this.continuous;
  }

  start(options: { continuous?: boolean } = {}): boolean {
    if (this.active) return false;
    if (!this.Constructor) {
      this.callbacks.onError?.(
        'Il riconoscimento vocale non è supportato da questo browser. Puoi scrivere con la tastiera.',
        'unsupported',
      );
      return false;
    }

    const recognition = new this.Constructor();
    this.recognition = recognition;
    this.cancelled = false;
    this.continuous = options.continuous === true;
    this.finalSent = false;
    this.deliveredFinalIndexes = new Set();
    this.lastErrorCode = '';
    this.startedAt = Date.now();
    recognition.lang = 'it-IT';
    recognition.continuous = this.continuous;
    recognition.interimResults = true;
    recognition.maxAlternatives = 3;
    recognition.onstart = () => {
      if (this.recognition !== recognition) return;
      this.active = true;
      this.startedAt = Date.now();
      this.callbacks.onStart?.();
    };
    recognition.onresult = (event) => {
      if (this.recognition !== recognition || this.cancelled) return;
      let interim = '';
      for (let i = event.resultIndex; i < event.results.length; i += 1) {
        const result = event.results[i];
        const alternative = result?.[0];
        if (!alternative?.transcript) continue;
        if (result.isFinal) {
          if (this.deliveredFinalIndexes.has(i)) continue;
          if (!this.continuous && this.finalSent) continue;
          this.deliveredFinalIndexes.add(i);
          this.finalSent = true;
          this.callbacks.onFinal?.(
            alternative.transcript.trim(),
            typeof alternative.confidence === 'number' ? alternative.confidence : 0,
          );
        } else {
          interim += alternative.transcript;
        }
      }
      if (interim.trim()) this.callbacks.onInterim?.(interim.trim());
    };
    recognition.onerror = (event) => {
      if (this.recognition !== recognition) return;
      const code = event.error ?? '';
      this.lastErrorCode = code;
      if (!this.cancelled || code !== 'aborted') {
        this.callbacks.onError?.(recognitionErrorMessage(code), code);
      }
    };
    recognition.onend = () => {
      if (this.recognition !== recognition) return;
      const info: RecognitionEndInfo = {
        continuous: this.continuous,
        cancelled: this.cancelled,
        errorCode: this.lastErrorCode,
        sessionMs: Math.max(0, Date.now() - this.startedAt),
      };
      this.active = false;
      this.recognition = null;
      this.callbacks.onEnd?.(info);
    };

    try {
      this.active = true;
      recognition.start();
      return true;
    } catch {
      this.active = false;
      this.recognition = null;
      this.callbacks.onError?.(
        'Non riesco ad avviare il microfono. Puoi riprovare o scrivere con la tastiera.',
        'start-failed',
      );
      return false;
    }
  }

  stop(): void {
    if (!this.recognition) return;
    try { this.recognition.stop(); } catch { /* already ended */ }
  }

  cancel(): void {
    if (!this.recognition) return;
    this.cancelled = true;
    try {
      if (this.recognition.abort) this.recognition.abort();
      else this.recognition.stop();
    } catch { /* already ended */ }
  }
}
