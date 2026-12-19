/*
 * Fase 10 — IA locale opzionale tramite llama-server sullo stesso dispositivo.
 *
 * Sicurezza/privacy:
 * - disattivata di default;
 * - accetta solo http://localhost o http://127.0.0.1, senza credenziali,
 *   query, frammenti o percorsi personalizzati;
 * - nessuna API key e nessun endpoint remoto;
 * - invia solo prompt di sistema breve + messaggio corrente;
 * - non invia memoria, cronologia, organizzatore, foto o allegati.
 */

export interface LocalAiSettings {
  enabled: boolean;
  baseUrl: string;
}

export const DEFAULT_LOCAL_AI_SETTINGS: LocalAiSettings = {
  enabled: false,
  baseUrl: 'http://127.0.0.1:8080',
};

const STORAGE_KEY = 'robottino-adult-ia-locale-v1';
const SYSTEM_PROMPT = [
  'Sei Robottino Adult, un piccolo assistente gentile.',
  'Rispondi in italiano semplice e naturale, in modo breve e utile.',
  'Non inventare fatti: se non sai qualcosa, dillo onestamente.',
  'Non chiedere password, codici, documenti o dati sensibili.',
].join(' ');

export type LocalAiErrorCode =
  | 'invalid-url'
  | 'unreachable'
  | 'timeout'
  | 'cancelled'
  | 'http'
  | 'invalid-response'
  | 'empty-response';

export class LocalAiError extends Error {
  code: LocalAiErrorCode;
  status?: number;

  constructor(code: LocalAiErrorCode, message: string, status?: number) {
    super(message);
    this.name = 'LocalAiError';
    this.code = code;
    this.status = status;
  }
}

type FetchLike = (input: string, init?: RequestInit) => Promise<Response>;

export interface LocalAiRequestOptions {
  fetchFn?: FetchLike;
  timeoutMs?: number;
  signal?: AbortSignal;
}

export function normalizeLocalAiBaseUrl(raw: string): string | null {
  const value = raw.trim();
  if (!value || value.length > 200) return null;
  let url: URL;
  try {
    url = new URL(value);
  } catch {
    return null;
  }
  const host = url.hostname.toLowerCase();
  if (
    url.protocol !== 'http:'
    || (host !== '127.0.0.1' && host !== 'localhost')
    || url.username
    || url.password
    || url.search
    || url.hash
    || (url.pathname !== '/' && url.pathname !== '')
  ) {
    return null;
  }
  const port = url.port ? Number(url.port) : 80;
  if (!Number.isInteger(port) || port < 1 || port > 65535) return null;
  return `http://${host}:${port}`;
}

export function normalizeLocalAiSettings(raw: unknown): LocalAiSettings {
  if (!raw || typeof raw !== 'object') return { ...DEFAULT_LOCAL_AI_SETTINGS };
  const data = raw as Partial<LocalAiSettings>;
  return {
    enabled: data.enabled === true,
    baseUrl: typeof data.baseUrl === 'string'
      ? normalizeLocalAiBaseUrl(data.baseUrl) ?? DEFAULT_LOCAL_AI_SETTINGS.baseUrl
      : DEFAULT_LOCAL_AI_SETTINGS.baseUrl,
  };
}

export function loadLocalAiSettings(
  storage: Pick<Storage, 'getItem'> | undefined =
    typeof window !== 'undefined' ? window.localStorage : undefined,
): LocalAiSettings {
  try {
    const raw = storage?.getItem(STORAGE_KEY);
    return raw ? normalizeLocalAiSettings(JSON.parse(raw)) : { ...DEFAULT_LOCAL_AI_SETTINGS };
  } catch {
    return { ...DEFAULT_LOCAL_AI_SETTINGS };
  }
}

export function saveLocalAiSettings(
  settings: LocalAiSettings,
  storage: Pick<Storage, 'setItem'> | undefined =
    typeof window !== 'undefined' ? window.localStorage : undefined,
): LocalAiSettings {
  const clean = normalizeLocalAiSettings(settings);
  try {
    storage?.setItem(STORAGE_KEY, JSON.stringify(clean));
  } catch {
    /* Le impostazioni restano valide per la sessione anche se lo storage è pieno/bloccato. */
  }
  return clean;
}

function localFetchInit(init: RequestInit): RequestInit {
  // Chrome richiede targetAddressSpace per dichiarare una richiesta da una
  // pagina HTTPS pubblica verso loopback e mostrare il permesso Local Network
  // Access. Gli altri browser ignorano la proprietà sconosciuta.
  return {
    ...init,
    cache: 'no-store',
    credentials: 'omit',
    referrerPolicy: 'no-referrer',
    targetAddressSpace: 'loopback',
  } as RequestInit;
}

