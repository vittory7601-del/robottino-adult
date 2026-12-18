// Motore compositivo delle micro-interazioni Robottino Adult: lotto A (30) + lotto B (32).
// Registro puro e testabile: nessun DOM, storage, rete o selettore arbitrario.
// Gli atlanti sono riferimenti di posa/stato; il personaggio approvato non cambia.

export type MicroCategory = 'ascolto-ia' | 'espressioni-petto' | 'micro-gesti' | 'assistenza-sistema' | 'scrivania-oggetti' | 'corpo-cooperazione';
export type MicroExpression = 'felice' | 'calmo' | 'sorpreso' | 'triste' | 'ascolta' | 'parla';
export type MicroMotion = 'idle' | 'wave' | 'walking' | 'dance' | 'jump' | 'yes' | 'no' | 'bow' | 'sitting' | 'bravo' | 'hug';
export type MicroPose =
  | 'none' | 'listen' | 'listen-continuous' | 'think' | 'think-deep' | 'search'
  | 'ready' | 'confused' | 'offline' | 'happy' | 'focused' | 'surprised'
  | 'curious' | 'shy' | 'sleepy' | 'chest-pulse' | 'chest-success'
  | 'head-tilt' | 'look-side' | 'stretch' | 'yawn' | 'curl' | 'sleep-sitting'
  | 'sleep-lying' | 'thumb-up' | 'timer' | 'timer-done' | 'reminder'
  | 'goal' | 'update' | 'error'
  | 'idea' | 'messages' | 'music' | 'calendar' | 'reading' | 'writing'
  | 'pen' | 'coffee-cup' | 'laptop' | 'keyboard' | 'mouse' | 'sticky-note'
  | 'plant' | 'lamp' | 'coffee-break' | 'desk-focus' | 'show-object'
  | 'work-together' | 'tiny-steps' | 'pointing' | 'bending' | 'three-quarter'
  | 'look-back' | 'sit-edge' | 'head-hands' | 'rolling' | 'getting-up'
  | 'high-five' | 'caress' | 'hug-affection' | 'slow-nod' | 'apology';
export type MicroSymbol =
  | 'none' | 'waves' | 'waves-continuous' | 'dots' | 'idea' | 'search' | 'check'
  | 'question' | 'offline' | 'sparkle' | 'focus' | 'surprise' | 'curiosity'
  | 'heart' | 'sleep' | 'chest' | 'success' | 'tilt' | 'look' | 'stretch'
  | 'yawn' | 'curl' | 'thumb' | 'timer' | 'bell' | 'goal' | 'update' | 'error'
  | 'bulb' | 'message' | 'music' | 'calendar' | 'book' | 'notebook' | 'pen'
  | 'coffee' | 'laptop' | 'keyboard' | 'mouse' | 'sticky' | 'plant' | 'lamp'
  | 'coffee-break' | 'desk' | 'object' | 'together' | 'steps' | 'point'
  | 'bend' | 'turn' | 'look-back' | 'edge' | 'head-hands' | 'roll' | 'rise'
  | 'high-five' | 'caress' | 'affection' | 'nod' | 'apology';
export type MicroObject =
  | 'none' | 'bulb' | 'message' | 'music' | 'calendar' | 'book' | 'notebook'
  | 'pen' | 'coffee' | 'laptop' | 'keyboard' | 'mouse' | 'sticky' | 'plant'
  | 'lamp' | 'coffee-break' | 'desk' | 'object';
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
  object: MicroObject;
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

