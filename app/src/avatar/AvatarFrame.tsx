import { forwardRef, useEffect, useImperativeHandle, useRef, useState } from 'react';
import characterSystemSource from './character-system.js?raw';
// Catalogo unico delle Stanze (sorgente: app/src/assistant/stanze.ts):
// il ponte non tiene più liste scritte a mano, così un oggetto nuovo non
// viene scartato in silenzio.
import { AZIONI_STANZA, STANZE } from '../assistant/stanze';

const STANZA_OBJECTS: Record<string, 1> = {};
const STANZA_ACTIONS: Record<string, 1> = {};
const STANZA_OGGETTI_AZIONE: Record<string, string> = {};
for (const stanza of STANZE) {
  for (const oggetto of stanza.oggetti) {
    STANZA_OBJECTS[oggetto.id] = 1;
    if (oggetto.azioneId) STANZA_OGGETTI_AZIONE[oggetto.id] = oggetto.azioneId;
  }
}
for (const azione of AZIONI_STANZA) STANZA_ACTIONS[azione.id] = 1;
// Avatar code moved into app/src/ unchanged (brief: do not rewrite it).
// The standalone sheets are imported as raw HTML modules and shown via srcDoc,
// so their embedded 3D library keeps working offline with no CDN. Each sheet
// is loaded lazily, one at a time, to keep the first load light on the phone.
const loadSheet = (view: AvatarView): Promise<string> =>
  view === 'animazioni'
    ? import('./prototipo-personaggi-3d.html?raw').then((m) => m.default)
    : import('./scheda-personalizzazione-v23.html?raw').then((m) => m.default);

export type AvatarView = 'animazioni' | 'personalizzazione';
export type CharacterId = 'robottino' | 'gattino' | 'orsetto' | 'coniglietto' | 'principessa' | 'unicorno' | 'dinosauro' | 'leoncino' | 'cagnolino' | 'pulcino';
export type Motion =
  | 'idle' | 'wave' | 'walking' | 'dance' | 'jump' | 'yes' | 'no'
  | 'bow' | 'sitting' | 'bravo' | 'hug'
  | 'look_left' | 'look_right' | 'think' | 'come_here' | 'pick_object' | 'umbrella';
export type Expression = 'felice' | 'calmo' | 'sorpreso' | 'triste' | 'ascolta' | 'parla';

export type PersonalizationSection =
  | 'nome' | 'colori' | 'maschera' | 'aspetto' | 'accessori'
  | 'personalita' | 'sfondo' | 'fumetto' | 'salva';
export type AssistantCommand =
  | { type: 'background' | 'preset' | 'room-light' | 'room-variant' | 'scene-size' | 'emotion' | 'comic'; value: string }
  | { type: 'room' | 'original-background' }
  | { type: 'comic-text'; robot: string; user: string }
  | { type: 'personalization-patch'; patch: Record<string, string | number | boolean> }
  | { type: 'personalization-section'; section: PersonalizationSection }
  | { type: 'micro-interaction'; microId: string; pose: string; symbol: string; chest: string }
  | { type: 'micro-clear' }
  | { type: 'studio-scene'; value: string; stanzaMode?: boolean }
  | { type: 'stanza-azione'; objectId: string; azioneId: string }
  | { type: 'stanza-annulla' }
  | { type: 'stanza-tempo-scaduto' }
  | { type: 'stanza-vai-a'; x: number; z: number }
  | { type: 'stanza-centro' }
  | { type: 'character'; value: CharacterId };

export interface AvatarHandle {
  sendMotion: (motion: Motion) => void;
  sendCharacter: (character: CharacterId) => void;
  sendExpression: (expression: Expression) => void;
  sendAssistantCommand: (command: AssistantCommand) => void;
}

const MOTIONS: Motion[] = [
  'idle', 'wave', 'walking', 'dance', 'jump', 'yes', 'no', 'bow', 'sitting', 'bravo', 'hug',
  'look_left', 'look_right', 'think', 'come_here', 'pick_object', 'umbrella',
];
const EXPRESSIONS: Expression[] = ['felice', 'calmo', 'sorpreso', 'triste', 'ascolta', 'parla'];
const CHARACTERS: CharacterId[] = ['robottino','gattino','orsetto','coniglietto','principessa','unicorno','dinosauro','leoncino','cagnolino','pulcino'];
const BACKGROUNDS = ['studio-moderno','salotto-moderno','studio-domestico','camera-letto','giardino-parco','spiaggia-tropicale','montagna-natura','paesaggio-invernale','ambiente-spaziale','aula-scolastica','castello-fantasy','caffetteria','biblioteca-elegante'];
const PRESETS = ['azzurro','rosa','notte','verde','tramonto'];
const EMOTIONS = ['nessuno','felicita','curiosita','sorpresa','pensiero','affetto','sonno','ascolto','comprensione','tristezza'];