async function requestJson(
  url: string,
  init: RequestInit,
  options: LocalAiRequestOptions,
): Promise<{ response: Response; data: unknown }> {
  const fetchFn = options.fetchFn ?? globalThis.fetch.bind(globalThis);
  const timeoutMs = options.timeoutMs ?? 45_000;
  const controller = new AbortController();
  let timedOut = false;
  const timer = globalThis.setTimeout(() => {
    timedOut = true;
    controller.abort();
  }, timeoutMs);
  const abortFromCaller = () => controller.abort();
  if (options.signal?.aborted) controller.abort();
  else options.signal?.addEventListener('abort', abortFromCaller, { once: true });

  try {
    const response = await fetchFn(url, localFetchInit({
      ...init,
      signal: controller.signal,
    }));
    const text = await response.text();
    if (text.length > 262_144) {
      throw new LocalAiError(
        'invalid-response',
        'Il server locale ha risposto con troppi dati: risposta ignorata per sicurezza.',
        response.status,
      );
    }
    let data: unknown = null;
    if (text) {
      try {
        data = JSON.parse(text);
      } catch {
        if (response.ok) {
          throw new LocalAiError(
            'invalid-response',
            'Il server locale ha risposto in un formato non riconosciuto.',
            response.status,
          );
        }
      }
    }
    return { response, data };
  } catch (error) {
    if (error instanceof LocalAiError) throw error;
    if (timedOut) {
      throw new LocalAiError(
        'timeout',
        'Il modello locale ci sta mettendo troppo tempo. Riprova con una domanda più breve.',
      );
    }
    if (controller.signal.aborted || options.signal?.aborted) {
      throw new LocalAiError('cancelled', 'Richiesta al modello locale annullata.');
    }
    throw new LocalAiError(
      'unreachable',
      'Non riesco a raggiungere il modello locale. Controlla che llama-server sia acceso in Termux e consenti l’accesso alla rete locale se Chrome lo chiede.',
    );
  } finally {
    globalThis.clearTimeout(timer);
    options.signal?.removeEventListener('abort', abortFromCaller);
  }
}

function requireBaseUrl(settings: LocalAiSettings): string {
  const baseUrl = normalizeLocalAiBaseUrl(settings.baseUrl);
  if (!baseUrl) {
    throw new LocalAiError(
      'invalid-url',
      'Indirizzo IA locale non valido: usa solo http://127.0.0.1:8080 oppure http://localhost:8080.',
    );
  }
  return baseUrl;
}

export interface LocalAiConnectionResult {
  model: string;
  healthStatus: string;
}

/*
 * Indicatore visibile per Betty: lo stato verde esiste solo dopo un
 * /health riuscito recente (o una risposta del modello appena ricevuta).
 * Un controllo vecchio diventa "da verificare", mai verde per abitudine.
 */
export type LocalAiConnectionState = 'unchecked' | 'connected' | 'unreachable';
export type LocalAiIndicatorState =
  | 'off' | 'unchecked' | 'checking' | 'connected' | 'unreachable' | 'stale';

export const LOCAL_AI_CONNECTED_FRESH_MS = 60_000;
export const LOCAL_AI_POLL_MS = 25_000;

export interface LocalAiIndicatorInput {
  enabled: boolean;
  checking: boolean;
  busy: boolean;
  connection: LocalAiConnectionState;
  lastSuccessAt: number | null;
  now: number;
}

export function deriveLocalAiIndicator(input: LocalAiIndicatorInput): {
  state: LocalAiIndicatorState;
  icon: string;
  label: string;
  ariaLabel: string;
} {
  const fresh = input.lastSuccessAt !== null
    && input.now - input.lastSuccessAt <= LOCAL_AI_CONNECTED_FRESH_MS;
  if (!input.enabled) {
    return {
      state: 'off', icon: '⚪', label: 'IA locale non attiva',
      ariaLabel: 'IA locale non attiva. Tocca per aprire Chat e collegarla.',
    };
  }
  if (input.checking || (input.busy && !fresh)) {
    return {
      state: 'checking', icon: '🟡', label: 'Controllo IA locale…',
      ariaLabel: 'Controllo IA locale in corso. Tocca per aprire Chat.',
    };
  }
  if (input.connection === 'connected' && fresh) {
    return {
      state: 'connected', icon: '🟢', label: 'IA locale connessa',
      ariaLabel: 'IA locale connessa. Tocca per aprire Chat e ricontrollare.',
    };
  }
  if (input.connection === 'connected') {
    return {
      state: 'stale', icon: '⚪', label: 'IA locale da verificare',
      ariaLabel: 'IA locale da verificare: ultimo controllo non recente. Tocca per ricontrollare.',
    };
  }
  if (input.connection === 'unreachable') {
    return {
      state: 'unreachable', icon: '🔴', label: 'IA locale spenta',
      ariaLabel: 'IA locale spenta o non raggiungibile. Tocca per aprire Chat e riprovare.',
    };
  }
  return {
    state: 'unchecked', icon: '⚪', label: 'IA locale da verificare',
    ariaLabel: 'IA locale da verificare. Tocca per controllare la connessione.',
  };
}

