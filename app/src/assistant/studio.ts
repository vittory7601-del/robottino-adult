// Sezione Studio (19 dic 2026): logica pura e contenuti di struttura.
// Nessuna rete, nessun dato personale: storie/quiz/ripasso funzionano
// offline con contenuti originali (studio-content.ts). L'IA locale, se
// attiva, resta governata dalle regole esistenti in App/localAi.
import type { BackgroundId } from './action-registry';

export type StudioExpression = 'felice' | 'calmo' | 'sorpreso' | 'ascolta' | 'parla';
export type StudioMotion = 'wave' | 'dance' | 'jump' | 'bow' | 'bravo' | 'hug' | 'walking' | 'sitting';

export interface StudioObject {
  id: string;
  label: string;
  /** Frase breve detta/mostrata al tocco. */
  phrase: string;
  expression: StudioExpression;
  motion: StudioMotion;
  /** Azione Studio collegata, se presente. */
  action?: 'storia' | 'quiz' | 'studio' | 'luce';
}

export interface StudioEnvironment {
  id: string;
  label: string;
  /** Sfondo galleria esistente da applicare (nessun asset nuovo). */
  background: BackgroundId;
  intro: string;
  objects: StudioObject[];
}

// Ambienti interattivi uno alla volta (prompt Fase D): Biblioteca per
// prima, poi Giardino, Cucina, Spiaggia, Spazio, Aula. Gli oggetti sono
// pulsanti discreti nel pannello basso: il personaggio resta grande,
// intero e in primo piano; tocco = movimento + espressione + frase.
export const STUDIO_ENVIRONMENTS: StudioEnvironment[] = [
  {
    id: 'biblioteca',
    label: 'Biblioteca',
    background: 'biblioteca-elegante',
    intro: 'Siamo in biblioteca. Tocca un oggetto: il libro per una storia, la lavagna per un quiz, la lampada per la luce.',
    objects: [
      { id: 'libro', label: 'Libro', phrase: 'Che bello, un libro. Ti racconto una storia.', expression: 'felice', motion: 'bravo', action: 'storia' },
      { id: 'lavagna', label: 'Lavagna', phrase: 'Lavagna pronta: facciamo un quiz o ripassiamo insieme?', expression: 'sorpreso', motion: 'wave', action: 'quiz' },
      { id: 'lampada', label: 'Lampada', phrase: 'Cambio la luce: così si legge meglio.', expression: 'calmo', motion: 'bow', action: 'luce' },
      { id: 'scrivania', label: 'Scrivania', phrase: 'Scrivania in ordine: scegli un argomento e studiamo con calma.', expression: 'calmo', motion: 'sitting', action: 'studio' },
    ],
  },
  {
    id: 'giardino',
    label: 'Giardino',
    background: 'giardino-parco',
    intro: 'Siamo in giardino. Tocca il fiore, l’albero o la panchina.',
    objects: [
      { id: 'fiore', label: 'Fiore', phrase: 'Un fiore profumato: le api lo visitano per il nettare.', expression: 'felice', motion: 'bravo' },
      { id: 'albero', label: 'Albero', phrase: 'Sotto l’albero si sta freschi: le foglie fanno ombra.', expression: 'calmo', motion: 'wave' },
      { id: 'panchina', label: 'Panchina', phrase: 'Mi siedo un momento con te: respiro piano.', expression: 'calmo', motion: 'sitting' },
      { id: 'farfalla', label: 'Farfalla', phrase: 'Una farfalla! La seguo piano, senza spaventarla.', expression: 'sorpreso', motion: 'walking' },
    ],
  },
  {
    id: 'cucina',
    label: 'Cucina',
    background: 'caffetteria',
    intro: 'Angolo colazione. Tocca la tazza, la pianta o la finestra.',
    objects: [
      { id: 'tazza', label: 'Tazza', phrase: 'Una bevanda calda e la giornata parte meglio.', expression: 'felice', motion: 'bravo' },
      { id: 'pianta', label: 'Pianta', phrase: 'La pianta ha bisogno di luce e di un po’ d’acqua.', expression: 'calmo', motion: 'wave' },
      { id: 'finestra', label: 'Finestra', phrase: 'Dalla finestra entra la luce del mattino.', expression: 'sorpreso', motion: 'wave' },
      { id: 'tavolo', label: 'Tavolo', phrase: 'Tavolo apparecchiato: colazione con calma, senza fretta.', expression: 'calmo', motion: 'sitting' },
    ],
  },
  {
    id: 'spiaggia',
    label: 'Spiaggia',
    background: 'spiaggia-tropicale',
    intro: 'Spiaggia tranquilla. Tocca l’ombrellone, la barchetta o le onde.',
    objects: [
      { id: 'ombrellone', label: 'Ombrellone', phrase: 'Ombra fresca: perfetta per leggere o riposare.', expression: 'calmo', motion: 'sitting' },
      { id: 'barchetta', label: 'Barchetta', phrase: 'La barchetta dondola piano sulle onde.', expression: 'felice', motion: 'dance' },
      { id: 'onde', label: 'Onde', phrase: 'Ascolta le onde: vanno e vengono, come il respiro.', expression: 'calmo', motion: 'bow' },
      { id: 'sabbia', label: 'Sabbia', phrase: 'Sabbia calda sotto i piedi: facciamo un salto di gioia?', expression: 'felice', motion: 'jump' },
    ],
  },
  {
    id: 'spazio',
    label: 'Osservatorio',
    background: 'ambiente-spaziale',
    intro: 'Osservatorio: stelle, pianeti e telescopio. Tocca un oggetto.',
    objects: [
      { id: 'telescopio', label: 'Telescopio', phrase: 'Con il telescopio le stelle lontane sembrano vicine.', expression: 'sorpreso', motion: 'wave' },
      { id: 'pianeta', label: 'Pianeta', phrase: 'Ogni pianeta gira intorno al Sole con il suo ritmo.', expression: 'felice', motion: 'dance' },
      { id: 'stella', label: 'Stella', phrase: 'Le stelle sono soli lontanissimi: la loro luce viaggia per anni.', expression: 'calmo', motion: 'bravo' },
      { id: 'luna', label: 'Luna', phrase: 'La Luna gira intorno alla Terra in circa un mese.', expression: 'calmo', motion: 'bow' },
    ],
  },
  {
    id: 'aula',
    label: 'Aula creativa',
    background: 'aula-scolastica',
    intro: 'Aula e laboratorio creativo. Tocca i colori, il banco o la lavagna.',
    objects: [
      { id: 'colori', label: 'Colori', phrase: 'Colori pronti: disegnare è un modo per pensare con le mani.', expression: 'felice', motion: 'dance' },
      { id: 'banco', label: 'Banco', phrase: 'Banco in ordine: scegli cosa imparare oggi.', expression: 'calmo', motion: 'sitting', action: 'studio' },
      { id: 'lavagna-aula', label: 'Lavagna', phrase: 'Lavagna pulita: una domanda alla volta, senza fretta.', expression: 'sorpreso', motion: 'wave', action: 'quiz' },
      { id: 'libro-aula', label: 'Libro', phrase: 'Apriamo il libro insieme: ti leggo e ti spiego.', expression: 'felice', motion: 'bravo', action: 'storia' },
    ],
  },
];

