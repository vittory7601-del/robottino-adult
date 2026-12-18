// Motore compositivo delle micro-interazioni Robottino Adult: lotti A (30) + B (32) + C (32) + D (32) + E (32), archivio F consultabile.
// Registro puro e testabile: nessun DOM, storage, rete o selettore arbitrario.
// Gli atlanti sono riferimenti di posa/stato; il personaggio approvato non cambia.

export type MicroCategory = 'ascolto-ia' | 'espressioni-petto' | 'micro-gesti' | 'assistenza-sistema' | 'scrivania-oggetti' | 'corpo-cooperazione' | 'visiera-petto' | 'routine-assistenza' | 'ia-voce' | 'tocco-cooperazione' | 'diagnostica-sistema';
export type MicroLot = 'A' | 'B' | 'C' | 'D' | 'E';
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
  | 'high-five' | 'caress' | 'hug-affection' | 'slow-nod' | 'apology'
  | 'wink' | 'relaxed-eyes' | 'sparkle-eyes' | 'sleep-eyes' | 'worried-eyes'
  | 'determined-eyes' | 'chest-loading' | 'chest-gentle-alert' | 'chest-warm-light'
  | 'chest-waves' | 'chest-heart' | 'chest-pause'
  | 'wake-up' | 'good-morning' | 'night-standby' | 'recharge' | 'eye-break'
  | 'movement-break' | 'focus-mode' | 'deep-focus' | 'water-reminder'
  | 'posture-reminder' | 'activity-start' | 'activity-done' | 'list-done'
  | 'calendar-today' | 'appointment-soon' | 'calm-evening' | 'goodnight'
  | 'guided-breathing' | 'meditation' | 'gratitude'
  | 'audio-waves' | 'data-processing' | 'chart-analysis' | 'waiting-data'
  | 'sync-preview' | 'translation' | 'summary' | 'checklist-ready'
  | 'answer-progress' | 'prompt-received' | 'gentle-debug' | 'ai-connected'
  | 'ai-thinking-symbol' | 'voice-ready' | 'microphone-off' | 'voice-output'
  | 'touch-head' | 'touch-hand' | 'touch-chest' | 'slow-caress'
  | 'high-five-high' | 'handshake' | 'side-hug' | 'gentle-lift'
  | 'sticky-together' | 'point-together' | 'teamwork' | 'pass-object'
  | 'receive-object' | 'applause-together' | 'encouragement' | 'comfort'
  | 'system-online' | 'system-offline' | 'wifi-weak' | 'connection-returned'
  | 'update-progress' | 'update-complete' | 'restart-pose' | 'maintenance-preview'
  | 'system-check' | 'sensors-preview' | 'camera-ready' | 'microphone-denied'
  | 'battery-preview' | 'energy-saving' | 'local-memory' | 'backup-ready'
  | 'importing' | 'exporting' | 'storage-space' | 'network-error' | 'voice-error'
  | 'retry' | 'recovery-complete' | 'airplane-preview' | 'app-install'
  | 'local-sync' | 'privacy-shield' | 'secure-key' | 'access-denied'
  | 'long-loading' | 'patient-wait' | 'system-ready';
export type MicroSymbol =
  | 'none' | 'waves' | 'waves-continuous' | 'dots' | 'idea' | 'search' | 'check'
  | 'question' | 'offline' | 'sparkle' | 'focus' | 'surprise' | 'curiosity'
  | 'heart' | 'sleep' | 'chest' | 'success' | 'tilt' | 'look' | 'stretch'
  | 'yawn' | 'curl' | 'thumb' | 'timer' | 'bell' | 'goal' | 'update' | 'error'
  | 'bulb' | 'message' | 'music' | 'calendar' | 'book' | 'notebook' | 'pen'
  | 'coffee' | 'laptop' | 'keyboard' | 'mouse' | 'sticky' | 'plant' | 'lamp'
  | 'coffee-break' | 'desk' | 'object' | 'together' | 'steps' | 'point'
  | 'bend' | 'turn' | 'look-back' | 'edge' | 'head-hands' | 'roll' | 'rise'
  | 'high-five' | 'caress' | 'affection' | 'nod' | 'apology'
  | 'wink' | 'relaxed-eyes' | 'sparkle-eyes' | 'sleep-eyes' | 'worried-eyes'
  | 'determined-eyes' | 'chest-loading' | 'chest-gentle-alert' | 'chest-warm-light'
  | 'chest-waves' | 'chest-heart' | 'chest-pause'
  | 'sunrise' | 'morning' | 'night-standby' | 'battery' | 'eye-break'
  | 'movement-break' | 'do-not-disturb' | 'deep-focus' | 'water' | 'posture'
  | 'activity-start' | 'activity-done' | 'list-done' | 'calendar-today'
  | 'appointment' | 'calm-evening' | 'goodnight' | 'breathing' | 'meditation'
  | 'gratitude' | 'audio-waves' | 'data-processing' | 'chart' | 'waiting-data'
  | 'sync' | 'translation' | 'summary' | 'checklist' | 'answer-progress'
  | 'prompt' | 'debug' | 'ai-connected' | 'ai-thinking' | 'voice-ready'
  | 'microphone-off' | 'speaker' | 'touch-head' | 'touch-hand' | 'touch-chest'
  | 'slow-caress' | 'high-five-high' | 'handshake' | 'side-hug' | 'gentle-lift'
  | 'sticky-together' | 'point-together' | 'teamwork' | 'pass-object'
  | 'receive-object' | 'applause' | 'encouragement' | 'comfort'
  | 'system-online' | 'system-offline' | 'wifi-weak' | 'connection-returned'
  | 'update-progress' | 'update-complete' | 'restart-pose' | 'maintenance-preview'
  | 'system-check' | 'sensors-preview' | 'camera-ready' | 'microphone-denied'
  | 'battery-preview' | 'energy-saving' | 'local-memory' | 'backup-ready'
  | 'importing' | 'exporting' | 'storage-space' | 'network-error' | 'voice-error'
  | 'retry' | 'recovery-complete' | 'airplane-preview' | 'app-install'
  | 'local-sync' | 'privacy-shield' | 'secure-key' | 'access-denied'
  | 'long-loading' | 'patient-wait' | 'system-ready';
export type MicroObject =
  | 'none' | 'bulb' | 'message' | 'music' | 'calendar' | 'book' | 'notebook'
  | 'pen' | 'coffee' | 'laptop' | 'keyboard' | 'mouse' | 'sticky' | 'plant'
  | 'lamp' | 'coffee-break' | 'desk' | 'object'
  | 'sunrise' | 'morning' | 'night-standby' | 'battery' | 'eye-break'
  | 'movement-break' | 'do-not-disturb' | 'deep-focus' | 'water' | 'posture'
  | 'activity-start' | 'activity-done' | 'list-done' | 'calendar-today'
  | 'appointment' | 'calm-evening' | 'goodnight' | 'breathing' | 'meditation'
  | 'gratitude' | 'audio-waves' | 'data-processing' | 'chart' | 'waiting-data'
  | 'sync' | 'translation' | 'summary' | 'checklist' | 'answer-progress'
  | 'prompt' | 'debug' | 'ai-connected' | 'ai-thinking' | 'voice-ready'
  | 'microphone-off' | 'speaker' | 'touch-head' | 'touch-hand' | 'touch-chest'
  | 'slow-caress' | 'high-five-high' | 'handshake' | 'side-hug' | 'gentle-lift'
  | 'sticky-together' | 'point-together' | 'teamwork' | 'pass-object'
  | 'receive-object' | 'applause' | 'encouragement' | 'comfort'
  | 'system-online' | 'system-offline' | 'wifi-weak' | 'connection-returned'
  | 'update-progress' | 'update-complete' | 'restart-pose' | 'maintenance-preview'
  | 'system-check' | 'sensors-preview' | 'camera-ready' | 'microphone-denied'
  | 'battery-preview' | 'energy-saving' | 'local-memory' | 'backup-ready'
  | 'importing' | 'exporting' | 'storage-space' | 'network-error' | 'voice-error'
  | 'retry' | 'recovery-complete' | 'airplane-preview' | 'app-install'
  | 'local-sync' | 'privacy-shield' | 'secure-key' | 'access-denied'
  | 'long-loading' | 'patient-wait' | 'system-ready';