export function shouldPollLocalAi(input: {
  enabled: boolean;
  visible: boolean;
  checking: boolean;
  busy: boolean;
  connection: LocalAiConnectionState;
}): boolean {
  // Niente polling a sorpresa prima del primo controllo esplicito di Betty:
  // evita richieste/permessi inattesi. Dopo, solo GET /health loopback.
  return input.enabled && input.visible && !input.checking && !input.busy
    && input.connection !== 'unchecked';
}

export async function checkLocalAiConnection(
  settings: LocalAiSettings,
  options: LocalAiRequestOptions = {},
): Promise<LocalAiConnectionResult> {
  const baseUrl = requireBaseUrl(settings);
  const timeoutMs = options.timeoutMs ?? 6_000;
  // Controllo rapido: solo GET /health sul loopback, nessun messaggio,
  // memoria o altro dato viene inviato.
  const health = await requestJson(`${baseUrl}/health`, { method: 'GET' }, {
    ...options,
    timeoutMs,
  });
  if (health.response.status === 503) {
    throw new LocalAiError(
      'http',
      'llama-server è raggiungibile ma il modello si sta ancora caricando. Aspetta qualche secondo e riprova.',
      503,
    );
  }
  if (!health.response.ok) {
    throw new LocalAiError(
      'http',
      `llama-server ha risposto con errore ${health.response.status}.`,
      health.response.status,
    );
  }
  const healthData = health.data as { status?: unknown } | null;
  return {
    model: 'modello locale',
    healthStatus: typeof healthData?.status === 'string' ? healthData.status : 'ok',
  };
}

function extractReply(data: unknown): string {
  const root = data as {
    choices?: Array<{
      message?: { content?: unknown };
      text?: unknown;
    }>;
  } | null;
  const content = root?.choices?.[0]?.message?.content ?? root?.choices?.[0]?.text;
  if (typeof content === 'string') return content.trim();
  if (Array.isArray(content)) {
    return content
      .map((part) => {
        if (typeof part === 'string') return part;
        if (part && typeof part === 'object' && 'text' in part) {
          const text = (part as { text?: unknown }).text;
          return typeof text === 'string' ? text : '';
        }
        return '';
      })
      .join('')
      .trim();
  }
  return '';
}

export async function askLocalAi(
  settings: LocalAiSettings,
  message: string,
  options: LocalAiRequestOptions = {},
): Promise<string> {
  const baseUrl = requireBaseUrl(settings);
  const cleanMessage = message.trim().slice(0, 2_000);
  if (!cleanMessage) {
    throw new LocalAiError('empty-response', 'Il messaggio per il modello locale è vuoto.');
  }
  const { response, data } = await requestJson(
    `${baseUrl}/v1/chat/completions`,
    {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        model: 'local',
        messages: [
          { role: 'system', content: SYSTEM_PROMPT },
          { role: 'user', content: cleanMessage },
        ],
        temperature: 0.7,
        max_tokens: 220,
        stream: false,
      }),
    },
    { ...options, timeoutMs: options.timeoutMs ?? 60_000 },
  );
  if (!response.ok) {
    const detail = response.status === 503
      ? 'Il modello locale si sta ancora caricando. Aspetta qualche secondo e riprova.'
      : `Il modello locale ha risposto con errore ${response.status}.`;
    throw new LocalAiError('http', detail, response.status);
  }
  const reply = extractReply(data).slice(0, 2_500).trim();
  if (!reply) {
    throw new LocalAiError(
      'empty-response',
      'Il modello locale non ha prodotto una risposta. Riprova con una domanda più semplice.',
      response.status,
    );
  }
  return reply;
}
