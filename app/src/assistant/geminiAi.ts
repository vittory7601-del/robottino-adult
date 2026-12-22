/**
 * Connettore opzionale Gemini 2.5 Flash-Lite con chiave API personale.
 *
 * Scelte di sicurezza e privacy:
 * - spento di default;
 * - nessuna chiave nel codice o nel bundle;
 * - la chiave resta solo nel browser locale (localStorage) e NON entra nei backup;
 * - invio esplicito verso generativelanguage.googleapis.com solo con header x-goog-api-key
 *   (mai nella query string);
 * - nessun log della chiave o delle risposte.
 */

import { buildRobottinoSystemPrompt, type RobottinoAppMode } from './robottinoPrompt';

export const GEMINI_MODEL = 'gemini-2.5-flash-lite';
export const GEMINI_STORAGE_KEY = 'robottino-adult-gemini-v1';

export interface GeminiSettings {
  enabled: boolean;
  apiKey: string;
}

export const DEFAULT_GEMINI_SETTINGS: GeminiSettings = {
  enabled: false,
  apiKey: '',
};

export function loadGeminiSettings(): GeminiSettings {
  try {
    const raw = window.localStorage.getItem(GEMINI_STORAGE_KEY);
    if (!raw) return DEFAULT_GEMINI_SETTINGS;
    const parsed = JSON.parse(raw) as Partial<GeminiSettings>;
    return {
      enabled: parsed.enabled === true && typeof parsed.apiKey === 'string' && parsed.apiKey.trim().length > 0,
      apiKey: typeof parsed.apiKey === 'string' ? parsed.apiKey.trim() : '',
    };
  } catch {
    return DEFAULT_GEMINI_SETTINGS;
  }
}

/**
 * Le richieste online restano disponibili solo in modalità Adulti.
 * In modalità Insieme (con i bambini) la chiave può restare salvata,
 * ma non viene usata: niente foto o domande inviate a Google.
 */
export function geminiOnlineAllowed(): boolean {
  try {
    return window.localStorage.getItem('robottino-adult-mode-v1') === 'adulti';
  } catch {
    return false;
  }
}

export function saveGeminiSettings(settings: GeminiSettings): void {
  const cleanKey = settings.apiKey.trim();
  const normalized: GeminiSettings = {
    enabled: settings.enabled && cleanKey.length > 0,
    apiKey: cleanKey,
  };
  try {
    if (!normalized.apiKey && !normalized.enabled) {
      window.localStorage.removeItem(GEMINI_STORAGE_KEY);
    } else {
      window.localStorage.setItem(GEMINI_STORAGE_KEY, JSON.stringify(normalized));
    }
  } catch {
    // storage non disponibile: resta in memoria per la sessione
  }
}

export function clearGeminiSettings(): void {
  try {
    window.localStorage.removeItem(GEMINI_STORAGE_KEY);
  } catch {
    // ignore
  }
}

function geminiEndpoint(): string {
  return `https://generativelanguage.googleapis.com/v1beta/models/${GEMINI_MODEL}:generateContent`;
}

export async function testGeminiConnection(
  apiKey: string,
  signal?: AbortSignal,
): Promise<{ ok: true } | { ok: false; message: string }> {
  const key = apiKey.trim();
  if (!key) {
    return { ok: false, message: 'Inserisci prima una chiave API.' };
  }
  try {
    const response = await fetch(geminiEndpoint(), {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'x-goog-api-key': key,
      },
      body: JSON.stringify({
        contents: [{ parts: [{ text: 'Rispondi solo con: OK' }] }],
        generationConfig: { maxOutputTokens: 8 },
      }),
      signal,
    });
    if (!response.ok) {
      if (response.status === 400 || response.status === 401 || response.status === 403) {
        return { ok: false, message: 'Chiave non valida o non autorizzata per Gemini 2.5 Flash-Lite.' };
      }
      if (response.status === 429) {
        return { ok: false, message: 'Limite richieste raggiunto (429). Riprova tra poco.' };
      }
      return { ok: false, message: `Errore dal servizio (${response.status}).` };
    }
    return { ok: true };
  } catch (error) {
    if (error instanceof DOMException && error.name === 'AbortError') {
      return { ok: false, message: 'Controllo interrotto.' };
    }
    return { ok: false, message: 'Impossibile raggiungere Gemini. Controlla la connessione.' };
  }
}