// Small controlled bridge injected into the sheet at runtime (sheet files on
// disk stay byte-identical to Betty's originals). It only accepts allowlisted
// motion/expression values from the parent app and clicks the sheet's own
// buttons, so avatar logic is not rewritten. Cross-sheet links are turned
// into view-switch messages to the parent instead of broken file links.
const BRIDGE = `<style>
/* Fase 1: only Robottino in the foreground. Title, hint and cross-sheet
   link never show inside the app; sheet tabs/panels show only when Betty
   taps Animazioni/Personalizza in the app's discreet bottom bar. */
#previewName,#hint,#sheetLink{display:none!important}
body:not(.app-ui) #tabs,body:not(.app-ui) section.panel,body:not(.app-ui) #btns{display:none!important}
body:not(.app-ui) #app{bottom:0!important}
/* Keep Robottino the same large size when controls open: the canvas keeps
   its full height and rises above the discreet lower panel instead of the
   stage shrinking (which made the character visibly smaller). */
#app{transition:bottom .35s ease,transform .35s ease!important}
body.app-ui section.panel{max-height:24dvh}
/* Pannelli bassi: rialzo moderato e fisso. I vecchi valori in dvh, sommati
   all'altezza del canvas, spingevano il volto fuori dal bordo superiore;
   cosi' la faccia resta intera e sopra il pannello anche sul telefono. */
body.app-ui.panel-open #app{bottom:0!important;transform:translateY(-40px)}
body.app-panel-open #app{bottom:0!important;transform:translateY(-44px)}
body.app-chat-open #app{bottom:0!important;transform:translateY(-48px)}
/* Stanze nella finestra unica: la scena e' gia' stata accorciata fino al
   pannello, quindi il rialzo non serve e lascerebbe una fascia vuota sotto
   la stanza. Solo dove la finestra unica e' attiva (telefono e telefono
   in orizzontale); su schermi grandi resta il rialzo normale. */
@media (max-width:699px) and (orientation:portrait), (orientation:landscape) and (max-height:540px){
  body.app-stanze-open #app{bottom:0!important;transform:none!important}
  /* La scheda personaggi rimpicciolisce il disegno all'84% per lasciare posto
     ai suoi pulsanti. Nella finestra unica delle Stanze quel posto non serve:
     la scena riempie tutta l'area sopra il pannello, senza bordi vuoti. */
  body.app-stanze-open #app canvas{transform:none!important;transform-origin:50% 50%!important}
}
@media (orientation:landscape) and (max-height:540px){
  body.app-ui section.panel{max-height:26dvh}
  body.app-ui.panel-open #app{bottom:calc(64px + 26dvh)!important;transform:none}
  body.app-panel-open #app{transform:translateY(-40px)}
  body.app-chat-open #app{transform:translateY(-40px)}
}
/* Mentre parla: niente finestre della scheda sopra Robottino. Le classi
   .open restano intatte per il ripristino; fumetto robot ridotto in alto,
   fumetto utente nascosto, simboli piccoli nell'angolo. */
body.app-speaking #tabs,body.app-speaking section.panel,body.app-speaking #btns,body.app-speaking #saveToast{display:none!important}
body.app-speaking #userBubble{display:none!important}
.studio-preset{display:grid;gap:8px;margin:10px 0;padding:12px;border:1px solid rgba(148,197,255,.35);border-radius:16px;background:rgba(10,20,38,.72);color:#eef2f7}
.studio-preset strong{font-size:15px}.studio-preset p{margin:0;font-size:12.5px;line-height:1.4;opacity:.86}
.studio-preset .row{display:flex;gap:8px;flex-wrap:wrap}
.studio-preset button{min-height:44px;border-radius:12px;border:1px solid rgba(226,235,245,.25);background:rgba(255,255,255,.08);color:#fff;padding:9px 14px;font:inherit}
.studio-preset button.primary{background:#7cc4ff;color:#0a1626;font-weight:700;border-color:transparent}
/* Versione 0.19 — stile chiaro anche nelle schede avatar. Lo sfondo e le
   stanze scelti restano quelli di Betty; pannelli e comandi diventano chiari. */
#preview{background:linear-gradient(180deg,#bfe0ff,#eef7ff)}
body{color:#17233b}
#tabs{background:rgba(255,255,255,.92)!important;box-shadow:0 8px 26px rgba(31,64,110,.16)!important}
section.panel{background:rgba(255,255,255,.94)!important;color:#17233b!important;box-shadow:0 14px 36px rgba(31,64,110,.16)!important}
button{background:rgba(255,255,255,.92);color:#17233b;box-shadow:0 3px 12px rgba(31,64,110,.10)}
button.on,#tabs button.on,#saveBtn{background:#2563eb!important;color:#fff!important}
#tabs button{background:transparent;color:#5b6b82;box-shadow:none}
.pills label,.backgroundChoice{background:#eef4fb!important;color:#17233b!important}
.backgroundChoice.on{border-color:#2563eb!important;box-shadow:0 0 0 2px rgba(37,99,235,.25)!important}
.swatch.on,.miniSwatch.on{border-color:#fff;box-shadow:0 0 0 2px #2563eb,0 0 0 4px #fff}
.accRow{border-bottom-color:rgba(37,68,112,.14)}
select,input[type="text"],input[type="number"]{background:#fff!important;color:#17233b!important}
.studio-preset{background:rgba(238,245,252,.96);border-color:rgba(37,68,112,.16);color:#17233b}
.studio-preset button{background:#fff;border-color:rgba(37,68,112,.18);color:#17233b}
.studio-preset button.primary{background:#2563eb;color:#fff}
#microSymbol{background:rgba(255,255,255,.92);border-color:rgba(37,99,235,.35);color:#2563eb;box-shadow:0 10px 26px rgba(31,64,110,.16)}
#microSymbol.object{background:rgba(255,255,255,.94)}
body.app-speaking.comic-on #app{top:128px!important}
body.app-speaking #robotBubble{top:calc(10px + env(safe-area-inset-top))!important;max-width:min(62%,300px)!important;max-height:116px;overflow:hidden;font-size:14px!important;padding:9px 12px!important}
body.app-speaking #emotionSymbols{top:calc(10px + env(safe-area-inset-top))!important;transform:scale(.72);transform-origin:top left}
body.app-speaking[data-comic-position="sinistra"] #emotionSymbols{transform-origin:top right}
@media (orientation:landscape) and (max-height:540px){
  body.app-speaking.comic-on #app{top:82px!important}
  body.app-speaking #robotBubble{max-height:64px;font-size:14px!important}
}

/* Micro-interazioni: trasformazioni leggere solo sul canvas personaggio.
   Sfondo, proporzioni e modello restano invariati; simbolo fuori da volto/corpo. */
#app canvas{transform-origin:50% 72%;transition:transform .45s ease,filter .35s ease}
#microSymbol{position:absolute;z-index:5;top:calc(74px + env(safe-area-inset-top));right:max(18px,7vw);width:54px;height:54px;display:grid;place-items:center;border:1px solid rgba(125,249,255,.55);border-radius:50%;background:rgba(7,24,46,.72);color:#a5f3fc;font:700 25px/1 system-ui,sans-serif;letter-spacing:-2px;box-shadow:0 0 22px rgba(34,211,238,.28);opacity:0;transform:translateY(-6px) scale(.92);transition:opacity .25s ease,transform .25s ease;pointer-events:none}
#microSymbol.show{opacity:1;transform:none;animation:microFloat 2.4s ease-in-out infinite}
#microSymbol svg{width:30px;height:30px;fill:none;stroke:currentColor;stroke-width:2.2;stroke-linecap:round;stroke-linejoin:round}
body.app-speaking #microSymbol{top:calc(10px + env(safe-area-inset-top));right:12px;width:42px;height:42px;font-size:20px}
@keyframes microFloat{0%,100%{margin-top:0}50%{margin-top:-5px}}
@keyframes microListen{0%,100%{transform:rotate(-1deg) translateY(0)}50%{transform:rotate(1deg) translateY(-5px)}}
@keyframes microThink{0%,100%{transform:rotate(-2deg) translateY(0)}50%{transform:rotate(2deg) translateY(4px)}}
@keyframes microPulse{0%,100%{filter:brightness(1) drop-shadow(0 0 0 rgba(34,211,238,0))}50%{filter:brightness(1.08) drop-shadow(0 0 18px rgba(34,211,238,.55))}}
@keyframes microSuccess{0%{filter:brightness(1)}45%{filter:brightness(1.16) drop-shadow(0 0 26px rgba(34,211,238,.75))}100%{filter:brightness(1.05) drop-shadow(0 0 10px rgba(34,211,238,.35))}}
@keyframes microBreathe{0%,100%{transform:scale(1)}50%{transform:scale(1.012,.992) translateY(2px)}}
body.micro-chest-pulse #app canvas{animation:microPulse 1.8s ease-in-out infinite}
body.micro-chest-success #app canvas{animation:microSuccess 1.5s ease-in-out 2}
body.micro-chest-dim #app canvas{filter:saturate(.72) brightness(.9)}
body.micro-chest-warm #app canvas{filter:sepia(.12) saturate(1.05) brightness(1.02)}
body.micro-chest-alert #app canvas{animation:microPulse 1.1s ease-in-out infinite}
body.micro-pose-listen #app canvas,body.micro-pose-listen-continuous #app canvas{animation:microListen 2.2s ease-in-out infinite}
body.micro-pose-think #app canvas,body.micro-pose-think-deep #app canvas,body.micro-pose-search #app canvas{animation:microThink 2.6s ease-in-out infinite}
body.micro-pose-ready #app canvas,body.micro-pose-happy #app canvas,body.micro-pose-goal #app canvas{transform:translateY(-8px) scale(1.015)}
body.micro-pose-confused #app canvas,body.micro-pose-curious #app canvas,body.micro-pose-head-tilt #app canvas{transform:rotate(-5deg)}
body.micro-pose-offline #app canvas,body.micro-pose-error #app canvas{transform:translateY(7px) rotate(1.5deg)}
body.micro-pose-focused #app canvas{transform:translateY(3px) scale(.995)}
body.micro-pose-surprised #app canvas{transform:translateY(-12px) scale(1.02)}
body.micro-pose-shy #app canvas{transform:translateY(9px) rotate(-2deg) scale(.985)}
body.micro-pose-sleepy #app canvas,body.micro-pose-yawn #app canvas{animation:microBreathe 3.4s ease-in-out infinite}
body.micro-pose-look-side #app canvas{transform:translateX(22px) rotate(2deg)}
body.micro-pose-stretch #app canvas{transform:translateY(-10px) scale(.985,1.055)}
body.micro-pose-curl #app canvas{transform:translateY(48px) scale(.9,.8) rotate(-3deg)}
body.micro-pose-sleep-sitting #app canvas{animation:microBreathe 3.8s ease-in-out infinite}
body.micro-pose-sleep-lying #app canvas{transform-origin:50% 50%;transform:translateY(14%) rotate(-72deg) scale(.62)}
body.micro-pose-thumb-up #app canvas{transform:translateY(-6px) rotate(1.5deg)}
body.micro-pose-timer #app canvas,body.micro-pose-update #app canvas{animation:microThink 3s ease-in-out infinite}
body.micro-pose-timer-done #app canvas,body.micro-pose-reminder #app canvas{transform:translateY(-10px) rotate(-1.5deg)}

/* Lotto B: oggetti 2D leggeri a lato, mai sopra faccia/corpo. */
#microSymbol.object{top:calc(54px + env(safe-area-inset-top));right:12px;width:68px;height:68px;border-radius:22px;background:rgba(7,24,46,.78)}
#microSymbol.object svg{width:46px;height:46px}
body.app-speaking #microSymbol.object{top:calc(10px + env(safe-area-inset-top));right:12px;width:48px;height:48px;border-radius:16px}
body.app-speaking #microSymbol.object svg{width:34px;height:34px}
@keyframes microDesk{0%,100%{transform:translateY(2px) rotate(-.6deg)}50%{transform:translateY(-3px) rotate(.6deg)}}
@keyframes microSteps{0%,100%{transform:translateX(-18px) translateY(0)}50%{transform:translateX(18px) translateY(-5px)}}
@keyframes microRoll{0%{transform:rotate(0) translateX(-10px) scale(.80)}55%{transform:rotate(-52deg) translateY(5%) scale(.66)}100%{transform:rotate(-8deg) translateX(6px) scale(.82)}}
@keyframes microRise{0%{transform:translateY(34px) scale(.94,.88)}55%{transform:translateY(-14px) scale(1.01)}100%{transform:translateY(-4px)}}
@keyframes microSway{0%,100%{transform:rotate(-2deg)}50%{transform:rotate(2deg) translateY(-3px)}}
body.micro-pose-idea #app canvas,body.micro-pose-show-object #app canvas,body.micro-pose-high-five #app canvas{transform:translateY(-8px) rotate(2deg) scale(1.01)}
body.micro-pose-messages #app canvas,body.micro-pose-calendar #app canvas,body.micro-pose-sticky-note #app canvas{animation:microDesk 2.8s ease-in-out infinite}
body.micro-pose-music #app canvas{animation:microSway 1.8s ease-in-out infinite}
body.micro-pose-reading #app canvas,body.micro-pose-writing #app canvas,body.micro-pose-laptop #app canvas,body.micro-pose-keyboard #app canvas,body.micro-pose-desk-focus #app canvas{transform:translateY(8px) rotate(-1deg) scale(.995)}
body.micro-pose-pen #app canvas,body.micro-pose-mouse #app canvas,body.micro-pose-pointing #app canvas{transform:translateX(16px) rotate(2.5deg)}
body.micro-pose-coffee-cup #app canvas,body.micro-pose-plant #app canvas,body.micro-pose-lamp #app canvas{animation:microBreathe 3.6s ease-in-out infinite}
body.micro-pose-coffee-break #app canvas{transform:translateY(18px) rotate(-1deg) scale(.99)}
body.micro-pose-work-together #app canvas{transform:translateX(-12px) rotate(-1.5deg)}
body.micro-pose-tiny-steps #app canvas{animation:microSteps 1.6s ease-in-out infinite}
body.micro-pose-bending #app canvas,body.micro-pose-apology #app canvas{transform:translateY(22px) rotate(3deg) scale(.985)}
body.micro-pose-three-quarter #app canvas{transform:translateX(18px) rotate(4deg) scale(.985,1)}
body.micro-pose-look-back #app canvas{transform:translateX(-20px) rotate(-5deg) scale(.985,1)}
body.micro-pose-sit-edge #app canvas{transform:translateY(42px) scale(.97,.94)}
body.micro-pose-head-hands #app canvas{transform:translateY(30px) rotate(-3deg) scale(.94,.9)}
body.micro-pose-rolling #app canvas{transform-origin:50% 58%;animation:microRoll 2.8s ease-in-out infinite}
body.micro-pose-getting-up #app canvas{animation:microRise 2.4s ease-in-out infinite}
body.micro-pose-caress #app canvas,body.micro-pose-hug-affection #app canvas{transform:translateY(6px) rotate(-2deg) scale(.99)}
body.micro-pose-slow-nod #app canvas{animation:microDesk 3.2s ease-in-out infinite}

/* Lotto C: visiera/petto e routine scelta. Simboli a lato, maschera invariata. */
@keyframes microLoading{0%,100%{filter:brightness(1) drop-shadow(0 0 4px rgba(34,211,238,.25))}50%{filter:brightness(1.1) drop-shadow(0 0 20px rgba(34,211,238,.65))}}
@keyframes microGentleAlert{0%,100%{filter:sepia(.18) saturate(1.08) brightness(1)}50%{filter:sepia(.32) saturate(1.18) brightness(1.08) drop-shadow(0 0 16px rgba(245,158,11,.45))}}
@keyframes microWarmLight{0%,100%{filter:sepia(.16) saturate(1.06) brightness(1.01)}50%{filter:sepia(.24) saturate(1.1) brightness(1.06) drop-shadow(0 0 18px rgba(251,191,36,.38))}}
@keyframes microWaves{0%,100%{filter:brightness(1) drop-shadow(0 0 3px rgba(34,211,238,.2))}50%{filter:brightness(1.07) drop-shadow(0 0 18px rgba(34,211,238,.5))}}
@keyframes microHeart{0%,100%{filter:brightness(1) drop-shadow(0 0 4px rgba(244,114,182,.22))}45%{filter:brightness(1.07) drop-shadow(0 0 18px rgba(244,114,182,.52))}}
body.micro-chest-loading #app canvas{animation:microLoading 1.6s ease-in-out infinite}
body.micro-chest-gentle-alert #app canvas{animation:microGentleAlert 1.8s ease-in-out infinite}
body.micro-chest-warm-light #app canvas{animation:microWarmLight 3.2s ease-in-out infinite}
body.micro-chest-waves #app canvas{animation:microWaves 2.4s ease-in-out infinite}
body.micro-chest-heart #app canvas{animation:microHeart 2s ease-in-out infinite}
body.micro-chest-pause #app canvas{filter:saturate(.82) brightness(.96)}
body.micro-pose-wink #app canvas{transform:rotate(-4deg) translateY(-4px)}
body.micro-pose-relaxed-eyes #app canvas,body.micro-pose-sleep-eyes #app canvas{animation:microBreathe 3.8s ease-in-out infinite}
body.micro-pose-sparkle-eyes #app canvas{transform:translateY(-9px) scale(1.015)}
body.micro-pose-worried-eyes #app canvas{transform:translateY(8px) rotate(2deg) scale(.99)}
body.micro-pose-determined-eyes #app canvas{transform:translateY(2px) scale(.998)}
body.micro-pose-chest-loading #app canvas,body.micro-pose-chest-waves #app canvas{animation:microThink 3s ease-in-out infinite}
body.micro-pose-chest-gentle-alert #app canvas{transform:translateY(-5px) rotate(-1deg)}
body.micro-pose-chest-warm-light #app canvas,body.micro-pose-chest-heart #app canvas{animation:microBreathe 3.6s ease-in-out infinite}
body.micro-pose-chest-pause #app canvas{transform:translateY(16px) scale(.99)}
body.micro-pose-wake-up #app canvas{transform:translateY(-12px) scale(1.015)}
body.micro-pose-good-morning #app canvas,body.micro-pose-goodnight #app canvas{transform:rotate(-2deg)}
body.micro-pose-night-standby #app canvas,body.micro-pose-recharge #app canvas,body.micro-pose-calm-evening #app canvas,body.micro-pose-meditation #app canvas{animation:microBreathe 4.2s ease-in-out infinite}
body.micro-pose-eye-break #app canvas{transform:translateX(14px) rotate(1.5deg)}
body.micro-pose-movement-break #app canvas{animation:microSteps 1.8s ease-in-out infinite}
body.micro-pose-focus-mode #app canvas,body.micro-pose-deep-focus #app canvas{transform:translateY(7px) scale(.995)}
body.micro-pose-water-reminder #app canvas,body.micro-pose-posture-reminder #app canvas{transform:translateY(-4px)}
body.micro-pose-activity-start #app canvas{transform:translateX(16px) rotate(2deg)}
body.micro-pose-activity-done #app canvas,body.micro-pose-list-done #app canvas{transform:translateY(-10px) scale(1.015)}
body.micro-pose-calendar-today #app canvas,body.micro-pose-appointment-soon #app canvas{animation:microDesk 2.8s ease-in-out infinite}
body.micro-pose-guided-breathing #app canvas{animation:microBreathe 4.6s ease-in-out infinite}
body.micro-pose-gratitude #app canvas{transform:translateY(10px) rotate(-2deg) scale(.99)}

/* Lotto D: IA/voce e tocco/cooperazione. Simboli astratti a lato, nessuna
   mano umana realistica sopra faccia/corpo, proporzioni/maschera invariate. */
@keyframes microCoopSway{0%,100%{transform:rotate(-2.5deg) translateY(2px)}50%{transform:rotate(2.5deg) translateY(-3px)}}
@keyframes microLift{0%,100%{transform:translateY(8px) scale(.99)}50%{transform:translateY(-18px) scale(1.01)}}
body.micro-pose-audio-waves #app canvas,body.micro-pose-voice-output #app canvas{animation:microListen 2s ease-in-out infinite}
body.micro-pose-data-processing #app canvas,body.micro-pose-chart-analysis #app canvas,body.micro-pose-ai-thinking-symbol #app canvas{animation:microThink 2.8s ease-in-out infinite}
body.micro-pose-waiting-data #app canvas,body.micro-pose-sync-preview #app canvas,body.micro-pose-gentle-debug #app canvas{animation:microDesk 3s ease-in-out infinite}
body.micro-pose-translation #app canvas,body.micro-pose-summary #app canvas{transform:translateY(6px) rotate(-1.5deg)}
body.micro-pose-checklist-ready #app canvas,body.micro-pose-ai-connected #app canvas,body.micro-pose-voice-ready #app canvas{transform:translateY(-9px) rotate(1.5deg) scale(1.012)}
body.micro-pose-answer-progress #app canvas,body.micro-pose-prompt-received #app canvas{transform:translateX(14px) rotate(2deg)}
body.micro-pose-microphone-off #app canvas{transform:translateY(8px) rotate(-1deg) scale(.99)}
body.micro-pose-touch-head #app canvas,body.micro-pose-slow-caress #app canvas,body.micro-pose-comfort #app canvas{animation:microCoopSway 3.6s ease-in-out infinite}
body.micro-pose-touch-hand #app canvas,body.micro-pose-handshake #app canvas,body.micro-pose-pass-object #app canvas{transform:translateX(18px) rotate(2.5deg)}
body.micro-pose-touch-chest #app canvas,body.micro-pose-receive-object #app canvas{transform:translateY(5px) scale(.995)}
body.micro-pose-high-five-high #app canvas,body.micro-pose-applause-together #app canvas,body.micro-pose-encouragement #app canvas{transform:translateY(-13px) rotate(2deg) scale(1.018)}
body.micro-pose-side-hug #app canvas{transform:translateX(-20px) rotate(-3deg) scale(.99)}
body.micro-pose-gentle-lift #app canvas{animation:microLift 3s ease-in-out infinite}
body.micro-pose-sticky-together #app canvas,body.micro-pose-teamwork #app canvas{animation:microDesk 2.9s ease-in-out infinite}
body.micro-pose-point-together #app canvas{transform:translateX(20px) rotate(3deg)}

/* Lotto E: diagnostica/sistema. Simboli astratti a lato; nessuna diagnosi,
   percentuale o mano umana, maschera/proporzioni invariate. */
body.micro-pose-system-online #app canvas,body.micro-pose-connection-returned #app canvas,body.micro-pose-update-complete #app canvas,body.micro-pose-backup-ready #app canvas,body.micro-pose-system-ready #app canvas{transform:translateY(-10px) rotate(1.5deg) scale(1.014)}
body.micro-pose-system-offline #app canvas,body.micro-pose-microphone-denied #app canvas,body.micro-pose-network-error #app canvas,body.micro-pose-voice-error #app canvas,body.micro-pose-access-denied #app canvas{transform:translateY(8px) rotate(1.5deg) scale(.99)}
body.micro-pose-wifi-weak #app canvas,body.micro-pose-sensors-preview #app canvas,body.micro-pose-camera-ready #app canvas{animation:microDesk 3s ease-in-out infinite}
body.micro-pose-update-progress #app canvas,body.micro-pose-system-check #app canvas,body.micro-pose-importing #app canvas,body.micro-pose-local-sync #app canvas,body.micro-pose-long-loading #app canvas{animation:microThink 3s ease-in-out infinite}
body.micro-pose-restart-pose #app canvas{animation:microSway 2.6s ease-in-out infinite}
body.micro-pose-maintenance-preview #app canvas,body.micro-pose-battery-preview #app canvas,body.micro-pose-energy-saving #app canvas,body.micro-pose-patient-wait #app canvas{animation:microBreathe 4s ease-in-out infinite}
body.micro-pose-local-memory #app canvas,body.micro-pose-storage-space #app canvas,body.micro-pose-privacy-shield #app canvas,body.micro-pose-secure-key #app canvas{transform:translateY(4px) rotate(-1deg)}
body.micro-pose-exporting #app canvas,body.micro-pose-app-install #app canvas,body.micro-pose-recovery-complete #app canvas{transform:translateX(14px) rotate(2deg)}
body.micro-pose-retry #app canvas{animation:microDesk 2.4s ease-in-out infinite}
body.micro-pose-airplane-preview #app canvas{transform:translateX(18px) translateY(-8px) rotate(3deg)}
@media (prefers-reduced-motion:reduce){
  #app canvas,#microSymbol{transition:none!important;animation:none!important}
  body[class*="micro-pose-"] #app canvas{transform:none!important;filter:none!important}
  #microSymbol.object{width:58px;height:58px}
  #microSymbol.show{transform:none}
}

/* Studio: nessuna icona sovrapposta. Gli oggetti sono geometria 3D nella
   scena e si toccano direttamente con il raycaster nella scheda animazioni. */
/* Chiusura stile chiaro: vince sulle definizioni scure precedenti. */
#microSymbol,#microSymbol.object{background:rgba(255,255,255,.94)!important;border-color:rgba(37,99,235,.35)!important;color:#2563eb!important}
</style><script>
(function () {
  var MOTIONS = ${JSON.stringify(MOTIONS)};
  var EXPRESSIONS = ${JSON.stringify(EXPRESSIONS)};
  var CHARACTER_IDS = ${JSON.stringify(CHARACTERS)};
  var BACKGROUNDS = ${JSON.stringify(BACKGROUNDS)};
  var PRESETS = ${JSON.stringify(PRESETS)};
  var EMOTIONS = ${JSON.stringify(EMOTIONS)};
  // Id ammessi per la scena 3D. Gli oggetti non sono piu icone sovrapposte:
  // la scheda animazioni disegna la stanza e gestisce il tocco sugli oggetti.
  var STUDIO_SCENE_IDS = {
    biblioteca: 1, giardino: 1, cucina: 1, spiaggia: 1, spazio: 1, aula: 1,
    officina: 1, salotto: 1, camera: 1, castello: 1, scrivania: 1, off: 1,
    gioco: 1, bagno: 1, 'cucina-stanze': 1, 'camera-stanze': 1,
    'giardino-stanze': 1, 'biblioteca-stanze': 1, 'officina-stanze': 1,
    'spiaggia-stanze': 1, 'spazio-stanze': 1
  };
  // Stanze Robottino: bersagli e azioni ammessi, derivati dal catalogo unico.
  var STANZA_OBJECTS = ${JSON.stringify(STANZA_OBJECTS)};
  var STANZA_ACTIONS = ${JSON.stringify(STANZA_ACTIONS)};
  var STANZA_OGGETTI_AZIONE = ${JSON.stringify(STANZA_OGGETTI_AZIONE)};
  var pending = [];
  function clickSelector(selector) {
    var btn = document.querySelector(selector);
    if (!btn) return false;
    btn.click();
    return true;
  }
  function setComicText(id, value) {
    var el = document.getElementById(id);
    if (!el) return false;
    el.value = String(value || '').slice(0, 140);
    el.dispatchEvent(new Event('input', { bubbles: true }));
    return true;
  }

  var SECTIONS = ['nome','colori','maschera','aspetto','accessori','personalita','sfondo','fumetto','salva'];
  function fire(el, type) { el.dispatchEvent(new Event(type, { bubbles: true })); }
  function setColorInput(id, value) {
    var el = document.getElementById(id);
    if (!el || !/^#[0-9a-f]{6}$/i.test(String(value))) return false;
    el.value = String(value).toLowerCase();
    fire(el, 'input'); fire(el, 'change');
    return true;
  }
  function setCheckbox(id, value) {
    var el = document.getElementById(id);
    if (!el || typeof value !== 'boolean') return false;
    if (el.checked !== value) { el.checked = value; fire(el, 'change'); fire(el, 'click'); }
    return true;
  }
  function applyPatch(patch) {
    if (!patch || typeof patch !== 'object' || Array.isArray(patch)) return true;
    var ok = true;
    var colorInputs = {
      bodyColor: 'colorPicker', maskColor: 'maskColorPicker',
      borderColor: 'borderColorPicker', eyeColor: 'eyeColorPicker',
      bowColor: 'accBowColor', capColor: 'accCapColor',
      glassesColor: 'accGlassesColor', starColor: 'accStarColor',
      heartColor: 'accHeartColor', headphonesColor: 'accHeadphonesColor',
      scarfColor: 'accScarfColor', hairColor: 'hairColorPicker'
    };
    var checkboxes = {
      bow: 'accBow', cap: 'accCap', glasses: 'accGlasses', star: 'accStar',
      heart: 'accHeart', headphones: 'accHeadphones', scarf: 'accScarf',
      comicEnabled: 'comicEnabled', comicUserEnabled: 'comicUserEnabled'
    };
    var ranges = {
      headScale: [0.85, 1.15], bodyScale: [0.85, 1.15], armLength: [0.8, 1.25],
      legLength: [0.8, 1.25], legWidth: [0.8, 1.2], footSize: [0.8, 1.25]
    };
    // Tipo maschera prima di iride/capelli: i pulsanti Dolce non devono
    // ribaltare una scelta Classica/Con viso dello stesso patch.
    if (patch.maskType !== undefined) {
      if (['classica','viso','dolce'].indexOf(patch.maskType) < 0) ok = false;
      else {
        var radio = document.querySelector('input[name="maskType"][value="' + patch.maskType + '"]');
        if (!radio) ok = false;
        else if (!radio.checked) radio.click();
      }
    }
    Object.keys(patch).forEach(function(key) {
      var value = patch[key];
      if (key === 'maskType' || key === 'maskFace') return;
      if (key === 'borderInvisible') {
        var borderMode = document.getElementById('borderInvisibleBtn');
        if (!borderMode || typeof value !== 'boolean') ok = false;
        else if ((borderMode.getAttribute('aria-pressed') === 'true') !== value) borderMode.click();
        return;
      }
      if (colorInputs[key]) { if (!setColorInput(colorInputs[key], value)) ok = false; return; }
      if (checkboxes[key]) { if (!setCheckbox(checkboxes[key], value)) ok = false; return; }
      if (ranges[key]) {
        var range = document.getElementById(key);
        if (!range || typeof value !== 'number' || value < ranges[key][0] || value > ranges[key][1]) ok = false;
        else { range.value = String(value); fire(range, 'input'); fire(range, 'change'); }
        return;
      }
      if (key === 'irisColor') {
        var iris = document.querySelector('#irisBtns button[data-iris="' + String(value).toLowerCase() + '"]');
        if (iris) iris.click();
        else if (!setColorInput('eyeColorPicker', value)) ok = false;
        return;
      }
      if (key === 'mouthType') {
        if (['cuoricino','sorrisetto','gattino'].indexOf(value) < 0 ||
            !clickSelector('#mouthBtns button[data-mouth="' + value + '"]')) ok = false;
        return;
      }
      if (key === 'expression') {
        if (EXPRESSIONS.indexOf(value) < 0 ||
            !clickSelector('[data-expression="' + value + '"]')) ok = false;
        return;
      }
      if (key === 'roundEyes') {
        var eyeBtn = null;
        document.querySelectorAll('#btns button').forEach(function(btn) {
          if (/^Occhi (tondi|felici)$/.test(btn.textContent.trim())) eyeBtn = btn;
        });
        if (!eyeBtn || typeof value !== 'boolean') ok = false;
        else {
          var currentRound = eyeBtn.textContent.trim() === 'Occhi felici';
          if (currentRound !== value) eyeBtn.click();
        }
        return;
      }
      if (key === 'backgroundGallery') {
        if (BACKGROUNDS.indexOf(value) < 0 ||
            !clickSelector('[data-background-gallery="' + value + '"]')) ok = false;
        return;
      }
      if (key === 'backgroundPreset' && patch.backgroundMode === 'preset') {
        if (PRESETS.indexOf(value) < 0 ||
            !clickSelector('[data-background="' + value + '"]')) ok = false;
        return;
      }
      if (key === 'sceneSize') {
        if (['automatica','grande','media','piccola'].indexOf(value) < 0 ||
            !clickSelector('[data-scene-size="' + value + '"]')) ok = false;
        return;
      }
      if (key === 'roomLight') {
        if (['giorno','notte'].indexOf(value) < 0 ||
            !clickSelector('[data-room-light="' + value + '"]')) ok = false;
        return;
      }
      if (key === 'roomVariant') {
        if (['azzurra','rosa'].indexOf(value) < 0 ||
            !clickSelector('[data-room-variant="' + value + '"]')) ok = false;
        return;
      }
      if (key === 'emotionSymbol') {
        if (EMOTIONS.indexOf(value) < 0 ||
            !clickSelector('[data-emotion-symbol="' + value + '"]')) ok = false;
        return;
      }
      if (key === 'backgroundMode') {
        if (value === 'stanza' && !clickSelector('#roomChoice')) ok = false;
        return;
      }
      if (key === 'backgroundFit') return; // cover default for gallery/preset
      ok = false; // chiave non in allowlist: mai selettori arbitrari
    });
    return ok;
  }
  function openSection(section) {
    if (SECTIONS.indexOf(section) < 0) return true;
    var panel = document.getElementById('panel-' + section);
    var tab = document.querySelector('#tabs button[data-panel="panel-' + section + '"]');
    if (!panel || !tab) return false;
    if (!panel.classList.contains('open')) tab.click();
    return true;
  }

  var MICRO_POSES = ['none','listen','listen-continuous','think','think-deep','search','ready','confused','offline','happy','focused','surprised','curious','shy','sleepy','chest-pulse','chest-success','head-tilt','look-side','stretch','yawn','curl','sleep-sitting','sleep-lying','thumb-up','timer','timer-done','reminder','goal','update','error','idea','messages','music','calendar','reading','writing','pen','coffee-cup','laptop','keyboard','mouse','sticky-note','plant','lamp','coffee-break','desk-focus','show-object','work-together','tiny-steps','pointing','bending','three-quarter','look-back','sit-edge','head-hands','rolling','getting-up','high-five','caress','hug-affection','slow-nod','apology','wink','relaxed-eyes','sparkle-eyes','sleep-eyes','worried-eyes','determined-eyes','chest-loading','chest-gentle-alert','chest-warm-light','chest-waves','chest-heart','chest-pause','wake-up','good-morning','night-standby','recharge','eye-break','movement-break','focus-mode','deep-focus','water-reminder','posture-reminder','activity-start','activity-done','list-done','calendar-today','appointment-soon','calm-evening','goodnight','guided-breathing','meditation','gratitude','audio-waves','data-processing','chart-analysis','waiting-data','sync-preview','translation','summary','checklist-ready','answer-progress','prompt-received','gentle-debug','ai-connected','ai-thinking-symbol','voice-ready','microphone-off','voice-output','touch-head','touch-hand','touch-chest','slow-caress','high-five-high','handshake','side-hug','gentle-lift','sticky-together','point-together','teamwork','pass-object','receive-object','applause-together','encouragement','comfort','system-online','system-offline','wifi-weak','connection-returned','update-progress','update-complete','restart-pose','maintenance-preview','system-check','sensors-preview','camera-ready','microphone-denied','battery-preview','energy-saving','local-memory','backup-ready','importing','exporting','storage-space','network-error','voice-error','retry','recovery-complete','airplane-preview','app-install','local-sync','privacy-shield','secure-key','access-denied','long-loading','patient-wait','system-ready'];
  var MICRO_SYMBOLS = ['none','waves','waves-continuous','dots','idea','search','check','question','offline','sparkle','focus','surprise','curiosity','heart','sleep','chest','success','tilt','look','stretch','yawn','curl','thumb','timer','bell','goal','update','error','bulb','message','music','calendar','book','notebook','pen','coffee','laptop','keyboard','mouse','sticky','plant','lamp','coffee-break','desk','object','together','steps','point','bend','turn','look-back','edge','head-hands','roll','rise','high-five','caress','affection','nod','apology','wink','relaxed-eyes','sparkle-eyes','sleep-eyes','worried-eyes','determined-eyes','chest-loading','chest-gentle-alert','chest-warm-light','chest-waves','chest-heart','chest-pause','sunrise','morning','night-standby','battery','eye-break','movement-break','do-not-disturb','deep-focus','water','posture','activity-start','activity-done','list-done','calendar-today','appointment','calm-evening','goodnight','breathing','meditation','gratitude','audio-waves','data-processing','chart','waiting-data','sync','translation','summary','checklist','answer-progress','prompt','debug','ai-connected','ai-thinking','voice-ready','microphone-off','speaker','touch-head','touch-hand','touch-chest','slow-caress','high-five-high','handshake','side-hug','gentle-lift','sticky-together','point-together','teamwork','pass-object','receive-object','applause','encouragement','comfort','system-online','system-offline','wifi-weak','connection-returned','update-progress','update-complete','restart-pose','maintenance-preview','system-check','sensors-preview','camera-ready','microphone-denied','battery-preview','energy-saving','local-memory','backup-ready','importing','exporting','storage-space','network-error','voice-error','retry','recovery-complete','airplane-preview','app-install','local-sync','privacy-shield','secure-key','access-denied','long-loading','patient-wait','system-ready'];
  var MICRO_CHEST = ['normal','pulse','success','dim','warm','alert','loading','gentle-alert','warm-light','waves','heart','pause'];
  var MICRO_GLYPHS = {
    waves:')))', 'waves-continuous':'((()))', dots:'...', idea:'!', search:'Q',
    check:'✓', question:'?', offline:'—', sparkle:'✦', focus:'◎', surprise:'!',
    curiosity:'?', heart:'♥', sleep:'Z', chest:'>-', success:'✓', tilt:'?',
    look:'→', stretch:'↕', yawn:'Z', curl:'◡', timer:'◷', bell:'♪',
    goal:'✓', update:'↻', error:'!', bulb:'💡', message:'✉', music:'♪',
    calendar:'▦', book:'▤', notebook:'▥', pen:'✎', coffee:'☕', laptop:'▭',
    keyboard:'⌨', mouse:'◯', sticky:'▣', plant:'♧', lamp:'◐',
    'coffee-break':'☕', desk:'▭', object:'✦', together:'♥', steps:'••',
    point:'→', bend:'◡', turn:'↷', 'look-back':'↶', edge:'—',
    'head-hands':'◡', roll:'↻', rise:'↑', 'high-five':'✋', caress:'♥',
    affection:'♥', nod:'✓', apology:'◡',
    wink:'>•', 'relaxed-eyes':'◡◡', 'sparkle-eyes':'✦✦', 'sleep-eyes':'- -',
    'worried-eyes':'•︵•', 'determined-eyes':'> <', 'chest-loading':'↻',
    'chest-gentle-alert':'!', 'chest-warm-light':'☀', 'chest-waves':'≈',
    'chest-heart':'♥', 'chest-pause':'Ⅱ',
    'audio-waves':'≈', 'data-processing':'▦', chart:'↗', 'waiting-data':'◷',
    sync:'↻', translation:'A文', summary:'▤', checklist:'✓',
    'answer-progress':'…', prompt:'✉', debug:'♡', 'ai-connected':'✓',
    'ai-thinking':'…', 'voice-ready':'♪', 'microphone-off':'—', speaker:'♪',
    'touch-head':'◎', 'touch-hand':'◎', 'touch-chest':'♥', 'slow-caress':'♥',
    'high-five-high':'✦', handshake:'◎◎', 'side-hug':'♥', 'gentle-lift':'↑',
    'sticky-together':'▣', 'point-together':'→', teamwork:'♥',
    'pass-object':'→', 'receive-object':'←', applause:'✦',
    encouragement:'↗', comfort:'♥',
    'system-online':'✓','system-offline':'—','wifi-weak':'≈','connection-returned':'✓',
    'update-progress':'↻','update-complete':'✓','restart-pose':'↻','maintenance-preview':'⚙',
    'system-check':'◎','sensors-preview':'◎','camera-ready':'▣','microphone-denied':'—',
    'battery-preview':'▭','energy-saving':'♧','local-memory':'▤','backup-ready':'✓',
    importing:'↓',exporting:'↑','storage-space':'▦','network-error':'!',
    'voice-error':'!','retry':'↻','recovery-complete':'✓','airplane-preview':'✈',
    'app-install':'↓','local-sync':'↻','privacy-shield':'♡','secure-key':'⚿',
    'access-denied':'—','long-loading':'◷','patient-wait':'◷','system-ready':'✓'
  };

    var MICRO_SVG = {
      bulb:'<path d="M9 18h6M10 21h4M12 3a6 6 0 0 1 3.5 10.9c-.7.5-1 1-1.1 2.1h-4.8c-.1-1.1-.4-1.6-1.1-2.1A6 6 0 0 1 12 3z"/>',
      message:'<rect x="3" y="6" width="18" height="12" rx="2"/><path d="m4 7 8 6 8-6"/>',
      music:'<path d="M9 18V6l10-2v11"/><circle cx="6.5" cy="18" r="2.5"/><circle cx="16.5" cy="15" r="2.5"/>',
      calendar:'<rect x="4" y="5" width="16" height="15" rx="2"/><path d="M4 10h16M8 3v4M16 3v4M8 14h3M13 14h3M8 17h3"/>',
      book:'<path d="M12 6c-2-1.5-5-2-8-1v14c3-1 6-.5 8 1 2-1.5 5-2 8-1V5c-3-1-6-.5-8 1zM12 6v14"/>',
      notebook:'<rect x="6" y="3" width="13" height="18" rx="2"/><path d="M9 8h7M9 12h7M9 16h5M6 7H4M6 12H4M6 17H4"/>',
      pen:'<path d="m4 20 4.5-1L20 7.5a2.1 2.1 0 0 0-3-3L5.5 16 4 20zM14.5 6.5l3 3"/>',
      coffee:'<path d="M5 9h12v6a5 5 0 0 1-5 5h-2a5 5 0 0 1-5-5V9zM17 10h1.5a2.5 2.5 0 0 1 0 5H17M8 3c0 1.5 1 1.5 1 3M12 3c0 1.5 1 1.5 1 3"/>',
      laptop:'<rect x="5" y="5" width="14" height="10" rx="1.5"/><path d="M3 19h18l-1.5-4h-15L3 19zM10 17h4"/>',
      keyboard:'<rect x="3" y="7" width="18" height="10" rx="2"/><path d="M7 11h.01M11 11h.01M15 11h.01M7 14h10"/>',
      mouse:'<rect x="8" y="3" width="8" height="18" rx="4"/><path d="M12 7v3"/>',
      sticky:'<path d="M6 3h12v12l-6 6H6V3zM18 15h-6v6"/>',
      plant:'<path d="M12 21v-8M12 13c-4 0-6-2.5-6-6 3.5 0 6 2 6 6zm0-2c0-4 2.5-6 6-6 0 3.5-2 6-6 6zM7 21h10"/>',
      lamp:'<path d="M9 3h6l3 8H6L9 3zM12 11v7M8 21h8M12 18v3"/>',
      desk:'<path d="M3 10h18M5 10v9M19 10v9M5 14h6M14 14h5M8 6h8"/>',
      'coffee-break':'<path d="M5 9h12v6a5 5 0 0 1-5 5h-2a5 5 0 0 1-5-5V9zM17 10h1.5a2.5 2.5 0 0 1 0 5H17M8 3c0 1.5 1 1.5 1 3M12 3c0 1.5 1 1.5 1 3"/>',
      object:'<path d="m12 3 2.2 5.8L20 11l-5.8 2.2L12 19l-2.2-5.8L4 11l5.8-2.2L12 3z"/>',
      sunrise:'<path d="M5 18a7 7 0 0 1 14 0M12 5V2M4.5 9l-2-2M19.5 9l2-2M3 21h18M7 21h10"/>',
      morning:'<circle cx="12" cy="12" r="4"/><path d="M12 2v3M12 19v3M2 12h3M19 12h3M4.5 4.5l2 2M17.5 17.5l2 2M19.5 4.5l-2 2M6.5 17.5l-2 2"/>',
      'night-standby':'<path d="M20 15.5A8.5 8.5 0 1 1 8.5 4a7 7 0 0 0 11.5 11.5zM17 4l.7 1.8L19.5 6.5l-1.8.7L17 9l-.7-1.8L14.5 6.5l1.8-.7L17 4z"/>',
      battery:'<rect x="3" y="8" width="16" height="9" rx="2"/><path d="M21 11v3M6 11v3M10 11v3M14 11v3"/>',
      'eye-break':'<path d="M2.5 12S6 5.5 12 5.5 21.5 12 21.5 12 18 18.5 12 18.5 2.5 12 2.5 12z"/><circle cx="12" cy="12" r="3"/><path d="M5 4l14 16"/>',
      'movement-break':'<circle cx="13" cy="4.5" r="2"/><path d="m12 8-3 4 3 3 1 6M9 12l-4 2M12 15l-4 5M12 8l4 2 3-1"/>',
      'do-not-disturb':'<circle cx="12" cy="12" r="9"/><path d="M5.5 5.5l13 13"/>',
      'deep-focus':'<circle cx="12" cy="12" r="8"/><circle cx="12" cy="12" r="4"/><path d="M12 2v4M12 18v4M2 12h4M18 12h4"/>',
      water:'<path d="M6 3h12l-1.5 18h-9L6 3zM7 9c2-1.2 3.5 1 5 0s3 1 5 0"/>',
      posture:'<circle cx="13" cy="4" r="2"/><path d="M13 7v7l-3 7M13 10l4 3M13 14l4 3-1 4M8 21h11"/>',
      'activity-start':'<path d="M5 21V4M5 5h12l-3 4 3 4H5"/>',
      'activity-done':'<circle cx="12" cy="12" r="9"/><path d="m8 12.5 2.5 2.5L16 9.5"/>',
      'list-done':'<path d="m4 6 1.5 1.5L8 5M11 6h9M4 12l1.5 1.5L8 11M11 12h9M4 18l1.5 1.5L8 17M11 18h9"/>',
      'calendar-today':'<rect x="4" y="5" width="16" height="15" rx="2"/><path d="M4 10h16M8 3v4M16 3v4"/><circle cx="12" cy="15" r="2.5"/>',
      appointment:'<circle cx="12" cy="13" r="7"/><path d="M12 9v4l3 2M9 3h6M12 3v3"/>',
      'calm-evening':'<path d="M20 15.5A8.5 8.5 0 1 1 8.5 4a7 7 0 0 0 11.5 11.5zM4 20h16"/>',
      goodnight:'<path d="M20 15.5A8.5 8.5 0 1 1 8.5 4a7 7 0 0 0 11.5 11.5zM16 3h5l-5 5h5"/>',
      breathing:'<path d="M3 9c3-3 6 3 9 0s6 3 9 0M3 15c3-3 6 3 9 0s6 3 9 0"/>',
      meditation:'<path d="M12 20c-4 0-7-2.5-8-6 3 0 5.5 1 7 3-1-4 0-8 1-11 1 3 2 7 1 11 1.5-2 4-3 7-3-1 3.5-4 6-8 6z"/>',
      gratitude:'<path d="M12 20s-7-4.3-9-9a5 5 0 0 1 9-3 5 5 0 0 1 9 3c-2 4.7-9 9-9 9z"/>',
      'audio-waves':'<path d="M4 10v4M8 7v10M12 4v16M16 7v10M20 10v4"/>',
      'data-processing':'<rect x="5" y="5" width="14" height="14" rx="2"/><path d="M9 9h6v6H9zM9 2v3M15 2v3M9 19v3M15 19v3M2 9h3M2 15h3M19 9h3M19 15h3"/>',
      chart:'<path d="M4 4v16h16M7 16l4-5 3 3 5-7"/><circle cx="11" cy="11" r="1"/><circle cx="14" cy="14" r="1"/>',
      'waiting-data':'<path d="M7 3h10M7 21h10M8 3c0 5 8 5 8 9s-8 4-8 9M16 3c0 5-8 5-8 9s8 4 8 9"/>',
      sync:'<path d="M20 12a8 8 0 0 1-13.7 5.7M4 12a8 8 0 0 1 13.7-5.7M18 3v4h-4M6 21v-4h4"/>',
      translation:'<path d="M4 6h9M8.5 4v2c0 4-2 7-4.5 9M6 9c1.5 3 4 5.5 7 7M13 21l4-10 4 10M14.5 17h5"/>',
      summary:'<path d="M7 3h8l4 4v14H7zM15 3v4h4M10 12h6M10 16h4M10 8h2"/>',
      checklist:'<rect x="6" y="4" width="13" height="17" rx="2"/><path d="M10 4a2 2 0 0 1 4 0M9 11l1.5 1.5L13 10M15 11h2M9 17l1.5 1.5L13 16M15 17h2"/>',
      'answer-progress':'<path d="M4 5h16v11H9l-5 4V5zM8 11h.01M12 11h.01M16 11h.01"/>',
      prompt:'<rect x="3" y="6" width="18" height="12" rx="2"/><path d="m4 7 8 6 8-6M8 21h8"/>',
      debug:'<circle cx="11" cy="11" r="6"/><path d="m15.5 15.5 5 5M8.5 11h5M11 8.5v5"/>',
      'ai-connected':'<circle cx="7" cy="12" r="3"/><circle cx="17" cy="12" r="3"/><path d="M10 12h4M7 5V3M17 5V3M7 21v-2M17 21v-2"/>',
      'ai-thinking':'<path d="M12 3a7 7 0 0 1 4 12.7V19H8v-3.3A7 7 0 0 1 12 3zM9 22h6M9 11h.01M12 11h.01M15 11h.01"/>',
      'voice-ready':'<path d="M5 10v4h4l5 5V5l-5 5H5zM17 9a4 4 0 0 1 0 6M19.5 6.5a8 8 0 0 1 0 11"/>',
      'microphone-off':'<rect x="9" y="3" width="6" height="11" rx="3"/><path d="M5 11a7 7 0 0 0 14 0M12 18v3M4 4l16 16"/>',
      speaker:'<path d="M5 10v4h4l5 5V5l-5 5H5zM17 9a4 4 0 0 1 0 6M19.5 6.5a8 8 0 0 1 0 11"/>',
      'touch-head':'<circle cx="12" cy="10" r="5"/><circle cx="12" cy="10" r="9"/><path d="M8 21h8"/>',
      'touch-hand':'<circle cx="9" cy="12" r="4"/><circle cx="9" cy="12" r="8"/><path d="M15 12h6M18 9l3 3-3 3"/>',
      'touch-chest':'<path d="M12 20s-7-4.3-9-9a5 5 0 0 1 9-3 5 5 0 0 1 9 3c-2 4.7-9 9-9 9z"/><circle cx="12" cy="11" r="2"/>',
      'slow-caress':'<path d="M12 20s-7-4.3-9-9a5 5 0 0 1 9-3 5 5 0 0 1 9 3c-2 4.7-9 9-9 9zM4 21c3-1.5 5 1 8 0s5 1 8 0"/>',
      'high-five-high':'<path d="m12 3 1.8 4.7L18.5 9l-4.7 1.8L12 15.5l-1.8-4.7L5.5 9l4.7-1.3L12 3zM5 20h14M8 17v3M16 17v3"/>',
      handshake:'<circle cx="8" cy="12" r="4"/><circle cx="16" cy="12" r="4"/><path d="M12 8v8"/>',
      'side-hug':'<path d="M9 20s-6-3.7-7.5-8A4.5 4.5 0 0 1 9 9.5 4.5 4.5 0 0 1 16.5 12C15 16.3 9 20 9 20zM18 5a7 7 0 0 1 0 14"/>',
      'gentle-lift':'<path d="M12 20V7M7 12l5-5 5 5M5 21h14M8 17h8"/>',
      'sticky-together':'<path d="M4 5h11v11l-5 5H4V5zM15 16h-5v5M10 3h10v10l-4 4"/>',
      'point-together':'<path d="M4 7h11M12 4l3 3-3 3M4 17h11M12 14l3 3-3 3M19 5v14"/>',
      teamwork:'<circle cx="8" cy="9" r="3"/><circle cx="16" cy="9" r="3"/><path d="M3 20c0-3 2.2-5 5-5s5 2 5 5M11 20c0-3 2.2-5 5-5s5 2 5 5"/>',
      'pass-object':'<path d="m12 4 2 5 5 2-5 2-2 5-2-5-5-2 5-2 2-5zM14 20h7M18 17l3 3-3 3"/>',
      'receive-object':'<path d="m12 4 2 5 5 2-5 2-2 5-2-5-5-2 5-2 2-5zM3 20h7M6 17l-3 3 3 3"/>',
      applause:'<path d="m12 4 1.5 4L17 9.5l-3.5 1.5L12 15l-1.5-4L7 9.5 10.5 8 12 4zM4 18c2-1 4-1 6 0M14 18c2-1 4-1 6 0M5 21h14"/>',
      encouragement:'<path d="M4 19l6-6 4 3 6-8M15 8h5v5M5 21h14"/>',
      comfort:'<path d="M12 20s-7-4.3-9-9a5 5 0 0 1 9-3 5 5 0 0 1 9 3c-2 4.7-9 9-9 9zM5 21c2.5-1.2 4.5.8 7 0s4.5 1.2 7 0"/>',

      'system-online':'<path d="M5 12a10 10 0 0 1 14 0M8 15.5a5.5 5.5 0 0 1 8 0"/><circle cx="12" cy="19" r="1.4"/><path d="m16 4 2 2 4-4"/>',
      'system-offline':'<path d="M5 12a10 10 0 0 1 14 0M8 15.5a5.5 5.5 0 0 1 8 0"/><circle cx="12" cy="19" r="1.4"/><path d="M4 4l16 16"/>',
      'wifi-weak':'<path d="M5 12a10 10 0 0 1 6-3.7M15.5 9.2A10 10 0 0 1 19 12M8 15.5a5.5 5.5 0 0 1 4-1.7"/><circle cx="12" cy="19" r="1.4"/><path d="M18 17h.01M21 17h.01"/>',
      'connection-returned':'<path d="M5 12a10 10 0 0 1 14 0M8 15.5a5.5 5.5 0 0 1 8 0"/><circle cx="12" cy="19" r="1.4"/><path d="M19 3v5h-5"/>',
      'update-progress':'<path d="M20 12a8 8 0 1 1-2.3-5.6M20 3v5h-5M12 8v5l3 2"/>',
      'update-complete':'<path d="M20 12a8 8 0 1 1-2.3-5.6M20 3v5h-5"/><path d="m8.5 12.5 2.3 2.3 4.7-5"/>',
      'restart-pose':'<path d="M20 12a8 8 0 1 1-2.3-5.6M20 3v5h-5"/><circle cx="12" cy="12" r="2"/>',
      'maintenance-preview':'<path d="M14.5 6.5a4 4 0 0 1 5-4l-2.7 2.7 1.2 2.3 2.7-.7a4 4 0 0 1-5.2 4.7L7 19.7a2 2 0 0 1-2.8-2.8l8.5-8.5a4 4 0 0 1 1.8-1.9z"/>',
      'system-check':'<circle cx="10.5" cy="10.5" r="6.5"/><path d="m15.5 15.5 5 5M8 10.5l1.8 1.8 3.4-3.8"/>',
      'sensors-preview':'<circle cx="12" cy="12" r="2"/><path d="M7.5 7.5a6.4 6.4 0 0 0 0 9M16.5 7.5a6.4 6.4 0 0 1 0 9M4.8 4.8a10.2 10.2 0 0 0 0 14.4M19.2 4.8a10.2 10.2 0 0 1 0 14.4"/>',
      'camera-ready':'<rect x="3" y="7" width="18" height="13" rx="2"/><path d="M8 7l1.5-3h5L16 7"/><circle cx="12" cy="13.5" r="3.5"/><path d="M18.5 10h.01"/>',
      'microphone-denied':'<rect x="9" y="3" width="6" height="11" rx="3"/><path d="M5 11a7 7 0 0 0 14 0M12 18v3M4 4l16 16"/>',
      'battery-preview':'<rect x="3" y="8" width="16" height="9" rx="2"/><path d="M21 11v3M6.5 11v3M10 11v3"/><path d="M15 10.5h3M16.5 9.5v4" opacity=".45"/>',
      'energy-saving':'<path d="M5 19C5 10 11 4 20 4c0 9-5 15-14 15M5 19c3-6 7-9 11-11M5 21v-2"/>',
      'local-memory':'<ellipse cx="12" cy="6" rx="7" ry="3"/><path d="M5 6v12c0 1.7 3.1 3 7 3s7-1.3 7-3V6M5 12c0 1.7 3.1 3 7 3s7-1.3 7-3"/>',
      'backup-ready':'<path d="M4 8h16v11H4zM4 8l2-4h12l2 4M9 13h6"/><path d="m10 16 1.5 1.5L15 14"/>',
      importing:'<path d="M12 3v12M7 10l5 5 5-5M4 19h16M6 21h12"/>',
      exporting:'<path d="M12 15V3M7 8l5-5 5 5M4 19h16M6 21h12"/>',
      'storage-space':'<rect x="4" y="5" width="16" height="6" rx="1.5"/><rect x="4" y="13" width="16" height="6" rx="1.5"/><path d="M8 8h4M8 16h7"/>',
      'network-error':'<path d="M5 12a10 10 0 0 1 14 0M8 15.5a5.5 5.5 0 0 1 8 0"/><circle cx="12" cy="19" r="1.4"/><path d="M12 3v5M12 10.5h.01"/>',
      'voice-error':'<path d="M5 10v4h4l5 5V5l-5 5H5zM18 9l4 6M22 9l-4 6"/>',
      retry:'<path d="M20 12a8 8 0 1 1-2.3-5.6M20 3v5h-5"/><path d="M9 12h6M13 9l3 3-3 3"/>',
      'recovery-complete':'<path d="M12 21s-7-4.3-9-9a5 5 0 0 1 9-3 5 5 0 0 1 9 3c-2 4.7-9 9-9 9z"/><path d="m8.5 12 2.3 2.3 4.7-5"/>',
      'airplane-preview':'<path d="M3 12 21 4l-5 17-4.5-6L6 18l1.5-4L3 12zM11.5 15 21 4"/>',
      'app-install':'<rect x="7" y="3" width="10" height="18" rx="2"/><path d="M12 7v7M9 11l3 3 3-3M10.5 18h3"/>',
      'local-sync':'<rect x="3" y="6" width="7" height="12" rx="1.5"/><rect x="14" y="6" width="7" height="12" rx="1.5"/><path d="M10 10h4M12.5 7.5 14 10l-1.5 2.5M14 15h-4M11.5 12.5 10 15l1.5 2.5"/>',
      'privacy-shield':'<path d="M12 3l7 3v6c0 4.5-3 7.5-7 9-4-1.5-7-4.5-7-9V6l7-3z"/><path d="m9 12 2 2 4-4"/>',
      'secure-key':'<circle cx="8" cy="15" r="4.5"/><path d="m11.2 11.8 8.3-8.3M16 7l3 3M13.5 9.5l2 2"/>',
      'access-denied':'<path d="M12 3l7 3v6c0 4.5-3 7.5-7 9-4-1.5-7-4.5-7-9V6l7-3z"/><path d="M8.5 8.5l7 7M15.5 8.5l-7 7"/>',
      'long-loading':'<path d="M7 3h10M7 21h10M8 3c0 5 8 5 8 9s-8 4-8 9M16 3c0 5-8 5-8 9s8 4 8 9M9.5 17.5h5"/>',
      'patient-wait':'<circle cx="12" cy="13" r="7"/><path d="M12 9v4l3 2M9 3h6M12 3v3M5 21c2-1 4.5 1 7 0s5 1 7 0"/>',
      'system-ready':'<circle cx="12" cy="12" r="8"/><path d="m8.5 12.5 2.3 2.3 4.7-5M12 2v3M12 19v3M2 12h3M19 12h3"/>',
    };
    var MICRO_OBJECTS = Object.keys(MICRO_SVG);
  function clearMicro() {
    Array.prototype.slice.call(document.body.classList).forEach(function(name) {
      if (name.indexOf('micro-pose-') === 0 || name.indexOf('micro-chest-') === 0) {
        document.body.classList.remove(name);
      }
    });
    delete document.body.dataset.microInteraction;
    var symbol = document.getElementById('microSymbol');
    if (symbol) { symbol.className = ''; symbol.textContent = ''; }
    return true;
  }
  function applyMicro(command) {
    if (MICRO_POSES.indexOf(command.pose) < 0 ||
        MICRO_SYMBOLS.indexOf(command.symbol) < 0 ||
        MICRO_CHEST.indexOf(command.chest) < 0 ||
        !/^[a-z0-9.-]{3,48}$/.test(String(command.microId || ''))) return true;
    clearMicro();
    document.body.classList.add('micro-pose-' + command.pose);
    document.body.classList.add('micro-chest-' + command.chest);
    document.body.dataset.microInteraction = command.microId;
    var preview = document.getElementById('preview') || document.body;
    var symbol = document.getElementById('microSymbol');
    if (!symbol) {
      symbol = document.createElement('div');
      symbol.id = 'microSymbol';
      symbol.setAttribute('aria-hidden', 'true');
      preview.appendChild(symbol);
    }
    if (MICRO_SVG[command.symbol]) {
      symbol.innerHTML = '<svg viewBox="0 0 24 24" aria-hidden="true">' + MICRO_SVG[command.symbol] + '</svg>';
    } else if (command.symbol === 'thumb') {
      symbol.innerHTML = '<svg viewBox="0 0 24 24" aria-hidden="true"><path fill="none" stroke="#a5f3fc" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" d="M7 21V10M7 10h3l2.2-6.2c1.8.2 2.8 1.5 2.5 3.2L14 10h5.2c.9 0 1.5.8 1.3 1.7l-1 6.8c-.2 1.4-1.4 2.5-2.8 2.5H7"/></svg>';
    } else if (command.symbol === 'search') {
      symbol.innerHTML = '<svg viewBox="0 0 24 24" aria-hidden="true"><circle fill="none" stroke="#a5f3fc" stroke-width="2" cx="10.5" cy="10.5" r="6.5"/><path fill="none" stroke="#a5f3fc" stroke-width="2.4" stroke-linecap="round" d="M15.5 15.5 21 21"/></svg>';
    } else if (command.symbol === 'bell') {
      symbol.innerHTML = '<svg viewBox="0 0 24 24" aria-hidden="true"><path fill="none" stroke="#a5f3fc" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" d="M6 16v-5a6 6 0 1 1 12 0v5l1.5 3h-15L6 16zm4 5a2.2 2.2 0 0 0 4 0"/></svg>';
    } else {
      symbol.textContent = MICRO_GLYPHS[command.symbol] || '';
    }
    symbol.className = command.symbol === 'none' ? '' : ('show' + (MICRO_OBJECTS.indexOf(command.symbol) >= 0 ? ' object' : ''));
    return true;
  }
  function renderStudioScene(sceneId, stanzaMode) {
    if (!Object.prototype.hasOwnProperty.call(STUDIO_SCENE_IDS, sceneId)) return false;
    if (typeof window.__robottinoSetStudioScene !== 'function') return false;
    // La stanza e i suoi oggetti interattivi sono geometria 3D: nessuna
    // icona o finestra viene aggiunta sopra al personaggio.
    return !!window.__robottinoSetStudioScene(sceneId, Boolean(stanzaMode));
  }
  // I comandi delle Stanze non si riprovano se la scena li rifiuta (per
  // esempio un'azione è già in corso): si scartano subito e si segnala il
  // rifiuto. Si aspetta solo che le funzioni della scena siano pronte.
  function runStanzaAction(objectId, azioneId) {
    var known = Object.prototype.hasOwnProperty.call(STANZA_OBJECTS, objectId) &&
      Object.prototype.hasOwnProperty.call(STANZA_ACTIONS, azioneId) &&
      STANZA_OGGETTI_AZIONE[objectId] === azioneId;
    if (!known) {
      reportFailed('rejected', { kind: 'stanza-azione', objectId: objectId, azioneId: azioneId });
      return true;
    }
    if (typeof window.__robottinoStanzaAction !== 'function') return false;
    if (window.__robottinoStanzaAction(objectId, azioneId)) return true;
    reportFailed('rejected', { kind: 'stanza-azione', objectId: objectId, azioneId: azioneId });
    return true;
  }
  function cancelStanzaAction() {
    if (typeof window.__robottinoAnnullaStanza !== 'function') return true;
    window.__robottinoAnnullaStanza();
    return true;
  }
  // Rete di sicurezza del timer: il motore applica P5 (tempo scaduto), non P4.
  function timeOutStanzaAction() {
    if (typeof window.__robottinoTempoScaduto !== 'function') return true;
    window.__robottinoTempoScaduto();
    return true;
  }
  function runStanzaMove(x, z) {
    if (typeof x !== 'number' || typeof z !== 'number' ||
        !isFinite(x) || !isFinite(z) || Math.abs(x) > 3 || Math.abs(z) > 3) return true;
    if (typeof window.__robottinoVaiA !== 'function') return false;
    // Accettato o ignorato (es. azione in corso): mai in coda.
    window.__robottinoVaiA(x, z);
    return true;
  }
  function runStanzaCenter() {
    if (typeof window.__robottinoCentro !== 'function') return false;
    window.__robottinoCentro();
    return true;
  }
  function runCommand(command) {
    if (command.kind === 'character') {
      var characterApplied = typeof window.__robottinoSetCharacter === 'function' &&
        window.__robottinoSetCharacter(command.value);
      if (characterApplied) {
        window.parent.postMessage({
          source: 'robottino-avatar', type: 'character-applied', value: command.value
        }, '*');
      }
      return characterApplied;
    }
    if (command.kind === 'motion') {
      // Direct allowlisted setter in Personalizzazione: hidden quick-motion
      // buttons must not be the only path for Salta/Abbraccio. Animazioni
      // sheet has visible buttons and falls back to click below.
      if (typeof window.__robottinoSetMotion === 'function' &&
          window.__robottinoSetMotion(command.value)) return true;
      return clickSelector('[data-motion="' + command.value + '"]');
    }
    if (command.kind === 'click') return clickSelector(command.selector);
    if (command.kind === 'comic-toggle') {
      var box = document.getElementById(command.id);
      if (!box) return false;
      if (box.checked !== command.checked) box.click();
      return true;
    }
    if (command.kind === 'comic-text') {
      var a = setComicText('robotComicText', command.robot);
      var b = setComicText('userComicText', command.user);
      return a && b;
    }
    if (command.kind === 'personalization-patch') return applyPatch(command.patch);
    if (command.kind === 'personalization-section') return openSection(command.section);
    if (command.kind === 'micro-interaction') return applyMicro(command);
    if (command.kind === 'micro-clear') return clearMicro();
    if (command.kind === 'studio-scene') return renderStudioScene(command.value, command.stanzaMode);
    if (command.kind === 'stanza-azione') return runStanzaAction(command.objectId, command.azioneId);
    if (command.kind === 'stanza-annulla') return cancelStanzaAction();
    if (command.kind === 'stanza-tempo-scaduto') return timeOutStanzaAction();
    if (command.kind === 'stanza-vai-a') return runStanzaMove(command.x, command.z);
    if (command.kind === 'stanza-centro') return runStanzaCenter();
    return true;
  }
  function describeCommand(command) {
    if (!command) return '';
    if (command.kind === 'motion') return String(command.value || '');
    if (command.kind === 'click') return String(command.selector || '');
    if (command.kind === 'comic-toggle') return String(command.id || 'comic');
    if (command.kind === 'comic-text') return 'comic-text';
    return String(command.kind || '');
  }
  function reportFailed(reason, command) {
    try {
      window.parent.postMessage({
        source: 'robottino-avatar',
        type: 'command-failed',
        reason: reason,
        value: describeCommand(command),
        kind: command && command.kind ? command.kind : ''
      }, '*');
    } catch (e) { /* parent may be gone */ }
  }
  function tryPending() {
    pending = pending.filter(function(command) { return !runCommand(command); });
  }
  function queue(command) {
    pending.push(command);
    tryPending();
    if (!pending.length) return;
    var tries = 0;
    var timer = setInterval(function() {
      tryPending();
      if (!pending.length) {
        clearInterval(timer);
        return;
      }
      if (++tries > 40) {
        clearInterval(timer);
        var failed = pending.slice();
        pending = [];
        failed.forEach(function(cmd) { reportFailed('timeout', cmd); });
      }
    }, 250);
  }
  window.addEventListener('message', function (event) {
    // srcDoc iframes can report an opaque origin ("null") on some phone
    // browsers, which silently rejected every app command. The parent
    // window identity + allowlisted values are the real check here.
    if (event.source !== window.parent) return;
    var data = event.data;
    if (!data || data.source !== 'robottino-app') return;
    var selector = null;
    if (data.type === 'character' && CHARACTER_IDS.indexOf(data.value) >= 0) {
      queue({ kind: 'character', value: data.value });
      return;
    } else if (data.type === 'studio-scene' && Object.prototype.hasOwnProperty.call(STUDIO_SCENE_IDS, data.value)) {
      // Cambiare stanza azzera l'eventuale azione in corso.
      cancelStanzaAction();
      queue({ kind: 'studio-scene', value: data.value, stanzaMode: data.stanzaMode === true });
      return;
    } else if (data.type === 'stanza-azione' && typeof data.objectId === 'string' && typeof data.azioneId === 'string') {
      queue({ kind: 'stanza-azione', objectId: data.objectId, azioneId: data.azioneId });
      return;
    } else if (data.type === 'stanza-annulla') {
      queue({ kind: 'stanza-annulla' });
      return;
    } else if (data.type === 'stanza-tempo-scaduto') {
      queue({ kind: 'stanza-tempo-scaduto' });
      return;
    } else if (data.type === 'stanza-vai-a' && typeof data.x === 'number' && typeof data.z === 'number' &&
        isFinite(data.x) && isFinite(data.z) && Math.abs(data.x) <= 3 && Math.abs(data.z) <= 3) {
      queue({ kind: 'stanza-vai-a', x: data.x, z: data.z });
      return;
    } else if (data.type === 'stanza-centro') {
      queue({ kind: 'stanza-centro' });
      return;
    } else if (data.type === 'motion' && MOTIONS.indexOf(data.value) >= 0) {
      queue({ kind: 'motion', value: data.value });
      return;
    } else if (data.type === 'expression' && EXPRESSIONS.indexOf(data.value) >= 0) {
      selector = '[data-expression="' + data.value + '"]';
    } else if (data.type === 'background' && BACKGROUNDS.indexOf(data.value) >= 0) {
      selector = '[data-background-gallery="' + data.value + '"]';
    } else if (data.type === 'preset' && PRESETS.indexOf(data.value) >= 0) {
      selector = '[data-background="' + data.value + '"]';
    } else if (data.type === 'room') {
      selector = '#roomChoice';
    } else if (data.type === 'original-background') {
      selector = '#originalBackgroundBtn';
    } else if (data.type === 'room-light' && ['giorno','notte'].indexOf(data.value) >= 0) {
      selector = '[data-room-light="' + data.value + '"]';
    } else if (data.type === 'room-variant' && ['azzurra','rosa'].indexOf(data.value) >= 0) {
      selector = '[data-room-variant="' + data.value + '"]';
    } else if (data.type === 'scene-size' && ['automatica','grande','media','piccola'].indexOf(data.value) >= 0) {
      selector = '[data-scene-size="' + data.value + '"]';
    } else if (data.type === 'emotion' && EMOTIONS.indexOf(data.value) >= 0) {
      selector = '[data-emotion-symbol="' + data.value + '"]';
    } else if (data.type === 'comic' && ['show','hide','user-show','user-hide'].indexOf(data.value) >= 0) {
      queue({ kind: 'comic-toggle',
        id: data.value.indexOf('user-') === 0 ? 'comicUserEnabled' : 'comicEnabled',
        checked: data.value === 'show' || data.value === 'user-show' });
      return;
    } else if (data.type === 'comic-text') {
      queue({ kind: 'comic-text', robot: data.robot, user: data.user });
      return;
    } else if (data.type === 'personalization-patch') {
      queue({ kind: 'personalization-patch', patch: data.patch });
      return;
    } else if (data.type === 'personalization-section') {
      queue({ kind: 'personalization-section', section: data.section });
      return;
    } else if (data.type === 'micro-interaction') {
      queue({ kind: 'micro-interaction', microId: data.microId, pose: data.pose, symbol: data.symbol, chest: data.chest });
      return;
    } else if (data.type === 'micro-clear') {
      queue({ kind: 'micro-clear' });
      return;
    }
    if (data.type === 'panel') {
      document.body.classList.toggle('app-panel-open', data.value === 'open');
      document.body.classList.toggle('app-chat-open', data.value === 'chat');
      document.body.classList.toggle('app-stanze-open', data.value === 'stanze');
      return;
    }
    if (data.type === 'speaking') {
      document.body.classList.toggle('app-speaking', data.value === 'on');
      return;
    }
    if (data.type === 'ui') {
      var show = data.value === 'show';
      document.body.classList.toggle('app-ui', show);
      if (!show) {
        document.body.classList.remove('panel-open');
        document.querySelectorAll('section.panel.open').forEach(function (el) {
          el.classList.remove('open');
        });
        document.querySelectorAll('#tabs button.on').forEach(function (el) {
          el.classList.remove('on');
        });
      }
      if (show && !document.querySelector('section.panel.open')) {
        var base = document.querySelector('#tabs button[data-panel="panel-base"]');
        if (base) base.click();
      }
      window.dispatchEvent(new Event('resize'));
      return;
    }
    if (selector) queue({ kind: 'click', selector: selector });
  });
  // Fase 11 preset: evident in Personalizza > Sfondo, applied by the app
  // with an exact snapshot so Betty's previous choices can be restored.
  var gallery = document.getElementById('backgroundGalleryChoices');
  if (gallery && !document.querySelector('.studio-preset')) {
    var box = document.createElement('div');
    box.className = 'studio-preset';
    box.innerHTML = '<strong>Studio moderno</strong>'
      + '<p>Combinazione matura: loft al crepuscolo, Robottino più piccolo sul tappeto, maschera blu notte e nessun accessorio. Le tue scelte precedenti vengono conservate.</p>'
      + '<div class="row"><button type="button" class="primary" data-studio-preset>Prova Studio moderno</button>'
      + '<button type="button" data-studio-restore>Ripristina precedente</button></div>';
    gallery.parentNode.insertBefore(box, gallery);
    box.querySelector('[data-studio-preset]').addEventListener('click', function () {
      window.parent.postMessage({ source: 'robottino-avatar', type: 'preset-studio' }, '*');
    });
    box.querySelector('[data-studio-restore]').addEventListener('click', function () {
      window.parent.postMessage({ source: 'robottino-avatar', type: 'preset-restore' }, '*');
    });
  }
  document.addEventListener('pointerdown', function (event) {
    var interactive = event.target.closest
      ? event.target.closest('#tabs,section.panel,#btns,button,input,select,textarea,a,summary,label')
      : null;
    // Nelle stanze 3D il tocco sullo sfondo serve a far camminare Robottino,
    // non a chiudere il pannello (altrimenti la stanza sparirebbe al primo tocco).
    var inStanzeScene = document.body.classList.contains('studio-scene-on');
    window.parent.postMessage(
      { source: 'robottino-avatar', type: interactive || inStanzeScene ? 'activity' : 'outside' },
      '*'
    );
  });
  document.addEventListener('keydown', function () {
    window.parent.postMessage({ source: 'robottino-avatar', type: 'activity' }, '*');
  });
  document.addEventListener('click', function (event) {
    var link = event.target.closest ? event.target.closest('a[href*="scheda-"]') : null;
    if (!link) return;
    event.preventDefault();
    var view = link.getAttribute('href').indexOf('personalizzazione') >= 0
      ? 'personalizzazione' : 'animazioni';
    window.parent.postMessage(
      { source: 'robottino-avatar', type: 'view', value: view },
      '*'
    );
  });
})();
</script>`;

