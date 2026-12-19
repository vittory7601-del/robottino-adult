import type { Expression, Motion } from '../avatar/AvatarFrame';
import { dateReply, FALLBACKS, GREETINGS, HELP, JOKES, pick, STORIES, timeReply } from './replies';
import type { AssistantAction, AssistantResult, BackgroundId, EmotionSymbol, PresetId } from './types';

export function normalize(text: string): string {
  return ` ${text.toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '')
    .replace(/[^a-z0-9]+/g, ' ').trim()} `;
}
// Normalized text is wrapped in spaces. Match whole words/phrases only:
// substring matching made "nascondi simbolo" contain "di si" and answer Sì.
const phrase = (t: string, ...phrases: string[]) =>
  phrases.some((p) => t.includes(` ${p.trim()} `));
const has = phrase;

const MOTIONS: [Motion, string, string[]][] = [
  ['wave', 'Ti saluto!', ['saluta', 'salutami', 'fai ciao', 'saluto']],
  ['dance', 'Musica immaginaria accesa: ballo!', ['balla', 'ballare', 'danza', 'danzare']],
  ['jump', 'Hop! Salto!', ['salta', 'saltare', 'fai un salto']],
  ['hug', 'Vieni qui: abbraccio!', ['abbraccio', 'abbracciami', 'abbraccia']],
  ['sitting', 'Mi siedo comodo.', ['siediti', 'seduto', 'siedi']],
  ['bow', 'Con piacere: inchino.', ['inchino', 'inchinati']],
  ['walking', 'Cammino un po’.', ['cammina', 'camminare', 'passeggia']],
  ['bravo', 'Bravo, bravo!', ['bravo', 'applauso', 'applaudi']],
  ['idle', 'Mi fermo qui, tranquillo.', ['fermo', 'fermati', 'stai fermo', 'stop']],
  ['yes', 'Sì!', ['di si', 'fai si', 'annuisci']],
  ['no', 'No, no.', ['di no', 'fai no', 'scuoti la testa']],
  ['look_left', 'Guardo a sinistra.', [
    'guarda a sinistra', 'guarda sinistra', 'occhi a sinistra',
    'guarda verso sinistra', 'volgiti a sinistra', 'gira a sinistra',
    'testa a sinistra', 'a sinistra',
  ]],
  ['look_right', 'Guardo a destra.', [
    'guarda a destra', 'guarda destra', 'occhi a destra',
    'guarda verso destra', 'volgiti a destra', 'gira a destra',
    'testa a destra', 'a destra',
  ]],
  ['think', 'Sto pensando…', [
    'pensa', 'pensa un po', 'rifletti', 'fammi pensare', 'pensa bene',
    'pensaci', 'mettiti a pensare', 'fai il pensatore', 'in pensiero',
  ]],
  ['come_here', 'Vieni, vieni qui!', [
    'vieni qui', 'vieni', 'avvicinati', 'vieni da me', 'vieni verso di me',
    'fai vieni qui', 'chiama qui',
  ]],
  ['umbrella', 'Apro l’ombrello!', [
    'ombrello', 'apri ombrello', 'umbrella', 'prendi ombrello',
    'apri l ombrello', 'alza ombrello',
  ]],
  ['pick_object', 'Prendo qualcosa.', [
    'prendi', 'raccogli', 'prendi oggetto', 'raccogli oggetto',
    'prendi qualcosa', 'raccogli qualcosa', 'abbassati e prendi',
  ]],
];;

const BACKGROUNDS: [BackgroundId, string, string[]][] = [
  ['studio-moderno', 'Studio moderno', ['studio moderno']],
  ['salotto-moderno', 'Salotto moderno', ['salotto', 'soggiorno']],
  ['studio-domestico', 'Studio domestico', ['studio']],
  ['camera-letto', 'Camera da letto', ['camera da letto', 'camera']],
  ['giardino-parco', 'Giardino e parco', ['giardino', 'parco']],
  ['spiaggia-tropicale', 'Spiaggia tropicale', ['spiaggia', 'mare', 'tropicale']],
  ['montagna-natura', 'Montagna e natura', ['montagna', 'natura']],
  ['paesaggio-invernale', 'Paesaggio invernale', ['inverno', 'invernale', 'neve']],
  ['ambiente-spaziale', 'Ambiente spaziale', ['spazio', 'spaziale', 'astronauta']],
  ['aula-scolastica', 'Aula scolastica', ['aula', 'scuola', 'scolastica']],
  ['castello-fantasy', 'Castello fantasy', ['castello', 'fantasy']],
  ['caffetteria', 'Caffetteria', ['caffetteria', 'caffe', 'bar']],
  ['biblioteca-elegante', 'Biblioteca elegante', ['biblioteca', 'libri']],
];

const PRESETS: [PresetId, string, string[]][] = [
  ['azzurro', 'Azzurro morbido', ['azzurro morbido', 'sfondo azzurro']],
  ['rosa', 'Rosa pastello', ['rosa pastello', 'sfondo rosa']],
  ['notte', 'Notte stellata', ['notte stellata', 'stelle']],
  ['verde', 'Verde natura', ['verde natura', 'sfondo verde']],
  ['tramonto', 'Tramonto caldo', ['tramonto']],
];

