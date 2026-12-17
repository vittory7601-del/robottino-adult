export const HELP =
  'Posso organizzare e fare azioni locali. Prova: “ricordami domani alle 9 di chiamare…”, “tra 10 minuti…”, “aggiungi latte alla lista spesa”, “nota…”, “cosa devo fare oggi?”, “timer 5 minuti”, “routine mattina”, “respira con me”, “quiz”, “indovina numero”, “tono allegro”, “apri fotocamera”, “analizza foto”, “leggi qr”, “quanto fa 12 × 8?”, “converti 10 km in miglia”, “balla” o “metti la spiaggia”. Puoi usare Organizza, Benessere e Fotocamera (solo su tuo tocco; foto solo in memoria di sessione, analisi locale luce/colori/codici), accendere la voce e toccare “Parla”. Non sono un’intelligenza generale e non uso servizi esterni.';

export const FALLBACKS = [
  'Questo non lo so ancora. Sono un assistente locale semplice: posso però salutare, ballare, cambiare sfondo o dirti l’ora. Prova “aiuto”.',
  'Non ho una risposta affidabile per questo e non voglio inventarla. Posso eseguire comandi come “salta”, “metti il castello” o “stanza azzurra”.',
  'Non lo so ancora. Se vuoi, chiedimi “cosa sai fare?” oppure dammi un comando come “abbracciami”.',
];

export const GREETINGS = [
  'Ciao! Sono felice di vederti.',
  'Ciao ciao! Che bello parlare con te.',
  'Eccomi! Ciao, come va?',
];

export const JOKES = [
  'Perché il robot non si perde mai? Perché segue sempre il suo programma… e chiede indicazioni a te!',
  'Cosa dice un robot innamorato? “Hai acceso tutti i miei circuiti!”',
  'Perché Robottino porta gli occhiali da sole in spiaggia? Per non abbagliare nessuno con il suo sorriso!',
];

export const STORIES = [
  'C’era una piccola luce blu che ogni sera cercava una stella da salutare. Una notte trovò Robottino, e da allora non si sentì più sola. Fine.',
  'Un mattino Robottino piantò un semino nel giardino. Lo annaffiò con pazienza e, quando spuntò il primo fiore, fece un piccolo inchino di gioia. Fine.',
];

export function pick(list: string[], seed: number): string {
  return list[Math.abs(seed) % list.length];
}

export function timeReply(now = new Date()): string {
  const time = new Intl.DateTimeFormat('it-IT', { hour: '2-digit', minute: '2-digit' }).format(now);
  return `Sul tuo dispositivo sono le ${time}.`;
}

export function dateReply(now = new Date()): string {
  const date = new Intl.DateTimeFormat('it-IT', {
    weekday: 'long', day: 'numeric', month: 'long', year: 'numeric',
  }).format(now);
  return `Oggi è ${date}, secondo il tuo dispositivo.`;
}
