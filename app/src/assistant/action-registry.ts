// Registro azioni Fase 12A: unico catalogo tipizzato per voce, testo e
// futura IA che propone JSON. Il parser è puro: non tocca DOM, storage o rete.
// L'app valida sempre le azioni prima di eseguirle tramite bridge allowlist.
import {
  MICRO_IDS, MICRO_INTERACTIONS, normalizeMicroText, parseMicroInteraction,
  type MicroArchiveView, type MicroCategory, type MicroLot,
} from './micro-interactions';

export type ActionRisk = 'safe' | 'confirm' | 'touch';
export type NavigationTarget =
  | 'chat' | 'movimenti' | 'personalizza' | 'altro' | 'animazioni'
  | 'organizza' | 'benessere' | 'fotocamera' | 'dati' | 'studio';
export type PersonalizationSection =
  | 'nome' | 'colori' | 'maschera' | 'aspetto' | 'accessori'
  | 'personalita' | 'sfondo' | 'fumetto' | 'salva';
export type ColorPart = 'body' | 'mask' | 'border' | 'eyes' | 'skin';
export type AccessoryId = 'bow' | 'cap' | 'glasses' | 'star' | 'heart' | 'headphones' | 'scarf';
export type MaskType = 'classica' | 'viso' | 'dolce';
export type MouthType = 'cuoricino' | 'sorrisetto' | 'gattino';
export type ExpressionId = 'felice' | 'calmo' | 'sorpreso' | 'triste' | 'ascolta' | 'parla';
export type ProportionKey = 'headScale' | 'bodyScale' | 'armLength' | 'legLength' | 'legWidth' | 'footSize';
export type BackgroundId =
  | 'studio-moderno' | 'salotto-moderno' | 'studio-domestico' | 'camera-letto'
  | 'giardino-parco' | 'spiaggia-tropicale' | 'montagna-natura' | 'paesaggio-invernale'
  | 'ambiente-spaziale' | 'aula-scolastica' | 'castello-fantasy' | 'caffetteria'
  | 'biblioteca-elegante';
export type PresetId = 'azzurro' | 'rosa' | 'notte' | 'verde' | 'tramonto';
export type LookId = 'elegante' | 'sportivo' | 'notturno' | 'pastello' | 'studio-moderno';
export type MotionId = 'idle' | 'wave' | 'walk' | 'dance' | 'jump' | 'yes' | 'no' | 'bow' | 'sit' | 'clap' | 'hug';
export type HelpTopic = NavigationTarget | PersonalizationSection | 'personalizzazione' | 'timer' | 'generale';

export type VoiceAction =
  | { id: 'navigation.open'; target: NavigationTarget; section?: PersonalizationSection }
  | { id: 'navigation.close'; target?: NavigationTarget }
  | { id: 'navigation.home' }
  | { id: 'navigation.back' }
  | { id: 'help.context'; topic: HelpTopic }
  | { id: 'personalization.color'; part: ColorPart; color: string; label: string }
  | { id: 'personalization.accessory'; accessory: AccessoryId; enabled: boolean; color?: string; label?: string }
  | { id: 'personalization.accessories-off' }
  | { id: 'personalization.accessory-only'; accessory: AccessoryId; color?: string; label?: string }
  | { id: 'personalization.mask'; maskType: MaskType }
  | { id: 'personalization.border-invisible'; enabled: boolean }
  | { id: 'personalization.eye-shape'; roundEyes: boolean }
  | { id: 'personalization.iris'; color: string; label: string }
  | { id: 'personalization.hair'; color: string; label: string }
  | { id: 'personalization.mouth'; mouthType: MouthType }
  | { id: 'personalization.expression'; expression: ExpressionId }
  | { id: 'personalization.proportion'; key: ProportionKey; value?: number; delta?: number }
  | { id: 'personalization.background'; background: BackgroundId }
  | { id: 'personalization.preset'; preset: PresetId }
  | { id: 'personalization.original-background' }
  | { id: 'personalization.room'; light?: 'giorno' | 'notte'; variant?: 'azzurra' | 'rosa' }
  | { id: 'personalization.scene-size'; size: 'automatica' | 'grande' | 'media' | 'piccola' }
  | { id: 'personalization.comic'; enabled: boolean }
  | { id: 'personalization.emotion'; emotion: string }
  | { id: 'personalization.look'; look: LookId }
  | { id: 'configuration.save'; name: string }
  | { id: 'configuration.recall'; name: string }
  | { id: 'configuration.duplicate'; name: string }
  | { id: 'configuration.rename'; name: string; newName: string }
  | { id: 'configuration.delete'; name: string }
  | { id: 'context.undo' }
  | { id: 'context.adjust-color'; adjustment: 'lighter' | 'darker' | 'saturated' | 'desaturated' }
  | { id: 'context.again' }
  | { id: 'motion.play'; motion: MotionId }
  | { id: 'micro.play'; microId: string }
  | { id: 'micro.archive'; category?: MicroCategory | 'all'; lot?: MicroLot | 'all'; view?: MicroArchiveView }
  | { id: 'local-ai.connect' }
  | { id: 'camera.activate' }
  | { id: 'file.import' };

export interface ActionDefinition {
  id: VoiceAction['id'];
  description: string;
  parameters: Record<string, string>;
  risk: ActionRisk;
  reversible: boolean;
  examples: string[];
}

const def = (
  id: VoiceAction['id'], description: string, parameters: Record<string, string>,
  risk: ActionRisk, reversible: boolean, examples: string[],
): ActionDefinition => ({ id, description, parameters, risk, reversible, examples });

export const ACTION_REGISTRY: readonly ActionDefinition[] = [
  def('navigation.open', 'Apri una sezione o pannello', { target: 'chat|movimenti|personalizza|altro|animazioni|organizza|benessere|fotocamera|dati|studio', section: 'sezione Personalizza facoltativa' }, 'safe', true, ['Apri Personalizza, sezione Accessori', 'Apri Organizza']),
  def('navigation.close', 'Chiudi pannello o sezione', { target: 'destinazione facoltativa' }, 'safe', true, ['Chiudi Chat']),
  def('navigation.home', 'Mostra solo Robottino', {}, 'safe', true, ['Mostra solo Robottino']),
  def('navigation.back', 'Torna alla vista precedente', {}, 'safe', true, ['Torna indietro']),
  def('help.context', 'Aiuto breve contestuale', { topic: 'argomento corrente o richiesto' }, 'safe', true, ['Cosa posso dire qui?']),
  def('personalization.color', 'Cambia colore tuta, maschera, bordo, occhi o pelle', { part: 'body|mask|border|eyes|skin', color: 'hex #rrggbb', label: 'nome italiano' }, 'safe', true, ['Cambia il colore della tuta in rosso corallo']),
  def('personalization.accessory', 'Accendi/spegni e colora un accessorio', { accessory: 'bow|cap|glasses|star|heart|headphones|scarf', enabled: 'boolean', color: 'hex facoltativo' }, 'safe', true, ['Metti occhiali neri', 'Togli il cappellino']),
  def('personalization.accessories-off', 'Togli tutti gli accessori', {}, 'safe', true, ['Togli tutti gli accessori']),
  def('personalization.accessory-only', 'Lascia solo un accessorio', { accessory: 'accessorio', color: 'hex facoltativo' }, 'safe', true, ['Solo occhiali neri']),
  def('personalization.mask', 'Cambia tipo maschera', { maskType: 'classica|viso|dolce' }, 'safe', true, ['Maschera Dolce']),
  def('personalization.border-invisible', 'Mostra o nasconde il bordo della maschera', { enabled: 'boolean' }, 'safe', true, ['Bordo invisibile', 'Mostra il bordo']),
  def('personalization.eye-shape', 'Occhi tondi o felici', { roundEyes: 'boolean' }, 'safe', true, ['Occhi tondi']),
  def('personalization.iris', 'Colore iride maschera Dolce', { color: 'hex', label: 'nome' }, 'safe', true, ['Iride verde']),
  def('personalization.hair', 'Colore capelli maschera Dolce', { color: 'hex', label: 'nome' }, 'safe', true, ['Capelli rosa']),
  def('personalization.mouth', 'Bocca maschera Dolce', { mouthType: 'cuoricino|sorrisetto|gattino' }, 'safe', true, ['Bocca a gattino']),
  def('personalization.expression', 'Espressione del viso', { expression: 'felice|calmo|sorpreso|triste|ascolta|parla' }, 'safe', true, ['Faccia sorpresa']),
  def('personalization.proportion', 'Proporzione entro i limiti esistenti', { key: 'headScale|bodyScale|armLength|legLength|legWidth|footSize', value: 'valore assoluto facoltativo', delta: 'variazione facoltativa' }, 'safe', true, ['Testa al 110 per cento', 'Gambe più lunghe']),
  def('personalization.background', 'Ambiente galleria, incluso Studio moderno', { background: 'id ambiente consentito' }, 'safe', true, ['Vai allo Studio moderno']),
  def('personalization.preset', 'Preset sfondo', { preset: 'azzurro|rosa|notte|verde|tramonto' }, 'safe', true, ['Sfondo Notte stellata']),
  def('personalization.original-background', 'Sfondo originale', {}, 'safe', true, ['Sfondo originale']),
  def('personalization.room', 'Stanza 3D luce/variante', { light: 'giorno|notte', variant: 'azzurra|rosa' }, 'safe', true, ['Stanza di notte rosa']),
  def('personalization.scene-size', 'Grandezza in scena', { size: 'automatica|grande|media|piccola' }, 'safe', true, ['Grandezza in scena media']),
  def('personalization.comic', 'Fumetto on/off', { enabled: 'boolean' }, 'safe', true, ['Accendi il fumetto']),
  def('personalization.emotion', 'Simbolo emozione', { emotion: 'id simbolo consentito' }, 'safe', true, ['Simbolo cuore']),
  def('personalization.look', 'Look coordinato reversibile', { look: 'elegante|sportivo|notturno|pastello|studio-moderno' }, 'safe', true, ['Look elegante']),
  def('configuration.save', 'Salva configurazione nominata', { name: '1-40 caratteri' }, 'confirm', true, ['Salva questo look come Sera']),
  def('configuration.recall', 'Richiama configurazione nominata', { name: '1-40 caratteri' }, 'safe', true, ['Richiama configurazione Sera']),
  def('configuration.duplicate', 'Duplica configurazione nominata', { name: '1-40 caratteri' }, 'safe', true, ['Duplica configurazione Sera']),
  def('configuration.rename', 'Rinomina configurazione', { name: 'nome attuale', newName: 'nuovo nome' }, 'safe', true, ['Rinomina configurazione Sera in Notte']),
  def('configuration.delete', 'Elimina configurazione nominata', { name: '1-40 caratteri' }, 'confirm', false, ['Elimina configurazione Sera']),
  def('context.undo', 'Annulla ultima modifica sicura', {}, 'safe', true, ['Annulla', 'Torna come prima']),
  def('context.adjust-color', 'Regola ultimo colore', { adjustment: 'lighter|darker|saturated|desaturated' }, 'safe', true, ['Più scuro']),
  def('context.again', 'Ripeti ultima azione sensata', {}, 'safe', true, ['Ancora']),
  def('motion.play', 'Movimento Robottino', { motion: 'id movimento consentito' }, 'safe', true, ['Balla']),
  def('micro.play', 'Una delle 158 micro-interazioni compositive', { microId: 'id micro-interazione consentita' }, 'safe', true, ['Pensa profondamente', 'Leggi un libro', 'Occhi scintillanti', 'Mostra onde audio', 'Tocco testa', 'Mostra sistema pronto']),
  def('micro.archive', 'Apri/filtra archivio micro-interazioni lotti A-E', { category: 'categoria consentita o all', lot: 'A|B|C|D|E|all', view: 'all|favorites|recent' }, 'safe', true, ['Apri archivio movimenti', 'Filtra diagnostica', 'Mostra lotto E', 'Mostra preferiti movimenti']),
  def('local-ai.connect', 'Accendi Usa IA locale e prova solo /health sul loopback salvato', {}, 'safe', true, ['Connetti IA locale']),
  def('camera.activate', 'Attivazione fotocamera: solo tocco di Betty', {}, 'touch', true, []),
  def('file.import', 'Scelta/importazione file: solo tocco di Betty', {}, 'touch', false, []),
];