const EMOTIONS: [EmotionSymbol, Expression, string, string[]][] = [
  ['felicita', 'felice', 'Felicità!', ['felicita', 'felice', 'contento', 'allegro']],
  ['affetto', 'felice', 'Tanti cuori per te.', ['cuori', 'affetto', 'amore']],
  ['curiosita', 'ascolta', 'Sono curioso: raccontami.', ['curiosita', 'curioso', 'punto interrogativo']],
  ['sorpresa', 'sorpreso', 'Oh! Sorpresa!', ['sorpresa', 'sorpreso', 'stupito']],
  ['pensiero', 'calmo', 'Sto pensando…', ['pensiero', 'pensa', 'pensando']],
  ['sonno', 'calmo', 'Zzz… che sonno.', ['sonno', 'dormi', 'dormire', 'zzz']],
  ['ascolto', 'ascolta', 'Ti ascolto.', ['ascoltami', 'ascolto', 'ascolta']],
  ['comprensione', 'felice', 'Capito!', ['capito', 'comprensione', 'ho capito']],
  ['tristezza', 'triste', 'Mi dispiace, resto vicino a te.', ['tristezza', 'triste', 'simbolo triste']],
  ['nessuno', 'calmo', 'Simbolo nascosto.', ['nessun simbolo', 'nascondi simbolo', 'via simbolo']],
];

function result(reply: string, actions: AssistantAction[] = [], expression: Expression = 'felice'): AssistantResult {
  return {
    reply, actions, expression,
    needsPersonalisation: actions.some((a) => !['motion', 'expression'].includes(a.type)),
  };
}

