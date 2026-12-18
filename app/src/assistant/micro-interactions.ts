// Motore compositivo delle prime 30 micro-interazioni Robottino Adult.
// Registro puro e testabile: nessun DOM, storage, rete o selettore arbitrario.
// Gli atlanti sono riferimenti di posa/stato; il personaggio approvato non cambia.

export type MicroCategory = 'ascolto-ia' | 'espressioni-petto' | 'micro-gesti' | 'assistenza-sistema';
export type MicroExpression = 'felice' | 'calmo' | 'sorpreso' | 'triste' | 'ascolta' | 'parla';
export type MicroMotion = 'idle' | 'wave' | 'walking' | 'dance' | 'jump' | 'yes' | 'no' | 'bow' | 'sitting' | 'bravo' | 'hug';
export type MicroPose =
  | 'none' | 'listen' | 'listen-continuous' | 'think' | 'think-deep' | 'search'
  | 'ready' | 'confused' | 'offline' | 'happy' | 'focused' | 'surprised'
  | 'curious' | 'shy' | 'sleepy' | 'chest-pulse' | 'chest-success'
  | 'head-tilt' | 'look-side' | 'stretch' | 'yawn' | 'curl' | 'sleep-sitting'
  | 'sleep-lying' | 'thumb-up' | 'timer' | 'timer-done' | 'reminder'
  | 'goal' | 'update' | 'error';
export type MicroSymbol =
  | 'none' | 'waves' | 'waves-continuous' | 'dots' | 'idea' | 'search' | 'check'
  | 'question' | 'offline' | 'sparkle' | 'focus' | 'surprise' | 'curiosity'
  | 'heart' | 'sleep' | 'chest' | 'success' | 'tilt' | 'look' | 'stretch'
  | 'yawn' | 'curl' | 'thumb' | 'timer' | 'bell' | 'goal' | 'update' | 'error';
export type MicroChest = 'normal' | 'pulse' | 'success' | 'dim' | 'warm' | 'alert';
export type MicroTone = 'neutro' | 'allegro' | 'calmo' | 'incoraggiante' | 'serio';
export type MicroCircumstance =
  | 'comando' | 'ascolto-singolo' | 'ascolto-continuo' | 'pensiero' | 'pensiero-lungo'
  | 'ricerca-reale' | 'risposta-pronta' | 'non-capito' | 'ia-offline'
  | 'timer-in-corso' | 'timer-scaduto' | 'promemoria-scaduto' | 'completamento'
  | 'aggiornamento-pronto' | 'errore-recuperabile';

export interface MicroInteraction {
  id: string;
  category: MicroCategory;
  atlasRef: string;
  name: string;
  description: string;
  expression: MicroExpression;
  motion: MicroMotion;
  pose: MicroPose;
  chest: MicroChest;
  symbol: MicroSymbol;
  emotion: string;
  durationMs: number;
  repeat: 'once' | 'while-active' | 'pulse';
  tone: MicroTone;
  commands: string[];
  circumstance: MicroCircumstance;
  priority: number;
  interruptible: boolean;
  status: 'IMPLEMENTATO';
}

type Seed = [
  id: string, category: MicroCategory, atlasRef: string, name: string,
  description: string, expression: MicroExpression, motion: MicroMotion,
  pose: MicroPose, chest: MicroChest, symbol: MicroSymbol, emotion: string,
  durationMs: number, repeat: MicroInteraction['repeat'], tone: MicroTone,
  commands: string[], circumstance: MicroCircumstance, priority: number,
];

const seed = (value: Seed): MicroInteraction => ({
  id: value[0], category: value[1], atlasRef: value[2], name: value[3],
  description: value[4], expression: value[5], motion: value[6], pose: value[7],
  chest: value[8], symbol: value[9], emotion: value[10], durationMs: value[11],
  repeat: value[12], tone: value[13], commands: value[14],
  circumstance: value[15], priority: value[16], interruptible: true,
  status: 'IMPLEMENTATO',
});