export const ACTION_BY_ID = new Map(ACTION_REGISTRY.map((item) => [item.id, item]));

const HEX = /^#[0-9a-f]{6}$/i;
const isRecord = (value: unknown): value is Record<string, unknown> =>
  !!value && typeof value === 'object' && !Array.isArray(value);
const oneOf = (value: unknown, values: readonly string[]) =>
  typeof value === 'string' && values.includes(value);
const validName = (value: unknown) =>
  typeof value === 'string' && value.trim().length >= 1 && value.trim().length <= 40 &&
  value.trim() !== '__precedente__';

export type ValidationResult =
  | { ok: true; action: VoiceAction; risk: ActionRisk; reversible: boolean }
  | { ok: false; error: string };

export function validateVoiceAction(value: unknown): ValidationResult {
  if (!isRecord(value) || typeof value.id !== 'string') return { ok: false, error: 'Azione non valida.' };
  const definition = ACTION_BY_ID.get(value.id as VoiceAction['id']);
  if (!definition) return { ok: false, error: 'Azione non consentita.' };
  const fail = (error: string): ValidationResult => ({ ok: false, error });
  switch (value.id) {
    case 'navigation.open':
      if (!oneOf(value.target, ['chat', 'movimenti', 'personalizza', 'altro', 'animazioni', 'organizza', 'benessere', 'fotocamera', 'dati', 'studio'])) return fail('Destinazione non consentita.');
      if (value.section !== undefined && !oneOf(value.section, ['nome', 'colori', 'maschera', 'aspetto', 'accessori', 'personalita', 'sfondo', 'fumetto', 'salva'])) return fail('Sezione non consentita.');
      break;
    case 'navigation.close':
      if (value.target !== undefined && !oneOf(value.target, ['chat', 'movimenti', 'personalizza', 'altro', 'animazioni', 'organizza', 'benessere', 'fotocamera', 'dati', 'studio'])) return fail('Destinazione non consentita.');
      break;
    case 'help.context':
      if (!oneOf(value.topic, ['chat', 'movimenti', 'personalizza', 'altro', 'animazioni', 'organizza', 'benessere', 'fotocamera', 'dati', 'studio', 'nome', 'colori', 'maschera', 'aspetto', 'accessori', 'personalita', 'sfondo', 'fumetto', 'salva', 'personalizzazione', 'timer', 'generale'])) return fail('Argomento aiuto non consentito.');
      break;
    case 'personalization.color':
      if (!oneOf(value.part, ['body', 'mask', 'border', 'eyes', 'skin']) || !HEX.test(String(value.color)) || typeof value.label !== 'string' || !value.label.trim()) return fail('Colore non valido.');
      break;
    case 'personalization.accessory':
    case 'personalization.accessory-only':
      if (!oneOf(value.accessory, ['bow', 'cap', 'glasses', 'star', 'heart', 'headphones', 'scarf'])) return fail('Accessorio non consentito.');
      if (value.id === 'personalization.accessory' && typeof value.enabled !== 'boolean') return fail('Stato accessorio non valido.');
      if (value.color !== undefined && !HEX.test(String(value.color))) return fail('Colore accessorio non valido.');
      break;
    case 'personalization.mask':
      if (!oneOf(value.maskType, ['classica', 'viso', 'dolce'])) return fail('Maschera non consentita.');
      break;
    case 'personalization.border-invisible':
      if (typeof value.enabled !== 'boolean') return fail('Modalità bordo non valida.');
      break;
    case 'personalization.eye-shape':
      if (typeof value.roundEyes !== 'boolean') return fail('Forma occhi non valida.');
      break;
    case 'personalization.iris':
    case 'personalization.hair':
      if (!HEX.test(String(value.color)) || typeof value.label !== 'string' || !value.label.trim()) return fail('Colore non valido.');
      break;
    case 'personalization.mouth':
      if (!oneOf(value.mouthType, ['cuoricino', 'sorrisetto', 'gattino'])) return fail('Bocca non consentita.');
      break;
    case 'personalization.expression':
      if (!oneOf(value.expression, ['felice', 'calmo', 'sorpreso', 'triste', 'ascolta', 'parla'])) return fail('Espressione non consentita.');
      break;
    case 'personalization.proportion': {
      const ranges: Record<string, [number, number]> = {
        headScale: [0.85, 1.15], bodyScale: [0.85, 1.15], armLength: [0.8, 1.25],
        legLength: [0.8, 1.25], legWidth: [0.8, 1.2], footSize: [0.8, 1.25],
      };
      const range = ranges[String(value.key)];
      if (!range) return fail('Proporzione non consentita.');
      if (value.value !== undefined && (typeof value.value !== 'number' || value.value < range[0] || value.value > range[1])) return fail('Valore proporzione fuori dai limiti.');
      if (value.delta !== undefined && (typeof value.delta !== 'number' || Math.abs(value.delta) > 0.2 || value.delta === 0)) return fail('Variazione proporzione non valida.');
      if (value.value === undefined && value.delta === undefined) return fail('Manca il valore della proporzione.');
      break;
    }
    case 'personalization.background':
      if (!oneOf(value.background, ['studio-moderno', 'salotto-moderno', 'studio-domestico', 'camera-letto', 'giardino-parco', 'spiaggia-tropicale', 'montagna-natura', 'paesaggio-invernale', 'ambiente-spaziale', 'aula-scolastica', 'castello-fantasy', 'caffetteria', 'biblioteca-elegante'])) return fail('Ambiente non consentito.');
      break;
    case 'personalization.preset':
      if (!oneOf(value.preset, ['azzurro', 'rosa', 'notte', 'verde', 'tramonto'])) return fail('Preset non consentito.');
      break;
    case 'personalization.room':
      if (value.light !== undefined && !oneOf(value.light, ['giorno', 'notte'])) return fail('Luce stanza non valida.');
      if (value.variant !== undefined && !oneOf(value.variant, ['azzurra', 'rosa'])) return fail('Variante stanza non valida.');
      break;
    case 'personalization.scene-size':
      if (!oneOf(value.size, ['automatica', 'grande', 'media', 'piccola'])) return fail('Grandezza scena non valida.');
      break;
    case 'personalization.comic':
      if (typeof value.enabled !== 'boolean') return fail('Stato fumetto non valido.');
      break;
    case 'personalization.emotion':
      if (!oneOf(value.emotion, ['nessuno', 'felicita', 'curiosita', 'sorpresa', 'pensiero', 'affetto', 'sonno', 'ascolto', 'comprensione', 'tristezza'])) return fail('Simbolo non consentito.');
      break;
    case 'personalization.look':
      if (!oneOf(value.look, ['elegante', 'sportivo', 'notturno', 'pastello', 'studio-moderno'])) return fail('Look non consentito.');
      break;
    case 'configuration.save':
    case 'configuration.recall':
    case 'configuration.duplicate':
    case 'configuration.delete':
      if (!validName(value.name)) return fail('Nome configurazione non valido.');
      break;
    case 'configuration.rename':
      if (!validName(value.name) || !validName(value.newName)) return fail('Nome configurazione non valido.');
      break;
    case 'context.adjust-color':
      if (!oneOf(value.adjustment, ['lighter', 'darker', 'saturated', 'desaturated'])) return fail('Regolazione colore non valida.');
      break;
    case 'motion.play':
      if (!oneOf(value.motion, ['idle', 'wave', 'walk', 'dance', 'jump', 'yes', 'no', 'bow', 'sit', 'clap', 'hug'])) return fail('Movimento non consentito.');
      break;
    case 'micro.play':
      if (!oneOf(value.microId, MICRO_IDS)) return fail('Micro-interazione non consentita.');
      break;
    case 'micro.archive':
      if (value.category !== undefined && !oneOf(value.category, ['all', 'ascolto-ia', 'espressioni-petto', 'micro-gesti', 'assistenza-sistema', 'scrivania-oggetti', 'corpo-cooperazione', 'visiera-petto', 'routine-assistenza', 'ia-voce', 'tocco-cooperazione', 'diagnostica-sistema'])) return fail('Categoria archivio non consentita.');
      if (value.lot !== undefined && !oneOf(value.lot, ['all', 'A', 'B', 'C', 'D', 'E'])) return fail('Lotto archivio non consentito.');
      if (value.view !== undefined && !oneOf(value.view, ['all', 'favorites', 'recent'])) return fail('Vista archivio non consentita.');
      break;
    default:
      break;
  }
  return { ok: true, action: value as VoiceAction, risk: definition.risk, reversible: definition.reversible };
}