export function interpret(raw: string, seed = 0, now = new Date()): AssistantResult {
  const t = normalize(raw);
  const negated = phrase(t, ' non ', ' mai ');
  const commandLike = [
    ...MOTIONS.flatMap((m) => m[2]),
    ...BACKGROUNDS.flatMap((b) => b[2]),
    'simbolo', 'simboli', 'fumetto', 'nuvoletta',
  ].some((w) => phrase(t, w));
  if (negated && commandLike) return result('Va bene, non lo faccio.', [], 'calmo');

  // Symbol hide/show has priority over every motion: in particular,
  // "nascondi simbolo" must never be read as the yes command "di sì".
  if (phrase(t, 'simbolo', 'simboli')) {
    if (phrase(t, 'nascondi', 'nascondere', 'togli', 'rimuovi', 'via', 'nessun', 'nessuno', 'spegni', 'chiudi')) {
      return result('Simbolo nascosto.', [{ type: 'emotion', value: 'nessuno' }], 'calmo');
    }
    if (phrase(t, 'mostra', 'mostrare', 'metti', 'accendi', 'riaccendi')) {
      const specific = EMOTIONS.find(([symbol, , , words]) =>
        symbol !== 'nessuno' && words.some((w) => phrase(t, w)));
      if (specific) {
        return result(specific[2], [{ type: 'emotion', value: specific[0] }], specific[1]);
      }
      return result('Ecco un simbolo.', [{ type: 'emotion', value: 'comprensione' }]);
    }
  }

  if (phrase(t, 'aiuto', 'cosa sai fare', 'che sai fare', 'comandi')) return result(HELP, [{ type: 'emotion', value: 'comprensione' }]);
  if (phrase(t, 'che ore', 'ora e', 'orario')) return result(timeReply(now), [], 'calmo');
  if (phrase(t, 'che giorno', 'data di oggi', 'giorno e oggi', 'che data')) return result(dateReply(now), [], 'calmo');
  if (phrase(t, 'chi sei', 'come ti chiami', 'tuo nome')) return result('Sono Robottino Adult, il tuo piccolo assistente locale in questa app. Per ora rispondo con regole semplici sul dispositivo, senza servizi esterni.', [{ type: 'motion', value: 'wave' }]);
  if (phrase(t, 'come stai', 'come va', 'tutto bene')) return result('Sto bene, grazie! I miei circuiti sono allegri. Tu come stai?', [{ type: 'emotion', value: 'felicita' }]);
  if (phrase(t, 'grazie')) return result('Prego! Mi fa piacere aiutarti.', [{ type: 'motion', value: 'bravo' }, { type: 'emotion', value: 'affetto' }]);
  if (phrase(t, 'battuta', 'barzelletta', 'fammi ridere')) return result(pick(JOKES, seed), [{ type: 'emotion', value: 'felicita' }]);
  if (phrase(t, 'storia', 'raccontami qualcosa')) return result(pick(STORIES, seed), [{ type: 'emotion', value: 'pensiero' }], 'calmo');
  if (phrase(t, 'sono triste', 'mi sento triste', 'sono giu', 'sto male')) return result('Mi dispiace. Resto qui con te: vuoi un abbraccio o una piccola storia?', [{ type: 'motion', value: 'hug' }, { type: 'emotion', value: 'affetto' }], 'calmo');
  if (phrase(t, 'sono stanco', 'sono stanca', 'che stanchezza')) return result('Allora riposiamo un momento. Posso stare calmo vicino a te.', [{ type: 'motion', value: 'sitting' }, { type: 'emotion', value: 'sonno' }], 'calmo');
  if (phrase(t, 'sei bello', 'sei bravo', 'ti voglio bene', 'sei dolce')) return result('Grazie! Mi hai fatto brillare gli occhi.', [{ type: 'emotion', value: 'affetto' }]);

  // Comic first: "mostra fumetto" also contains no other command.
  if (phrase(t, 'fumetto', 'nuvoletta')) {
    if (phrase(t, 'nascondi', 'spegni', 'chiudi', 'via')) {
      const user = phrase(t, 'utente', 'mia');
      return result(user ? 'Nuvoletta utente nascosta.' : 'Fumetto nascosto.', [{ type: 'comic', value: user ? 'user-hide' : 'hide' }], 'calmo');
    }
    const user = phrase(t, 'utente', 'mia');
    return result(user ? 'Nuvoletta utente mostrata.' : 'Ecco il fumetto: ora le mie risposte compaiono anche lì.', [{ type: 'comic', value: user ? 'user-show' : 'show' }]);
  }

  // Scene size before generic grande/piccolo.
  if (phrase(t, 'grandezza automatica', 'dimensione automatica', 'automatica')) return result('Grandezza in scena automatica.', [{ type: 'scene-size', value: 'automatica' }], 'calmo');
  if (phrase(t, 'rimpicciolisciti', 'piu piccolo', 'grandezza piccola', 'dimensione piccola')) return result('Mi rimpicciolisco un po’, con i piedi a terra.', [{ type: 'scene-size', value: 'piccola' }]);
  if (phrase(t, 'ingrandisciti', 'piu grande', 'grandezza grande', 'dimensione grande')) return result('Eccomi più grande, sempre con i piedi a terra.', [{ type: 'scene-size', value: 'grande' }]);
  if (phrase(t, 'grandezza media', 'dimensione media')) return result('Grandezza media in scena.', [{ type: 'scene-size', value: 'media' }], 'calmo');

  // Room combines light/variant in one sentence.
  if (phrase(t, 'stanza')) {
    const actions: AssistantAction[] = [{ type: 'room' }];
    const bits = ['Stanza 3D'];
    if (phrase(t, 'notte', 'buio')) { actions.push({ type: 'room-light', value: 'notte' }); bits.push('di notte'); }
    else if (phrase(t, 'giorno', 'luce')) { actions.push({ type: 'room-light', value: 'giorno' }); bits.push('di giorno'); }
    if (phrase(t, 'rosa')) { actions.push({ type: 'room-variant', value: 'rosa' }); bits.push('rosa'); }
    else if (phrase(t, 'azzurra', 'azzurro', 'blu')) { actions.push({ type: 'room-variant', value: 'azzurra' }); bits.push('azzurra'); }
    return result(`Ecco la ${bits.join(' ')}: mobili separati e piedi sul tappeto.`, actions);
  }
  if (phrase(t, 'sfondo originale', 'originale')) return result('Sfondo originale ripristinato, torno alla grandezza normale.', [{ type: 'original-background' }]);

  for (const [id, name, words] of BACKGROUNDS) {
    if (words.some((w) => phrase(t, w))) {
      return result(`Ecco ${name}: mi adatto all’ambiente con i piedi a terra.`, [{ type: 'background', value: id }]);
    }
  }
  for (const [id, name, words] of PRESETS) {
    if (words.some((w) => phrase(t, w))) return result(`Sfondo ${name} applicato.`, [{ type: 'preset', value: id }]);
  }

  for (const [motion, reply, words] of MOTIONS) {
    if (words.some((w) => phrase(t, w))) return result(reply, [{ type: 'motion', value: motion }]);
  }
  // Standalone sì/no only (avoid matching inside sentences).
  const trimmed = t.trim();
  if (trimmed === 'si') return result('Sì!', [{ type: 'motion', value: 'yes' }]);
  if (trimmed === 'no') return result('No.', [{ type: 'motion', value: 'no' }], 'calmo');

  for (const [symbol, expression, reply, words] of EMOTIONS) {
    if (words.some((w) => phrase(t, w))) return result(reply, [{ type: 'emotion', value: symbol }], expression);
  }
  if (phrase(t, 'parla', 'parlami')) return result('Ciao! Posso parlare qui in chat e nel fumetto. Se accendi la voce qui in chat, posso anche leggerti le risposte.', [{ type: 'expression', value: 'parla' }], 'parla');
  if (phrase(t, 'arrivederci', 'a dopo', 'buonanotte')) return result('A dopo! Resto qui ad aspettarti.', [{ type: 'motion', value: 'wave' }, { type: 'emotion', value: 'sonno' }], 'calmo');
  if (has(t, 'ciao', 'buongiorno', 'buonasera', 'salve', 'ehi')) {
    return result(pick(GREETINGS, seed), [{ type: 'motion', value: 'wave' }, { type: 'emotion', value: 'felicita' }]);
  }
  return result(pick(FALLBACKS, seed), [{ type: 'emotion', value: 'curiosita' }], 'ascolta');
}
