/**
 * Politica unica Adulti/Insieme (0.20).
 *
 * Insieme non è solo un prompt diverso: è il perimetro sicuro quando la
 * bambina può vedere o ascoltare. L'app si apre sempre in Insieme; Adulti
 * richiede il PIN adulto per la sessione. In caso di dubbio si resta in
 * Insieme (fail-closed).
 */
export type AppMode = 'adulti' | 'insieme';

export const APP_MODE_STORAGE_KEY = 'robottino-adult-mode-v1';
export const ADULT_PIN_STORAGE_KEY = 'robottino-adult-pin-v1';

/** Pannelli che non devono mai aprirsi in Insieme. */
export const SENSITIVE_PANELS = ['organizza', 'benessere', 'fotocamera', 'dati'] as const;

export function isSensitivePanel(panel: string | null | undefined): boolean {
  return panel != null && (SENSITIVE_PANELS as readonly string[]).includes(panel);
}

/** Normalizza un valore salvato: solo 'adulti' esplicito è Adulti. */
export function normalizeAppMode(value: unknown): AppMode {
  return value === 'adulti' ? 'adulti' : 'insieme';
}

/**
 * Modalità all'avvio: sempre Insieme. Adulti è uno sblocco di sessione con
 * PIN, mai uno stato ereditato dall'apertura precedente davanti alla bambina.
 */
export function initialAppMode(): AppMode {
  return 'insieme';
}

export function isValidAdultPin(pin: string): boolean {
  return /^\d{4,8}$/.test(pin);
}

const SENSITIVE_CHAT = new RegExp(
  '\\b('
  + 'agenda|organizza|promemoria|appuntament[oi]|note personali|lista della spesa'
  + '|memoria|ricord[ai]|cronologia|diario|umore|routine personali'
  + '|dati e privacy|backup|esporta|importa|cancella (?:i )?(?:dati|ricordi)'
  + '|impostazioni|chiave api|api key|gemini|fotocamera|cosa vedi'
  + '|soldi|documenti|password|codice pin'
  + ')\\b',
  'i',
);

/** True se in Insieme il comando va rimandato alla modalità Adulti. */
export function isSensitiveInTogetherMode(text: string): boolean {
  const normalized = text
    .normalize('NFD')
    .replace(/[̀-ͯ]/g, '')
    .toLowerCase();
  return SENSITIVE_CHAT.test(normalized);
}

export const TOGETHER_DEFERRAL_REPLY =
  'Questo è un argomento da grandi: lo guardiamo in modalità Adulti, '
  + 'quando siamo soli. Ora restiamo insieme: vuoi una storia, un gioco '
  + 'tranquillo o una stanza da esplorare?';