const OBJECT_SYMBOLS: readonly string[] = [
  'bulb','message','music','calendar','book','notebook','pen','coffee',
  'laptop','keyboard','mouse','sticky','plant','lamp','coffee-break','desk','object',
];
const seed = (value: Seed): MicroInteraction => ({
  id: value[0], category: value[1], atlasRef: value[2], name: value[3],
  description: value[4], expression: value[5], motion: value[6], pose: value[7],
  chest: value[8], symbol: value[9],
  object: (OBJECT_SYMBOLS.includes(value[9]) ? value[9] : 'none') as MicroObject,
  emotion: value[10], durationMs: value[11],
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
  // Lotto B — scrivania e oggetti (18). Oggetti 2D leggeri a lato, mai sul volto/corpo.
  seed(['desk.idea','scrivania-oggetti','010/251-400','Idea','Lampadina luminosa a lato e gesto Bravo per un’idea appena trovata.','felice','bravo','idea','success','bulb','comprensione',6000,'once','allegro',['ho un idea','mostra un idea','lampadina idea','fai idea'],'comando',48]),
  seed(['desk.messages','scrivania-oggetti','011/101-250','Messaggi','Busta discreta a lato; anteprima esplicita, non finge messaggi reali.','ascolta','idle','messages','pulse','message','ascolto',6000,'once','neutro',['mostra messaggi','stato messaggi','fai messaggi','messaggi robottino'],'comando',46]),
  seed(['desk.music','scrivania-oggetti','012/251-400','Musica','Nota musicale e dondolio leggero; solo anteprima o musica reale se presente.','felice','dance','music','warm','music','felicita',7000,'pulse','allegro',['fai musica','mostra musica','nota musicale','suona musica'],'comando',46]),
  seed(['desk.calendar','scrivania-oggetti','014/551-700','Calendario','Calendario a lato per agenda e date, senza inventare eventi.','ascolta','idle','calendar','pulse','calendar','pensiero',6000,'once','neutro',['mostra calendario','stato calendario','fai calendario','calendario robottino'],'comando',46]),
  seed(['desk.reading','scrivania-oggetti','017/251-400','Lettura con libro','Libro aperto a lato e postura attenta di lettura.','calmo','sitting','reading','warm','book','pensiero',8000,'pulse','calmo',['leggi un libro','lettura con libro','mostra libro','fai lettura'],'comando',46]),
  seed(['desk.writing','scrivania-oggetti','018/251-400','Scrittura sul quaderno','Quaderno a lato e postura composta di scrittura.','calmo','sitting','writing','pulse','notebook','pensiero',8000,'pulse','neutro',['scrivi sul quaderno','scrittura sul quaderno','mostra quaderno','fai scrittura'],'comando',46]),
  seed(['desk.pen','scrivania-oggetti','251-400','Penna','Penna discreta a lato, pronta a scrivere o indicare una nota.','ascolta','idle','pen','normal','pen','curiosita',6000,'once','neutro',['mostra penna','fai penna','penna robottino','prendi la penna'],'comando',44]),
  seed(['desk.coffee-cup','scrivania-oggetti','020/251-400','Tazza di caffè','Tazza calda a lato con vapore leggero.','felice','idle','coffee-cup','warm','coffee','felicita',7000,'pulse','calmo',['mostra tazza','tazza di caffe','fai caffe','prendi il caffe'],'comando',44]),
  seed(['desk.laptop','scrivania-oggetti','251-400','Laptop','Piccolo laptop a lato per lavoro e ricerca esplicita.','ascolta','sitting','laptop','pulse','laptop','pensiero',8000,'pulse','neutro',['mostra laptop','fai laptop','laptop robottino','usa il laptop'],'comando',46]),
  seed(['desk.keyboard','scrivania-oggetti','251-400','Tastiera','Tastiera leggera a lato e ritmo composto di digitazione.','calmo','sitting','keyboard','pulse','keyboard','pensiero',7000,'pulse','neutro',['mostra tastiera','fai tastiera','tastiera robottino','scrivi alla tastiera'],'comando',44]),
  seed(['desk.mouse','scrivania-oggetti','251-400','Mouse','Mouse discreto a lato con piccolo movimento laterale.','ascolta','idle','mouse','normal','mouse','curiosita',6000,'once','neutro',['mostra mouse','fai mouse','mouse robottino','usa il mouse'],'comando',44]),
  seed(['desk.sticky-note','scrivania-oggetti','701-850','Nota post-it','Post-it a lato per ricordare un’idea, senza salvare dati da solo.','felice','idle','sticky-note','warm','sticky','comprensione',6000,'once','neutro',['mostra post it','nota post it','fai post it','mostra nota adesiva'],'comando',44]),
  seed(['desk.plant','scrivania-oggetti','098/251-400','Pianta','Piantina a lato e cura calma dell’ambiente.','calmo','idle','plant','warm','plant','affetto',7000,'pulse','calmo',['mostra pianta','fai pianta','pianta robottino','cura la pianta'],'comando',44]),
  seed(['desk.lamp','scrivania-oggetti','251-400','Lampada','Lampada calda a lato per lettura e concentrazione serale.','calmo','idle','lamp','warm','lamp','pensiero',7000,'pulse','calmo',['mostra lampada','fai lampada','lampada robottino','accendi la lampada'],'comando',44]),
  seed(['desk.coffee-break','scrivania-oggetti','551-700','Pausa caffè','Seduto rilassato con tazza a lato, solo su richiesta di Betty.','felice','sitting','coffee-break','warm','coffee-break','felicita',9000,'pulse','calmo',['pausa caffe','fai pausa caffe','pausa con caffe','riposo caffe'],'comando',44]),
  seed(['desk.focus','scrivania-oggetti','251-400','Concentrazione alla scrivania','Postura composta e scrivania discreta a lato per lavorare con calma.','ascolta','sitting','desk-focus','pulse','desk','pensiero',8000,'pulse','neutro',['concentrazione alla scrivania','concentrati alla scrivania','lavoro alla scrivania','focus scrivania'],'comando',47]),
  seed(['desk.show-object','scrivania-oggetti','701-850','Mostra oggetto','Gesto Bravo e oggetto luminoso a lato, senza coprire il corpo.','felice','bravo','show-object','success','object','comprensione',6000,'once','allegro',['mostra oggetto','mostra un oggetto','presenta oggetto','fai mostra oggetto'],'comando',46]),
  seed(['desk.work-together','scrivania-oggetti','701-850','Lavoro insieme','Simbolo di cooperazione e postura attenta per lavorare insieme.','felice','idle','work-together','pulse','together','affetto',7000,'pulse','incoraggiante',['lavoriamo insieme','lavoro insieme','facciamolo insieme','collaboriamo'],'comando',47]),

  // Lotto B — corpo e cooperazione (14). Nessuna mano umana realistica sul corpo.
  seed(['body.tiny-steps','corpo-cooperazione','251-400','Passettini','Piccoli spostamenti laterali con movimento Cammina esistente.','felice','walking','tiny-steps','normal','steps','felicita',6000,'once','allegro',['fai passettini','passettini','piccoli passi','cammina a passettini'],'comando',45]),
  seed(['body.pointing','corpo-cooperazione','251-400','Indica','Braccio Bravo e freccia discreta per indicare a lato.','ascolta','bravo','pointing','normal','point','curiosita',6000,'once','neutro',['indica','indica a lato','braccio allungato','mostra con il braccio'],'comando',45]),
  seed(['body.bending','corpo-cooperazione','251-400','Piegamento','Piegamento morbido in avanti con inchino esistente.','calmo','bow','bending','normal','bend','calmo',6000,'once','calmo',['piegati','fai un piegamento','piegamento','chinati in avanti'],'comando',45]),
  seed(['body.three-quarter','corpo-cooperazione','251-400','Tre quarti','Postura ruotata di tre quarti, sempre intero in primo piano.','ascolta','idle','three-quarter','normal','turn','curiosita',6000,'once','neutro',['mettiti di tre quarti','posa tre quarti','tre quarti'],'comando',44]),
  seed(['body.look-back','corpo-cooperazione','251-400','Guarda indietro','Spostamento e rotazione leggera come per voltarsi indietro.','sorpreso','idle','look-back','normal','look-back','curiosita',6000,'once','neutro',['guarda indietro','voltati indietro','guardati alle spalle','sguardo indietro'],'comando',45]),
  seed(['body.sit-edge','corpo-cooperazione','251-400','Seduto sul bordo','Seduto più in basso con simbolo del bordo, piedi e corpo interi.','calmo','sitting','sit-edge','warm','edge','calmo',8000,'pulse','calmo',['siediti sul bordo','seduto sul bordo','siedi sul bordo','bordo seduto'],'comando',44]),
  seed(['body.head-hands','corpo-cooperazione','251-400','Testa tra le mani','Postura raccolta e simbolo mani discrete, senza mani umane sul volto.','triste','sitting','head-hands','dim','head-hands','tristezza',7000,'once','incoraggiante',['testa tra le mani','metti la testa tra le mani','fai testa tra le mani','mani sulla testa'],'comando',45]),
  seed(['body.rolling','corpo-cooperazione','251-400','Rotolamento','Rotazione temporanea ampia ma controllata, proporzioni invariate.','felice','idle','rolling','warm','roll','felicita',7000,'once','allegro',['rotolati','fai un rotolamento','rotolamento','gira rotolando'],'comando',45]),
  seed(['body.getting-up','corpo-cooperazione','251-400','Rialzarsi','Salto piccolo e postura eretta come per rialzarsi.','felice','jump','getting-up','success','rise','felicita',6000,'once','incoraggiante',['rialzati','fai rialzarsi','alzati in piedi','rimettiti in piedi'],'comando',46]),
  seed(['coop.high-five','corpo-cooperazione','701-850','Cinque','Mano Bravo e simbolo cinque a lato; anteprima/comando, nessuna mano umana.','felice','bravo','high-five','success','high-five','felicita',6000,'once','allegro',['dammi il cinque','fai il cinque','cinque robottino','batti il cinque'],'comando',48]),
  seed(['coop.caress','corpo-cooperazione','701-850','Carezza','Cuore piccolo e postura dolce; anteprima/comando senza mani sul corpo.','calmo','bow','caress','warm','caress','affetto',7000,'pulse','calmo',['fai una carezza','carezza robottino','mostra carezza','carezza dolce'],'comando',47]),
  seed(['coop.hug-affection','corpo-cooperazione','701-850','Abbraccio affetto','Abbraccio esistente con cuore discreto a lato.','felice','hug','hug-affection','warm','affection','affetto',7000,'once','calmo',['abbraccio affetto','abbraccio con cuore','fai abbraccio affetto','abbraccio dolce'],'comando',48]),
  seed(['body.slow-nod','corpo-cooperazione','251-400','Annuisce piano','Sì lento e composto con simbolo di conferma.','calmo','yes','slow-nod','normal','nod','comprensione',6000,'once','calmo',['annuisci piano','annuisce piano','fai si piano','annuisci lentamente'],'comando',44]),
  seed(['body.apology','corpo-cooperazione','701-850','Scusa','Inchino piccolo e simbolo scusa, tono incoraggiante.','triste','bow','apology','warm','apology','affetto',6000,'once','incoraggiante',['chiedi scusa','fai scusa','scusati robottino','mostra scusa'],'comando',46]),

];

export const MICRO_IDS = MICRO_INTERACTIONS.map((item) => item.id);
export const MICRO_BY_ID = new Map(MICRO_INTERACTIONS.map((item) => [item.id, item]));
export const MICRO_CATEGORIES: Array<{ id: MicroCategory; label: string }> = [
  { id: 'ascolto-ia', label: 'Ascolto e IA' },
  { id: 'espressioni-petto', label: 'Espressioni e petto' },
  { id: 'micro-gesti', label: 'Micro-gesti' },
  { id: 'assistenza-sistema', label: 'Assistenza e sistema' },
  { id: 'scrivania-oggetti', label: 'Scrivania e oggetti' },
  { id: 'corpo-cooperazione', label: 'Corpo e cooperazione' },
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
  [/^(?:scrivi|scrivere)$/, 'Vuoi scrittura sul quaderno, penna, tastiera o nota post-it?'],
  [/^(?:caffe|il caffe)$/, 'Vuoi la tazza di caffè o la pausa caffè?'],
  [/^(?:leggi|leggere)$/, 'Vuoi la lettura con libro o mostrare un messaggio?'],
  [/^(?:abbraccio|abbracciami)$/, 'Vuoi l’abbraccio normale o l’abbraccio affetto con il cuore?'],
];

export function parseMicroInteraction(original: string): MicroParseResult {
  const text = normalizeMicroText(original);
  if (!text) return { status: 'none' };
  const negatedBody = text.replace(/^(non|mai)\s+/, '');
  const negated = /^(non|mai)\b/.test(text) && MICRO_INTERACTIONS.some((item) =>
    item.commands.some((command) => {
      const normalized = normalizeMicroText(command);
      return negatedBody === normalized || negatedBody.startsWith(`${normalized} `);
    }));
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
