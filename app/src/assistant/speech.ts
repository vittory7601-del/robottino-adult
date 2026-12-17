export interface VoiceSettings {
  enabled: boolean;
  rate: number;
  pitch: number;
  voiceURI: string;
}

export const VOICE_SETTINGS_KEY = 'robottino-adult-voce-v1';
export const DEFAULT_VOICE_SETTINGS: VoiceSettings = {
  enabled: false,
  rate: 1,
  pitch: 1,
  voiceURI: '',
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

  speak(text: string, settings: VoiceSettings): boolean {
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
    utterance.lang = 'it-IT';
    utterance.voice = voice ?? null;
    utterance.rate = clamp(settings.rate, 0.7, 1.3, 1);
    utterance.pitch = clamp(settings.pitch, 0.8, 1.2, 1);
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
    const estimatedMs = Math.min(45000, Math.max(5000, (clean.length * 95) / utterance.rate + 3500));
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

export interface RecognitionCallbacks {
  onStart?: () => void;
  onInterim?: (text: string) => void;
  onFinal?: (text: string, confidence: number) => void;
  onError?: (message: string, code: string) => void;
  onEnd?: () => void;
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

function browserRecognitionConstructor(): RecognitionConstructor | undefined {
  if (typeof window === 'undefined') return undefined;
  const candidate = window as unknown as {
    SpeechRecognition?: RecognitionConstructor;
    webkitSpeechRecognition?: RecognitionConstructor;
  };
  return candidate.SpeechRecognition ?? candidate.webkitSpeechRecognition;
}

/** Explicit, single-phrase recognition. It never restarts itself. */
export class RecognitionController {
  private recognition: RecognitionLike | null = null;
  private active = false;
  private cancelled = false;
  private finalSent = false;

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

  start(): boolean {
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
    this.finalSent = false;
    recognition.lang = 'it-IT';
    recognition.continuous = false;
    recognition.interimResults = true;
    recognition.maxAlternatives = 3;
    recognition.onstart = () => {
      this.active = true;
      this.callbacks.onStart?.();
    };
    recognition.onresult = (event) => {
      let interim = '';
      for (let i = event.resultIndex; i < event.results.length; i += 1) {
        const result = event.results[i];
        const alternative = result?.[0];
        if (!alternative?.transcript) continue;
        if (result.isFinal) {
          if (!this.finalSent) {
            this.finalSent = true;
            this.callbacks.onFinal?.(
              alternative.transcript.trim(),
              typeof alternative.confidence === 'number' ? alternative.confidence : 0,
            );
          }
        } else {
          interim += alternative.transcript;
        }
      }
      if (interim.trim()) this.callbacks.onInterim?.(interim.trim());
    };
    recognition.onerror = (event) => {
      const code = event.error ?? '';
      if (!this.cancelled || code !== 'aborted') {
        this.callbacks.onError?.(recognitionErrorMessage(code), code);
      }
    };
    recognition.onend = () => {
      this.active = false;
      this.recognition = null;
      this.callbacks.onEnd?.();
    };

    try {
      // Mark active before start so a rapid second tap cannot create overlap;
      // onstart still drives the visible listening state.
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