function withBridge(html: string, view: AvatarView): string {
  const characterSystem = `<script>${characterSystemSource}</script>`;
  // Il prototipo contiene già Three.js, il character system e i dieci rig 3D.
  // La scheda Personalizzazione continua invece a ricevere il modulo condiviso.
  const withCharacters = view === 'personalizzazione'
    ? html.replace(/<head([^>]*)>/i, (head) => `${head}${characterSystem}`)
    : html;
  const prototypeBridge = view === 'animazioni' ? `<style>
#characterPrototype,#characterStatus{display:none!important}
#previewName,#hint,#sheetLink{display:none!important}
#app{bottom:0!important}
</style>
<script>
(function(){
  function connect(){
    var api = window.__robottinoCharacters;
    if (!api || typeof api.setCharacter !== 'function') return false;
    window.__robottinoSetCharacter = function(id){
      try { var result = api.setCharacter(id); return !!(result && result.ok); }
      catch(e){ return false; }
    };
    window.__robottinoSetMotion = function(name){
      var button = document.querySelector('[data-motion="' + name + '"]');
      if (!button || button.disabled) return false;
      button.click();
      return true;
    };
    document.querySelectorAll('[data-prototype-expression]').forEach(function(button){
      button.setAttribute('data-expression', button.dataset.prototypeExpression);
    });
    return true;
  }
  if (!connect()) {
    var attempts = 0;
    var timer = setInterval(function(){
      if (connect() || ++attempts > 80) clearInterval(timer);
    }, 50);
  }
})();
</script>` : '';
  const injected = prototypeBridge + BRIDGE;
  return withCharacters.includes('</body>')
    ? withCharacters.replace('</body>', `${injected}</body>`)
    : withCharacters + injected;
}