export type MicroChest = 'normal' | 'pulse' | 'success' | 'dim' | 'warm' | 'alert' | 'loading' | 'gentle-alert' | 'warm-light' | 'waves' | 'heart' | 'pause';
export type MicroTone = 'neutro' | 'allegro' | 'calmo' | 'incoraggiante' | 'serio';
export type MicroCircumstance =
  | 'comando' | 'ascolto-singolo' | 'ascolto-continuo' | 'pensiero' | 'pensiero-lungo'
  | 'ricerca-reale' | 'risposta-pronta' | 'non-capito' | 'ia-offline'
  | 'timer-in-corso' | 'timer-scaduto' | 'promemoria-scaduto' | 'completamento'
  | 'aggiornamento-pronto' | 'errore-recuperabile'
  | 'attivita-completata' | 'lista-completata' | 'respirazione-attiva'
  | 'pausa-occhi-attiva' | 'pausa-movimento-scaduta' | 'acqua-scaduta'
  | 'postura-scelta' | 'calendario-oggi-richiesto' | 'appuntamento-vicino'
  | 'focus-scelto' | 'caricamento-reale'
  | 'onde-audio-reali' | 'elaborazione-reale' | 'analisi-grafico-richiesta'
  | 'attesa-dati-reale' | 'sincronizzazione-anteprima' | 'traduzione-richiesta'
  | 'riassunto-richiesto' | 'checklist-pronta' | 'risposta-in-corso'
  | 'prompt-ricevuto' | 'debug-anteprima' | 'ia-connessa'
  | 'ia-pensa-simbolo' | 'voce-pronta' | 'microfono-spento'
  | 'voce-in-corso' | 'tocco-cooperazione-scelto'
  | 'online-reale' | 'offline-reale' | 'wifi-debole-anteprima'
  | 'connessione-tornata' | 'aggiornamento-in-corso' | 'aggiornamento-completato'
  | 'riavvio-anteprima' | 'manutenzione-anteprima' | 'controllo-sistema-scelto'
  | 'sensori-anteprima' | 'fotocamera-pronta-reale' | 'microfono-negato-reale'
  | 'batteria-anteprima' | 'risparmio-energia-scelto' | 'memoria-locale-reale'
  | 'backup-pronto-reale' | 'importazione-reale' | 'esportazione-reale'
  | 'spazio-dati-reale' | 'errore-rete-reale' | 'errore-voce-reale'
  | 'riprova-scelta' | 'recupero-completato' | 'aereo-anteprima'
  | 'installazione-reale' | 'sincronizzazione-locale-reale'
  | 'privacy-scelta' | 'chiave-sicura-scelta' | 'accesso-negato-reale'
  | 'caricamento-lungo-reale' | 'attesa-paziente-scelta' | 'sistema-pronto-reale';