export const MICRO_INTERACTIONS: readonly MicroInteraction[] = [
  seed(['listen.active','ascolto-ia','021/101-150','Ascolto attivo','Onde audio discrete e sguardo attento mentre ascolta una frase.','ascolta','idle','listen','pulse','waves','ascolto',6000,'while-active','neutro',['fai l ascolto attivo','ascolto attivo','mostra ascolto attivo','ascoltami'],'ascolto-singolo',70]),
  seed(['listen.continuous','ascolto-ia','019/101-150','Ascolto continuo','Onde continue e petto pulsante finché l’ascolto continuo è davvero attivo.','ascolta','idle','listen-continuous','pulse','waves-continuous','ascolto',6000,'while-active','neutro',['fai l ascolto continuo','mostra ascolto continuo','stato ascolto continuo'],'ascolto-continuo',70]),
  seed(['think.brief','ascolto-ia','008/101-150','Pensiero breve','Testa inclinata e puntini mentre prepara una risposta.','calmo','idle','think','pulse','dots','pensiero',6000,'pulse','neutro',['pensa','pensaci','fai pensiero breve','pensiero breve'],'pensiero',60]),
  seed(['think.deep','ascolto-ia','105/401-550','Pensiero profondo','Concentrazione più marcata per attese reali più lunghe.','calmo','idle','think-deep','pulse','idea','pensiero',6000,'pulse','calmo',['pensa profondamente','pensiero profondo','concentrati a pensare'],'pensiero-lungo',62]),
  seed(['search.analysis','ascolto-ia','024-026/101-250','Ricerca e analisi','Sguardo laterale e simbolo di ricerca, solo per analisi reale o anteprima richiesta.','ascolta','idle','search','pulse','search','curiosita',6000,'pulse','neutro',['cerca','analizza','fai ricerca','ricerca e analisi','mostra ricerca'],'ricerca-reale',61]),
  seed(['answer.ready','ascolto-ia','074/101-250','Risposta pronta','Bagliore breve e segno di conferma quando la risposta è pronta.','felice','bravo','ready','success','check','comprensione',6000,'once','allegro',['risposta pronta','mostra risposta pronta','fai risposta pronta'],'risposta-pronta',65]),
  seed(['understand.no','ascolto-ia','009/401-550','Non ho capito','Testa inclinata e punto interrogativo, senza rimprovero.','sorpreso','idle','confused','normal','question','curiosita',6000,'once','incoraggiante',['non ho capito','fai non ho capito','mostra non ho capito','stato confuso'],'non-capito',80]),
  seed(['ai.offline','ascolto-ia','851-1000','IA non disponibile / offline','Simbolo tenue e stato onesto quando IA locale o rete non rispondono.','triste','idle','offline','dim','offline','tristezza',6000,'once','incoraggiante',['mostra offline','stato offline','ia non disponibile','mostra ia non disponibile'],'ia-offline',78]),

  seed(['face.happy','espressioni-petto','001/401-550','Felice ^^','Occhi a arco felice e piccolo bagliore.','felice','idle','happy','success','sparkle','felicita',6000,'once','allegro',['fai felice','faccia felice','occhi felici','sorridi con gli occhi'],'comando',40]),
  seed(['face.focused','espressioni-petto','401-550','Concentrato','Occhi attenti, postura composta e simbolo di focus.','ascolta','idle','focused','pulse','focus','pensiero',6000,'pulse','neutro',['fai concentrato','faccia concentrata','concentrato'],'comando',40]),
  seed(['face.surprised','espressioni-petto','013/401-550','Sorpreso','Occhi grandi e piccolo sobbalzo morbido.','sorpreso','jump','surprised','alert','surprise','sorpresa',6000,'once','allegro',['fai sorpreso','sorpreso','stupisciti'],'comando',40]),
  seed(['face.curious','espressioni-petto','009/401-550','Curioso','Testa inclinata e punto interrogativo discreto.','ascolta','idle','curious','normal','curiosity','curiosita',6000,'once','neutro',['fai curioso','faccia curiosa','curioso','sii curioso'],'comando',40]),
  seed(['face.shy','espressioni-petto','015/401-550','Timido','Sguardo abbassato, postura raccolta e cuoricino piccolo.','calmo','bow','shy','warm','heart','affetto',6000,'once','calmo',['fai timido','faccia timida','timido','imbarazzato'],'comando',40]),
  seed(['face.sleepy','espressioni-petto','016/401-550','Sonnolento','Occhi rilassati, respiro lento e simbolo del sonno.','calmo','sitting','sleepy','warm','sleep','sonno',6000,'pulse','calmo',['fai sonnolento','sonnolento','hai sonno','faccia assonnata'],'comando',40]),
  seed(['chest.pulse','espressioni-petto','401-550','Petto pulsante','Il simbolo >- pulsa senza cambiare proporzioni.','calmo','idle','chest-pulse','pulse','chest','pensiero',6000,'pulse','neutro',['petto pulsante','fai pulsare il petto','simbolo pulsante'],'comando',35]),
  seed(['chest.success','espressioni-petto','099/401-550','Petto bagliore successo','Bagliore ciano più forte per un completamento.','felice','bravo','chest-success','success','success','felicita',6000,'once','allegro',['petto successo','bagliore successo','fai bagliore successo'],'completamento',55]),

  seed(['gesture.head-tilt','micro-gesti','251-400','Inclina testa','Inclinazione laterale morbida e curiosa.','ascolta','idle','head-tilt','normal','tilt','curiosita',6000,'once','neutro',['inclina la testa','inclina testa','testa inclinata'],'comando',45]),
  seed(['gesture.look-side','micro-gesti','251-400','Guarda di lato','Spostamento laterale dello sguardo e della postura.','ascolta','idle','look-side','normal','look','curiosita',6000,'once','neutro',['guarda di lato','guarda a lato','sguardo di lato'],'comando',45]),
  seed(['gesture.stretch','micro-gesti','551-700','Si stiracchia','Allungamento visivo temporaneo con braccia Bravo, senza cambiare il modello.','felice','bravo','stretch','warm','stretch','felicita',6000,'once','allegro',['stiracchiati','si stiracchia','fai stretching robottino','stiracchiamento'],'comando',45]),
  seed(['gesture.yawn','micro-gesti','016/551-700','Sbadiglia','Postura rilassata e simbolo Z; la maschera Classica resta senza bocca.','calmo','idle','yawn','warm','yawn','sonno',6000,'once','calmo',['sbadiglia','fai uno sbadiglio','sbadiglio'],'comando',45]),
  seed(['gesture.curl','micro-gesti','047/251-400','Si rannicchia','Postura raccolta e compatta, sempre intero in primo piano.','calmo','sitting','curl','warm','curl','affetto',6000,'once','calmo',['rannicchiati','si rannicchia','rannicchiato','accoccolati'],'comando',45]),
  seed(['sleep.sitting','micro-gesti','078/551-700','Dorme seduto','Seduto con occhi rilassati e respiro lento.','calmo','sitting','sleep-sitting','warm','sleep','sonno',9000,'pulse','calmo',['dormi seduto','dorme seduto','sonno seduto'],'comando',45]),
  seed(['sleep.lying','micro-gesti','002/079/100','Dorme sdraiato','Rotazione temporanea dell’intero personaggio, proporzioni invariate.','calmo','idle','sleep-lying','warm','sleep','sonno',9000,'pulse','calmo',['dormi sdraiato','dorme sdraiato','sdraiati a dormire','dormi disteso'],'comando',45]),
  seed(['gesture.thumb-up','micro-gesti','097/251-400','Pollice in su','Gesto Bravo con simbolo pollice discreto.','felice','bravo','thumb-up','success','thumb','comprensione',6000,'once','allegro',['pollice in su','fai pollice in su','ok con il pollice'],'comando',45]),

  seed(['assist.timer-running','assistenza-sistema','035/551-700','Timer in corso','Simbolo timer e petto pulsante mentre un timer reale è attivo.','ascolta','idle','timer','pulse','timer','pensiero',6000,'pulse','neutro',['mostra timer','timer in corso','stato timer','mostra timer in corso'],'timer-in-corso',50]),
  seed(['assist.timer-done','assistenza-sistema','050/551-700','Timer scaduto','Salto piccolo e simbolo timer alla scadenza reale.','sorpreso','jump','timer-done','alert','timer','sorpresa',6000,'once','serio',['mostra timer scaduto','timer scaduto','fai timer finito'],'timer-scaduto',90]),
  seed(['assist.reminder','assistenza-sistema','048/551-700','Promemoria','Campanella discreta e gesto Bravo per un promemoria scaduto.','sorpreso','bravo','reminder','alert','bell','sorpresa',6000,'once','serio',['mostra promemoria','stato promemoria','fai promemoria'],'promemoria-scaduto',90]),
  seed(['assist.goal','assistenza-sistema','074/551-700','Obiettivo raggiunto','Bagliore, conferma e gesto Bravo per un completamento reale.','felice','bravo','goal','success','goal','felicita',6000,'once','allegro',['obiettivo raggiunto','mostra obiettivo raggiunto','fai obiettivo raggiunto'],'completamento',75]),
  seed(['system.update','assistenza-sistema','851-1000','Aggiornamento pronto','Simbolo circolare discreto quando la PWA segnala davvero un aggiornamento.','felice','idle','update','pulse','update','comprensione',6000,'pulse','neutro',['mostra aggiornamento','aggiornamento pronto','stato aggiornamento'],'aggiornamento-pronto',72]),
  seed(['system.error','assistenza-sistema','851-1000','Errore recuperabile','Stato dispiaciuto ma incoraggiante, con possibilità di riprovare.','triste','idle','error','dim','error','tristezza',6000,'once','incoraggiante',['mostra errore','errore recuperabile','stato errore','fai errore'],'errore-recuperabile',82]),
];