export type AvatarBridgeError = {
  reason: 'timeout' | 'load-failed' | 'unknown';
  value?: string;
  kind?: string;
};

interface Props {
  view: AvatarView;
  character: CharacterId;
  onCharacterResult?: (result: { character: CharacterId; applied: boolean }) => void;
  onViewChange: (view: AvatarView) => void;
  /** Show the sheet's own tabs/panels (only after Betty taps a control). */
  showSheetControls: boolean;
  /** App Movimenti/Chat panel: raise character without shrinking it. */
  panelOpen: boolean | 'chat' | 'stanze';
  /** While speaking, sheet windows hide temporarily without losing state. */
  speaking: boolean;
  onOutsideTap?: () => void;
  onActivity?: () => void;
  onStudioPreset?: () => void;
  onRestorePreset?: () => void;
  onStudioObject?: (objectId: string) => void;
  /** Stanze Robottino: fine naturale o annullamento di un'azione 3D. */
  onStanzaEvent?: (event: 'finita' | 'annullata') => void;
  /** Stanze e sfondi: tocco libero che sposta il Robottino nel punto 3D. */
  onStanzaMove?: (x: number, z: number) => void;
  /** Optional bridge/load failures (command timeout, sheet load error). */
  onBridgeError?: (error: AvatarBridgeError) => void;
}