export function validateVoiceSequence(value: unknown):
  | { ok: true; actions: VoiceAction[]; requiresConfirmation: boolean; requiresTouch: boolean }
  | { ok: false; error: string } {
  if (!Array.isArray(value) || value.length < 1 || value.length > 3) {
    return { ok: false, error: 'Posso eseguire al massimo tre azioni sicure in una frase.' };
  }
  const actions: VoiceAction[] = [];
  let requiresConfirmation = false;
  let requiresTouch = false;
  for (const item of value) {
    const result = validateVoiceAction(item);
    if (!result.ok) return result;
    actions.push(result.action);
    requiresConfirmation ||= result.risk === 'confirm';
    requiresTouch ||= result.risk === 'touch';
  }
  return { ok: true, actions, requiresConfirmation, requiresTouch };
}

// Colori nominati italiani -> campioni reali. Le varianti maschili/femminili
// sono generate dal nome base quando serve.
export interface NamedColor { phrases: string[]; hex: string; label: string }
export const NAMED_COLORS: NamedColor[] = [
  { phrases: ['rosso corallo', 'rossa corallo', 'corallo'], hex: '#ff6b5e', label: 'rosso corallo' },
  { phrases: ['blu notte'], hex: '#07182e', label: 'blu notte' },
  { phrases: ['azzurro ghiaccio', 'azzurra ghiaccio', 'ghiaccio'], hex: '#dbeafe', label: 'azzurro ghiaccio' },
  { phrases: ['verde salvia', 'salvia'], hex: '#8fae94', label: 'verde salvia' },
  { phrases: ['rosa pastello'], hex: '#f9a8d4', label: 'rosa pastello' },
  { phrases: ['viola lavanda', 'lavanda'], hex: '#a78bfa', label: 'viola lavanda' },
  { phrases: ['giallo sole', 'gialla sole'], hex: '#facc15', label: 'giallo sole' },
  { phrases: ['bianco perla', 'bianca perla', 'perla'], hex: '#f8fafc', label: 'bianco perla' },
  { phrases: ['blu elettrico', 'blu elettrica'], hex: '#2563eb', label: 'blu elettrico' },
  { phrases: ['verde smeraldo', 'smeraldo'], hex: '#059669', label: 'verde smeraldo' },
  { phrases: ['verde menta', 'menta'], hex: '#6ee7b7', label: 'verde menta' },
  { phrases: ['rosa cipria', 'cipria'], hex: '#fbcfe8', label: 'rosa cipria' },
  { phrases: ['grigio perla'], hex: '#cbd5e1', label: 'grigio perla' },
  { phrases: ['pelle chiarissima'], hex: '#ffe3d3', label: 'pelle chiarissima' },
  { phrases: ['pelle chiara'], hex: '#f1c6a5', label: 'pelle chiara calda' },
  { phrases: ['pelle media'], hex: '#c6865a', label: 'pelle media' },
  { phrases: ['pelle scura'], hex: '#6f4530', label: 'pelle scura' },
  { phrases: ['rosso', 'rossa', 'rossi', 'rosse'], hex: '#dc2626', label: 'rosso' },
  { phrases: ['bordeaux'], hex: '#7f1d3a', label: 'bordeaux' },
  { phrases: ['arancione', 'arancio'], hex: '#f97316', label: 'arancione' },
  { phrases: ['giallo', 'gialla', 'gialli', 'gialle'], hex: '#facc15', label: 'giallo sole' },
  { phrases: ['verde', 'verdi'], hex: '#16a34a', label: 'verde' },
  { phrases: ['azzurro', 'azzurra', 'azzurri', 'azzurre', 'celeste'], hex: '#38bdf8', label: 'azzurro' },
  { phrases: ['blu'], hex: '#2563eb', label: 'blu' },
  { phrases: ['ciano'], hex: '#22d3ee', label: 'ciano' },
  { phrases: ['turchese'], hex: '#14b8a6', label: 'turchese' },
  { phrases: ['viola'], hex: '#7c3aed', label: 'viola' },
  { phrases: ['lilla'], hex: '#c4b5fd', label: 'lilla' },
  { phrases: ['rosa'], hex: '#ec4899', label: 'rosa' },
  { phrases: ['fucsia'], hex: '#d946ef', label: 'fucsia' },
  { phrases: ['marrone', 'marroni'], hex: '#92400e', label: 'marrone' },
  { phrases: ['beige'], hex: '#e7d8bd', label: 'beige' },
  { phrases: ['grafite'], hex: '#334155', label: 'grafite' },
  { phrases: ['grigio', 'grigia', 'grigi', 'grigie'], hex: '#64748b', label: 'grigio' },
  { phrases: ['nero', 'nera', 'neri', 'nere'], hex: '#111827', label: 'nero' },
  { phrases: ['bianco', 'bianca', 'bianchi', 'bianche'], hex: '#ffffff', label: 'bianco' },
  { phrases: ['oro', 'dorato', 'dorata', 'dorati', 'dorate'], hex: '#d4af37', label: 'oro' },
  { phrases: ['argento', 'argentato', 'argentata', 'argentati', 'argentate'], hex: '#c0c7d1', label: 'argento' },
];

export function adjustColor(hex: string, adjustment: 'lighter' | 'darker' | 'saturated' | 'desaturated'): string {
  const match = /^#([0-9a-f]{6})$/i.exec(hex);
  if (!match) return hex;
  const n = parseInt(match[1], 16);
  let r = ((n >> 16) & 255) / 255;
  let g = ((n >> 8) & 255) / 255;
  let b = (n & 255) / 255;
  const max = Math.max(r, g, b);
  const min = Math.min(r, g, b);
  let h = 0;
  let s = 0;
  let l = (max + min) / 2;
  if (max !== min) {
    const d = max - min;
    s = l > 0.5 ? d / (2 - max - min) : d / (max + min);
    if (max === r) h = ((g - b) / d + (g < b ? 6 : 0)) / 6;
    else if (max === g) h = ((b - r) / d + 2) / 6;
    else h = ((r - g) / d + 4) / 6;
  }
  if (adjustment === 'lighter') l = Math.min(0.94, l + 0.12);
  if (adjustment === 'darker') l = Math.max(0.04, l - 0.12);
  if (adjustment === 'saturated') s = Math.min(1, s + 0.18);
  if (adjustment === 'desaturated') s = Math.max(0, s - 0.18);
  const hue = (p: number, q: number, t: number) => {
    let x = t;
    if (x < 0) x += 1;
    if (x > 1) x -= 1;
    if (x < 1 / 6) return p + (q - p) * 6 * x;
    if (x < 1 / 2) return q;
    if (x < 2 / 3) return p + (q - p) * (2 / 3 - x) * 6;
    return p;
  };
  if (s === 0) r = g = b = l;
  else {
    const q = l < 0.5 ? l * (1 + s) : l + s - l * s;
    const p = 2 * l - q;
    r = hue(p, q, h + 1 / 3);
    g = hue(p, q, h);
    b = hue(p, q, h - 1 / 3);
  }
  const channel = (v: number) => Math.round(Math.max(0, Math.min(1, v)) * 255).toString(16).padStart(2, '0');
  return `#${channel(r)}${channel(g)}${channel(b)}`;
}