export const MICRO_IDS = MICRO_INTERACTIONS.map((item) => item.id);
export const MICRO_BY_ID = new Map(MICRO_INTERACTIONS.map((item) => [item.id, item]));
export const MICRO_CATEGORIES: Array<{ id: MicroCategory; label: string }> = [
  { id: 'ascolto-ia', label: 'Ascolto e IA' },
  { id: 'espressioni-petto', label: 'Espressioni e petto' },
  { id: 'micro-gesti', label: 'Micro-gesti' },
  { id: 'assistenza-sistema', label: 'Assistenza e sistema' },
];

export function validateMicroInteraction(value: unknown):
  | { ok: true; interaction: MicroInteraction }
  | { ok: false; error: string } {
  if (!value || typeof value !== 'object' || Array.isArray(value)) {
    return { ok: false, error: 'Micro-interazione non valida.' };
  }
  const id = (value as { id?: unknown }).id;
  if (typeof id !== 'string' || !MICRO_BY_ID.has(id)) {
    return { ok: false, error: 'Micro-interazione non consentita.' };
  }
  return { ok: true, interaction: MICRO_BY_ID.get(id)! };
}

export function normalizeMicroText(text: string): string {
  return text.toLocaleLowerCase('it-IT').normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/[“”"'’]/g, ' ')
    .replace(/[^a-z0-9 ]+/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();
}

export type MicroParseResult =
  | { status: 'action'; interaction: MicroInteraction; reply: string }
  | { status: 'clarify'; reply: string }
  | { status: 'negated'; reply: string }
  | { status: 'none' };

const AMBIGUOUS: Array<[RegExp, string]> = [
  [/^(?:dormi|vai a dormire|fai la nanna)$/, 'Vuoi che dorma seduto o sdraiato?'],
  [/^(?:mostra|fai) (?:lo )?stato$/, 'Quale stato vuoi vedere: ascolto, pensiero, timer, promemoria, aggiornamento o errore?'],
  [/^(?:fai|mostra) (?:una )?micro ?interazione$/, 'Quale micro-interazione vuoi: ascolto, pensiero, felice, curioso, stiracchiati o dormi sdraiato?'],
];

export function parseMicroInteraction(original: string): MicroParseResult {
  const text = normalizeMicroText(original);
  if (!text) return { status: 'none' };
  const negated = /^(non|mai)\b/.test(text)
    && /(ascolto|pensa|cerca|felice|concentrato|sorpreso|curioso|timido|sonnolento|inclina|guarda|stiracchia|sbadiglia|rannicchia|dormi|pollice|timer|promemoria|aggiornamento|errore|petto)/.test(text);
  if (negated) return { status: 'negated', reply: 'Va bene, non lo faccio.' };
  for (const [pattern, reply] of AMBIGUOUS) {
    if (pattern.test(text)) return { status: 'clarify', reply };
  }
  let best: { interaction: MicroInteraction; command: string } | null = null;
  for (const interaction of MICRO_INTERACTIONS) {
    for (const command of interaction.commands) {
      const normalized = normalizeMicroText(command);
      if (text === normalized || text === `robottino ${normalized}`) {
        if (!best || normalized.length > best.command.length) {
          best = { interaction, command: normalized };
        }
      }
    }
  }
  if (!best) return { status: 'none' };
  return {
    status: 'action',
    interaction: best.interaction,
    reply: `Fatto: ${best.interaction.name.toLocaleLowerCase('it-IT')}.`,
  };
}

export interface MicroCircumstances {
  listening?: boolean;
  continuousListening?: boolean;
  thinkingMs?: number;
  searching?: boolean;
  answerReady?: boolean;
  notUnderstood?: boolean;
  aiOffline?: boolean;
  timerRunning?: boolean;
  timerDone?: boolean;
  reminderDue?: boolean;
  completed?: boolean;
  updateReady?: boolean;
  recoverableError?: boolean;
  speaking?: boolean;
}

/** Sceglie solo stati collegati a eventi oggettivi; la voce in corso vince. */
export function microForCircumstances(input: MicroCircumstances): MicroInteraction | null {
  if (input.speaking) return null;
  const candidates: string[] = [];
  if (input.timerDone) candidates.push('assist.timer-done');
  if (input.reminderDue) candidates.push('assist.reminder');
  if (input.recoverableError) candidates.push('system.error');
  if (input.notUnderstood) candidates.push('understand.no');
  if (input.aiOffline) candidates.push('ai.offline');
  if (input.completed) candidates.push('assist.goal');
  if (input.updateReady) candidates.push('system.update');
  if (input.continuousListening && input.listening) candidates.push('listen.continuous');
  else if (input.listening) candidates.push('listen.active');
  if (input.searching) candidates.push('search.analysis');
  if ((input.thinkingMs ?? 0) >= 3500) candidates.push('think.deep');
  else if ((input.thinkingMs ?? 0) > 0) candidates.push('think.brief');
  if (input.answerReady) candidates.push('answer.ready');
  if (input.timerRunning) candidates.push('assist.timer-running');
  return candidates
    .map((id) => MICRO_BY_ID.get(id)!)
    .sort((a, b) => b.priority - a.priority)[0] ?? null;
}

export function canInterruptMicro(currentId: string | null, nextId: string): boolean {
  if (!currentId) return true;
  const current = MICRO_BY_ID.get(currentId);
  const next = MICRO_BY_ID.get(nextId);
  if (!current || !next) return false;
  return current.interruptible && next.priority >= current.priority - 15;
}