export interface MicroInteraction {
  id: string;
  category: MicroCategory;
  lot: MicroLot;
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
  'sunrise','morning','night-standby','battery','eye-break','movement-break',
  'do-not-disturb','deep-focus','water','posture','activity-start','activity-done',
  'list-done','calendar-today','appointment','calm-evening','goodnight','breathing',
  'meditation','gratitude','audio-waves','data-processing','chart','waiting-data',
  'sync','translation','summary','checklist','answer-progress','prompt','debug',
  'ai-connected','ai-thinking','voice-ready','microphone-off','speaker',
  'touch-head','touch-hand','touch-chest','slow-caress','high-five-high',
  'handshake','side-hug','gentle-lift','sticky-together','point-together',
  'teamwork','pass-object','receive-object','applause','encouragement','comfort',
  'system-online','system-offline','wifi-weak','connection-returned',
  'update-progress','update-complete','restart-pose','maintenance-preview',
  'system-check','sensors-preview','camera-ready','microphone-denied',
  'battery-preview','energy-saving','local-memory','backup-ready',
  'importing','exporting','storage-space','network-error','voice-error',
  'retry','recovery-complete','airplane-preview','app-install',
  'local-sync','privacy-shield','secure-key','access-denied',
  'long-loading','patient-wait','system-ready',
];
const LOT_BY_CATEGORY: Record<MicroCategory, MicroLot> = {
  'ascolto-ia': 'A', 'espressioni-petto': 'A', 'micro-gesti': 'A',
  'assistenza-sistema': 'A', 'scrivania-oggetti': 'B', 'corpo-cooperazione': 'B',
  'visiera-petto': 'C', 'routine-assistenza': 'C', 'ia-voce': 'D',
  'tocco-cooperazione': 'D', 'diagnostica-sistema': 'E',
};
const seed = (value: Seed): MicroInteraction => ({
  id: value[0], category: value[1], lot: LOT_BY_CATEGORY[value[1]],
  atlasRef: value[2], name: value[3],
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

  // Lotto C — visiera e petto (12). La maschera Classica non viene ridisegnata:
  // espressione esistente + simbolo occhi/petto a lato e bagliore compositivo.
  seed(['visor.wink','visiera-petto','401-550','Occhi ammiccanti','Espressione felice, inclinazione giocosa e simbolo occhi ammiccanti a lato; maschera Classica invariata.','felice','idle','wink','warm','wink','felicita',6000,'once','allegro',['occhi ammiccanti','fai occhi ammiccanti','ammicca con gli occhi','occhiolino robottino'],'comando',42]),
  seed(['visor.relaxed-eyes','visiera-petto','401-550','Occhi socchiusi rilassati','Occhi rilassati rappresentati dal simbolo a lato, postura calma e respiro lento.','calmo','idle','relaxed-eyes','warm','relaxed-eyes','sonno',8000,'pulse','calmo',['occhi socchiusi','occhi rilassati','fai occhi socchiusi','sguardo rilassato'],'comando',42]),
  seed(['visor.sparkle-eyes','visiera-petto','401-550','Occhi scintillanti','Espressione felice e scintille a lato per meraviglia scelta, senza cambiare gli occhi della maschera.','felice','bravo','sparkle-eyes','success','sparkle-eyes','felicita',6000,'once','allegro',['occhi scintillanti','fai occhi scintillanti','sguardo scintillante','occhi con scintille'],'comando',42]),
  seed(['visor.sleep-eyes','visiera-petto','401-550','Occhi sonno --','Simbolo -- a lato, postura seduta e respiro lento; nessuna bocca aggiunta alla Classica.','calmo','sitting','sleep-eyes','warm','sleep-eyes','sonno',9000,'pulse','calmo',['occhi sonno','occhi trattini','fai occhi sonno','sguardo sonno'],'comando',42]),
  seed(['visor.worried-eyes','visiera-petto','401-550','Occhi preoccupati','Espressione triste e simbolo occhi preoccupati per un errore o un’anteprima scelta, senza rilevare umore.','triste','idle','worried-eyes','dim','worried-eyes','tristezza',6000,'once','incoraggiante',['occhi preoccupati','fai occhi preoccupati','sguardo preoccupato','faccia preoccupata'],'comando',42]),
  seed(['visor.determined-eyes','visiera-petto','401-550','Occhi determinati','Sguardo attento, postura composta e simbolo occhi determinati a lato.','ascolta','idle','determined-eyes','pulse','determined-eyes','comprensione',7000,'pulse','incoraggiante',['occhi determinati','fai occhi determinati','sguardo determinato','faccia determinata'],'comando',42]),
  seed(['chest.loading','visiera-petto','401-550','Petto caricamento','Simbolo >- con caricamento discreto, solo durante un’attesa reale o anteprima esplicita.','ascolta','idle','chest-loading','loading','chest-loading','pensiero',7000,'pulse','neutro',['petto caricamento','mostra caricamento petto','simbolo caricamento','fai petto caricamento'],'caricamento-reale',52]),
  seed(['chest.gentle-alert','visiera-petto','401-550','Petto allerta dolce','Bagliore ambrato morbido per richiamare attenzione senza allarmare.','sorpreso','idle','chest-gentle-alert','gentle-alert','chest-gentle-alert','sorpresa',6000,'pulse','serio',['petto allerta dolce','allerta dolce','mostra allerta dolce','fai allerta dolce'],'comando',50]),
  seed(['chest.warm-light','visiera-petto','401-550','Petto luce calda','Luce calda e calma sul petto, adatta a sera scelta o riposo.','calmo','idle','chest-warm-light','warm-light','chest-warm-light','affetto',8000,'pulse','calmo',['petto luce calda','luce calda petto','mostra luce calda','fai luce calda'],'comando',42]),
  seed(['chest.waves','visiera-petto','401-550','Petto onde','Onde luminose discrete dal simbolo >-, senza onde audio finte.','calmo','idle','chest-waves','waves','chest-waves','pensiero',7000,'pulse','calmo',['petto onde','onde sul petto','mostra petto onde','fai petto onde'],'comando',42]),
  seed(['chest.heart','visiera-petto','401-550','Petto cuore','Cuore luminoso a lato e bagliore affettuoso, maschera invariata.','felice','hug','chest-heart','heart','chest-heart','affetto',7000,'pulse','calmo',['petto cuore','cuore sul petto','mostra petto cuore','fai petto cuore'],'comando',44]),
  seed(['chest.pause','visiera-petto','401-550','Petto pausa','Simbolo pausa e luce tenue: anteprima scelta, non mette in pausa attività reali da solo.','calmo','sitting','chest-pause','pause','chest-pause','sonno',8000,'pulse','calmo',['petto pausa','pausa sul petto','mostra petto pausa','fai petto pausa'],'comando',42]),

  // Lotto C — routine scelta e assistenza quotidiana (20). Mai routine non
  // richiesta in saluto/aiuto: comando esplicito, anteprima o evento reale.
  seed(['routine.wake-up','routine-assistenza','551-700','Risveglio','Salto piccolo, sole a lato e luce calda come risveglio scelto da Betty.','felice','jump','wake-up','warm-light','sunrise','felicita',7000,'once','allegro',['mostra risveglio','fai risveglio','posa risveglio','svegliati robottino'],'comando',45]),
  seed(['routine.good-morning','routine-assistenza','551-700','Buongiorno scelto','Saluto con sole a lato solo quando Betty lo chiede esplicitamente.','felice','wave','good-morning','warm-light','morning','felicita',7000,'once','allegro',['mostra buongiorno','fai buongiorno scelto','posa buongiorno','buongiorno scelto'],'comando',45]),
  seed(['routine.night-standby','routine-assistenza','551-700','Standby notturno','Seduto, luce tenue e luna a lato; non spegne app o telefono.','calmo','sitting','night-standby','dim','night-standby','sonno',10000,'pulse','calmo',['standby notturno','mostra standby notturno','posa standby notturno','modalita notte robottino'],'comando',44]),
  seed(['routine.recharge','routine-assistenza','551-700','Ricarica / riposo energia','Batteria a lato e respiro lento; non dichiara una percentuale reale se il browser non la fornisce.','calmo','sitting','recharge','loading','battery','sonno',9000,'pulse','calmo',['mostra ricarica','fai ricarica','riposo energia','posa ricarica'],'comando',44]),
  seed(['routine.eye-break','routine-assistenza','551-700','Pausa occhi','Posa calma con simbolo occhi; collegata alla pausa occhi reale avviata in Benessere o ad anteprima esplicita.','calmo','idle','eye-break','warm','eye-break','sonno',9000,'pulse','calmo',['mostra pausa occhi','posa pausa occhi','anteprima pausa occhi','fai pausa occhi robottino'],'pausa-occhi-attiva',48]),
  seed(['routine.movement-break','routine-assistenza','551-700','Pausa movimento','Passettini e simbolo movimento; collegata a stretching scelto o promemoria movimento opt-in scaduto.','felice','walking','movement-break','warm','movement-break','felicita',8000,'pulse','incoraggiante',['mostra pausa movimento','posa pausa movimento','anteprima pausa movimento','fai pausa movimento'],'pausa-movimento-scaduta',52]),
  seed(['routine.focus','routine-assistenza','551-700','Focus / non disturbare','Postura composta e simbolo non disturbare; anteprima scelta, non cambia le notifiche del telefono.','ascolta','sitting','focus-mode','pulse','do-not-disturb','pensiero',9000,'pulse','neutro',['mostra non disturbare','posa non disturbare','focus non disturbare','anteprima non disturbare'],'focus-scelto',47]),
  seed(['routine.deep-focus','routine-assistenza','551-700','Concentrazione profonda','Concentrazione più intensa e simbolo mirino, distinta da pensiero profondo e scrivania.','ascolta','sitting','deep-focus','loading','deep-focus','pensiero',9000,'pulse','neutro',['concentrazione profonda','mostra concentrazione profonda','posa concentrazione profonda','focus profondo'],'focus-scelto',47]),
  seed(['routine.water-reminder','routine-assistenza','551-700','Promemoria acqua scelto','Bicchiere a lato solo per anteprima esplicita o promemoria acqua opt-in realmente scaduto.','felice','idle','water-reminder','warm','water','comprensione',7000,'once','incoraggiante',['mostra promemoria acqua','anteprima promemoria acqua','posa promemoria acqua','simbolo acqua robottino'],'acqua-scaduta',54]),
  seed(['routine.posture-reminder','routine-assistenza','551-700','Promemoria postura scelto','Postura eretta e simbolo a lato solo su richiesta; nessuna diagnosi o controllo del corpo.','calmo','idle','posture-reminder','warm','posture','comprensione',7000,'once','incoraggiante',['mostra promemoria postura','anteprima promemoria postura','posa promemoria postura','simbolo postura robottino'],'postura-scelta',48]),
  seed(['routine.activity-start','routine-assistenza','551-700','Inizio attività','Gesto Bravo e simbolo partenza per iniziare un’attività scelta.','felice','bravo','activity-start','success','activity-start','comprensione',6000,'once','incoraggiante',['mostra inizio attivita','posa inizio attivita','inizio attivita robottino','partenza attivita'],'comando',48]),
  seed(['routine.activity-done','routine-assistenza','551-700','Attività completata','Conferma e bagliore per un’attività realmente completata o anteprima esplicita.','felice','bravo','activity-done','success','activity-done','felicita',7000,'once','allegro',['mostra attivita completata','posa attivita completata','anteprima attivita completata','attivita completata robottino'],'attivita-completata',68]),
  seed(['routine.list-done','routine-assistenza','551-700','Lista completata','Checklist completa a lato quando tutti gli elementi di una lista reale sono completati, o anteprima esplicita.','felice','jump','list-done','success','list-done','felicita',7000,'once','allegro',['mostra lista completata','posa lista completata','anteprima lista completata','lista completata robottino'],'lista-completata',70]),
  seed(['routine.calendar-today','routine-assistenza','551-700','Calendario oggi anteprima','Calendario di oggi a lato su richiesta reale dell’agenda o anteprima; non inventa eventi.','ascolta','idle','calendar-today','pulse','calendar-today','pensiero',7000,'once','neutro',['anteprima calendario oggi','mostra calendario oggi','posa calendario oggi','calendario oggi robottino'],'calendario-oggi-richiesto',48]),
  seed(['routine.appointment-soon','routine-assistenza','551-700','Appuntamento vicino anteprima','Orologio e campanella a lato solo come anteprima esplicita o evento reale fornito dall’app.','sorpreso','bravo','appointment-soon','gentle-alert','appointment','sorpresa',7000,'once','serio',['anteprima appuntamento vicino','mostra appuntamento vicino','posa appuntamento vicino','appuntamento vicino robottino'],'appuntamento-vicino',62]),
  seed(['routine.calm-evening','routine-assistenza','551-700','Sera calma','Luna, luce calda e postura rilassata solo su scelta esplicita.','calmo','sitting','calm-evening','warm-light','calm-evening','sonno',9000,'pulse','calmo',['mostra sera calma','posa sera calma','sera calma robottino','anteprima sera calma'],'comando',44]),
  seed(['routine.goodnight','routine-assistenza','551-700','Buonanotte scelto','Saluto notturno di sera con luna a lato solo quando Betty lo chiede; non sostituisce il saluto conversazionale.','calmo','wave','goodnight','warm-light','goodnight','sonno',8000,'once','calmo',['mostra buonanotte','fai buonanotte scelto','posa buonanotte','buonanotte scelto'],'comando',45]),
  seed(['routine.guided-breathing','routine-assistenza','551-700','Respirazione guidata posa','Onde respiratorie e respiro lento, collegata alla respirazione reale avviata in Benessere o ad anteprima esplicita.','calmo','sitting','guided-breathing','waves','breathing','sonno',10000,'pulse','calmo',['posa respirazione guidata','mostra respirazione guidata','anteprima respirazione guidata','respirazione guidata robottino'],'respirazione-attiva',52]),
  seed(['routine.meditation','routine-assistenza','551-700','Meditazione','Seduto raccolto con fiore di loto a lato, solo su scelta esplicita.','calmo','sitting','meditation','warm-light','meditation','sonno',10000,'pulse','calmo',['mostra meditazione','posa meditazione','medita robottino','anteprima meditazione'],'comando',44]),
  seed(['routine.gratitude','routine-assistenza','551-700','Gratitudine','Inchino piccolo, cuore a lato e luce calda per ringraziare su richiesta.','felice','bow','gratitude','heart','gratitude','affetto',7000,'once','calmo',['mostra gratitudine','posa gratitudine','fai gratitudine','gratitudine robottino'],'comando',45]),

  // Lotto D — interazione IA e voce (16). Stati reali o anteprime esplicite:
  // sincronizzazione/debug non fingono attività; traduzione/riassunto/grafico
  // compaiono solo per richiesta reale al modello locale o anteprima scelta.
  seed(['ai.audio-waves','ia-voce','101-250','Onde audio ascolto','Onde audio a lato mentre arriva una trascrizione intermedia reale, o come anteprima scelta.','ascolta','idle','audio-waves','waves','audio-waves','ascolto',6000,'while-active','neutro',['mostra onde audio','onde audio ascolto','fai onde audio','anteprima onde audio'],'onde-audio-reali',71]),
  seed(['ai.data-processing','ia-voce','101-250','Elaborazione dati','Simbolo dati a lato durante una richiesta reale al modello locale, o anteprima esplicita.','ascolta','idle','data-processing','loading','data-processing','pensiero',7000,'pulse','neutro',['mostra elaborazione dati','elaborazione dati','anteprima elaborazione dati','fai elaborazione dati'],'elaborazione-reale',63]),
  seed(['ai.chart-analysis','ia-voce','101-250','Analisi grafico','Grafico a lato per una richiesta reale di analisi al modello locale o anteprima scelta; non dichiara dati analizzati.','ascolta','idle','chart-analysis','pulse','chart','curiosita',7000,'pulse','neutro',['mostra analisi grafico','anteprima analisi grafico','fai analisi grafico','simbolo grafico robottino'],'analisi-grafico-richiesta',58]),
  seed(['ai.waiting-data','ia-voce','101-250','Attesa dati','Clessidra a lato mentre Robottino aspetta davvero una risposta di health o del modello locale.','calmo','idle','waiting-data','loading','waiting-data','pensiero',7000,'pulse','neutro',['mostra attesa dati','attesa dati','anteprima attesa dati','fai attesa dati'],'attesa-dati-reale',64]),
  seed(['ai.sync-preview','ia-voce','101-250','Sincronizzazione anteprima','Frecce circolari a lato solo come anteprima: non sincronizza dati e non finge una sincronizzazione in corso.','calmo','idle','sync-preview','pulse','sync','pensiero',6000,'pulse','neutro',['anteprima sincronizzazione','mostra sincronizzazione anteprima','fai sincronizzazione anteprima','simbolo sincronizzazione'],'sincronizzazione-anteprima',42]),
  seed(['ai.translation','ia-voce','101-250','Traduzione','Simbolo lingue a lato per una traduzione realmente chiesta al modello locale o anteprima scelta.','ascolta','idle','translation','pulse','translation','curiosita',7000,'pulse','neutro',['mostra traduzione','anteprima traduzione','fai traduzione robottino','simbolo traduzione'],'traduzione-richiesta',58]),
  seed(['ai.summary','ia-voce','101-250','Riassunto','Documento riassunto a lato per un riassunto realmente chiesto al modello locale o anteprima scelta.','calmo','idle','summary','pulse','summary','pensiero',7000,'pulse','neutro',['mostra riassunto','anteprima riassunto','fai riassunto robottino','simbolo riassunto'],'riassunto-richiesto',58]),
  seed(['ai.checklist-ready','ia-voce','101-250','Checklist pronta','Checklist a lato quando Betty chiede davvero routine/checklist o come anteprima scelta.','felice','bravo','checklist-ready','success','checklist','comprensione',7000,'once','neutro',['mostra checklist pronta','checklist pronta','anteprima checklist','fai checklist pronta'],'checklist-pronta',57]),
  seed(['ai.answer-progress','ia-voce','101-250','Risposta in corso','Simbolo risposta a lato quando una risposta del modello locale è arrivata e sta per essere mostrata o letta.','felice','idle','answer-progress','success','answer-progress','comprensione',6000,'pulse','neutro',['mostra risposta in corso','risposta in corso','anteprima risposta in corso','fai risposta in corso'],'risposta-in-corso',66]),
  seed(['ai.prompt-received','ia-voce','101-250','Prompt ricevuto','Busta prompt a lato quando una domanda viene davvero inviata al modello locale, o anteprima scelta.','ascolta','idle','prompt-received','pulse','prompt','comprensione',6000,'once','neutro',['mostra prompt ricevuto','prompt ricevuto','anteprima prompt ricevuto','fai prompt ricevuto'],'prompt-ricevuto',65]),
  seed(['ai.gentle-debug','ia-voce','101-250','Debug dolce anteprima','Simbolo debug morbido solo come anteprima: non esegue diagnosi e non inventa errori.','calmo','idle','gentle-debug','warm','debug','pensiero',6000,'pulse','incoraggiante',['anteprima debug dolce','mostra debug dolce','debug dolce','fai debug dolce'],'debug-anteprima',42]),
  seed(['ai.connected','ia-voce','101-250','Connessione IA riuscita','Segno IA a lato dopo un controllo /health riuscito o una risposta reale del modello locale.','felice','bravo','ai-connected','success','ai-connected','comprensione',7000,'once','allegro',['mostra connessione ia riuscita','connessione ia riuscita','anteprima ia connessa','fai ia connessa'],'ia-connessa',74]),
  seed(['ai.thinking-symbol','ia-voce','101-250','IA pensa con simbolo','Simbolo IA pensante a lato durante un’attesa reale più lunga del modello locale, o anteprima scelta.','calmo','idle','ai-thinking-symbol','loading','ai-thinking','pensiero',7000,'pulse','calmo',['mostra ia pensa','ia pensa con simbolo','anteprima ia pensa','fai ia pensa'],'ia-pensa-simbolo',63]),
  seed(['ai.voice-ready','ia-voce','101-250','Voce pronta','Simbolo voce pronta quando la sintesi vocale viene accesa davvero, o anteprima scelta.','felice','wave','voice-ready','success','voice-ready','comprensione',6000,'once','allegro',['mostra voce pronta','voce pronta','anteprima voce pronta','fai voce pronta'],'voce-pronta',56]),
  seed(['ai.microphone-off','ia-voce','101-250','Microfono spento posa','Microfono barrato a lato dopo uno stop esplicito dell’ascolto, o anteprima scelta; non cambia permessi.','calmo','idle','microphone-off','dim','microphone-off','calmo',6000,'once','calmo',['mostra microfono spento','microfono spento posa','anteprima microfono spento','fai microfono spento'],'microfono-spento',56]),
  seed(['ai.voice-output','ia-voce','101-250','Altoparlante e voce','Altoparlante a lato mentre Robottino parla davvero, se non sostituisce una posa scelta; anche anteprima esplicita.','felice','idle','voice-output','waves','speaker','comprensione',6000,'while-active','neutro',['mostra altoparlante','altoparlante e voce','anteprima altoparlante','fai altoparlante'],'voce-in-corso',59]),

  // Lotto D — tocco e cooperazione (16). Anteprima/comando e pulsanti del
  // catalogo: nessuna zona tap sul corpo e nessuna mano umana realistica.
  seed(['coop.touch-head','tocco-cooperazione','701-850','Tocco testa anteprima','Anelli discreti a lato e inclinazione dolce: anteprima scelta, nessuna mano sopra la testa.','felice','bow','touch-head','warm','touch-head','affetto',6000,'once','calmo',['tocco testa','mostra tocco testa','anteprima tocco testa','tocca la testa robottino'],'tocco-cooperazione-scelto',47]),
  seed(['coop.touch-hand','tocco-cooperazione','701-850','Tocco mano anteprima','Anelli a lato e gesto Bravo: anteprima scelta, nessuna mano umana sopra la sua mano.','felice','bravo','touch-hand','warm','touch-hand','affetto',6000,'once','allegro',['tocco mano','mostra tocco mano','anteprima tocco mano','tocca la mano robottino'],'tocco-cooperazione-scelto',47]),
  seed(['coop.touch-chest','tocco-cooperazione','701-850','Tocco petto anteprima','Cuore/anelli a lato e bagliore petto: anteprima scelta, nulla sopra faccia o corpo.','calmo','idle','touch-chest','heart','touch-chest','affetto',7000,'pulse','calmo',['tocco petto','mostra tocco petto','anteprima tocco petto','tocca il petto robottino'],'tocco-cooperazione-scelto',47]),
  seed(['coop.slow-caress','tocco-cooperazione','701-850','Carezza lenta','Cuore morbido e dondolio lento, distinta dalla carezza breve; nessuna mano sul corpo.','calmo','bow','slow-caress','heart','slow-caress','affetto',9000,'pulse','calmo',['carezza lenta','fai carezza lenta','mostra carezza lenta','carezza piano'],'tocco-cooperazione-scelto',47]),
  seed(['coop.high-five-high','tocco-cooperazione','701-850','Cinque alto','Stella/raggi in alto a lato e gesto Bravo, distinto dal cinque normale; nessuna mano umana.','felice','jump','high-five-high','success','high-five-high','felicita',6000,'once','allegro',['cinque alto','dammi un cinque alto','fai cinque alto','batti cinque alto'],'tocco-cooperazione-scelto',48]),
  seed(['coop.handshake','tocco-cooperazione','701-850','Stretta di mano simbolica','Due anelli collegati a lato e gesto Bravo: stretta simbolica, nessuna mano realistica.','felice','bravo','handshake','warm','handshake','comprensione',7000,'once','allegro',['stretta di mano simbolica','fai stretta di mano','mostra stretta di mano','stringimi la mano robottino'],'tocco-cooperazione-scelto',47]),
  seed(['coop.side-hug','tocco-cooperazione','701-850','Abbraccio laterale','Abbraccio spostato di lato con cuore discreto, distinto da affetto frontale.','felice','hug','side-hug','heart','side-hug','affetto',7000,'once','calmo',['abbraccio laterale','fai abbraccio laterale','mostra abbraccio laterale','abbraccio di lato'],'tocco-cooperazione-scelto',48]),
  seed(['coop.gentle-lift','tocco-cooperazione','701-850','Sollevamento delicato posa','Posa sollevata con frecce morbide a lato; anteprima scelta, nessuna mano che lo solleva.','sorpreso','jump','gentle-lift','warm','gentle-lift','sorpresa',7000,'once','calmo',['sollevamento delicato','mostra sollevamento delicato','posa sollevamento delicato','sollevati piano'],'tocco-cooperazione-scelto',46]),
  seed(['coop.sticky-together','tocco-cooperazione','701-850','Post-it insieme','Due post-it collegati a lato per scrivere un’idea insieme, senza salvare dati da solo.','felice','idle','sticky-together','warm','sticky-together','comprensione',7000,'pulse','incoraggiante',['post it insieme','mostra post it insieme','nota insieme','facciamo un post it insieme'],'tocco-cooperazione-scelto',47]),
  seed(['coop.point-together','tocco-cooperazione','701-850','Indica insieme','Due frecce convergenti a lato e gesto Bravo, distinto dall’indicare da solo.','ascolta','bravo','point-together','pulse','point-together','curiosita',6000,'once','neutro',['indica insieme','mostra indica insieme','indichiamo insieme','fai indica insieme'],'tocco-cooperazione-scelto',47]),
  seed(['coop.teamwork','tocco-cooperazione','701-850','Lavoro di squadra','Simbolo squadra a lato e postura attenta, distinto dal lavoro insieme generico.','felice','idle','teamwork','pulse','teamwork','affetto',7000,'pulse','incoraggiante',['lavoro di squadra','mostra lavoro di squadra','fai lavoro di squadra','squadra robottino'],'tocco-cooperazione-scelto',47]),
  seed(['coop.pass-object','tocco-cooperazione','701-850','Passa oggetto','Oggetto con freccia in uscita a lato e gesto Bravo; anteprima scelta, nessun oggetto reale passato.','felice','bravo','pass-object','warm','pass-object','comprensione',6000,'once','neutro',['passa oggetto','mostra passa oggetto','passami un oggetto','fai passa oggetto'],'tocco-cooperazione-scelto',46]),
  seed(['coop.receive-object','tocco-cooperazione','701-850','Riceve oggetto','Oggetto con freccia in entrata a lato e postura accogliente; anteprima scelta.','felice','hug','receive-object','warm','receive-object','comprensione',6000,'once','calmo',['riceve oggetto','mostra riceve oggetto','ricevi un oggetto','fai riceve oggetto'],'tocco-cooperazione-scelto',46]),
  seed(['coop.applause-together','tocco-cooperazione','701-850','Applauso insieme','Raggi e stelle a lato con gesto Bravo; nessuna mano umana realistica.','felice','bravo','applause-together','success','applause','felicita',7000,'pulse','allegro',['applauso insieme','applaudiamo insieme','mostra applauso insieme','fai applauso insieme'],'tocco-cooperazione-scelto',48]),
  seed(['coop.encouragement','tocco-cooperazione','701-850','Incoraggiamento','Stella e freccia in salita a lato, tono incoraggiante e gesto Bravo.','felice','bravo','encouragement','success','encouragement','comprensione',7000,'once','incoraggiante',['mostra incoraggiamento','incoraggiamento robottino','fai incoraggiamento','incoraggiami robottino'],'tocco-cooperazione-scelto',48]),
  seed(['coop.comfort','tocco-cooperazione','701-850','Conforto','Cuore caldo e postura raccolta ma accogliente; conforto scelto, nessun umore rilevato.','calmo','hug','comfort','heart','comfort','affetto',9000,'pulse','calmo',['mostra conforto','conforto robottino','fai conforto','confortami robottino'],'tocco-cooperazione-scelto',48]),

  // Lotto E — diagnostica e sistema (32), atlante 851-1000. Eventi reali
  // solo da browser/app; batteria, Wi-Fi, sensori, riavvio e manutenzione
  // restano anteprime esplicite senza valori o diagnosi inventate.
  seed(['system.online','diagnostica-sistema','851-1000','Online','Segnale online a lato quando il browser segnala davvero la connessione, o anteprima scelta.','felice','bravo','system-online','success','system-online','comprensione',6000,'once','allegro',['mostra online','stato online','posa online','online robottino'],'online-reale',66]),
  seed(['system.offline-pose','diagnostica-sistema','851-1000','Offline posa','Posa offline del sistema quando il browser segnala davvero assenza di rete; distinta dall’IA locale non disponibile.','calmo','idle','system-offline','dim','system-offline','tristezza',7000,'pulse','incoraggiante',['mostra offline sistema','offline posa','posa offline','stato offline sistema'],'offline-reale',78]),
  seed(['system.wifi-weak','diagnostica-sistema','851-1000','Wi-Fi debole anteprima','Simbolo Wi-Fi debole solo come anteprima scelta: non misura la rete e non dichiara qualità del segnale.','calmo','idle','wifi-weak','gentle-alert','wifi-weak','curiosita',7000,'pulse','incoraggiante',['wifi debole anteprima','wi fi debole anteprima','mostra wifi debole','mostra wi fi debole','anteprima wifi debole','posa wifi debole'],'wifi-debole-anteprima',42]),
  seed(['system.connection-returned','diagnostica-sistema','851-1000','Connessione tornata','Segnale di ritorno quando il browser passa davvero da offline a online, o anteprima scelta.','felice','jump','connection-returned','success','connection-returned','comprensione',7000,'once','allegro',['mostra connessione tornata','connessione tornata','posa connessione tornata','rete tornata'],'connessione-tornata',76]),
  seed(['system.update-progress','diagnostica-sistema','851-1000','Aggiornamento in corso','Frecce di aggiornamento mentre Betty attiva davvero l’aggiornamento PWA, o anteprima scelta.','ascolta','idle','update-progress','loading','update-progress','pensiero',8000,'pulse','neutro',['mostra aggiornamento in corso','aggiornamento in corso','anteprima aggiornamento in corso','posa aggiornamento in corso'],'aggiornamento-in-corso',72]),
  seed(['system.update-complete','diagnostica-sistema','851-1000','Aggiornamento completato','Conferma dopo il riavvio reale della PWA aggiornata, o anteprima scelta.','felice','bravo','update-complete','success','update-complete','comprensione',7000,'once','allegro',['mostra aggiornamento completato','aggiornamento completato','anteprima aggiornamento completato','posa aggiornamento completato'],'aggiornamento-completato',74]),
  seed(['system.restart-pose','diagnostica-sistema','851-1000','Riavvio posa','Giro morbido solo come anteprima: non riavvia app, telefono o sistema.','calmo','idle','restart-pose','pulse','restart-pose','pensiero',7000,'once','calmo',['mostra riavvio posa','riavvio posa','anteprima riavvio','posa riavvio'],'riavvio-anteprima',42]),
  seed(['system.maintenance-preview','diagnostica-sistema','851-1000','Manutenzione anteprima','Chiave inglese a lato solo come anteprima: nessuna manutenzione o diagnosi viene eseguita.','calmo','sitting','maintenance-preview','warm','maintenance-preview','pensiero',8000,'pulse','calmo',['manutenzione anteprima','mostra manutenzione anteprima','anteprima manutenzione','posa manutenzione'],'manutenzione-anteprima',42]),
  seed(['system.check','diagnostica-sistema','851-1000','Controllo sistema','Lente e conferma a lato su richiesta esplicita; controlla solo lo stato dichiarato dall’app, senza diagnosi inventate.','ascolta','idle','system-check','pulse','system-check','pensiero',7000,'pulse','neutro',['mostra controllo sistema','controllo sistema robottino','posa controllo sistema','anteprima controllo sistema'],'controllo-sistema-scelto',52]),
  seed(['system.sensors-preview','diagnostica-sistema','851-1000','Sensori anteprima','Simbolo sensori solo come anteprima: non legge sensori del telefono e non chiede permessi.','ascolta','idle','sensors-preview','pulse','sensors-preview','curiosita',7000,'pulse','neutro',['sensori anteprima','mostra sensori anteprima','anteprima sensori','posa sensori'],'sensori-anteprima',42]),
  seed(['system.camera-ready','diagnostica-sistema','851-1000','Fotocamera pronta posa','Simbolo fotocamera dopo l’attivazione reale scelta da Betty, o anteprima; il comando non accende mai la fotocamera.','felice','idle','camera-ready','success','camera-ready','curiosita',6000,'once','neutro',['mostra fotocamera pronta','fotocamera pronta posa','anteprima fotocamera pronta','posa fotocamera pronta'],'fotocamera-pronta-reale',58]),
  seed(['system.microphone-denied','diagnostica-sistema','851-1000','Microfono permesso negato posa','Microfono barrato dopo un rifiuto reale del permesso, o anteprima; non chiede né cambia permessi.','calmo','idle','microphone-denied','dim','microphone-denied','tristezza',7000,'once','incoraggiante',['mostra microfono permesso negato','microfono permesso negato','anteprima microfono negato','posa microfono negato'],'microfono-negato-reale',80]),
  seed(['system.battery-preview','diagnostica-sistema','851-1000','Batteria anteprima','Batteria a lato solo come anteprima onesta: nessuna percentuale se il browser non fornisce un dato reale autorizzato.','calmo','sitting','battery-preview','loading','battery-preview','sonno',8000,'pulse','calmo',['batteria anteprima','mostra batteria anteprima','anteprima batteria','posa batteria'],'batteria-anteprima',42]),
  seed(['system.energy-saving','diagnostica-sistema','851-1000','Risparmio energia posa','Foglia e luce tenue su scelta esplicita; non cambia impostazioni energetiche del telefono.','calmo','sitting','energy-saving','warm-light','energy-saving','sonno',9000,'pulse','calmo',['mostra risparmio energia','risparmio energia posa','posa risparmio energia','anteprima risparmio energia'],'risparmio-energia-scelto',44]),
  seed(['system.local-memory','diagnostica-sistema','851-1000','Memoria locale','Archivio locale a lato dopo un ricordo confermato e salvato sul dispositivo, o anteprima scelta.','felice','idle','local-memory','warm','local-memory','comprensione',7000,'once','calmo',['mostra memoria locale','memoria locale posa','anteprima memoria locale','posa memoria locale'],'memoria-locale-reale',56]),
  seed(['system.backup-ready','diagnostica-sistema','851-1000','Backup pronto','Pacco backup a lato dopo l’esportazione reale del backup unico, o anteprima; il comando non esporta file.','felice','bravo','backup-ready','success','backup-ready','comprensione',7000,'once','allegro',['mostra backup pronto','backup pronto posa','anteprima backup pronto','posa backup pronto'],'backup-pronto-reale',68]),
  seed(['system.importing','diagnostica-sistema','851-1000','Importazione','Freccia in entrata dopo un’importazione locale reale riuscita, o anteprima; il comando non sceglie né importa file.','ascolta','idle','importing','loading','importing','pensiero',7000,'pulse','neutro',['mostra importazione','importazione posa','anteprima importazione','posa importazione'],'importazione-reale',64]),
  seed(['system.exporting','diagnostica-sistema','851-1000','Esportazione','Freccia in uscita dopo un’esportazione locale reale avviata da Betty, o anteprima; il comando non esporta file.','felice','bravo','exporting','success','exporting','comprensione',7000,'once','neutro',['mostra esportazione','esportazione posa','anteprima esportazione','posa esportazione'],'esportazione-reale',64]),
  seed(['system.storage-space','diagnostica-sistema','851-1000','Spazio dati','Archivio a lato quando Betty apre l’inventario locale reale in Dati, o anteprima; nessun valore inventato.','ascolta','idle','storage-space','pulse','storage-space','pensiero',7000,'once','neutro',['mostra spazio dati','spazio dati posa','anteprima spazio dati','posa spazio dati'],'spazio-dati-reale',54]),
  seed(['system.network-error','diagnostica-sistema','851-1000','Errore rete','Segnale interrotto dopo un errore di rete reale del riconoscimento o dell’IA locale, o anteprima scelta.','triste','idle','network-error','dim','network-error','tristezza',7000,'once','incoraggiante',['mostra errore rete','errore rete posa','anteprima errore rete','posa errore rete'],'errore-rete-reale',82]),
  seed(['system.voice-error','diagnostica-sistema','851-1000','Errore voce','Altoparlante con avviso dopo un errore reale di sintesi o riconoscimento, o anteprima scelta.','triste','idle','voice-error','dim','voice-error','tristezza',7000,'once','incoraggiante',['mostra errore voce','errore voce posa','anteprima errore voce','posa errore voce'],'errore-voce-reale',82]),
  seed(['system.retry','diagnostica-sistema','851-1000','Riprova','Freccia circolare dolce quando un’operazione reale può essere riprovata, o anteprima scelta; non ripete azioni da sola.','calmo','idle','retry','pulse','retry','comprensione',6000,'pulse','incoraggiante',['mostra riprova','riprova posa','anteprima riprova','posa riprova'],'riprova-scelta',60]),
  seed(['system.recovery-complete','diagnostica-sistema','851-1000','Recupero completato','Conferma quando una connessione o un’operazione locale reale torna a funzionare, o anteprima scelta.','felice','bravo','recovery-complete','success','recovery-complete','comprensione',7000,'once','allegro',['mostra recupero completato','recupero completato','anteprima recupero completato','posa recupero completato'],'recupero-completato',74]),
  seed(['system.airplane-preview','diagnostica-sistema','851-1000','Modalità aereo anteprima','Aeroplano a lato solo come anteprima: non cambia la modalità aereo del telefono.','calmo','idle','airplane-preview','dim','airplane-preview','sonno',8000,'pulse','calmo',['modalita aereo anteprima','mostra modalita aereo anteprima','anteprima modalita aereo','posa modalita aereo'],'aereo-anteprima',42]),
  seed(['system.app-install','diagnostica-sistema','851-1000','Installazione app posa','Telefono e freccia quando l’installazione PWA è disponibile o completata davvero, o anteprima; il comando non installa nulla.','felice','bravo','app-install','success','app-install','comprensione',7000,'once','allegro',['mostra installazione app','installazione app posa','anteprima installazione app','posa installazione app'],'installazione-reale',58]),
  seed(['system.local-sync','diagnostica-sistema','851-1000','Sincronizzazione locale','Frecce locali dopo un’importazione/backup locale reale completata, o anteprima; nessun cloud e nessuna sincronizzazione remota.','calmo','idle','local-sync','pulse','local-sync','comprensione',7000,'pulse','calmo',['mostra sincronizzazione locale','sincronizzazione locale posa','anteprima sincronizzazione locale','posa sincronizzazione locale'],'sincronizzazione-locale-reale',62]),
  seed(['system.privacy-shield','diagnostica-sistema','851-1000','Protezione privacy','Scudo a lato su scelta esplicita per ricordare che dati e fotocamera restano sotto controllo di Betty.','calmo','idle','privacy-shield','warm','privacy-shield','comprensione',8000,'pulse','calmo',['mostra protezione privacy','protezione privacy posa','anteprima protezione privacy','posa protezione privacy'],'privacy-scelta',54]),
  seed(['system.secure-key','diagnostica-sistema','851-1000','Chiave sicura posa','Chiave a lato solo come posa: non crea, legge o salva chiavi, password o codici.','calmo','idle','secure-key','warm','secure-key','comprensione',7000,'once','calmo',['mostra chiave sicura','chiave sicura posa','anteprima chiave sicura','posa chiave sicura'],'chiave-sicura-scelta',52]),
  seed(['system.access-denied','diagnostica-sistema','851-1000','Accesso negato dolce','Scudo barrato dolce dopo un permesso reale negato, o anteprima; non ripete la richiesta di permesso.','calmo','bow','access-denied','dim','access-denied','affetto',7000,'once','incoraggiante',['mostra accesso negato dolce','accesso negato dolce','anteprima accesso negato','posa accesso negato'],'accesso-negato-reale',79]),
  seed(['system.long-loading','diagnostica-sistema','851-1000','Caricamento lungo','Clessidra paziente durante un’attesa reale prolungata dell’app o del modello locale, o anteprima scelta.','calmo','idle','long-loading','loading','long-loading','pensiero',9000,'pulse','calmo',['mostra caricamento lungo','caricamento lungo posa','anteprima caricamento lungo','posa caricamento lungo'],'caricamento-lungo-reale',61]),
  seed(['system.patient-wait','diagnostica-sistema','851-1000','Attesa paziente','Postura calma e orologio morbido su scelta esplicita mentre si aspetta senza fretta.','calmo','sitting','patient-wait','warm-light','patient-wait','sonno',10000,'pulse','calmo',['mostra attesa paziente','attesa paziente posa','anteprima attesa paziente','posa attesa paziente'],'attesa-paziente-scelta',44]),
  seed(['system.ready','diagnostica-sistema','851-1000','Sistema pronto','Conferma luminosa quando l’app è pronta dopo un controllo o recupero reale, o anteprima scelta.','felice','bravo','system-ready','success','system-ready','comprensione',7000,'once','allegro',['mostra sistema pronto','sistema pronto posa','anteprima sistema pronto','posa sistema pronto'],'sistema-pronto-reale',66]),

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
  { id: 'visiera-petto', label: 'Visiera e petto' },
  { id: 'routine-assistenza', label: 'Routine scelta e assistenza' },
  { id: 'ia-voce', label: 'Interazione IA e voce' },
  { id: 'tocco-cooperazione', label: 'Tocco e cooperazione' },
  { id: 'diagnostica-sistema', label: 'Diagnostica e sistema' },
];

export const MICRO_LOTS: Array<{ id: MicroLot; label: string; description: string }> = [
  { id: 'A', label: 'Lotto A', description: 'Prime 30' },
  { id: 'B', label: 'Lotto B', description: 'Scrivania, oggetti, corpo e cooperazione' },
  { id: 'C', label: 'Lotto C', description: 'Visiera, petto, routine scelta e assistenza' },
  { id: 'D', label: 'Lotto D', description: 'Interazione IA, voce, tocco e cooperazione' },
  { id: 'E', label: 'Lotto E', description: 'Diagnostica e sistema' },
];

export type MicroArchiveView = 'all' | 'favorites' | 'recent';
export interface MicroArchiveFilter {
  query?: string;
  category?: MicroCategory | 'all';
  lot?: MicroLot | 'all';
  view?: MicroArchiveView;
  favorites?: readonly string[];
  recent?: readonly string[];
}

/** Filtro puro dell’archivio F: nessuna rete/storage, solo registro locale. */
export function filterMicroArchive(filter: MicroArchiveFilter = {}): MicroInteraction[] {
  const query = normalizeMicroText(filter.query ?? '');
  const favorites = new Set(filter.favorites ?? []);
  const recent = filter.recent ?? [];
  const recentRank = new Map(recent.map((id, index) => [id, index]));
  return MICRO_INTERACTIONS.filter((item) => {
    if (filter.category && filter.category !== 'all' && item.category !== filter.category) return false;
    if (filter.lot && filter.lot !== 'all' && item.lot !== filter.lot) return false;
    if (filter.view === 'favorites' && !favorites.has(item.id)) return false;
    if (filter.view === 'recent' && !recentRank.has(item.id)) return false;
    if (!query) return true;
    const categoryLabel = MICRO_CATEGORIES.find((entry) => entry.id === item.category)?.label ?? '';
    return normalizeMicroText(`${item.name} ${item.description} ${item.commands.join(' ')} ${categoryLabel} lotto ${item.lot} ${item.atlasRef} ${item.status}`).includes(query);
  }).sort((a, b) => filter.view === 'recent'
    ? (recentRank.get(a.id) ?? 999) - (recentRank.get(b.id) ?? 999)
    : MICRO_INTERACTIONS.indexOf(a) - MICRO_INTERACTIONS.indexOf(b));
}

export function microArchiveCounts(): Record<MicroLot, number> {
  const counts: Record<MicroLot, number> = { A: 0, B: 0, C: 0, D: 0, E: 0 };
  for (const item of MICRO_INTERACTIONS) counts[item.lot] += 1;
  return counts;
}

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
  [/^(?:pausa|fai una pausa|mostra pausa)$/, 'Quale pausa vuoi: occhi, movimento, caffè o petto pausa?'],
  [/^(?:concentrazione|concentrati|focus)$/, 'Vuoi concentrazione alla scrivania, focus/non disturbare o concentrazione profonda?'],
  [/^(?:occhi|mostra occhi|fai occhi)$/, 'Quali occhi vuoi: ammiccanti, socchiusi, scintillanti, sonno, preoccupati o determinati?'],
  [/^(?:petto|mostra petto|fai petto)$/, 'Quale petto vuoi: pulsante, caricamento, allerta dolce, luce calda, onde, cuore o pausa?'],
  [/^(?:mostra routine|routine robottino)$/, 'Quale routine scelta vuoi: risveglio, pausa occhi, focus, sera calma o buonanotte?'],
  [/^(?:tocco|toccami|tocca robottino)$/, 'Quale tocco in anteprima vuoi: testa, mano o petto?'],
  [/^(?:cinque|il cinque)$/, 'Vuoi il cinque normale o il cinque alto?'],
  [/^(?:carezza|una carezza)$/, 'Vuoi la carezza normale o la carezza lenta?'],
  [/^(?:traduci|traduzione)$/, 'Vuoi tradurre un testo con IA locale accesa, oppure vedere l’anteprima traduzione?'],
  [/^(?:riassumi|riassunto)$/, 'Vuoi riassumere un testo con IA locale accesa, oppure vedere l’anteprima riassunto?'],
  [/^(?:sincronizza|sincronizzazione)$/, 'Non sincronizzo dati da solo: vuoi l’anteprima sincronizzazione o la posa sincronizzazione locale?'],
  [/^(?:debug|diagnostica)$/, 'Non faccio diagnosi inventate: vuoi l’anteprima debug dolce, il controllo sistema o l’archivio diagnostica?'],
  [/^(?:voce|mostra voce)$/, 'Vuoi voce pronta o altoparlante e voce?'],
  [/^(?:microfono|mostra microfono)$/, 'Vuoi la posa microfono spento o aprire Chat per controllare l’ascolto?'],
  [/^(?:oggetto|mostra oggetto insieme)$/, 'Vuoi mostra oggetto, passa oggetto o riceve oggetto?'],
  [/^(?:insieme|facciamo insieme)$/, 'Vuoi lavoro insieme, lavoro di squadra, post-it insieme, indica insieme o applauso insieme?'],
  [/^(?:online|offline|connessione|rete)$/, 'Vuoi la posa online, offline sistema, connessione tornata o errore rete?'],
  [/^(?:aggiornamento|aggiorna)$/, 'Vuoi aggiornamento pronto, in corso o completato? Per attivarlo davvero serve il pulsante Aggiornamento pronto.'],
  [/^(?:batteria|wifi|wi fi|sensori|manutenzione|riavvio)$/, 'Sono solo anteprime oneste, senza valori inventati: dimmi “batteria anteprima”, “Wi-Fi debole anteprima”, “sensori anteprima”, “manutenzione anteprima” o “riavvio posa”.'],
  [/^(?:backup|importa|importazione|esporta|esportazione)$/, 'Vuoi solo la posa backup pronto/importazione/esportazione, oppure aprire Dati? File e importazioni restano con tocco e conferma.'],
  [/^(?:errore|errore sistema)$/, 'Quale errore vuoi vedere: recuperabile, rete o voce?'],
  [/^(?:installa|installazione)$/, 'Vuoi la posa installazione app oppure aprire Altro per installare davvero con il tocco?'],
  [/^(?:privacy|chiave|accesso negato)$/, 'Vuoi protezione privacy, chiave sicura posa, accesso negato dolce oppure aprire Dati e privacy?'],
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
  activityCompleted?: boolean;
  listCompleted?: boolean;
  breathingActive?: boolean;
  eyePauseActive?: boolean;
  movementBreakDue?: boolean;
  waterReminderDue?: boolean;
  postureReminderDue?: boolean;
  calendarTodayRequested?: boolean;
  appointmentSoon?: boolean;
  focusChosen?: boolean;
  loading?: boolean;
  audioWaves?: boolean;
  dataProcessing?: boolean;
  chartAnalysisRequested?: boolean;
  waitingData?: boolean;
  syncPreview?: boolean;
  translationRequested?: boolean;
  summaryRequested?: boolean;
  checklistReady?: boolean;
  answerInProgress?: boolean;
  promptReceived?: boolean;
  gentleDebugPreview?: boolean;
  aiConnected?: boolean;
  aiThinkingSymbol?: boolean;
  voiceReady?: boolean;
  microphoneOff?: boolean;
  voiceSpeaking?: boolean;
  online?: boolean;
  offline?: boolean;
  connectionReturned?: boolean;
  updateInProgress?: boolean;
  updateCompleted?: boolean;
  systemCheckChosen?: boolean;
  cameraReady?: boolean;
  microphoneDenied?: boolean;
  localMemorySaved?: boolean;
  backupReady?: boolean;
  importing?: boolean;
  exporting?: boolean;
  storageSpace?: boolean;
  networkError?: boolean;
  voiceError?: boolean;
  retryAvailable?: boolean;
  recoveryComplete?: boolean;
  appInstallAvailable?: boolean;
  localSyncComplete?: boolean;
  accessDenied?: boolean;
  longLoading?: boolean;
  systemReady?: boolean;
}