function extractGeminiText(data: unknown): string | null {
  const candidates = (data as {
    candidates?: { content?: { parts?: { text?: string }[] } }[];
  })?.candidates;
  const text = candidates?.[0]?.content?.parts
    ?.map((part) => part.text ?? '')
    .join('')
    .trim();
  return text || null;
}

export async function askGeminiText(
  prompt: string,
  settings: GeminiSettings,
  signal?: AbortSignal,
  mode: RobottinoAppMode = 'adulti',
): Promise<{ ok: true; text: string } | { ok: false; message: string }> {
  const key = settings.apiKey.trim();
  if (!settings.enabled || !key) {
    return { ok: false, message: 'Gemini non è attiva.' };
  }
  const cleanPrompt = prompt.trim();
  if (!cleanPrompt) {
    return { ok: false, message: 'Scrivi prima una domanda.' };
  }
  if (mode === 'insieme') {
    // Privacy: con la bambina presente nessuna domanda viene inviata online.
    // In modalità Insieme si usa l'IA locale con il prompt dedicato.
    return { ok: false, message: 'In modalità Insieme Gemini resta spenta: uso solo Robottino locale.' };
  }
  try {
    const response = await fetch(geminiEndpoint(), {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'x-goog-api-key': key,
      },
      body: JSON.stringify({
        systemInstruction: {
          parts: [{ text: buildRobottinoSystemPrompt(mode) }],
        },
        contents: [
          {
            parts: [{ text: cleanPrompt }],
          },
        ],
        generationConfig: { maxOutputTokens: 240 },
      }),
      signal,
    });
    if (!response.ok) {
      if (response.status === 400 || response.status === 401 || response.status === 403) {
        return { ok: false, message: 'Chiave Gemini non valida o non autorizzata.' };
      }
      if (response.status === 429) {
        return { ok: false, message: 'Limite richieste Gemini raggiunto (429).' };
      }
      return { ok: false, message: `Errore Gemini (${response.status}).` };
    }
    const data = await response.json();
    const text = extractGeminiText(data);
    if (!text) {
      return { ok: false, message: 'Gemini non ha restituito una risposta.' };
    }
    return { ok: true, text };
  } catch (error) {
    if (error instanceof DOMException && error.name === 'AbortError') {
      return { ok: false, message: 'Richiesta interrotta.' };
    }
    return { ok: false, message: 'Impossibile raggiungere Gemini.' };
  }
}

export async function askGeminiVision(
  base64Jpeg: string,
  settings: GeminiSettings,
  signal?: AbortSignal,
): Promise<{ ok: true; text: string } | { ok: false; message: string }> {
  const key = settings.apiKey.trim();
  if (!settings.enabled || !key) {
    return { ok: false, message: 'Gemini non è attiva.' };
  }
  try {
    const response = await fetch(geminiEndpoint(), {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'x-goog-api-key': key,
      },
      body: JSON.stringify({
        contents: [
          {
            parts: [
              {
                text: 'Sei gli occhi di un piccolo robot assistente. Descrivi in 1-2 brevi frasi in italiano cosa vedi (oggetti, ambiente, presenza generica di persone senza mai identificare chi sono, età o emozioni). Sii diretto e semplice.',
              },
              {
                inlineData: {
                  mimeType: 'image/jpeg',
                  data: base64Jpeg,
                },
              },
            ],
          },
        ],
        generationConfig: { maxOutputTokens: 160 },
      }),
      signal,
    });
    if (!response.ok) {
      if (response.status === 400 || response.status === 401 || response.status === 403) {
        return { ok: false, message: 'Chiave Gemini non valida o non autorizzata.' };
      }
      if (response.status === 429) {
        return { ok: false, message: 'Limite richieste Gemini raggiunto (429).' };
      }
      return { ok: false, message: `Errore Gemini (${response.status}).` };
    }
    const data = await response.json();
    const text = extractGeminiText(data);
    if (!text) {
      return { ok: false, message: 'Gemini non ha restituito una descrizione.' };
    }
    return { ok: true, text };
  } catch (error) {
    if (error instanceof DOMException && error.name === 'AbortError') {
      return { ok: false, message: 'Richiesta interrotta.' };
    }
    return { ok: false, message: 'Impossibile raggiungere Gemini. Uso l’analisi locale.' };
  }
}