export type PersonalizationPatch = Record<string, string | number | boolean>;
export const LOOKS: Record<LookId, { label: string; patch: PersonalizationPatch }> = {
  elegante: {
    label: 'elegante',
    patch: {
      bodyColor: '#1f2937', maskColor: '#07182e', borderColor: '#d4af37', eyeColor: '#22d3ee',
      maskType: 'classica', maskFace: false, bow: false, cap: false, glasses: true,
      glassesColor: '#111827', star: false, heart: false, headphones: false, scarf: false,
    },
  },
  sportivo: {
    label: 'sportivo',
    patch: {
      bodyColor: '#2563eb', maskColor: '#07182e', borderColor: '#f97316', eyeColor: '#38bdf8',
      maskType: 'classica', maskFace: false, bow: false, cap: true, capColor: '#dc2626',
      glasses: false, star: false, heart: false, headphones: true, headphonesColor: '#111827', scarf: false,
    },
  },
  notturno: {
    label: 'notturno',
    patch: {
      bodyColor: '#111827', maskColor: '#020617', borderColor: '#334155', eyeColor: '#22d3ee',
      maskType: 'classica', maskFace: false, bow: false, cap: false, glasses: false,
      star: true, starColor: '#facc15', heart: false, headphones: false, scarf: false,
      backgroundMode: 'preset', backgroundPreset: 'notte', sceneSize: 'automatica',
    },
  },
  pastello: {
    label: 'pastello',
    patch: {
      bodyColor: '#f9a8d4', maskColor: '#fff1f2', borderColor: '#f472b6', eyeColor: '#7c3aed',
      irisColor: '#7c3aed', hairColor: '#f472b6', mouthType: 'sorrisetto',
      maskType: 'dolce', maskFace: false, bow: true, bowColor: '#f472b6', cap: false,
      glasses: false, star: false, heart: true, heartColor: '#ec4899', headphones: false,
      scarf: false, backgroundMode: 'preset', backgroundPreset: 'rosa', sceneSize: 'automatica',
    },
  },
  'studio-moderno': {
    label: 'Studio moderno',
    patch: {
      bodyColor: '#e8f1fb', maskColor: '#07182e', borderColor: '#334155', eyeColor: '#22d3ee',
      maskType: 'classica', maskFace: false, bow: false, cap: false, glasses: false,
      star: false, heart: false, headphones: false, scarf: false,
      backgroundMode: 'galleria', backgroundGallery: 'studio-moderno', backgroundFit: 'cover',
      sceneSize: 'piccola', comicEnabled: false, comicUserEnabled: false, emotionSymbol: 'nessuno',
      headScale: 1, bodyScale: 0.98, armLength: 0.96, legLength: 1, legWidth: 0.98, footSize: 0.96,
    },
  },
};

export const HELP_TEXTS: Record<HelpTopic, string> = {
  generale: 'Puoi dire: “apri Personalizza”, “tuta rossa e balla”, “inclina la testa”, “dormi sdraiato”, “annulla”, oppure “timer pasta otto minuti”.',
  chat: 'In Chat puoi chiedere, dettare comandi e dire “apri Organizza”, “tuta blu” o “cosa posso dire in Personalizza?”.',
  movimenti: 'Puoi dire: “balla”, “inclina la testa”, “occhi scintillanti”, “mostra onde audio”, “tocco testa”, “mostra sistema pronto”, “apri archivio movimenti”, “filtra diagnostica” o “mostra lotto E”. Nell’archivio trovi 158 stati dei lotti A-E, con ricerca, filtri, preferiti e recenti locali.',
  animazioni: 'Puoi dire: “balla”, “pensa profondamente”, “occhi determinati”, “mostra risveglio”, “posa meditazione” o “mostra solo Robottino”.',
  personalizza: 'Puoi dire: “tuta rosso corallo”, “maschera blu notte e occhi ciano”, “cappellino nero”, “look elegante”, “più scuro” o “annulla”.',
  personalizzazione: 'Puoi dire: “tuta rosso corallo”, “maschera blu notte e occhi ciano”, “cappellino nero”, “look elegante”, “più scuro” o “annulla”.',
  nome: 'Qui puoi cambiare il nome con il tocco. A voce puoi dire “apri sezione Colori” o “mostra solo Robottino”.',
  colori: 'Puoi dire: “tuta verde salvia”, “bordo oro”, “occhi ciano”, “pelle media”, “più chiaro” o “colore precedente”.',
  maschera: 'Puoi dire: “maschera Classica”, “maschera Dolce”, “iride verde”, “capelli rosa”, “bocca a gattino” o “occhi tondi”.',
  aspetto: 'Puoi dire: “testa al 110 per cento”, “braccia più lunghe”, “gambe più corte” o “piedi più grandi”.',
  accessori: 'Puoi dire: “metti il fiocco rosa”, “occhiali neri”, “togli la sciarpa” o “togli tutti gli accessori”.',
  personalita: 'Qui scegli tono e saluto con il tocco. A voce puoi aprire un’altra sezione o dire “mostra solo Robottino”.',
  sfondo: 'Puoi dire: “vai allo Studio moderno”, “ambiente spiaggia”, “stanza di notte”, “sfondo originale” o “grandezza in scena media”.',
  fumetto: 'Puoi dire: “accendi il fumetto”, “spegni il fumetto”, “simbolo cuore” o “nessun simbolo”.',
  salva: 'Puoi dire: “salva questo look come Sera”, “richiama configurazione Sera”, “duplica configurazione Sera” o “elimina configurazione Sera”.',
  altro: 'Puoi dire: “apri Studio storie”, “apri Organizza”, “apri Benessere”, “apri Fotocamera”, “apri Dati” o “Studio moderno”.',
  studio: 'In Studio trovi storie, aiuto per studiare, quiz, lettura e parole. Tocca un ambiente, per esempio la Biblioteca, poi un oggetto.',
  organizza: 'Puoi dire: “timer pasta otto minuti”, “cosa devo fare oggi?”, “aggiungi latte alla lista della spesa” o “nota: chiama Marco”.',
  timer: 'Puoi dire: “timer pasta otto minuti”. Pausa, ripresa e tempo rimasto completi arrivano nella Fase 12B.',
  benessere: 'Puoi dire: “respirazione”, “pausa occhi”, “stretching” o aprire Benessere con la voce.',
  fotocamera: 'A voce posso aprire e preparare la fotocamera; attivazione, scatto e salvataggio restano con il tuo tocco.',
  dati: 'Qui puoi controllare inventario e backup. Importazione, cancellazioni e file restano con conferma e tocco.',
};

export interface VoiceContext {
  currentTopic?: HelpTopic;
  lastColorPart?: ColorPart | AccessoryId | 'iris' | 'hair';
  lastColorLabel?: string;
  hasUndo?: boolean;
  hasRepeatable?: boolean;
}

export type ParseResult =
  | { status: 'actions'; actions: VoiceAction[]; reply: string; toneKind: 'completed' | 'neutral' | 'confirmation' }
  | { status: 'clarify'; reply: string; toneKind: 'error' }
  | { status: 'negated'; reply: string; toneKind: 'neutral' }
  | { status: 'none' };

const TYPO_WORDS: Record<string, string> = {
  personalizazione: 'personalizzazione', personalizazzione: 'personalizzazione',
  acessori: 'accessori', accesori: 'accessori', capellino: 'cappellino',
  ochiali: 'occhiali', occhali: 'occhiali', azzuro: 'azzurro', azura: 'azzurra',
  coralo: 'corallo', grafitta: 'grafite', mascheraa: 'maschera',
  robottin: 'robottino', annula: 'annulla', anulla: 'annulla',
};