/** Sceglie solo stati collegati a eventi oggettivi; la voce in corso vince. */
export function microForCircumstances(input: MicroCircumstances): MicroInteraction | null {
  if (input.speaking && !input.voiceSpeaking && !input.answerInProgress) return null;
  const candidates: string[] = [];
  if (input.timerDone) candidates.push('assist.timer-done');
  if (input.reminderDue) candidates.push('assist.reminder');
  if (input.recoverableError) candidates.push('system.error');
  if (input.notUnderstood) candidates.push('understand.no');
  if (input.aiOffline) candidates.push('ai.offline');
  if (input.microphoneDenied) candidates.push('system.microphone-denied');
  if (input.accessDenied) candidates.push('system.access-denied');
  if (input.networkError) candidates.push('system.network-error');
  if (input.voiceError) candidates.push('system.voice-error');
  if (input.offline) candidates.push('system.offline-pose');
  if (input.connectionReturned) candidates.push('system.connection-returned');
  if (input.recoveryComplete) candidates.push('system.recovery-complete');
  if (input.updateCompleted) candidates.push('system.update-complete');
  if (input.updateInProgress) candidates.push('system.update-progress');
  if (input.backupReady) candidates.push('system.backup-ready');
  if (input.online) candidates.push('system.online');
  if (input.systemReady) candidates.push('system.ready');
  if (input.importing) candidates.push('system.importing');
  if (input.exporting) candidates.push('system.exporting');
  if (input.localSyncComplete) candidates.push('system.local-sync');
  if (input.longLoading) candidates.push('system.long-loading');
  if (input.retryAvailable) candidates.push('system.retry');
  if (input.cameraReady) candidates.push('system.camera-ready');
  if (input.appInstallAvailable) candidates.push('system.app-install');
  if (input.localMemorySaved) candidates.push('system.local-memory');
  if (input.storageSpace) candidates.push('system.storage-space');
  if (input.systemCheckChosen) candidates.push('system.check');
  if (input.listCompleted) candidates.push('routine.list-done');
  if (input.activityCompleted) candidates.push('routine.activity-done');
  if (input.completed) candidates.push('assist.goal');
  if (input.waterReminderDue) candidates.push('routine.water-reminder');
  if (input.movementBreakDue) candidates.push('routine.movement-break');
  if (input.appointmentSoon) candidates.push('routine.appointment-soon');
  if (input.breathingActive) candidates.push('routine.guided-breathing');
  if (input.eyePauseActive) candidates.push('routine.eye-break');
  if (input.postureReminderDue) candidates.push('routine.posture-reminder');
  if (input.calendarTodayRequested) candidates.push('routine.calendar-today');
  if (input.focusChosen) candidates.push('routine.focus');
  if (input.loading) candidates.push('chest.loading');
  if (input.updateReady) candidates.push('system.update');
  if (input.continuousListening && input.listening) candidates.push('listen.continuous');
  else if (input.listening) candidates.push('listen.active');
  if (input.searching) candidates.push('search.analysis');
  if ((input.thinkingMs ?? 0) >= 3500) candidates.push('think.deep');
  else if ((input.thinkingMs ?? 0) > 0) candidates.push('think.brief');
  if (input.answerReady) candidates.push('answer.ready');
  if (input.timerRunning) candidates.push('assist.timer-running');
  if (input.aiConnected) candidates.push('ai.connected');
  if (input.answerInProgress) candidates.push('ai.answer-progress');
  if (input.voiceSpeaking) candidates.push('ai.voice-output');
  if (input.audioWaves) candidates.push('ai.audio-waves');
  if (input.waitingData) candidates.push('ai.waiting-data');
  if (input.promptReceived) candidates.push('ai.prompt-received');
  if (input.dataProcessing) candidates.push('ai.data-processing');
  if (input.aiThinkingSymbol) candidates.push('ai.thinking-symbol');
  if (input.translationRequested) candidates.push('ai.translation');
  if (input.summaryRequested) candidates.push('ai.summary');
  if (input.chartAnalysisRequested) candidates.push('ai.chart-analysis');
  if (input.checklistReady) candidates.push('ai.checklist-ready');
  if (input.voiceReady) candidates.push('ai.voice-ready');
  if (input.microphoneOff) candidates.push('ai.microphone-off');
  if (input.syncPreview) candidates.push('ai.sync-preview');
  if (input.gentleDebugPreview) candidates.push('ai.gentle-debug');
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