const AvatarFrame = forwardRef<AvatarHandle, Props>(function AvatarFrame(
  { view, character, onCharacterResult, onViewChange, showSheetControls, panelOpen, speaking, onOutsideTap, onActivity, onStudioPreset, onRestorePreset, onStudioObject, onStanzaEvent, onStanzaMove, onBridgeError },
  ref,
) {
  const iframeRef = useRef<HTMLIFrameElement>(null);
  const [srcDoc, setSrcDoc] = useState('');
  const [srcDocView, setSrcDocView] = useState<AvatarView | null>(null);
  const [loadedView, setLoadedView] = useState<AvatarView | null>(null);
  const pendingRef = useRef<Record<string, unknown>[]>([]);
  const loadedViewRef = useRef<AvatarView | null>(null);
  const readyRef = useRef(false);
  const onBridgeErrorRef = useRef(onBridgeError);
  const onCharacterResultRef = useRef(onCharacterResult);
  onBridgeErrorRef.current = onBridgeError;
  onCharacterResultRef.current = onCharacterResult;
  readyRef.current = Boolean(srcDoc && srcDocView === view && loadedView === view);

  useEffect(() => {
    let cancelled = false;
    loadedViewRef.current = null;
    setLoadedView(null);
    loadSheet(view).then((html) => {
      if (!cancelled) {
        setSrcDoc(withBridge(html, view));
        setSrcDocView(view);
      }
    }).catch(() => {
      if (cancelled) return;
      setSrcDoc('');
      setSrcDocView(null);
      setLoadedView(null);
      loadedViewRef.current = null;
      onBridgeErrorRef.current?.({ reason: 'load-failed', value: view });
    });
    return () => {
      cancelled = true;
    };
  }, [view]);

  const postCommand = (command: Record<string, unknown>) => {
    const message = { source: 'robottino-app', ...command };
    const needsPersonalization =
      command.type === 'personalization-patch' || command.type === 'personalization-section';
    if (!readyRef.current || (needsPersonalization && loadedViewRef.current !== 'personalizzazione')) {
      // Chat/voice can switch Animazioni -> Personalizzazione and issue a
      // motion/background/comic command before the new sheet has loaded.
      // Queue in the parent instead of posting to the previous iframe,
      // where the command would be lost when srcDoc is replaced.
      pendingRef.current = [...pendingRef.current.slice(-29), message];
      return;
    }
    iframeRef.current?.contentWindow?.postMessage(message, '*');
  };

  useEffect(() => {
    if (loadedView === view && readyRef.current) {
      // Re-assert the app's chosen character when the Personaggi/chat panel
      // opens: the iframe may have been recreated with its default Robottino.
      postCommand({ type: 'character', value: character });
    }
  }, [character, loadedView, view, panelOpen]);

  const flushPending = () => {
    const pending = pendingRef.current;
    pendingRef.current = [];
    pending.forEach((message) =>
      iframeRef.current?.contentWindow?.postMessage(message, '*'));
  };

  useImperativeHandle(ref, () => ({
    sendMotion: (motion) => postCommand({ type: 'motion', value: motion }),
    sendCharacter: (character) => postCommand({ type: 'character', value: character }),
    sendExpression: (expression) => postCommand({ type: 'expression', value: expression }),
    sendAssistantCommand: (command) => postCommand({ ...command }),
  }));

  const sendUi = () => {
    iframeRef.current?.contentWindow?.postMessage(
      { source: 'robottino-app', type: 'ui', value: showSheetControls ? 'show' : 'hide' },
      '*',
    );
    iframeRef.current?.contentWindow?.postMessage(
      { source: 'robottino-app', type: 'panel', value: panelOpen === true ? 'open' : panelOpen || 'closed' },
      '*',
    );
    iframeRef.current?.contentWindow?.postMessage(
      { source: 'robottino-app', type: 'speaking', value: speaking ? 'on' : 'off' },
      '*',
    );
  };

  useEffect(sendUi, [showSheetControls, panelOpen, speaking, srcDoc]);

  useEffect(() => {
    const onMessage = (event: MessageEvent) => {
      if (event.source !== iframeRef.current?.contentWindow) return;
      const data = event.data as {
        source?: string;
        type?: string;
        value?: string;
        reason?: string;
        kind?: string;
        x?: number;
        z?: number;
      };
      if (data?.source === 'robottino-avatar' && data.type === 'view') {
        if (data.value === 'animazioni' || data.value === 'personalizzazione') {
          onViewChange(data.value);
        }
      }
      if (data?.source === 'robottino-avatar' && data.type === 'outside') onOutsideTap?.();
      if (data?.source === 'robottino-avatar' && data.type === 'activity') onActivity?.();
      if (data?.source === 'robottino-avatar' && data.type === 'preset-studio') onStudioPreset?.();
      if (data?.source === 'robottino-avatar' && data.type === 'preset-restore') onRestorePreset?.();
      if (data?.source === 'robottino-avatar' && data.type === 'studio-object' && typeof data.value === 'string') onStudioObject?.(data.value);
      if (data?.source === 'robottino-avatar' && data.type === 'stanza-finita') onStanzaEvent?.('finita');
      if (data?.source === 'robottino-avatar' && data.type === 'stanza-annullata') onStanzaEvent?.('annullata');
      if (data?.source === 'robottino-avatar' && data.type === 'stanza-sposta' &&
          typeof data.x === 'number' && typeof data.z === 'number' &&
          isFinite(data.x) && isFinite(data.z) && Math.abs(data.x) <= 3 && Math.abs(data.z) <= 3) {
        onStanzaMove?.(data.x, data.z);
      }
      if (data?.source === 'robottino-avatar' && data.type === 'character-applied' &&
          typeof data.value === 'string' && CHARACTERS.includes(data.value as CharacterId)) {
        onCharacterResultRef.current?.({ character: data.value as CharacterId, applied: true });
      }
      if (data?.source === 'robottino-avatar' && data.type === 'command-failed') {
        const reason = data.reason === 'timeout' || data.reason === 'load-failed'
          ? data.reason
          : 'unknown';
        if (data.kind === 'character' && typeof data.value === 'string' &&
            CHARACTERS.includes(data.value as CharacterId)) {
          onCharacterResultRef.current?.({ character: data.value as CharacterId, applied: false });
        }
        onBridgeErrorRef.current?.({
          reason,
          value: typeof data.value === 'string' ? data.value : undefined,
          kind: typeof data.kind === 'string' ? data.kind : undefined,
        });
      }
    };
    window.addEventListener('message', onMessage);
    return () => window.removeEventListener('message', onMessage);
  }, [onViewChange, onOutsideTap, onActivity, onStudioPreset, onRestorePreset, onStudioObject, onStanzaEvent, onStanzaMove]);

  return (
    <iframe
      ref={iframeRef}
      className="avatar-frame"
      title={view === 'animazioni' ? 'Robottino — animazioni' : 'Robottino — personalizzazione'}
      srcDoc={srcDoc}
      onLoad={() => {
        if (srcDoc && srcDocView === view) {
          loadedViewRef.current = view;
          setLoadedView(view);
          readyRef.current = true;
          sendUi();
          flushPending();
        }
      }}
    />
  );
});

export default AvatarFrame;