export const studioEnvironmentById = (id: string): StudioEnvironment | undefined =>
  STUDIO_ENVIRONMENTS.find((env) => env.id === id);

/** Riassunto locale semplice ed onesto: prime frasi significative del
 * testo incollato, senza IA e senza inviare nulla. Dichiara il limite. */
export function summarizeLocalText(raw: string, maxSentences = 3): { summary: string; sentences: number; truncated: boolean } {
  const clean = raw.replace(/\s+/g, ' ').trim();
  if (!clean) return { summary: '', sentences: 0, truncated: false };
  const parts = clean.match(/[^.!?…]+[.!?…]+|[^.!?…]+$/g) ?? [clean];
  const sentences = parts.map((s) => s.trim()).filter((s) => s.length > 1);
  const picked = sentences.slice(0, Math.max(1, maxSentences));
  return {
    summary: picked.join(' '),
    sentences: sentences.length,
    truncated: sentences.length > picked.length,
  };
}

/** Divide un testo lungo in blocchi leggibili a voce, senza tagliare parole. */
export function readingChunks(raw: string, maxChars = 420): string[] {
  const clean = raw.replace(/\s+/g, ' ').trim();
  if (!clean) return [];
  const sentences = (clean.match(/[^.!?…]+[.!?…]+|[^.!?…]+$/g) ?? [clean])
    .map((s) => s.trim()).filter(Boolean);
  const chunks: string[] = [];
  let current = '';
  for (const sentence of sentences) {
    if (current && current.length + 1 + sentence.length > maxChars) {
      chunks.push(current);
      current = sentence;
    } else {
      current = current ? `${current} ${sentence}` : sentence;
    }
    while (current.length > maxChars) {
      const cut = current.lastIndexOf(' ', maxChars);
      const at = cut > 40 ? cut : maxChars;
      chunks.push(current.slice(0, at).trim());
      current = current.slice(at).trim();
    }
  }
  if (current) chunks.push(current);
  return chunks;
}

export interface QuizAnswerResult {
  correct: boolean;
  message: string;
}

/** Correzione gentile: mai umiliante, sempre con spiegazione. */
export function quizFeedback(correct: boolean, correctLabel: string, explanation: string): QuizAnswerResult {
  return {
    correct,
    message: correct
      ? `Bravo, giusto! ${explanation}`
      : `Quasi: la risposta giusta è “${correctLabel}”. ${explanation} La prossima andrà meglio.`,
  };
}