export function normalizeVoiceText(text: string): string {
  const clean = text.toLocaleLowerCase('it-IT').normalize('NFD').replace(/[\u0300-\u036f]/g, '')
    .replace(/[“”"']/g, ' ').replace(/[^a-z0-9% ]+/g, ' ').replace(/\s+/g, ' ').trim();
  return clean.split(' ').map((word) => TYPO_WORDS[word] || word).join(' ');
}

const hasPhrase = (text: string, phrase: string) =>
  ` ${text} `.includes(` ${phrase} `);

function findColor(text: string): { color: NamedColor; phrase: string; index: number } | null {
  let best: { color: NamedColor; phrase: string; index: number } | null = null;
  for (const color of NAMED_COLORS) {
    for (const phrase of color.phrases) {
      const index = ` ${text} `.indexOf(` ${phrase} `);
      if (index >= 0 && (!best || phrase.length > best.phrase.length)) {
        best = { color, phrase, index };
      }
    }
  }
  return best;
}

const ACCESSORY_WORDS: Array<[AccessoryId, string, string[]]> = [
  ['bow', 'fiocco', ['fiocco']],
  ['cap', 'cappellino', ['cappellino', 'cappello', 'berretto']],
  ['glasses', 'occhiali', ['occhiali']],
  ['star', 'stellina', ['stellina', 'stella']],
  ['heart', 'cuoricino', ['cuoricino']],
  ['headphones', 'cuffie', ['cuffie']],
  ['scarf', 'sciarpa', ['sciarpa']],
];

const PART_WORDS: Array<[ColorPart, string, string[]]> = [
  ['body', 'tuta', ['tuta', 'corpo', 'vestito', 'abito']],
  ['mask', 'maschera', ['maschera', 'viso']],
  ['border', 'bordo', ['bordo', 'contorno']],
  ['eyes', 'occhi', ['occhi', 'occhio']],
  ['skin', 'pelle', ['pelle']],
];

const BACKGROUNDS: Array<[BackgroundId, string, string[]]> = [
  ['studio-moderno', 'Studio moderno', ['studio moderno']],
  ['salotto-moderno', 'Salotto moderno', ['salotto moderno', 'salotto']],
  ['studio-domestico', 'Studio domestico', ['studio domestico', 'studio di casa']],
  ['camera-letto', 'Camera da letto', ['camera da letto', 'camera']],
  ['giardino-parco', 'Giardino e parco', ['giardino e parco', 'giardino', 'parco']],
  ['spiaggia-tropicale', 'Spiaggia tropicale', ['spiaggia tropicale', 'spiaggia']],
  ['montagna-natura', 'Montagna e natura', ['montagna e natura', 'montagna']],
  ['paesaggio-invernale', 'Paesaggio invernale', ['paesaggio invernale', 'neve', 'inverno']],
  ['ambiente-spaziale', 'Ambiente spaziale', ['ambiente spaziale', 'spazio']],
  ['aula-scolastica', 'Aula scolastica', ['aula scolastica', 'scuola', 'aula']],
  ['castello-fantasy', 'Castello fantasy', ['castello fantasy', 'castello']],
  ['caffetteria', 'Caffetteria', ['caffetteria', 'caffe']],
  ['biblioteca-elegante', 'Biblioteca elegante', ['biblioteca elegante', 'biblioteca']],
];

const MOTIONS: Array<[MotionId, string, string[]]> = [
  ['dance', 'balla', ['balla', 'ballare', 'danza']],
  ['wave', 'saluta', ['saluta', 'salutare', 'ciao con la mano']],
  ['jump', 'salta', ['salta', 'saltare']],
  ['walk', 'cammina', ['cammina', 'camminare']],
  ['hug', 'abbraccia', ['abbracciami', 'abbraccia', 'abbraccio']],
  ['bow', 'inchinati', ['inchinati', 'inchino']],
  ['sit', 'siediti', ['siediti', 'seduto']],
  ['clap', 'bravo', ['bravo', 'applauso', 'batti le mani']],
  ['yes', 'sì', ['fai si con la testa']],
  ['no', 'no', ['fai no con la testa']],
  ['idle', 'fermati', ['fermati', 'stai fermo']],
];

const SECTION_WORDS: Array<[PersonalizationSection, string[]]> = [
  ['nome', ['nome']], ['colori', ['colori', 'colore']], ['maschera', ['maschera']],
  ['aspetto', ['aspetto', 'proporzioni']], ['accessori', ['accessori']],
  ['personalita', ['personalita']], ['sfondo', ['sfondo', 'ambienti', 'ambiente']],
  ['fumetto', ['fumetto']], ['salva', ['salva', 'configurazioni']],
];

function cleanConfigName(value: string): string {
  return value.trim().replace(/^[“"'«]+|[”"'».,!?]+$/g, '').replace(/\s+/g, ' ').slice(0, 40).trim();
}

function parseConfiguration(original: string, normalized: string): ParseResult | null {
  const patterns: Array<[RegExp, (match: RegExpMatchArray) => VoiceAction, string]> = [
    [/^(?:salva|memorizza)(?: questo look| questa configurazione| la configurazione)? (?:come|con nome|chiamata|chiamato) (.+)$/i,
      (m) => ({ id: 'configuration.save', name: cleanConfigName(m[1]) }), 'Salvo la configurazione'],
    [/^(?:richiama|carica|usa|applica)(?: la)? configurazione (.+)$/i,
      (m) => ({ id: 'configuration.recall', name: cleanConfigName(m[1]) }), 'Richiamo la configurazione'],
    [/^(?:duplica|copia)(?: la)? configurazione (.+)$/i,
      (m) => ({ id: 'configuration.duplicate', name: cleanConfigName(m[1]) }), 'Duplico la configurazione'],
    [/^(?:elimina|cancella)(?: la)? configurazione (.+)$/i,
      (m) => ({ id: 'configuration.delete', name: cleanConfigName(m[1]) }), 'Eliminazione configurazione'],
  ];
  for (const [pattern, make, label] of patterns) {
    const match = original.trim().match(pattern);
    if (match) {
      const action = make(match);
      const validation = validateVoiceAction(action);
      if (!validation.ok) return { status: 'clarify', reply: 'Dimmi un nome da 1 a 40 caratteri per la configurazione.', toneKind: 'error' };
      const name = 'name' in action ? action.name : '';
      return {
        status: 'actions', actions: [action],
        reply: action.id === 'configuration.delete'
          ? `Vuoi eliminare davvero la configurazione “${name}”?`
          : `${label} “${name}”.`,
        toneKind: action.id === 'configuration.delete' ? 'confirmation' : 'completed',
      };
    }
  }
  const rename = original.trim().match(/^(?:rinomina)(?: la)? configurazione (.+?) (?:in|come) (.+)$/i);
  if (rename) {
    const action: VoiceAction = {
      id: 'configuration.rename', name: cleanConfigName(rename[1]), newName: cleanConfigName(rename[2]),
    };
    if (!validateVoiceAction(action).ok) {
      return { status: 'clarify', reply: 'Dimmi nome attuale e nuovo nome, entrambi entro 40 caratteri.', toneKind: 'error' };
    }
    return { status: 'actions', actions: [action], reply: `Rinomino “${action.name}” in “${action.newName}”.`, toneKind: 'completed' };
  }
  if (/\bconfigurazione\b/.test(normalized) && /\b(salva|richiama|carica|duplica|elimina|cancella|rinomina)\b/.test(normalized)) {
    return { status: 'clarify', reply: 'Dimmi anche il nome della configurazione.', toneKind: 'error' };
  }
  return null;
}


function parseMicroArchive(text: string): ParseResult | null {
  if (/^(non|mai) (aprire|apri|mostrare|mostra|filtrare|filtra) (l )?(archivio|catalogo|lotto|diagnostica)/.test(text)) {
    return { status: 'negated', reply: 'Va bene, non apro l’archivio.', toneKind: 'neutral' };
  }
  const archiveAction = (
    action: Extract<VoiceAction, { id: 'micro.archive' }>, reply: string,
  ): ParseResult => ({ status: 'actions', actions: [action], reply, toneKind: 'neutral' });
  if (/^(apri|mostra|vai a|vai in) (l )?(archivio|catalogo) (dei )?(movimenti|micro interazioni|microinterazioni)$/.test(text)
    || /^(archivio|catalogo) (movimenti|micro interazioni|microinterazioni)$/.test(text)) {
    return archiveAction({ id: 'micro.archive', category: 'all', lot: 'all', view: 'all' },
      'Apro l’archivio movimenti: 158 stati dei lotti A-E, con ricerca e filtri.');
  }
  if (/^(mostra|apri|filtra) (i )?(preferiti|preferite)( movimenti| micro interazioni)?$/.test(text)) {
    return archiveAction({ id: 'micro.archive', view: 'favorites' },
      'Apro i preferiti locali dell’archivio movimenti.');
  }
  if (/^(mostra|apri|filtra) (i )?(recenti|ultimi movimenti)( movimenti| micro interazioni)?$/.test(text)) {
    return archiveAction({ id: 'micro.archive', view: 'recent' },
      'Apro i movimenti recenti salvati solo su questo dispositivo.');
  }
  const lotMatch = text.match(/^(?:apri|mostra|filtra|vai a|vai in)(?: l)?(?: archivio| catalogo)?(?: movimenti)? lotto ([abcde])$/)
    || text.match(/^lotto ([abcde])(?: movimenti| micro interazioni)?$/);
  if (lotMatch) {
    const lot = lotMatch[1].toUpperCase() as MicroLot;
    return archiveAction({ id: 'micro.archive', category: 'all', lot, view: 'all' },
      `Apro l’archivio filtrato sul lotto ${lot}.`);
  }
  const categories: Array<[MicroCategory, string, string[]]> = [
    ['ascolto-ia', 'Ascolto e IA', ['ascolto e ia', 'ascolto ia']],
    ['espressioni-petto', 'Espressioni e petto', ['espressioni e petto', 'espressioni petto']],
    ['micro-gesti', 'Micro-gesti', ['micro gesti', 'microgesti']],
    ['assistenza-sistema', 'Assistenza e sistema', ['assistenza e sistema', 'assistenza sistema']],
    ['scrivania-oggetti', 'Scrivania e oggetti', ['scrivania e oggetti', 'scrivania oggetti', 'scrivania']],
    ['corpo-cooperazione', 'Corpo e cooperazione', ['corpo e cooperazione', 'corpo cooperazione']],
    ['visiera-petto', 'Visiera e petto', ['visiera e petto', 'visiera petto', 'visiera']],
    ['routine-assistenza', 'Routine scelta e assistenza', ['routine scelta e assistenza', 'routine assistenza', 'routine']],
    ['ia-voce', 'Interazione IA e voce', ['interazione ia e voce', 'ia e voce', 'ia voce']],
    ['tocco-cooperazione', 'Tocco e cooperazione', ['tocco e cooperazione', 'tocco cooperazione']],
    ['diagnostica-sistema', 'Diagnostica e sistema', ['diagnostica e sistema', 'diagnostica sistema', 'diagnostica']],
  ];
  for (const [category, label, aliases] of categories) {
    for (const alias of aliases) {
      const pattern = new RegExp(`^(?:apri|mostra|filtra|vai a|vai in)(?: l)?(?: archivio| catalogo)?(?: movimenti)?(?: categoria)? ${alias}$`);
      if (pattern.test(text)) {
        return archiveAction({ id: 'micro.archive', category, lot: 'all', view: 'all' },
          `Apro l’archivio filtrato su ${label}.`);
      }
    }
  }
  if (/^(filtra|mostra) (categoria|lotto)$/.test(text)) {
    return {
      status: 'clarify',
      reply: 'Quale filtro vuoi: lotto A, B, C, D, E oppure una categoria come diagnostica, IA e voce o tocco e cooperazione?',
      toneKind: 'error',
    };
  }
  return null;
}

function parseNavigation(text: string): ParseResult | null {
  if (/^(mostra solo robottino|solo robottino|vai alla home|home|chiudi tutto|chiudi le finestre)$/.test(text)) {
    return { status: 'actions', actions: [{ id: 'navigation.home' }], reply: 'Ecco solo Robottino.', toneKind: 'neutral' };
  }
  if (/^(torna indietro|indietro|torna alla vista precedente)$/.test(text)) {
    return { status: 'actions', actions: [{ id: 'navigation.back' }], reply: 'Torno indietro.', toneKind: 'neutral' };
  }
  const close = text.match(/^(?:chiudi|nascondi)(?: la| il| le| lo)? ?(chat|movimenti|personalizza|personalizzazione|altro|animazioni|organizza|benessere|fotocamera|dati|studio)?$/);
  if (close) {
    const target = close[1] === 'personalizzazione' ? 'personalizza' : close[1] as NavigationTarget | undefined;
    return { status: 'actions', actions: [{ id: 'navigation.close', target }], reply: 'Chiudo.', toneKind: 'neutral' };
  }
  const openVerb = /^(?:apri|mostra|vai a|vai in|vai alla|vai allo|vai|portami a|portami in)\b/.test(text);
  if (!openVerb && !/^(personalizza|organizza|benessere|fotocamera|dati|altro)$/.test(text)) return null;

  for (const [section, words] of SECTION_WORDS) {
    if (words.some((word) => hasPhrase(text, `sezione ${word}`)) ||
        (hasPhrase(text, 'personalizza') && words.some((word) => hasPhrase(text, word))) ||
        (openVerb && section !== 'maschera' && words.some((word) => new RegExp(`^(?:apri|mostra)(?: la| il)? ${word}$`).test(text)))) {
      return {
        status: 'actions',
        actions: [{ id: 'navigation.open', target: 'personalizza', section }],
        reply: `Apro Personalizza, sezione ${section === 'personalita' ? 'Personalità' : section[0].toUpperCase() + section.slice(1)}.`,
        toneKind: 'neutral',
      };
    }
  }
  if (/^(?:apri|mostra)(?: la)? maschera$/.test(text)) {
    return { status: 'clarify', reply: 'Vuoi aprire la sezione Maschera o cambiare tipo di maschera?', toneKind: 'error' };
  }
  const targets: Array<[NavigationTarget, string, string[]]> = [
    ['chat', 'Chat', ['chat']], ['movimenti', 'Movimenti', ['movimenti']],
    ['personalizza', 'Personalizza', ['personalizza', 'personalizzazione']],
    ['altro', 'Altro', ['altro']], ['animazioni', 'Animazioni', ['animazioni']],
    ['organizza', 'Organizza', ['organizza']], ['benessere', 'Benessere', ['benessere']],
    ['fotocamera', 'Fotocamera', ['fotocamera', 'camera fotografica']],
    ['dati', 'Dati', ['dati', 'dati e privacy', 'backup']],
    ['studio', 'Studio', ['sezione studio', 'studio storie', 'storie e studio']],
  ];
  for (const [target, label, words] of targets) {
    if (words.some((word) => hasPhrase(text, word))) {
      return {
        status: 'actions', actions: [{ id: 'navigation.open', target }],
        reply: target === 'fotocamera'
          ? 'Apro la fotocamera senza attivarla: l’attivazione resta con il tuo tocco.'
          : `Apro ${label}.`,
        toneKind: 'neutral',
      };
    }
  }
  return null;
}

function parseHelp(text: string, context: VoiceContext): ParseResult | null {
  if (!/(cosa posso dire|che cosa posso dire|aiuto|comandi|cosa sai fare)/.test(text)) return null;
  let topic: HelpTopic = context.currentTopic || 'generale';
  const topics: Array<[HelpTopic, string[]]> = [
    ['personalizzazione', ['personalizzazione', 'personalizza']], ['accessori', ['accessori']],
    ['colori', ['colori']], ['maschera', ['maschera']], ['aspetto', ['aspetto']],
    ['sfondo', ['sfondo']], ['fumetto', ['fumetto']], ['salva', ['configurazioni', 'salva']],
    ['timer', ['timer']], ['organizza', ['organizza']], ['benessere', ['benessere']],
    ['fotocamera', ['fotocamera']], ['dati', ['dati']], ['movimenti', ['movimenti']],
    ['animazioni', ['animazioni']], ['chat', ['chat']], ['studio', ['studio storie', 'sezione studio']],
  ];
  for (const [candidate, words] of topics) {
    if (words.some((word) => hasPhrase(text, word))) { topic = candidate; break; }
  }
  return { status: 'actions', actions: [{ id: 'help.context', topic }], reply: HELP_TEXTS[topic], toneKind: 'neutral' };
}

function proportionAction(text: string): { action: VoiceAction; label: string } | null {
  const parts: Array<[ProportionKey, string, string[]]> = [
    ['legWidth', 'larghezza gambe', ['larghezza gambe', 'larghezza delle gambe']],
    ['headScale', 'testa', ['testa']],
    ['bodyScale', 'corpo', ['corpo']],
    ['armLength', 'braccia', ['braccia', 'braccio']],
    ['legLength', 'gambe', ['gambe', 'gamba']],
    ['footSize', 'piedi', ['piedi', 'piede']],
  ];
  for (const [key, label, words] of parts) {
    if (!words.some((word) => hasPhrase(text, word))) continue;
    const percent = text.match(/(\d{2,3})\s*(?:%|per cento)/);
    if (percent) {
      const raw = Number(percent[1]) / 100;
      const ranges: Record<ProportionKey, [number, number]> = {
        headScale: [0.85, 1.15], bodyScale: [0.85, 1.15], armLength: [0.8, 1.25],
        legLength: [0.8, 1.25], legWidth: [0.8, 1.2], footSize: [0.8, 1.25],
      };
      const value = Math.max(ranges[key][0], Math.min(ranges[key][1], raw));
      return { action: { id: 'personalization.proportion', key, value }, label: `${label} al ${Math.round(value * 100)}%` };
    }
    const more = /(piu grande|piu grandi|piu lunga|piu lunghe|piu lungo|piu larghe|piu larga|allunga|ingrandisci)/.test(text);
    const less = /(piu piccola|piu piccole|piu piccolo|piu piccoli|piu corta|piu corte|piu corto|piu corti|piu strette|piu stretta|accorcia|rimpicciolisci)/.test(text);
    if (more || less) {
      const amount = /molto/.test(text) ? 0.1 : 0.05;
      return {
        action: { id: 'personalization.proportion', key, delta: more ? amount : -amount },
        label: `${label} ${more ? 'un po’ più grande/lunga' : 'un po’ più piccola/corta'}`,
      };
    }
  }
  return null;
}

function parsePersonalization(text: string): ParseResult | null {
  const actions: VoiceAction[] = [];
  const labels: string[] = [];
  let rest = ` ${text} `;
  const consume = (phrase: string) => { rest = rest.replace(` ${phrase} `, ' '); };

  const lookMatch = text.match(/\blook (elegante|sportivo|notturno|pastello|studio moderno)\b/) ||
    text.match(/\b(elegante|sportivo|notturno|pastello)\b/);
  if (lookMatch && (hasPhrase(text, 'look') || /^(renditi|vestiti|metti|fammi)/.test(text))) {
    const look = (lookMatch[1] === 'studio moderno' ? 'studio-moderno' : lookMatch[1]) as LookId;
    return { status: 'actions', actions: [{ id: 'personalization.look', look }], reply: `Look ${LOOKS[look].label} applicato. Puoi dire “annulla”.`, toneKind: 'completed' };
  }

  if (/(togli|rimuovi) tutti gli accessori|niente accessori|senza accessori/.test(text)) {
    return { status: 'actions', actions: [{ id: 'personalization.accessories-off' }], reply: 'Ho tolto tutti gli accessori.', toneKind: 'completed' };
  }

  // Maschera tipo / occhi / iride / capelli / bocca / espressione.
  const maskType = text.match(/maschera (classica|con viso|viso|dolce)/);
  if (maskType) {
    const type = (maskType[1] === 'viso' ? 'viso' : maskType[1] === 'con viso' ? 'viso' : maskType[1]) as MaskType;
    actions.push({ id: 'personalization.mask', maskType: type });
    labels.push(`maschera ${type === 'viso' ? 'Con viso' : type[0].toUpperCase() + type.slice(1)}`);
    consume(maskType[0]);
  }
  if (/occhi tondi/.test(text)) {
    actions.push({ id: 'personalization.eye-shape', roundEyes: true }); labels.push('occhi tondi'); consume('occhi tondi');
  } else if (/occhi felici/.test(text)) {
    actions.push({ id: 'personalization.eye-shape', roundEyes: false }); labels.push('occhi felici'); consume('occhi felici');
  }
  if (hasPhrase(text, 'iride')) {
    const found = findColor(text.replace('iride', ' '));
    if (!found) return { status: 'clarify', reply: 'Di che colore vuoi l’iride: blu, marrone o verde?', toneKind: 'error' };
    actions.push({ id: 'personalization.iris', color: found.color.hex, label: found.color.label });
    labels.push(`iride ${found.color.label}`); consume(found.phrase);
  }
  if (hasPhrase(text, 'capelli') || hasPhrase(text, 'capello')) {
    const found = findColor(text);
    if (!found) return { status: 'clarify', reply: 'Di che colore vuoi i capelli?', toneKind: 'error' };
    actions.push({ id: 'personalization.hair', color: found.color.hex, label: found.color.label });
    labels.push(`capelli ${found.color.label}`); consume(found.phrase);
  }
  const mouth = text.match(/bocca (?:a )?(cuoricino|sorrisetto|gattino)/);
  if (mouth) {
    actions.push({ id: 'personalization.mouth', mouthType: mouth[1] as MouthType });
    labels.push(`bocca ${mouth[1]}`); consume(mouth[0]);
  }
  const expression = text.match(/(?:espressione|faccia) (felice|calma|calmo|sorpresa|sorpreso|triste|ascolta|parla)/);
  if (expression) {
    const map: Record<string, ExpressionId> = { calma: 'calmo', sorpresa: 'sorpreso' };
    const value = map[expression[1]] || expression[1] as ExpressionId;
    actions.push({ id: 'personalization.expression', expression: value });
    labels.push(`espressione ${value}`); consume(expression[0]);
  }

  // Bordo maschera invisibile/visibile (modalità, non colore).
  const borderWord = ['bordo', 'bordino', 'cornice'].find((word) => hasPhrase(text, word));
  if (borderWord) {
    const hide = /\b(invisibile|invisibili|nascosto|nascosta|nascondi|nascondere|togli|rimuovi|leva|senza)\b/.test(text);
    const show = /\b(visibile|visibili|mostra|rimetti|ripristina|riattiva)\b/.test(text);
    if (hide || show) {
      actions.push({ id: 'personalization.border-invisible', enabled: hide && !show });
      labels.push(hide && !show ? 'bordo invisibile' : 'bordo visibile');
      consume(borderWord);
    }
  }

  // Accessori, anche più d'uno nella stessa frase.
  for (const [accessory, label, words] of ACCESSORY_WORDS) {
    const word = words.find((candidate) => hasPhrase(text, candidate));
    if (!word) continue;
    const only = new RegExp(`\\bsolo (?:il |la |gli |le )?${word}\\b`).test(text);
    const off = new RegExp(`\\b(togli|rimuovi|leva|spegni|niente|senza|non voglio)\\b[^.]*\\b${word}\\b`).test(text);
    const after = text.slice(text.indexOf(word) + word.length);
    const found = findColor(after.split(/\b(?:e|poi)\b/)[0]);
    if (only) {
      actions.push({ id: 'personalization.accessory-only', accessory, color: found?.color.hex, label: found?.color.label });
      labels.push(`solo ${label}${found ? ` ${found.color.label}` : ''}`);
    } else {
      actions.push({
        id: 'personalization.accessory', accessory, enabled: !off,
        color: off ? undefined : found?.color.hex, label: off ? undefined : found?.color.label,
      });
      labels.push(off ? `${label} tolto` : `${label}${found ? ` ${found.color.label}` : ''}`);
    }
    consume(word);
    if (found) consume(found.phrase);
  }

  // Parti colorate: cerca colore vicino alla parte, così "maschera blu
  // notte, occhi ciano" produce due azioni distinte.
  for (const [part, label, words] of PART_WORDS) {
    const word = words.find((candidate) => hasPhrase(rest.trim(), candidate));
    if (!word) continue;
    if (part === 'mask' && maskType) continue;
    if (part === 'eyes' && /occhi (tondi|felici)/.test(text)) continue;
    const start = rest.indexOf(` ${word} `);
    const window = rest.slice(Math.max(0, start - 18), start + word.length + 42);
    const found = findColor(window);
    if (found) {
      actions.push({ id: 'personalization.color', part, color: found.color.hex, label: found.color.label });
      labels.push(`${label} ${found.color.label}`);
      consume(word); consume(found.phrase);
    } else if (/(cambia|metti|colore|rendila|rendilo|falla|fallo)/.test(text) && actions.length === 0) {
      return { status: 'clarify', reply: `Di che colore vuoi ${label === 'tuta' ? 'la tuta' : label === 'maschera' ? 'la maschera' : `il ${label}`}?`, toneKind: 'error' };
    }
  }

  const proportion = proportionAction(text);
  if (proportion && !actions.some((a) => a.id === 'personalization.proportion')) {
    actions.push(proportion.action); labels.push(proportion.label);
  }

  // Ambienti / preset / stanza / scena / fumetto.
  for (const [background, label, phrases] of BACKGROUNDS) {
    if (phrases.some((phrase) => hasPhrase(text, phrase)) &&
        /(vai|ambiente|sfondo|metti|portami|studio moderno|salotto|camera|giardino|parco|spiaggia|montagna|neve|spazio|scuola|castello|caffetteria|biblioteca)/.test(text)) {
      actions.push({ id: 'personalization.background', background });
      labels.push(label);
      break;
    }
  }
  if (!actions.some((a) => a.id === 'personalization.background')) {
    if (/sfondo originale|ambiente originale/.test(text)) {
      actions.push({ id: 'personalization.original-background' }); labels.push('sfondo originale');
    } else {
      const preset = text.match(/(?:sfondo|preset) (azzurro morbido|rosa pastello|notte stellata|verde natura|tramonto caldo|azzurro|rosa|notte|verde|tramonto)/);
      if (preset) {
        const map: Record<string, PresetId> = {
          'azzurro morbido': 'azzurro', 'rosa pastello': 'rosa', 'notte stellata': 'notte',
          'verde natura': 'verde', 'tramonto caldo': 'tramonto',
        };
        const value = map[preset[1]] || preset[1] as PresetId;
        actions.push({ id: 'personalization.preset', preset: value }); labels.push(`sfondo ${preset[1]}`);
      }
    }
  }
  if (hasPhrase(text, 'stanza')) {
    const light = /notte/.test(text) ? 'notte' : /giorno/.test(text) ? 'giorno' : undefined;
    const variant = /rosa/.test(text) ? 'rosa' : /azzurra/.test(text) ? 'azzurra' : undefined;
    if (!actions.some((a) => a.id === 'personalization.background')) {
      actions.push({ id: 'personalization.room', light, variant });
      labels.push(`stanza${light ? ` di ${light}` : ''}${variant ? ` ${variant}` : ''}`);
    }
  }
  const scene = text.match(/(?:grandezza in scena|in scena) (automatica|grande|media|piccola|piccolo|medio)/);
  if (scene) {
    const size = scene[1] === 'piccolo' ? 'piccola' : scene[1] === 'medio' ? 'media' : scene[1] as 'automatica' | 'grande' | 'media' | 'piccola';
    actions.push({ id: 'personalization.scene-size', size }); labels.push(`grandezza in scena ${size}`);
  }
  if (/fumetto/.test(text) && /(accendi|mostra|metti)/.test(text)) {
    actions.push({ id: 'personalization.comic', enabled: true }); labels.push('fumetto acceso');
  } else if (/fumetto/.test(text) && /(spegni|nascondi|togli)/.test(text)) {
    actions.push({ id: 'personalization.comic', enabled: false }); labels.push('fumetto spento');
  }
  const emotion = text.match(/simbolo (cuore|stella|felicita|curiosita|sorpresa|pensiero|affetto|sonno|ascolto|comprensione|tristezza|nessuno)/);
  if (emotion) {
    const value = emotion[1] === 'cuore' ? 'affetto' : emotion[1] === 'stella' ? 'felicita' : emotion[1];
    actions.push({ id: 'personalization.emotion', emotion: value }); labels.push(`simbolo ${emotion[1]}`);
  }

  for (const [motion, label, words] of MOTIONS) {
    if (words.some((word) => hasPhrase(text, word))) {
      actions.push({ id: 'motion.play', motion }); labels.push(label); break;
    }
  }

  if (actions.length) {
    const occurrence = (action: VoiceAction): number => {
      const terms: string[] = [];
      if (action.id === 'personalization.color') terms.push(PART_WORDS.find(([id]) => id === action.part)?.[2][0] || action.label);
      else if (action.id === 'personalization.accessory' || action.id === 'personalization.accessory-only') {
        terms.push(ACCESSORY_WORDS.find(([id]) => id === action.accessory)?.[2][0] || '');
      } else if (action.id === 'motion.play') {
        terms.push(MOTIONS.find(([id]) => id === action.motion)?.[2][0] || '');
      } else if (action.id === 'personalization.background') terms.push('studio moderno', 'spiaggia', 'ambiente');
      const found = terms.map((term) => term ? text.indexOf(term) : -1).filter((i) => i >= 0);
      return found.length ? Math.min(...found) : 999;
    };
    const paired = actions.map((action, i) => ({ action, label: labels[i], at: occurrence(action), i }))
      .sort((a, b) => a.at - b.at || a.i - b.i);
    actions.splice(0, actions.length, ...paired.map((item) => item.action));
    labels.splice(0, labels.length, ...paired.map((item) => item.label));
    if (actions.length > 3) {
      return { status: 'clarify', reply: 'Sono più di tre azioni: dimmene al massimo tre alla volta, così non sbaglio.', toneKind: 'error' };
    }
    const onlyMotion = actions.length === 1 && actions[0].id === 'motion.play';
    return {
      status: 'actions', actions,
      reply: onlyMotion ? `${labels[0][0].toUpperCase() + labels[0].slice(1)}!` : `Fatto: ${labels.join(', ')}.`,
      toneKind: 'completed',
    };
  }

  if (/^(?:metti|cambia|rendilo|rendila|falla|fallo)\b/.test(text) && findColor(text)) {
    return { status: 'clarify', reply: 'Quale parte vuoi colorare: tuta, maschera, bordo, occhi o un accessorio?', toneKind: 'error' };
  }
  if (/cambia (?:il )?colore/.test(text)) {
    return { status: 'clarify', reply: 'Quale parte e di che colore? Per esempio: “tuta rosso corallo”.', toneKind: 'error' };
  }
  if (/^(?:vai|apri|portami)(?: allo| alla| a| in)? studio$/.test(text)) {
    return { status: 'clarify', reply: 'Intendi la sezione Studio con storie e quiz, lo Studio moderno o lo Studio domestico? Di’ “apri studio storie” per la sezione.', toneKind: 'error' };
  }
  return null;
}

function parseSingle(original: string, context: VoiceContext): ParseResult {
  const text = normalizeVoiceText(original);
  if (!text) return { status: 'none' };

  const config = parseConfiguration(original, text);
  if (config) return config;

  const correction = text.match(/^(?:no,? )?(?:intendevo|volevo) (.+)$/) ||
    text.match(/^non .+,? (?:ma )?(.+)$/);
  if (correction && context.lastColorPart) {
    const found = findColor(normalizeVoiceText(correction[1]));
    if (found) {
      const part = context.lastColorPart;
      if (part === 'iris' || part === 'hair') {
        return {
          status: 'actions',
          actions: [{ id: part === 'iris' ? 'personalization.iris' : 'personalization.hair', color: found.color.hex, label: found.color.label }],
          reply: `Corretto: ${part === 'iris' ? 'iride' : 'capelli'} ${found.color.label}.`, toneKind: 'completed',
        };
      }
      if (['bow', 'cap', 'glasses', 'star', 'heart', 'headphones', 'scarf'].includes(part)) {
        return {
          status: 'actions',
          actions: [{ id: 'personalization.accessory', accessory: part as AccessoryId, enabled: true, color: found.color.hex, label: found.color.label }],
          reply: `Corretto: accessorio ${found.color.label}.`, toneKind: 'completed',
        };
      }
      return {
        status: 'actions',
        actions: [{ id: 'personalization.color', part: part as ColorPart, color: found.color.hex, label: found.color.label }],
        reply: `Corretto: ${found.color.label}.`, toneKind: 'completed',
      };
    }
  }

  if (/^(annulla|torna come prima|colore precedente|ripristina precedente|undo)$/.test(text)) {
    if (!context.hasUndo) {
      return { status: 'clarify', reply: 'Non ho una modifica recente da annullare.', toneKind: 'error' };
    }
    return { status: 'actions', actions: [{ id: 'context.undo' }], reply: 'Annullato: torno come prima.', toneKind: 'completed' };
  }
  const adjust = text.match(/^(?:un po )?(?:piu|ancora piu) (chiaro|chiara|scuro|scura|saturo|satura|desaturato|desaturata|spento|spenta)$/);
  if (adjust) {
    if (!context.lastColorPart) {
      return { status: 'clarify', reply: 'Prima dimmi quale colore cambiare, per esempio “tuta rossa”.', toneKind: 'error' };
    }
    const map: Record<string, 'lighter' | 'darker' | 'saturated' | 'desaturated'> = {
      chiaro: 'lighter', chiara: 'lighter', scuro: 'darker', scura: 'darker',
      saturo: 'saturated', satura: 'saturated', desaturato: 'desaturated',
      desaturata: 'desaturated', spento: 'desaturated', spenta: 'desaturated',
    };
    return {
      status: 'actions', actions: [{ id: 'context.adjust-color', adjustment: map[adjust[1]] }],
      reply: `Rendo l’ultimo colore più ${adjust[1]}.`, toneKind: 'completed',
    };
  }
  if (/^(ancora|di nuovo|ripeti)$/.test(text)) {
    if (!context.hasRepeatable) {
      return { status: 'clarify', reply: 'Non ho un’azione recente da ripetere in sicurezza.', toneKind: 'error' };
    }
    return { status: 'actions', actions: [{ id: 'context.again' }], reply: 'Ancora una volta.', toneKind: 'completed' };
  }

  const help = parseHelp(text, context);
  if (help) return help;

  const negated = /^(non|mai)\b/.test(text) && !/^non voglio (?:il|la|gli|le|i) (fiocco|cappellino|cappello|occhiali|stellina|cuoricino|cuffie|sciarpa)\b/.test(text);
  if (negated && /(apri|metti|cambia|balla|saluta|salta|vai|accendi|tuta|maschera|occhiali|cappellino|fiocco)/.test(text)) {
    return { status: 'negated', reply: 'Va bene, non lo faccio.', toneKind: 'neutral' };
  }

  const archive = parseMicroArchive(text);
  if (archive) return archive;

  const micro = parseMicroInteraction(original);
  if (micro.status === 'action') {
    return {
      status: 'actions',
      actions: [{ id: 'micro.play', microId: micro.interaction.id }],
      reply: micro.reply,
      toneKind: 'completed',
    };
  }
  if (micro.status === 'clarify') {
    return { status: 'clarify', reply: micro.reply, toneKind: 'error' };
  }
  if (micro.status === 'negated') {
    return { status: 'negated', reply: micro.reply, toneKind: 'neutral' };
  }

  if (/^(non|mai) (connettere|connetti|collegare|collega|attivare|attiva) (l )?ia locale$/.test(text)) {
    return { status: 'negated', reply: 'Va bene, non connetto l’IA locale.', toneKind: 'neutral' };
  }
  if (/^(connetti|collega|attiva) (l )?ia locale$/.test(text)
    || text === 'connetti il modello locale') {
    return { status: 'actions', actions: [{ id: 'local-ai.connect' }],
      reply: 'Accendo l’IA locale e provo la connessione sul telefono.', toneKind: 'completed' };
  }

  // Una micro-interazione dentro una sequenza va gestita dal parser di
  // sequenza: il parser personalizzazione non deve ignorarla in silenzio.
  if (/[,;]|\bpoi\b|\be\b/.test(text) && MICRO_INTERACTIONS.some((item) =>
    item.commands.some((command) => hasPhrase(text, normalizeMicroText(command))))) {
    return { status: 'none' };
  }

  const navigation = parseNavigation(text);
  if (navigation) return navigation;

  const personalization = parsePersonalization(text);
  if (personalization) return personalization;

  return { status: 'none' };
}

export function parseVoiceControl(original: string, context: VoiceContext = {}): ParseResult {
  const direct = parseSingle(original, context);
  if (direct.status === 'actions'
      && direct.actions.some((a) => a.id.startsWith('personalization.') || a.id === 'motion.play' || a.id === 'micro.play' || a.id === 'micro.archive')) {
    const chunks = original.split(/\s*(?:,|;|\be poi\b|\bpoi\b|\s+e\s+)\s*/i)
      .map((part) => part.trim()).filter(Boolean);
    if (chunks.length > 1) {
      for (const chunk of chunks) {
        if (/^(grazie|per favore|perfavore)$/i.test(chunk.trim())) continue;
        const parsedChunk = parseSingle(chunk, context);
        const chunkLooksCommand = /(fai|metti|togli|apri|chiudi|vai|cambia|accendi|spegni|balla|saluta|salta|pensa|cerca|inclina|guarda|stiracchia|sbadiglia|rannicchia|dormi|pollice|leggi|scrivi|mostra|dammi|rotolati|rialzati|annuisci|chiedi|lavoriamo|posa|anteprima|occhi|petto|risveglio|ricarica|medita|gratitudine|standby|focus|filtra|archivio|lotto|preferiti|recenti|diagnostica|sistema)/i.test(chunk);
        if ((parsedChunk.status === 'clarify' && chunkLooksCommand)
            || (parsedChunk.status === 'none' && chunkLooksCommand)) {
          return {
            status: 'clarify',
            reply: `Non ho capito “${chunk}”: non eseguo nessuna parte della sequenza.`,
            toneKind: 'error',
          };
        }
      }
    }
  }
  if (direct.status !== 'none') {
    if (direct.status === 'actions') {
      const validation = validateVoiceSequence(direct.actions);
      if (!validation.ok) return { status: 'clarify', reply: validation.error, toneKind: 'error' };
      if (validation.requiresTouch) {
        return { status: 'clarify', reply: 'Questa azione resta con il tuo tocco per sicurezza.', toneKind: 'error' };
      }
    }
    return direct;
  }

  // Sequenze semplici: virgole, "poi", "e poi", oppure " e " se entrambe le
  // parti sono comandi riconosciuti. Mai eseguire una parte in silenzio.
  const chunks = original.split(/\s*(?:,|;|\be poi\b|\bpoi\b|\s+e\s+)\s*/i).map((part) => part.trim()).filter(Boolean);
  let parts = chunks.length > 1 ? chunks : [];
  if (!parts.length && /\s+e\s+/i.test(original)) {
    parts = original.split(/\s+e\s+/i).map((part) => part.trim()).filter(Boolean);
  }
  if (parts.length < 2) return { status: 'none' };

  const actions: VoiceAction[] = [];
  const replies: string[] = [];
  for (const part of parts) {
    const parsed = parseSingle(part, context);
    if (parsed.status === 'negated') return parsed;
    if (parsed.status === 'clarify') {
      return { status: 'clarify', reply: `Non eseguo la sequenza: ${parsed.reply}`, toneKind: 'error' };
    }
    if (parsed.status === 'none') {
      // Una sequenza con una parte non capita non deve partire a metà, ma
      // una frase conversazionale con "e" resta al dialogo normale.
      const looksCommand = /(metti|togli|apri|chiudi|vai|cambia|balla|saluta|salta|look|tuta|maschera|occhiali|cappellino|pensa|cerca|inclina|guarda|stiracchia|sbadiglia|rannicchia|dormi|pollice|leggi|scrivi|mostra|dammi|rotolati|rialzati|annuisci|chiedi|lavoriamo|posa|anteprima|occhi|petto|risveglio|ricarica|medita|gratitudine|standby|focus|filtra|archivio|lotto|preferiti|recenti|diagnostica|sistema|fai)/i.test(original);
      return looksCommand
        ? { status: 'clarify', reply: `Non ho capito “${part}”: non eseguo nessuna parte della sequenza.`, toneKind: 'error' }
        : { status: 'none' };
    }
    if (parsed.actions.some((action) => action.id.startsWith('configuration.') || action.id === 'context.undo')) {
      return { status: 'clarify', reply: 'Configurazioni e annulla vanno detti da soli, così li gestisco in sicurezza.', toneKind: 'error' };
    }
    actions.push(...parsed.actions);
    replies.push(parsed.reply.replace(/^Fatto: /, '').replace(/\.$/, ''));
  }
  if (actions.length > 3) {
    return { status: 'clarify', reply: 'Sono più di tre azioni: dimmene al massimo tre alla volta, così non sbaglio.', toneKind: 'error' };
  }
  const validation = validateVoiceSequence(actions);
  if (!validation.ok) return { status: 'clarify', reply: validation.error, toneKind: 'error' };
  return {
    status: 'actions', actions,
    reply: `Fatto: ${replies.join('; ')}.`,
    toneKind: actions.some((a) => a.id.startsWith('personalization.') || a.id === 'motion.play' || a.id === 'micro.play' || a.id === 'micro.archive') ? 'completed' : 'neutral',
  };
}
