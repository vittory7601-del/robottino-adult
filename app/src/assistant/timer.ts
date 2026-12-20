export type TimerCommand =
  | { type: 'start'; durationMs: number; label: string }
  | { type: 'pause' }
  | { type: 'resume' }
  | { type: 'stop' }
  | { type: 'status' };

const NUMBER_WORDS: Record<string, number> = {
  un: 1,
  uno: 1,
  una: 1,
  due: 2,
  tre: 3,
  quattro: 4,
  cinque: 5,
  sei: 6,
  sette: 7,
  otto: 8,
  nove: 9,
  dieci: 10,
  undici: 11,
  dodici: 12,
  quindici: 15,
  venti: 20,
  venticinque: 25,
  trenta: 30,
  quaranta: 40,
  quarantacinque: 45,
  cinquanta: 50,
  sessanta: 60,
  mezz: 0.5,
};

function normalizeTimerText(text: string): string {
  return text
    .toLowerCase()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/[’']/g, ' ')
    .replace(/[^a-z0-9 ]/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();
}

export function formatTimerRemaining(ms: number): string {
  const totalSeconds = Math.max(0, Math.ceil(ms / 1000));
  const hours = Math.floor(totalSeconds / 3600);
  const minutes = Math.floor((totalSeconds % 3600) / 60);
  const seconds = totalSeconds % 60;
  const mm = String(minutes).padStart(2, '0');
  const ss = String(seconds).padStart(2, '0');
  return hours > 0 ? `${hours}:${mm}:${ss}` : `${mm}:${ss}`;
}

export function parseTimerCommand(raw: string): TimerCommand | null {
  const text = normalizeTimerText(raw);
  if (!text) return null;

  if (/^(ferma|annulla|cancella|stop|spegni|azzera) (il )?timer$/.test(text)
    || /^timer (stop|off|annulla|ferma)$/.test(text)) {
    return { type: 'stop' };
  }
  if (/^(metti in )?pausa (il )?timer$/.test(text)
    || /^timer (in )?pausa$/.test(text)
    || text === 'pausa timer') {
    return { type: 'pause' };
  }
  if (/^(riprendi|riavvia|continua|avvia) (il )?timer$/.test(text)
    || /^timer (riprendi|vai|via)$/.test(text)) {
    return { type: 'resume' };
  }
  if (/^(quanto manca|quanto tempo manca|stato timer|com e il timer)( al timer)?$/.test(text)) {
    return { type: 'status' };
  }

  // Es: "metti un timer di 5 minuti per i compiti", "timer 10 minuti", "timer di mezz ora"
  const match = text.match(
    /(?:metti|imposta|avvia|fai|fai partire|crea)?\s*(?:un\s+)?timer(?:\s+(?:di|da|per))?\s+(\d+|un|uno|una|due|tre|quattro|cinque|sei|sette|otto|nove|dieci|undici|dodici|quindici|venti|venticinque|trenta|quaranta|quarantacinque|cinquanta|sessanta|mezz)\s*(secondi|secondo|sec|s|minuti|minuto|min|m|ore|ora|h)(?:\s+(?:per|di|con|chiamato)\s+(.+))?$/,
  );
  if (!match) return null;

  const rawNum = match[1];
  const value = /^\d+$/.test(rawNum) ? Number(rawNum) : NUMBER_WORDS[rawNum];
  if (!Number.isFinite(value) || value <= 0) return null;

  const unit = match[2];
  let unitMs = 60_000;
  if (unit.startsWith('s')) unitMs = 1_000;
  else if (unit.startsWith('o') || unit === 'h') unitMs = 3_600_000;

  const durationMs = Math.min(Math.round(value * unitMs), 6 * 3_600_000);
  if (durationMs < 1000) return null;

  const label = (match[3] ?? '').trim().slice(0, 40) || 'Attività';
  return { type: 'start', durationMs, label };
}
