import { Suspense, lazy, useCallback, useEffect, useRef, useState, type PointerEvent as ReactPointerEvent } from 'react';
import AvatarFrame, {
  type AvatarHandle,
  type AvatarView,
  type CharacterId,
  type Expression,
  type Motion,
} from './avatar/AvatarFrame';
// Primo lotto rifiniture: scalda il modulo della chat subito dopo il primo
// paint (o al primo tocco). `lazy` riusa la stessa promise, quindi se e'
// gia' risolta la prima apertura non mostra il fallback "Carico…" e il 3D
// non viene bloccato.
type AssistantPanelModule = typeof import('./assistant/AssistantPanel');
let assistantPanelPrefetch: Promise<AssistantPanelModule> | null = null;
const prefetchAssistantPanel = () => {
  if (!assistantPanelPrefetch) assistantPanelPrefetch = import('./assistant/AssistantPanel');
};
const AssistantPanel = lazy(() => {
  if (!assistantPanelPrefetch) prefetchAssistantPanel();
  return assistantPanelPrefetch as Promise<AssistantPanelModule>;
});
import PwaStatus from './pwa/PwaStatus';
import PanelHeader from './assistant/PanelHeader';
import { interpret, normalize } from './assistant/intents';
import {
  RecognitionController,
  SpeechController,
  isClearContinuousTranscript,
  isClearTranscript,
  isStopListeningCommand,
  isStopVoiceCommand,
  italianVoices,
  loadVoiceSettings,
  saveVoiceSettings,
  type VoiceLike,
  type VoiceSettings,
} from './assistant/speech';
import type { AssistantAction, ChatMessage } from './assistant/types';
import {
  MAX_MEMORIES, MemoryStore, buildExport, describeMemories, normalizeMemoryText,
  parseImport, parseMemoryCommand, sensitiveReason, validateMemoryText,
  type MemoryRecord, type MemorySettings,
} from './assistant/memory';
import type { PendingProposal } from './assistant/MemoryPanel';
const OrganizerPanel = lazy(() => import('./assistant/OrganizerPanel'));
import {
  MAX_ORGANIZER_ITEMS, OrganizerStore, buildOrganizerExport, describeDay,
  describeList, findItems, formatDueAt, formatDuration, itemLabel,
  makeOrganizerItem, parseOrganizerCommand, parseOrganizerImport,
  type OrganizerItem, type OrganizerKind, type OrganizerSettings,
} from './assistant/organizer';
import { knowledgeReply } from './assistant/knowledge';
import {
  LOCAL_AI_POLL_MS, LocalAiError, askLocalAi, checkLocalAiConnection,
  deriveLocalAiIndicator, loadLocalAiSettings, normalizeLocalAiBaseUrl,
  saveLocalAiSettings, shouldPollLocalAi, type LocalAiConnectionState,
  type LocalAiSettings,
} from './assistant/localAi';
import { askGeminiText, geminiOnlineAllowed, loadGeminiSettings } from './assistant/geminiAi';
import {
  ADULT_PIN_STORAGE_KEY, APP_MODE_STORAGE_KEY, TOGETHER_DEFERRAL_REPLY,
  initialAppMode, isSensitiveInTogetherMode, isSensitivePanel,
  isValidAdultPin, type AppMode,
} from './assistant/appMode';
import { formatTimerRemaining, parseTimerCommand } from './assistant/timer';
import {
  azioneStanzaById, oggettoPerAzione, parseStanzaCommand, STANZE, stanzaById,
  type AzioneStanzaId, type RichiestaStanza,
} from './assistant/stanze';
import { FALLBACKS } from './assistant/replies';
import {
  LOOKS, adjustColor, parseVoiceControl, validateVoiceSequence,
  type AccessoryId, type ColorPart, type HelpTopic, type PersonalizationPatch,
  type PersonalizationSection, type VoiceAction,
} from './assistant/action-registry';
import {
  MICRO_BY_ID, MICRO_CATEGORIES, MICRO_INTERACTIONS, MICRO_LOTS,
  canInterruptMicro, filterMicroArchive, microArchiveCounts,
  microForCircumstances, type MicroArchiveView, type MicroCategory,
  type MicroInteraction, type MicroLot,
} from './assistant/micro-interactions';
import {
  selectTone, type ToneOutcome, type ToneResponseKind, type ToneSelection,
} from './assistant/tone';
import { applyToneToText } from './assistant/tone-phrases';
import type { WellbeingAvatarCue } from './assistant/WellbeingPanel';
import type { CameraAvatarCue } from './assistant/CameraPanel';
const WellbeingPanel = lazy(() => import('./assistant/WellbeingPanel'));
const CameraPanel = lazy(() => import('./assistant/CameraPanel'));
import {
  buildUnifiedBackup, clearPersonalImage, clearPersonalization, jsonBytes,
  parseUnifiedBackup, readPersonalization, writePersonalization,
  type BackupCurrent, type BackupPreview,
} from './assistant/backup';
import type { DataCategory } from './assistant/DataPanel';
const DataPanel = lazy(() => import('./assistant/DataPanel'));
const StudioPanel = lazy(() => import('./assistant/StudioPanel'));
import {
  cameraFacingLabel, parseVisionCommand, type CameraFacing,
} from './assistant/vision';
import {
  JOKES7, MOVEMENT_REMINDER_TEXT, MYSTERY_WORDS, QUIZ, STORIES7, TONE_LABELS,
  WATER_REMINDER_TEXT, WellbeingStore, addMood, buildWellbeingExport,
  dateKey, defaultState, describeMood, describeRoutine, describeScores,
  greetingFor, maskWord, parseWellbeingCommand, parseWellbeingImport,
  pickAvoid,
  type ActiveGame, type WellbeingState,
} from './assistant/wellbeing';

const MOTION_BUTTONS: { motion: Motion; label: string }[] = [
  { motion: 'idle', label: 'Fermo' },
  { motion: 'wave', label: 'Saluta' },
  { motion: 'walking', label: 'Cammina' },
  { motion: 'dance', label: 'Balla' },
  { motion: 'jump', label: 'Salta' },
  { motion: 'yes', label: 'Sì' },
  { motion: 'no', label: 'No' },
  { motion: 'bow', label: 'Inchino' },
  { motion: 'sitting', label: 'Seduto' },
  { motion: 'bravo', label: 'Bravo' },
  { motion: 'hug', label: 'Abbraccio' },
  { motion: 'look_left', label: 'Guarda sinistra' },
  { motion: 'look_right', label: 'Guarda destra' },
  { motion: 'think', label: 'Pensa' },
  { motion: 'come_here', label: 'Vieni qui' },
  { motion: 'pick_object', label: 'Prendi' },
  { motion: 'umbrella', label: 'Ombrello' },
];

const CHARACTER_BUTTONS: { id: CharacterId; label: string }[] = [
  { id: 'robottino', label: 'Robottino' },
  { id: 'gattino', label: 'Gattino' },
  { id: 'orsetto', label: 'Orsetto' },
  { id: 'coniglietto', label: 'Coniglietto' },
  { id: 'principessa', label: 'Principessa' },
  { id: 'unicorno', label: 'Unicorno' },
  { id: 'dinosauro', label: 'Dinosauro' },
  { id: 'leoncino', label: 'Leoncino' },
  { id: 'cagnolino', label: 'Cagnolino' },
  { id: 'pulcino', label: 'Pulcino' },
];

const EXPRESSION_BUTTONS: { expression: Expression; label: string }[] = [
  { expression: 'felice', label: 'Felice' },
  { expression: 'calmo', label: 'Calmo' },
  { expression: 'sorpreso', label: 'Sorpreso' },
  { expression: 'triste', label: 'Triste' },
  { expression: 'ascolta', label: 'Ascolta' },
  { expression: 'parla', label: 'Parla' },
];

type Panel = 'chat' | 'personaggi' | 'movimenti' | 'altro' | 'organizza' | 'benessere' | 'fotocamera' | 'dati' | 'studio' | null;
type SecondaryPanel = 'chat' | 'organizza' | 'benessere' | 'fotocamera' | 'dati' | 'studio';

const CHOICES_KEY = 'robottino-adult-personalizzazione-v1';
const BACKGROUND_KEY = 'robottino-adult-sfondo-v1';
const STUDIO_SNAPSHOT_KEY = 'robottino-adult-studio-moderno-snapshot-v1';
const COMIC_KEY = 'robottino-adult-fumetto-v1';
const MICRO_FAVORITES_KEY = 'robottino-adult-micro-preferiti-v1';
const MICRO_RECENT_KEY = 'robottino-adult-micro-recenti-v1';
const CHARACTER_STORAGE_KEY = 'robottino-adult-personaggio-selezionato-v1';
const loadSelectedCharacter = (): CharacterId => {
  try {
    const saved = localStorage.getItem(CHARACTER_STORAGE_KEY);
    return CHARACTER_BUTTONS.some(({ id }) => id === saved) ? saved as CharacterId : 'robottino';
  } catch { return 'robottino'; }
};
const MICRO_ARCHIVE_PAGE = 60;
const loadMicroIds = (key: string, max: number): string[] => {
  try {
    const parsed = JSON.parse(localStorage.getItem(key) || '[]') as unknown;
    if (!Array.isArray(parsed)) return [];
    return [...new Set(parsed.filter((id): id is string =>
      typeof id === 'string' && MICRO_BY_ID.has(id)))].slice(0, max);
  } catch { return []; }
};
const saveMicroIds = (key: string, ids: string[]) => {
  try { localStorage.setItem(key, JSON.stringify(ids)); } catch { /* archivio resta usabile */ }
};
// Fase 11 "Studio moderno": only existing personalisation controls.
// Scene size "piccola" = 0.76 in the sheet; no accessory, classic mask,
// subtle proportions only (head unchanged, nothing humanised/lengthened).
const STUDIO_PRESET = {
  bodyColor: '#e8f1fb', maskColor: '#07182e', borderColor: '#334155',
  eyeColor: '#22d3ee', maskType: 'classica', roundEyes: false, maskFace: false,
  headScale: 1, bodyScale: 0.98, armLength: 0.96,
  legLength: 1, legWidth: 0.98, footSize: 0.96,
  bow: false, cap: false, glasses: false, star: false, heart: false,
  headphones: false, scarf: false,
  backgroundMode: 'galleria', backgroundGallery: 'studio-moderno',
  backgroundFit: 'cover', sceneSize: 'piccola',
  emotionSymbol: 'nessuno', comicEnabled: false, comicUserEnabled: false,
} as const;

interface DueAlert {
  id: string;
  kind: OrganizerKind;
  title: string;
  text: string;
}
type SheetUi = AvatarView | null;

export default function App() {
  const avatarRef = useRef<AvatarHandle>(null);
  const appRef = useRef<HTMLElement>(null);
  const [view, setView] = useState<AvatarView>('animazioni');
  const [selectedCharacter, setSelectedCharacter] = useState<CharacterId>(loadSelectedCharacter);
  const [appliedCharacter, setAppliedCharacter] = useState<CharacterId | null>(null);
  const [characterStatus, setCharacterStatus] = useState('Verifica del personaggio nell’avatar…');
  const [panel, setPanel] = useState<Panel>(null);
  const [sheetUi, setSheetUi] = useState<SheetUi>(null);
  const [dockVisible, setDockVisible] = useState(true);
  const [visitedPanels, setVisitedPanels] = useState<SecondaryPanel[]>([]);
  const [studioSnapshot, setStudioSnapshot] = useState<boolean>(() => {
    try { return localStorage.getItem(STUDIO_SNAPSHOT_KEY) !== null; } catch { return false; }
  });
  const [studioSceneObjectRequest, setStudioSceneObjectRequest] = useState<{ id: string; nonce: number } | null>(null);
  const [studioSceneEnvironment, setStudioSceneEnvironment] = useState<string | null>('biblioteca');
  const [studioSceneStanzaMode, setStudioSceneStanzaMode] = useState(false);
  const [studioStanzeWindow, setStudioStanzeWindow] = useState(false);
  const [stanzeRequest, setStanzeRequest] = useState<RichiestaStanza | null>(null);
  const [stanzeEvent, setStanzeEvent] = useState<{ tipo: 'finita' | 'annullata'; nonce: number } | null>(null);
  const studioPanelRef = useRef(false);
  studioPanelRef.current = panel === 'studio';
  const lastActivityRef = useRef(Date.now());
  useEffect(() => {
    // Dopo il primo paint, in idle: nessun lavoro durante il primo frame 3D.
    const frame = requestAnimationFrame(() => {
      const idle = (window as typeof window & {
        requestIdleCallback?: (callback: () => void, options?: { timeout: number }) => number;
      }).requestIdleCallback;
      if (idle) idle(() => prefetchAssistantPanel(), { timeout: 1000 });
      else window.setTimeout(prefetchAssistantPanel, 0);
    });
    return () => cancelAnimationFrame(frame);
  }, []);
  useEffect(() => {
    // Il banner PWA puo' andare a capo con "Aggiornamento pronto": misuriamo
    // la sua altezza reale in --pwa-h, cosi' il badge IA resta sempre sotto.
    const app = appRef.current;
    if (!app) return;
    const applyHeight = () => {
      const banner = app.querySelector<HTMLElement>('.pwa-status');
      const height = banner && getComputedStyle(banner).display !== 'none'
        ? banner.getBoundingClientRect().height : 0;
      app.style.setProperty('--pwa-h', `${Math.round(Math.max(44, height))}px`);
    };
    applyHeight();
    if (typeof ResizeObserver === 'undefined') return;
    let observer: ResizeObserver | null = null;
    const attach = () => {
      observer?.disconnect();
      const banner = app.querySelector<HTMLElement>('.pwa-status');
      if (!banner) return;
      observer = new ResizeObserver(applyHeight);
      observer.observe(banner);
      applyHeight();
    };
    attach();
    // Il banner compare e scompare (offline, aggiornamento, help).
    const mutations = new MutationObserver(attach);
    mutations.observe(app, { childList: true });
    return () => { observer?.disconnect(); mutations.disconnect(); };
  }, []);
  useEffect(() => {
    // Le stanze 3D (Studio e Stanze Robottino) vivono nella scheda Animazioni:
    // aprendo il pannello Studio l'avatar torna lì, senza aprire altre finestre.
    if (panel === 'studio' && view !== 'animazioni') {
      setSheetUi(null);
      setView('animazioni');
      return;
    }
    // Le stanze 3D con Robottino piccolo (modalita' Stanze) restano solo nella
    // scheda Stanze, dove la finestra unica gli fa spazio sopra l'elenco. Nelle
    // altre schede di Studio tornerebbe nascosto dietro il pannello: li' si
    // ripristina lo sfondo scelto dall'utente.
    const stanzaSoloInScheda = studioSceneStanzaMode && !studioStanzeWindow;
    if (panel === 'studio' && studioSceneEnvironment && !stanzaSoloInScheda) {
      avatarRef.current?.sendAssistantCommand({ type: 'studio-scene', value: studioSceneEnvironment, stanzaMode: studioSceneStanzaMode });
    } else if (panel !== 'studio' || stanzaSoloInScheda) {
      setStudioSceneObjectRequest(null);
      avatarRef.current?.sendAssistantCommand({ type: 'studio-scene', value: 'off', stanzaMode: false });
    }
  }, [panel, studioSceneEnvironment, studioSceneStanzaMode, studioStanzeWindow, view]);
  const [messages, setMessages] = useState<ChatMessage[]>([]);
  const [thinking, setThinking] = useState(false);
  const [draft, setDraft] = useState('');
  const [voiceSettings, setVoiceSettings] = useState<VoiceSettings>(() => loadVoiceSettings());
  const [voices, setVoices] = useState<VoiceLike[]>([]);
  const [speaking, setSpeaking] = useState(false);
  const [listening, setListening] = useState(false);
  // Continuous listening is a remembered preference, never an auto-start:
  // desired starts false on every opening/reload and needs Betty's tap.
  const [continuousDesired, setContinuousDesired] = useState(false);
  const [continuousNeedsTap, setContinuousNeedsTap] = useState(false);
  const [voiceStatus, setVoiceStatus] = useState('Voce spenta. Accendila se vuoi ascoltare le risposte.');
  const [memories, setMemories] = useState<MemoryRecord[]>([]);
  const [memorySettings, setMemorySettings] = useState<MemorySettings>({ historyEnabled: false });
  const [memoryBackend, setMemoryBackend] = useState<'indexeddb' | 'localstorage'>('localstorage');
  const [pendingProposal, setPendingProposal] = useState<PendingProposal | null>(null);
  const [organizerItems, setOrganizerItems] = useState<OrganizerItem[]>([]);
  const [organizerSettings, setOrganizerSettings] = useState<OrganizerSettings>({ notificationsEnabled: false });
  const [organizerBackend, setOrganizerBackend] = useState<'indexeddb' | 'localstorage'>('localstorage');
  const [notificationPermission, setNotificationPermission] = useState<NotificationPermission | 'unsupported'>(
    () => ('Notification' in window ? Notification.permission : 'unsupported'),
  );
  const [dueAlert, setDueAlert] = useState<DueAlert | null>(null);
  const [wellbeing, setWellbeing] = useState<WellbeingState>(() => defaultState());
  const [game, setGame] = useState<ActiveGame>(null);
  const [gameMessage, setGameMessage] = useState('');
  const [cameraDeleteNonce, setCameraDeleteNonce] = useState(0);
  const [cameraAnalyzeNonce, setCameraAnalyzeNonce] = useState(0);
  const [cameraRequestedFacing, setCameraRequestedFacing] = useState<CameraFacing | null>(null);
  const [cameraRequestedFacingNonce, setCameraRequestedFacingNonce] = useState(0);
  const [cameraPhotoPresent, setCameraPhotoPresent] = useState(false);
  const [historyCount, setHistoryCount] = useState(0);
  const [localAiSettings, setLocalAiSettings] = useState<LocalAiSettings>(() => loadLocalAiSettings());
  const [appMode, setAppMode] = useState<AppMode>(() => initialAppMode());
  const appModeRef = useRef<AppMode>('insieme');
  const [adultGateOpen, setAdultGateOpen] = useState(false);
  const [adultPinDraft, setAdultPinDraft] = useState('');
  const [adultPinConfirm, setAdultPinConfirm] = useState('');
  const [adultGateError, setAdultGateError] = useState('');
  const [adultPinSet, setAdultPinSet] = useState(() => {
    try { return Boolean(window.localStorage.getItem(ADULT_PIN_STORAGE_KEY)); }
    catch { return false; }
  });
  // Incrementato a ogni cambio modalità: le risposte IA partite nella
  // modalità precedente non devono mai arrivare nella nuova.
  const aiGenerationRef = useRef(0);
  useEffect(() => {
    try { window.localStorage.setItem(APP_MODE_STORAGE_KEY, 'insieme'); } catch { /* ignore */ }
  }, []);
  const [timerLabel, setTimerLabel] = useState('');
  const [timerRemainingMs, setTimerRemainingMs] = useState(0);
  const [timerRunning, setTimerRunning] = useState(false);
  const timerEndAtRef = useRef<number | null>(null);
  const [localAiStatus, setLocalAiStatus] = useState(() => loadLocalAiSettings().enabled
    ? 'IA locale accesa, connessione non ancora provata.'
    : 'IA locale spenta. Avvia llama-server in Termux, poi prova la connessione.');
  const [localAiChecking, setLocalAiChecking] = useState(false);
  const [localAiBusy, setLocalAiBusy] = useState(false);
  const [localAiConnection, setLocalAiConnection] =
    useState<LocalAiConnectionState>('unchecked');
  const [localAiLastSuccessAt, setLocalAiLastSuccessAt] = useState<number | null>(null);
  const [localAiNow, setLocalAiNow] = useState(() => Date.now());
  const [dataRefreshKey, setDataRefreshKey] = useState(0);
  const [avatarReloadKey, setAvatarReloadKey] = useState(0);
  useEffect(() => {
    // A new iframe starts from its own default rig: wait for its ACK before
    // showing any character as active in the Personaggi panel.
    setAppliedCharacter(null);
    setCharacterStatus('Caricamento del personaggio salvato…');
  }, [view, avatarReloadKey]);
  const [activeMicroId, setActiveMicroId] = useState<string | null>(null);
  const [microSearch, setMicroSearch] = useState('');
  const [microCategoryFilter, setMicroCategoryFilter] =
    useState<MicroCategory | 'all'>('all');
  const [microLotFilter, setMicroLotFilter] = useState<MicroLot | 'all'>('all');
  const [microArchiveView, setMicroArchiveView] = useState<MicroArchiveView>('all');
  const [microFavorites, setMicroFavorites] = useState<string[]>(() =>
    loadMicroIds(MICRO_FAVORITES_KEY, MICRO_INTERACTIONS.length));
  const [microRecent, setMicroRecent] = useState<string[]>(() =>
    loadMicroIds(MICRO_RECENT_KEY, 12));
  const [microVisibleCount, setMicroVisibleCount] = useState(MICRO_ARCHIVE_PAGE);
  const [pwaOnline, setPwaOnline] = useState(() => navigator.onLine);
  const [pwaUpdateReady, setPwaUpdateReady] = useState(false);
  const cameraPhotoPresentRef = useRef(false);
  const messageId = useRef(0);
  const timers = useRef<number[]>([]);
  const voiceSettingsRef = useRef(voiceSettings);
  const speakingRef = useRef(false);
  const listeningRef = useRef(false);
  const finalExpressionRef = useRef<Expression>('felice');
  const recognitionOutcomeRef = useRef<'none' | 'final' | 'error' | 'cancelled'>('none');
  const continuousDesiredRef = useRef(false);
  const continuousNeedsTapRef = useRef(false);
  const recognitionModeRef = useRef<'single' | 'continuous' | null>(null);
  const continuousRestartTimerRef = useRef<number | undefined>(undefined);
  const continuousRestartAttemptsRef = useRef(0);
  const continuousRapidEndsRef = useRef(0);
  const continuousProcessingRef = useRef(false);
  const continuousExplicitStartRef = useRef(false);
  const continuousVisibilityResumeRef = useRef(false);
  const continuousLastNoticeRef = useRef(0);
  const thinkingRef = useRef(false);
  const localAiBusyRef = useRef(false);
  const panelRef = useRef<Panel>(null);
  const continuousEventRef = useRef<{
    final: (text: string, confidence: number) => void;
    error: (message: string, code: string) => void;
    end: (info: { continuous: boolean; cancelled: boolean; errorCode: string; sessionMs: number }) => void;
    resume: () => void;
  }>({
    final: (_text: string, _confidence: number) => undefined,
    error: (_message: string, _code: string) => undefined,
    end: (_info: { continuous: boolean; cancelled: boolean; errorCode: string; sessionMs: number }) => undefined,
    resume: () => undefined,
  });
  const sendChatRef = useRef<(text: string, fromVoice?: boolean) => void>(() => undefined);
  const memoryStoreRef = useRef<MemoryStore | null>(null);
  if (!memoryStoreRef.current) memoryStoreRef.current = new MemoryStore();
  const memoriesRef = useRef<MemoryRecord[]>([]);
  const memorySettingsRef = useRef<MemorySettings>({ historyEnabled: false });
  const pendingProposalRef = useRef<PendingProposal | null>(null);
  const pendingConfirmRef = useRef<{
    label: string; run: () => Promise<string>; doneReply?: string;
  } | null>(null);
  // Fase 12A contesto breve: solo ultima modifica sicura, mai dati/cancellazioni.
  const voiceUndoRef = useRef<{
    choices: string | null; background: string | null; comic: string | null;
    studio: string | null; panel: Panel; view: AvatarView; sheetUi: SheetUi;
    section: PersonalizationSection | null; label: string;
    microSearch: string; microCategory: MicroCategory | 'all';
    microLot: MicroLot | 'all'; microView: MicroArchiveView;
  } | null>(null);
  const voiceContextRef = useRef<{
    lastColorPart?: ColorPart | AccessoryId | 'iris' | 'hair';
    lastColorHex?: string; lastColorLabel?: string;
    lastRepeatable?: VoiceAction[]; section: PersonalizationSection | null;
  }>({ section: null });
  const voiceNavHistoryRef = useRef<Array<{
    panel: Panel; view: AvatarView; sheetUi: SheetUi;
    section: PersonalizationSection | null;
  }>>([]);
  const storedMessagesRef = useRef<ChatMessage[]>([]);
  const organizerStoreRef = useRef<OrganizerStore | null>(null);
  if (!organizerStoreRef.current) organizerStoreRef.current = new OrganizerStore();
  const organizerItemsRef = useRef<OrganizerItem[]>([]);
  const organizerSettingsRef = useRef<OrganizerSettings>({ notificationsEnabled: false });
  const dueAlertRef = useRef<DueAlert | null>(null);
  const wellbeingStoreRef = useRef<WellbeingStore | null>(null);
  if (!wellbeingStoreRef.current) wellbeingStoreRef.current = new WellbeingStore();
  const wellbeingRef = useRef<WellbeingState>(wellbeing);
  const gameRef = useRef<ActiveGame>(null);
  const lastTopicRef = useRef<string>('');
  const lastReplyRef = useRef<string>('');
  const localAiSettingsRef = useRef(localAiSettings);
  const localAiAbortRef = useRef<AbortController | null>(null);
  const localAiCheckAbortRef = useRef<AbortController | null>(null);
  const localAiCheckingRef = useRef(false);
  const localAiConnectionRef = useRef<LocalAiConnectionState>('unchecked');
  const connectLocalAiRef = useRef<() => Promise<void>>(async () => {});
  const activeMicroRef = useRef<string | null>(null);
  const pendingCircumstanceMicroRef = useRef<string | null>(null);
  const microTimerRef = useRef<number | undefined>(undefined);
  const thinkingStartedRef = useRef(0);
  const pwaOnlineRef = useRef(navigator.onLine);
  const pwaOnlineInitializedRef = useRef(false);

  const clearMicroInteraction = (restoreExpression = true) => {
    if (microTimerRef.current !== undefined) {
      window.clearTimeout(microTimerRef.current);
      microTimerRef.current = undefined;
    }
    activeMicroRef.current = null;
    setActiveMicroId(null);
    avatarRef.current?.sendAssistantCommand({ type: 'micro-clear' });
    if (restoreExpression && !speakingRef.current && !listeningRef.current) {
      avatarRef.current?.sendExpression(finalExpressionRef.current);
      avatarRef.current?.sendMotion('idle');
    }
  };
  const activateMicroInteraction = (
    interaction: MicroInteraction,
    options: { force?: boolean; durationMs?: number; allowWhileSpeaking?: boolean; recordRecent?: boolean } = {},
  ): boolean => {
    if (speakingRef.current && !options.force && !options.allowWhileSpeaking && interaction.circumstance !== 'comando') return false;
    if (!options.force && !canInterruptMicro(activeMicroRef.current, interaction.id)) return false;
    if (options.recordRecent) {
      setMicroRecent((current) => {
        const next = [interaction.id, ...current.filter((id) => id !== interaction.id)].slice(0, 12);
        saveMicroIds(MICRO_RECENT_KEY, next);
        return next;
      });
    }
    if (microTimerRef.current !== undefined) window.clearTimeout(microTimerRef.current);
    activeMicroRef.current = interaction.id;
    setActiveMicroId(interaction.id);
    finalExpressionRef.current = interaction.expression;
    avatarRef.current?.sendMotion(interaction.motion);
    avatarRef.current?.sendExpression(interaction.expression);
    avatarRef.current?.sendAssistantCommand({
      type: 'micro-interaction', microId: interaction.id,
      pose: interaction.pose, symbol: interaction.symbol, chest: interaction.chest,
    });
    if (view === 'personalizzazione') {
      avatarRef.current?.sendAssistantCommand({ type: 'emotion', value: interaction.emotion });
    }
    const duration = options.durationMs ?? interaction.durationMs;
    if (duration > 0) {
      microTimerRef.current = window.setTimeout(() => {
        if (activeMicroRef.current === interaction.id) clearMicroInteraction();
      }, duration);
    }
    return true;
  };
  const activateMicroById = (id: string, force = false, recordRecent = false) => {
    const interaction = MICRO_BY_ID.get(id);
    return interaction
      ? activateMicroInteraction(interaction, { force, recordRecent }) : false;
  };
  const toggleMicroFavorite = (id: string) => {
    if (!MICRO_BY_ID.has(id)) return;
    setMicroFavorites((current) => {
      const next = current.includes(id)
        ? current.filter((item) => item !== id) : [...current, id];
      saveMicroIds(MICRO_FAVORITES_KEY, next);
      return next;
    });
    markActivity();
  };
  const resetMicroArchivePage = () => setMicroVisibleCount(MICRO_ARCHIVE_PAGE);
  const clearMicroForSpeech = () => {
    const id = activeMicroRef.current;
    // Ascolto/pensiero finiscono quando Robottino parla (anti-eco), ma una
    // posa richiesta o un avviso devono restare visibili durante la voce:
    // spariscono le finestre, non Robottino né il suo stato.
    if (id && (id.startsWith('listen.') || id.startsWith('think.') || id === 'search.analysis' || id === 'ai.audio-waves')) {
      clearMicroInteraction(false);
    }
  };

  const speechRef = useRef<SpeechController | null>(null);
  if (!speechRef.current) {
    speechRef.current = new SpeechController({
      onStart: () => {
        speakingRef.current = true;
        setSpeaking(true);
        setVoiceStatus('Robottino sta parlando…');
        clearMicroForSpeech();
        avatarRef.current?.sendExpression('parla');
      },
      onEnd: (reason) => {
        speakingRef.current = false;
        setSpeaking(false);
        avatarRef.current?.sendExpression(finalExpressionRef.current);
        if (reason === 'stopped') setVoiceStatus('Voce fermata.');
        else if (reason === 'timeout') setVoiceStatus('Voce fermata per sicurezza: il browser non ha segnalato la fine.');
        else if (reason === 'ended') setVoiceStatus('Voce accesa. Tocca “Parla” per una frase, oppure scrivi.');
        continuousEventRef.current.resume();
      },
      onError: (message) => {
        setVoiceStatus(message);
        activateMicroById('system.voice-error', true);
      },
      onVoices: (nextVoices) => setVoices(nextVoices),
    });
  }

  const recognitionRef = useRef<RecognitionController | null>(null);
  if (!recognitionRef.current) {
    recognitionRef.current = new RecognitionController({
      onStart: () => {
        listeningRef.current = true;
        setListening(true);
        continuousVisibilityResumeRef.current = false;
        setVoiceStatus(recognitionModeRef.current === 'continuous'
          ? 'Ascolto continuo attivo. Puoi parlare.'
          : 'Sto ascoltando una frase…');
        setView('personalizzazione');
        setSheetUi(null);
        activateMicroById(recognitionModeRef.current === 'continuous'
          ? 'listen.continuous' : 'listen.active', true);
      },
      onInterim: (text) => {
        setDraft(text);
        if (text.trim()) activateMicroById('ai.audio-waves', true);
        setVoiceStatus(recognitionModeRef.current === 'continuous'
          ? 'Ascolto continuo attivo. Puoi parlare.'
          : 'Sto ascoltando…');
      },
      onFinal: (text, confidence) => continuousEventRef.current.final(text, confidence),
      onError: (message, code) => continuousEventRef.current.error(message, code),
      onEnd: (info) => continuousEventRef.current.end(info),
    });
  }

  // Hide every window as soon as speech is requested, not only when the
  // browser eventually fires utterance.onstart. Panels stay mounted (CSS
  // only), so drafts, open sections and settings are restored unchanged
  // when SpeechController reports end/stop/error/timeout.
  const speakReply = (
    text: string,
    settings: VoiceSettings = voiceSettingsRef.current,
    toneSelection?: ToneSelection | null,
  ) => {
    if (!speechRef.current?.supported) {
      return speechRef.current?.speak(text, settings, toneSelection) ?? false;
    }
    speakingRef.current = true;
    setSpeaking(true);
    setVoiceStatus('Robottino sta parlando…');
    const activeBeforeSpeech = activeMicroRef.current;
    const started = speechRef.current.speak(text, settings, toneSelection);
    if (started && (!activeBeforeSpeech
      || ['ai.answer-progress', 'listen.active', 'listen.continuous', 'think.brief', 'think.deep', 'search.analysis', 'ai.audio-waves'].includes(activeBeforeSpeech))) {
      activateMicroInteraction(MICRO_BY_ID.get('ai.voice-output')!,
        { force: true, allowWhileSpeaking: true });
    }
    if (!started) {
      speakingRef.current = false;
      setSpeaking(false);
    }
    return started;
  };


  const toneFor = (
    kind: ToneResponseKind,
    outcome: ToneOutcome = 'normal',
    settings: VoiceSettings = voiceSettingsRef.current,
  ): ToneSelection => selectTone({
    enabled: settings.adaptiveTone,
    hour: new Date().getHours(),
    kind,
    outcome,
  });

  const clearContinuousRestart = () => {
    if (continuousRestartTimerRef.current !== undefined) {
      window.clearTimeout(continuousRestartTimerRef.current);
      continuousRestartTimerRef.current = undefined;
    }
  };

  const continuousBlocker = () => (
    speakingRef.current
    || thinkingRef.current
    || localAiBusyRef.current
    || continuousProcessingRef.current
    || document.hidden
    || panelRef.current === 'fotocamera'
    || Boolean(pendingProposalRef.current)
    || Boolean(pendingConfirmRef.current)
    || Boolean(dueAlertRef.current)
  );

  const pauseContinuousRecognition = () => {
    clearContinuousRestart();
    if (recognitionModeRef.current === 'continuous' && recognitionRef.current?.listening) {
      recognitionRef.current.cancel();
    }
    listeningRef.current = false;
    setListening(false);
  };

  const scheduleContinuousRestart = (delay = 350) => {
    if (!continuousDesiredRef.current || continuousNeedsTapRef.current) return;
    clearContinuousRestart();
    continuousRestartTimerRef.current = window.setTimeout(() => {
      continuousRestartTimerRef.current = undefined;
      if (!continuousDesiredRef.current || continuousNeedsTapRef.current) return;
      if (continuousBlocker()) return;
      if (recognitionRef.current?.listening) {
        scheduleContinuousRestart(350);
        return;
      }
      recognitionModeRef.current = 'continuous';
      const started = recognitionRef.current?.start({ continuous: true }) ?? false;
      if (!started && continuousDesiredRef.current) {
        continuousNeedsTapRef.current = true;
        setContinuousNeedsTap(true);
        setVoiceStatus('Ascolto continuo in pausa. Tocca “Riprendi ascolto” per continuare.');
      }
    }, delay);
  };

  const stopContinuousListening = (message = 'Ascolto continuo fermato.', savePreference = false) => {
    continuousDesiredRef.current = false;
    setContinuousDesired(false);
    continuousNeedsTapRef.current = false;
    setContinuousNeedsTap(false);
    continuousProcessingRef.current = false;
    clearContinuousRestart();
    if (recognitionModeRef.current === 'continuous') {
      recognitionModeRef.current = null;
      recognitionRef.current?.cancel();
    }
    listeningRef.current = false;
    setListening(false);
    if (savePreference && voiceSettingsRef.current.continuousListening) {
      const saved = saveVoiceSettings({ ...voiceSettingsRef.current, continuousListening: false });
      voiceSettingsRef.current = saved;
      setVoiceSettings(saved);
    }
    setVoiceStatus(message);
    if (!speakingRef.current) avatarRef.current?.sendExpression('calmo');
    if (savePreference && !speakingRef.current) activateMicroById('ai.microphone-off', true);
  };

  const hashAdultPin = async (pin: string): Promise<string> => {
    const data = new TextEncoder().encode(`robottino-adult-pin:${pin}`);
    const digest = await crypto.subtle.digest('SHA-256', data);
    return [...new Uint8Array(digest)].map((b) => b.toString(16).padStart(2, '0')).join('');
  };

  /** Passaggio sicuro a Insieme: pulisce scena, voce, IA e contenuti adulti. */
  const enterTogetherMode = () => {
    aiGenerationRef.current += 1;
    localAiAbortRef.current?.abort();
    speechRef.current?.stop();
    speakingRef.current = false;
    setSpeaking(false);
    stopContinuousListening('Modalità Insieme: ascolto continuo fermato.', false);
    recognitionRef.current?.cancel();
    pendingConfirmRef.current = null;
    setPendingProposal(null);
    pendingProposalRef.current = null;
    setDueAlert(null);
    setMessages([]);
    setPanel((current) => (isSensitivePanel(current) || current === 'chat' ? null : current));
    setSheetUi(null);
    appModeRef.current = 'insieme';
    setAppMode('insieme');
    try { window.localStorage.setItem(APP_MODE_STORAGE_KEY, 'insieme'); } catch { /* ignore */ }
  };

  const handleModeToggle = () => {
    if (appModeRef.current === 'adulti') {
      enterTogetherMode();
    } else {
      setAdultPinDraft('');
      setAdultPinConfirm('');
      setAdultGateError('');
      setAdultGateOpen(true);
    }
  };

  const submitAdultGate = async () => {
    if (!isValidAdultPin(adultPinDraft)) {
      setAdultGateError('Il PIN deve avere da 4 a 8 cifre.');
      return;
    }
    try {
      const hash = await hashAdultPin(adultPinDraft);
      const saved = window.localStorage.getItem(ADULT_PIN_STORAGE_KEY);
      if (saved) {
        if (saved !== hash) {
          setAdultGateError('PIN non corretto. Resto in modalità Insieme.');
          return;
        }
      } else {
        if (adultPinDraft !== adultPinConfirm) {
          setAdultGateError('I due PIN non coincidono: riprova.');
          return;
        }
        window.localStorage.setItem(ADULT_PIN_STORAGE_KEY, hash);
        setAdultPinSet(true);
      }
    } catch {
      setAdultGateError('Non riesco a verificare il PIN su questo browser.');
      return;
    }
    aiGenerationRef.current += 1;
    setAdultGateOpen(false);
    setAdultPinDraft('');
    setAdultPinConfirm('');
    setMessages([]);
    appModeRef.current = 'adulti';
    setAppMode('adulti');
    try { window.localStorage.setItem(APP_MODE_STORAGE_KEY, 'adulti'); } catch { /* ignore */ }
  };

  const startContinuousListening = () => {
    const saved = saveVoiceSettings({ ...voiceSettingsRef.current, continuousListening: true });
    voiceSettingsRef.current = saved;
    setVoiceSettings(saved);
    continuousDesiredRef.current = true;
    setContinuousDesired(true);
    continuousNeedsTapRef.current = false;
    setContinuousNeedsTap(false);
    continuousRestartAttemptsRef.current = 0;
    continuousRapidEndsRef.current = 0;
    if (continuousBlocker()) {
      setVoiceStatus('Ascolto continuo pronto: partirà appena Robottino ha finito.');
      return;
    }
    if (recognitionRef.current?.listening && recognitionModeRef.current === 'continuous') return;
    if (recognitionRef.current?.listening) recognitionRef.current.cancel();
    recognitionModeRef.current = 'continuous';
    continuousExplicitStartRef.current = true;
    const started = recognitionRef.current?.start({ continuous: true }) ?? false;
    continuousExplicitStartRef.current = false;
    if (!started && continuousDesiredRef.current) {
      continuousNeedsTapRef.current = true;
      setContinuousNeedsTap(true);
      setVoiceStatus('Ascolto continuo in pausa. Tocca “Riprendi ascolto” per continuare.');
    }
  };

  const toggleContinuousListening = (enabled: boolean) => {
    if (enabled) startContinuousListening();
    else stopContinuousListening('Ascolto continuo fermato.', true);
  };

  const resumeContinuousListening = () => {
    if (!continuousDesiredRef.current || continuousNeedsTapRef.current) return;
    if (continuousBlocker()) {
      pauseContinuousRecognition();
      return;
    }
    if (!recognitionRef.current?.listening) scheduleContinuousRestart(450);
  };

  continuousEventRef.current = {
    resume: resumeContinuousListening,
    final: (text, confidence) => {
      if (recognitionModeRef.current === 'continuous') {
        if (isStopListeningCommand(text)) {
          setDraft('');
          stopContinuousListening('Ascolto continuo fermato.', true);
          return;
        }
        if (isStopVoiceCommand(text)) {
          speechRef.current?.stop();
          speakingRef.current = false;
          setSpeaking(false);
          setDraft('');
          setVoiceStatus('Voce fermata. Ascolto continuo attivo.');
          scheduleContinuousRestart(500);
          return;
        }
        if (!isClearContinuousTranscript(text, confidence)) {
          setDraft('');
          setVoiceStatus('Non ho capito bene. Continuo ad ascoltare.');
          return;
        }
        recognitionOutcomeRef.current = 'final';
        continuousProcessingRef.current = true;
        continuousRestartAttemptsRef.current = 0;
        continuousRapidEndsRef.current = 0;
        pauseContinuousRecognition();
        setDraft(text);
        avatarRef.current?.sendExpression('felice');
        avatarRef.current?.sendAssistantCommand({ type: 'emotion', value: 'comprensione' });
        setVoiceStatus('Ho capito. Ascolto in pausa mentre rispondo…');
        sendChatRef.current(text, true);
        return;
      }
      recognitionOutcomeRef.current = 'final';
      setDraft(text);
      avatarRef.current?.sendExpression('felice');
      avatarRef.current?.sendAssistantCommand({ type: 'emotion', value: 'comprensione' });
      if (isClearTranscript(text, confidence)) {
        setVoiceStatus('Ho capito. Invio la frase…');
        sendChatRef.current(text, true);
      } else {
        setVoiceStatus('Ho sentito questa frase, ma non sono sicuro: controllala e premi Invia.');
      }
    },
    error: (message, code) => {
      if (['not-allowed', 'service-not-allowed'].includes(code)) {
        activateMicroById('system.microphone-denied', true);
      } else if (code === 'network'
        && Date.now() - continuousLastNoticeRef.current > 20_000) {
        activateMicroById('system.network-error', true);
      } else if (['audio-capture', 'language-not-supported', 'unsupported'].includes(code)) {
        activateMicroById('system.voice-error', true);
      }
      if (recognitionModeRef.current === 'continuous') {
        const fatal = ['not-allowed', 'service-not-allowed', 'audio-capture',
          'language-not-supported', 'unsupported'].includes(code)
          || (code === 'start-failed' && continuousExplicitStartRef.current);
        if (fatal) {
          stopContinuousListening(message, false);
          return;
        }
        if (code === 'start-failed' && continuousVisibilityResumeRef.current) {
          continuousNeedsTapRef.current = true;
          setContinuousNeedsTap(true);
          setVoiceStatus('Ascolto continuo in pausa. Tocca “Riprendi ascolto” per continuare.');
          return;
        }
        // no-speech/aborted/network are transient in continuous mode. The
        // following onEnd schedules a backed-off restart; avoid repeated
        // spoken/status noise, especially for ordinary silence.
        if (code === 'network' && Date.now() - continuousLastNoticeRef.current > 20_000) {
          continuousLastNoticeRef.current = Date.now();
          setVoiceStatus('Connessione del riconoscimento instabile: riprovo ad ascoltare.');
        }
        return;
      }
      recognitionOutcomeRef.current = 'error';
      setVoiceStatus(message);
      if (!speakingRef.current) avatarRef.current?.sendExpression('calmo');
    },
    end: (info) => {
      listeningRef.current = false;
      setListening(false);
      if (recognitionModeRef.current === 'continuous' || info.continuous) {
        if (!continuousDesiredRef.current || continuousNeedsTapRef.current) return;
        if (continuousBlocker()) return;
        if (info.sessionMs > 10_000) {
          continuousRestartAttemptsRef.current = 0;
          continuousRapidEndsRef.current = 0;
        } else if (info.sessionMs < 1_500 && !continuousProcessingRef.current) {
          continuousRapidEndsRef.current += 1;
          if (continuousRapidEndsRef.current > 5) {
            continuousNeedsTapRef.current = true;
            setContinuousNeedsTap(true);
            setVoiceStatus('Ascolto continuo interrotto per evitare riavvii continui. Tocca “Riprendi ascolto”.');
            return;
          }
        }
        const delays = [600, 1200, 2400, 4800, 8000];
        const delay = delays[Math.min(continuousRestartAttemptsRef.current, delays.length - 1)];
        continuousRestartAttemptsRef.current += 1;
        scheduleContinuousRestart(delay);
        return;
      }
      recognitionModeRef.current = null;
      if (recognitionOutcomeRef.current === 'none') {
        setVoiceStatus('Ascolto terminato. Puoi riprovare o scrivere.');
      }
    },
  };

  const applyOrganizerItems = async (next: OrganizerItem[]) => {
    const clean = await organizerStoreRef.current!.saveItems(next);
    organizerItemsRef.current = clean;
    setOrganizerItems(clean);
    return clean;
  };

  const showSystemNotification = async (alert: DueAlert) => {
    if (!organizerSettingsRef.current.notificationsEnabled
      || !('Notification' in window) || Notification.permission !== 'granted') return;
    const options: NotificationOptions = {
      body: alert.text,
      icon: 'icons/icon-192.png',
      badge: 'icons/icon-72.png',
      tag: `robottino-${alert.id}`,
    };
    try {
      const registration = await navigator.serviceWorker?.ready;
      if (registration) {
        await registration.showNotification(alert.title, options);
        return;
      }
    } catch { /* fall through to page notification / in-app alert */ }
    try { new Notification(alert.title, options); } catch { /* in-app alert remains */ }
  };

  const presentDueAlert = (alert: DueAlert) => {
    dueAlertRef.current = alert;
    setDueAlert(alert);
    setView('personalizzazione');
    setSheetUi(null);
    activateMicroById(
      alert.kind === 'timer' ? 'assist.timer-done'
        : alert.text.startsWith(WATER_REMINDER_TEXT) ? 'routine.water-reminder'
        : alert.text.startsWith(MOVEMENT_REMINDER_TEXT) ? 'routine.movement-break'
        : 'assist.reminder',
      true,
    );
    const dueTone = toneFor('due-alert', 'due');
    const dueText = applyToneToText(
      `${alert.title}. ${alert.text}`,
      dueTone,
      'due-alert',
      { enabled: voiceSettingsRef.current.adaptiveTone, seed: alert.id },
    );
    avatarRef.current?.sendAssistantCommand({
      type: 'comic-text', robot: dueText, user: '',
    });
    void showSystemNotification(alert);
    if (voiceSettingsRef.current.enabled) {
      speakReply(dueText, voiceSettingsRef.current, dueTone);
    }
  };

  const checkDueItems = () => {
    if (dueAlertRef.current) return;
    const now = Date.now();
    const due = organizerItemsRef.current
      .filter((item) => !item.done && !item.notifiedAt && !item.pausedRemainingSec
        && item.dueAt && item.dueAt <= now
        && (item.kind === 'promemoria' || item.kind === 'timer'))
      .sort((a, b) => (a.dueAt ?? 0) - (b.dueAt ?? 0));
    if (!due.length) return;
    const first = due[0];
    const next = organizerItemsRef.current.map((item) => {
      if (!due.some((d) => d.id === item.id)) return item;
      return {
        ...item,
        notifiedAt: now,
        done: item.kind === 'timer' ? true : item.done,
        updatedAt: now,
      };
    });
    // Fase 7 opt-in habits renew themselves through Organizza while active.
    const renewals: OrganizerItem[] = [];
    due.forEach((item) => {
      const wb = wellbeingRef.current.settings;
      const habit = item.text === WATER_REMINDER_TEXT && wb.waterOptIn
        ? wb.waterEveryMin
        : item.text === MOVEMENT_REMINDER_TEXT && wb.movementOptIn
          ? wb.movementEveryMin : null;
      if (habit && !next.some((i) => !i.done && !i.notifiedAt && i.text === item.text)) {
        renewals.push(makeOrganizerItem('promemoria', item.text, {
          dueAt: now + habit * 60_000, done: false,
        }));
      }
    });
    void applyOrganizerItems([...next, ...renewals]);
    presentDueAlert({
      id: first.id,
      kind: first.kind,
      title: first.kind === 'timer' ? 'Timer finito!' : 'Promemoria',
      text: due.length > 1
        ? `${first.text} (e altri ${due.length - 1} avvisi in Organizza)`
        : first.text,
    });
  };

  useEffect(() => {
    // Fase 6: load the separate local organizer.
    organizerStoreRef.current?.load().then((state) => {
      organizerItemsRef.current = state.items;
      setOrganizerItems(state.items);
      organizerSettingsRef.current = state.settings;
      setOrganizerSettings(state.settings);
      setOrganizerBackend(state.backend);
      if ('Notification' in window) setNotificationPermission(Notification.permission);
      window.setTimeout(checkDueItems, 600);
    }).catch(() => undefined);
    const dueTimer = window.setInterval(checkDueItems, 1000);
    // Fase 7: load personality/wellbeing (separate IndexedDB).
    wellbeingStoreRef.current?.load().then((state) => {
      wellbeingRef.current = state;
      setWellbeing(state);
    }).catch(() => undefined);
    // Fase 4.3: load controllable local memory (separate IndexedDB).
    memoryStoreRef.current?.load().then((state) => {
      memoriesRef.current = state.memories;
      setMemories(state.memories);
      memorySettingsRef.current = state.settings;
      setMemorySettings(state.settings);
      setMemoryBackend(state.backend);
      storedMessagesRef.current = state.messages;
      setHistoryCount(state.messages.length);
      messageId.current = Math.max(messageId.current, ...state.messages.map((m) => m.id), 0);
      if (state.settings.historyEnabled && state.messages.length) {
        setMessages((prev) => (prev.length ? prev : state.messages));
      }
    }).catch(() => undefined);
    const speech = speechRef.current;
    setVoices(speech?.voices() ?? []);
    if (!speech?.supported) {
      setVoiceStatus('Sintesi vocale non supportata da questo browser: le risposte restano scritte.');
    } else if (!recognitionRef.current?.supported) {
      setVoiceStatus('Puoi ascoltare le risposte; il riconoscimento vocale non è supportato qui, usa la tastiera.');
    } else if (voiceSettingsRef.current.continuousListening) {
      setVoiceStatus('Ascolto continuo ricordato: tocca l’interruttore per iniziare in questa apertura.');
    } else if (voiceSettingsRef.current.enabled) {
      setVoiceStatus('Voce accesa. Tocca “Parla” per una frase, oppure scrivi.');
    }
    return () => {
      window.clearInterval(dueTimer);
      timers.current.forEach((timer) => window.clearTimeout(timer));
      clearContinuousRestart();
      speechRef.current?.dispose();
      recognitionRef.current?.cancel();
    };
    // Controllers and initial status are intentionally created once.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const stopVoiceAndListening = () => {
    speechRef.current?.stop();
    // Closing a window never switches continuous listening off. Only the
    // one-phrase microphone is cancelled with its panel.
    if (!continuousDesiredRef.current && listeningRef.current) {
      recognitionOutcomeRef.current = 'cancelled';
      recognitionRef.current?.cancel();
    }
  };

  const togglePanel = (next: Exclude<Panel, null>) => {
    if (appModeRef.current === 'insieme' && isSensitivePanel(next)) return;
    if (panel === 'chat' && next !== 'chat') stopVoiceAndListening();
    if (panel === 'chat' && next === 'chat') stopVoiceAndListening();
    if (panel === 'benessere' && next !== 'benessere') speechRef.current?.stop();
    if (panel === 'studio' && next !== 'studio') speechRef.current?.stop();
    setSheetUi(null);
    setPanel((current) => (current === next ? null : next));
  };

  // Pulsante Chiudi delle finestre: stesso effetto del tocco sul pulsante
  // attivo della barra in basso (ferma voce/ascolto e torna alla scena).
  const closePanel = () => {
    if (panel === 'chat') stopVoiceAndListening();
    if (panel === 'benessere' || panel === 'studio') speechRef.current?.stop();
    setSheetUi(null);
    setPanel(null);
  };

  // Fase 3.1 default: ONLY Robottino, large and centred. Sheet tabs appear
  // only when Betty taps Animazioni or Personalizza; tapping the active
  // sheet button again hides its controls without covering the character.
  const toggleSheet = (next: AvatarView) => {
    stopVoiceAndListening();
    setPanel(null);
    setView(next);
    setSheetUi((current) => (current === next ? null : next));
  };

  const handleViewChange = (next: AvatarView) => {
    setPanel(null);
    setView(next);
    setSheetUi(next);
  };

  const markActivity = () => {
    // Primo tocco sul dock (o altrove): la chat e' gia' pronta all'apertura.
    prefetchAssistantPanel();
    lastActivityRef.current = Date.now();
    if (!speakingRef.current) setDockVisible(true);
  };

  const autoHideBlocked = () => {
    if (speakingRef.current || (listeningRef.current && !continuousDesiredRef.current) || thinking || localAiBusy
      || localAiChecking || pendingProposal || dueAlert || panel === 'fotocamera') return true;
    const active = document.activeElement as HTMLElement | null;
    if (active && active.matches('input, textarea, select, [contenteditable="true"]')) return true;
    // Confirmation/editing surfaces and open detail sections stay put.
    // Solo il pannello visibile: i pulsanti .danger esistono solo durante
    // una conferma di cancellazione; details aperti non devono bloccare
    // per sempre la chiusura (audit 19 dic), conferme sì.
    return Boolean(document.querySelector(
      '.panel-shell:not([hidden]) button.danger, '
      + '.panel-shell:not([hidden]) [role="alertdialog"], '
      + '.panel-shell:not([hidden]) .data-preview, '
      + 'main > .panel [role="alertdialog"]',
    ));
  };

  useEffect(() => { thinkingRef.current = thinking; }, [thinking]);
  useEffect(() => { localAiBusyRef.current = localAiBusy; }, [localAiBusy]);
  useEffect(() => { localAiCheckingRef.current = localAiChecking; }, [localAiChecking]);
  useEffect(() => { localAiConnectionRef.current = localAiConnection; }, [localAiConnection]);

  // Indicatore IA locale: orologio leggero per non lasciare il verde oltre
  // 60 s senza conferma; polling /health ogni 25 s solo dopo un primo
  // controllo esplicito, con IA attiva e pagina visibile.
  useEffect(() => {
    if (!localAiSettings.enabled) return undefined;
    const tick = window.setInterval(() => setLocalAiNow(Date.now()), 5_000);
    return () => window.clearInterval(tick);
  }, [localAiSettings.enabled]);

  useEffect(() => {
    if (!shouldPollLocalAi({
      enabled: localAiSettings.enabled,
      visible: !document.hidden,
      checking: localAiChecking,
      busy: localAiBusy,
      connection: localAiConnection,
    })) return undefined;
    const poll = window.setInterval(() => {
      if (!shouldPollLocalAi({
        enabled: localAiSettingsRef.current.enabled,
        visible: !document.hidden,
        checking: localAiCheckingRef.current,
        busy: localAiBusyRef.current,
        connection: localAiConnectionRef.current,
      })) return;
      void checkLocalAi({ background: true });
    }, LOCAL_AI_POLL_MS);
    return () => window.clearInterval(poll);
    // checkLocalAi legge refs per stato corrente.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [localAiSettings.enabled, localAiChecking, localAiBusy, localAiConnection]);
  useEffect(() => { panelRef.current = panel; }, [panel]);
  useEffect(() => { pendingProposalRef.current = pendingProposal; }, [pendingProposal]);
  useEffect(() => { dueAlertRef.current = dueAlert; }, [dueAlert]);

  useEffect(() => {
    if (!timerRunning || !timerEndAtRef.current) return undefined;
    const id = window.setInterval(() => {
      const endAt = timerEndAtRef.current;
      if (!endAt) return;
      const left = Math.max(0, endAt - Date.now());
      setTimerRemainingMs(left);
      if (left <= 0) {
        timerEndAtRef.current = null;
        setTimerRunning(false);
        const doneLabel = timerLabel && timerLabel !== 'Attività' ? ` (${timerLabel})` : '';
        setTimerLabel('');
        avatarRef.current?.sendExpression('felice');
        setMessages((prev) => [...prev, {
          id: Date.now(),
          role: 'robot',
          text: `Tempo scaduto${doneLabel}!`,
          time: new Date().toLocaleTimeString('it-IT', { hour: '2-digit', minute: '2-digit' }),
        }]);
      }
    }, 250);
    return () => window.clearInterval(id);
  }, [timerRunning, timerLabel]);

  // Pause continuous recognition for thinking/local AI/speech/camera and
  // important confirmations; resume hands-free when the blocker clears.
  useEffect(() => {
    if (!continuousDesired) return undefined;
    if (continuousBlocker()) pauseContinuousRecognition();
    else resumeContinuousListening();
    const poll = window.setInterval(() => {
      if (!continuousDesiredRef.current || continuousNeedsTapRef.current) return;
      if (continuousBlocker()) pauseContinuousRecognition();
      else if (!recognitionRef.current?.listening
        && continuousRestartTimerRef.current === undefined) {
        scheduleContinuousRestart(250);
      }
    }, 1000);
    return () => window.clearInterval(poll);
    // Helpers read refs for current blockers.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [continuousDesired, speaking, thinking, localAiBusy, panel, pendingProposal, dueAlert]);

  useEffect(() => {
    const onVisibility = () => {
      if (document.hidden) {
        if (continuousDesiredRef.current) pauseContinuousRecognition();
      } else if (continuousDesiredRef.current && !continuousNeedsTapRef.current) {
        continuousVisibilityResumeRef.current = true;
        resumeContinuousListening();
      }
    };
    document.addEventListener('visibilitychange', onVisibility);
    return () => document.removeEventListener('visibilitychange', onVisibility);
    // Helpers read refs.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // Fase 11: windows and dock retract by themselves. A panel/sheet closes
  // after 14 s without interaction; the dock then leaves only a discreet
  // handle after 6 s. Writing/focus, confirmations, camera, voice and
  // running operations block auto-hide. Panels stay mounted once visited,
  // so drafts and internal state survive hiding.
  useEffect(() => {
    if (!thinking && !localAiBusy) return undefined;
    const timer = window.setTimeout(() => {
      activateMicroById(localAiBusyRef.current ? 'ai.thinking-symbol' : 'think.deep', true);
    }, 3500);
    const longTimer = window.setTimeout(() => {
      if (thinkingRef.current || localAiBusyRef.current) {
        activateMicroById('system.long-loading', true);
      }
    }, 9000);
    return () => {
      window.clearTimeout(timer);
      window.clearTimeout(longTimer);
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [thinking, localAiBusy]);

  useEffect(() => {
    if (speaking) {
      clearMicroForSpeech();
      return;
    }
    if (listening) {
      activateMicroById(continuousDesired ? 'listen.continuous' : 'listen.active', true);
    } else if (activeMicroRef.current === 'listen.active'
      || activeMicroRef.current === 'listen.continuous') {
      clearMicroInteraction(false);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [speaking, listening, continuousDesired]);

  useEffect(() => {
    const previous = pwaOnlineRef.current;
    const initialized = pwaOnlineInitializedRef.current;
    pwaOnlineRef.current = pwaOnline;
    pwaOnlineInitializedRef.current = true;
    if (!pwaOnline) activateMicroById('system.offline-pose', true);
    else if (initialized && !previous) activateMicroById('system.connection-returned', true);
    else if (pwaUpdateReady) activateMicroById('system.update', true);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [pwaOnline, pwaUpdateReady]);

  useEffect(() => {
    const hasTimer = organizerItems.some((item) => item.kind === 'timer'
      && !item.done && !item.notifiedAt && item.dueAt && item.dueAt > Date.now());
    if (hasTimer && !speaking && !listening && !thinking) {
      activateMicroById('assist.timer-running');
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [organizerItems]);

  useEffect(() => {
    if (speaking) {
      setDockVisible(false);
      return undefined;
    }
    if (panel || sheetUi) {
      // Restore the dock together with the panel/sheet after speech.
      lastActivityRef.current = Date.now();
      setDockVisible(true);
    }
    const timer = window.setInterval(() => {
      const idle = Date.now() - lastActivityRef.current;
      if ((panel || sheetUi) && idle >= 14_000 && !autoHideBlocked()) {
        if (panel === 'chat') stopVoiceAndListening();
        if (panel === 'benessere' || panel === 'studio') speechRef.current?.stop();
        setPanel(null);
        setSheetUi(null);
        lastActivityRef.current = Date.now();
      } else if (!panel && !sheetUi && idle >= 6_000 && !autoHideBlocked()) {
        setDockVisible(false);
      }
    }, 500);
    return () => window.clearInterval(timer);
    // autoHideBlocked reads current render state; interval is refreshed
    // whenever the relevant UI state changes.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [panel, sheetUi, speaking, listening, thinking, localAiBusy, localAiChecking, pendingProposal, dueAlert]);

  useEffect(() => {
    if (panel === 'dati') activateMicroById('system.storage-space', true);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [panel]);

  useEffect(() => {
    if (panel && panel !== 'movimenti' && panel !== 'personaggi' && panel !== 'altro') {
      const secondary = panel as SecondaryPanel;
      setVisitedPanels((current) => (current.includes(secondary) ? current : [...current, secondary]));
    }
    if (panel || sheetUi) {
      lastActivityRef.current = Date.now();
      if (!speakingRef.current) setDockVisible(true);
    }
  }, [panel, sheetUi]);

  const closeFromOutside = () => {
    lastActivityRef.current = Date.now();
    if (panel && panel !== 'fotocamera' && !autoHideBlocked()) {
      if (panel === 'chat') stopVoiceAndListening();
      if (panel === 'benessere' || panel === 'studio') speechRef.current?.stop();
      setPanel(null);
      setDockVisible(true);
    } else if (sheetUi && !autoHideBlocked()) {
      setSheetUi(null);
      setDockVisible(true);
    }
  };

  const handleOutsidePointer = (event: ReactPointerEvent<HTMLElement>) => {
    const target = event.target as HTMLElement;
    if (target.closest('.panel, .camera-peek, .bottom-bar, .dock-handle, .pwa-status, .due-alert, button, input, select, textarea, a, summary, label')) {
      markActivity();
      return;
    }
    closeFromOutside();
  };

  const applyStudioPreset = () => {
    try {
      if (localStorage.getItem(STUDIO_SNAPSHOT_KEY) === null) {
        localStorage.setItem(STUDIO_SNAPSHOT_KEY, JSON.stringify({
          choices: localStorage.getItem(CHOICES_KEY),
          background: localStorage.getItem(BACKGROUND_KEY),
          comic: localStorage.getItem(COMIC_KEY),
        }));
      }
      let current: Record<string, unknown> = {};
      try { current = JSON.parse(localStorage.getItem(CHOICES_KEY) || '{}') as Record<string, unknown>; } catch { current = {}; }
      localStorage.setItem(CHOICES_KEY, JSON.stringify({ ...current, ...STUDIO_PRESET }));
      localStorage.setItem(BACKGROUND_KEY, JSON.stringify({
        backgroundPreset: current.backgroundPreset ?? 'azzurro',
        backgroundMode: 'galleria', backgroundFit: 'cover',
        backgroundGallery: 'studio-moderno', sceneSize: 'piccola',
        roomLight: current.roomLight ?? 'giorno', roomVariant: current.roomVariant ?? 'azzurra',
      }));
      let comic: Record<string, unknown> = {};
      try { comic = JSON.parse(localStorage.getItem(COMIC_KEY) || '{}') as Record<string, unknown>; } catch { comic = {}; }
      localStorage.setItem(COMIC_KEY, JSON.stringify({
        ...comic, comicEnabled: false, comicUserEnabled: false, emotionSymbol: 'nessuno',
      }));
      setStudioSnapshot(true);
    } catch { /* storage unavailable: preset simply does not apply */ }
    stopVoiceAndListening();
    setPanel(null);
    setSheetUi(null);
    setView('personalizzazione');
    setAvatarReloadKey((key) => key + 1);
    markActivity();
  };

  const restoreStudioPreset = () => {
    try {
      const raw = localStorage.getItem(STUDIO_SNAPSHOT_KEY);
      if (raw !== null) {
        const snapshot = JSON.parse(raw) as { choices: string | null; background: string | null; comic?: string | null };
        if (snapshot.choices === null) localStorage.removeItem(CHOICES_KEY);
        else localStorage.setItem(CHOICES_KEY, snapshot.choices);
        if (snapshot.background === null) localStorage.removeItem(BACKGROUND_KEY);
        else localStorage.setItem(BACKGROUND_KEY, snapshot.background);
        if (snapshot.comic === null) localStorage.removeItem(COMIC_KEY);
        else if (typeof snapshot.comic === 'string') localStorage.setItem(COMIC_KEY, snapshot.comic);
        localStorage.removeItem(STUDIO_SNAPSHOT_KEY);
      }
      setStudioSnapshot(false);
    } catch { /* keep current choices if snapshot is unreadable */ }
    stopVoiceAndListening();
    setPanel(null);
    setSheetUi(null);
    setView('personalizzazione');
    setAvatarReloadKey((key) => key + 1);
    markActivity();
  };

  // Optional preview link: ?preset=studio-moderno applies the reversible
  // preset once per browser session (snapshot still protects prior choices).
  const studioPresetParamDone = useRef(false);
  useEffect(() => {
    if (studioPresetParamDone.current) return;
    studioPresetParamDone.current = true;
    try {
      const params = new URLSearchParams(window.location.search);
      if (params.get('preset') === 'studio-moderno'
        && sessionStorage.getItem('robottino-studio-param') !== 'done') {
        sessionStorage.setItem('robottino-studio-param', 'done');
        applyStudioPreset();
      }
      // Link anteprima: ?pannello=studio|movimenti|altro apre quel pannello.
      const pannello = params.get('pannello');
      if (pannello === 'studio' || pannello === 'movimenti' || pannello === 'altro') {
        setPanel(pannello);
        setDockVisible(true);
        lastActivityRef.current = Date.now();
      }
    } catch { /* ignore */ }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const runAction = (action: AssistantAction) => {
    if (action.type === 'motion') avatarRef.current?.sendMotion(action.value);
    else if (action.type === 'expression') avatarRef.current?.sendExpression(action.value);
    else avatarRef.current?.sendAssistantCommand(action);
  };


  // --- Fase 12A: esecuzione azioni dal registro (voce e testo) ---
  const readChoicesObject = (): Record<string, string | number | boolean> => {
    try {
      const parsed = JSON.parse(localStorage.getItem(CHOICES_KEY) || '{}') as unknown;
      return parsed && typeof parsed === 'object' && !Array.isArray(parsed)
        ? parsed as Record<string, string | number | boolean> : {};
    } catch { return {}; }
  };
  const writeChoicesPatch = (patch: PersonalizationPatch) => {
    const next = { ...readChoicesObject(), ...patch };
    try {
      localStorage.setItem(CHOICES_KEY, JSON.stringify(next));
      localStorage.setItem(BACKGROUND_KEY, JSON.stringify({
        backgroundPreset: next.backgroundPreset ?? 'azzurro',
        backgroundMode: next.backgroundMode ?? 'preset',
        backgroundFit: next.backgroundFit ?? 'cover',
        backgroundGallery: next.backgroundGallery ?? 'salotto-moderno',
        roomLight: next.roomLight ?? 'giorno',
        roomVariant: next.roomVariant ?? 'azzurra',
        sceneSize: next.sceneSize ?? 'automatica',
      }));
      localStorage.setItem(COMIC_KEY, JSON.stringify({
        comicEnabled: next.comicEnabled ?? false,
        comicUserEnabled: next.comicUserEnabled ?? false,
        comicSize: next.comicSize ?? 'media',
        comicPosition: next.comicPosition ?? 'alto',
        emotionSymbol: next.emotionSymbol ?? 'nessuno',
      }));
    } catch { /* bridge still applies visually; sheet autosave may persist */ }
    return next;
  };
  const snapshotVoiceUndo = (label: string) => {
    try {
      voiceUndoRef.current = {
        choices: localStorage.getItem(CHOICES_KEY),
        background: localStorage.getItem(BACKGROUND_KEY),
        comic: localStorage.getItem(COMIC_KEY),
        studio: localStorage.getItem(STUDIO_SNAPSHOT_KEY),
        panel, view, sheetUi,
        section: voiceContextRef.current.section,
        microSearch, microCategory: microCategoryFilter,
        microLot: microLotFilter, microView: microArchiveView,
        label,
      };
    } catch { voiceUndoRef.current = null; }
  };
  const restoreVoiceUndo = (): string => {
    const snapshot = voiceUndoRef.current;
    if (!snapshot) return 'Non ho una modifica recente da annullare.';
    voiceUndoRef.current = null;
    try {
      const restore = (key: string, value: string | null) => {
        if (value === null) localStorage.removeItem(key);
        else localStorage.setItem(key, value);
      };
      restore(CHOICES_KEY, snapshot.choices);
      restore(BACKGROUND_KEY, snapshot.background);
      restore(COMIC_KEY, snapshot.comic);
      restore(STUDIO_SNAPSHOT_KEY, snapshot.studio);
      setStudioSnapshot(snapshot.studio !== null);
    } catch { /* keep current if storage unavailable */ }
    setPanel(snapshot.panel);
    setView(snapshot.view);
    setSheetUi(snapshot.sheetUi);
    setMicroSearch(snapshot.microSearch);
    setMicroCategoryFilter(snapshot.microCategory);
    setMicroLotFilter(snapshot.microLot);
    setMicroArchiveView(snapshot.microView);
    resetMicroArchivePage();
    voiceContextRef.current.section = snapshot.section;
    voiceContextRef.current.lastColorPart = undefined;
    voiceContextRef.current.lastColorHex = undefined;
    setAvatarReloadKey((key) => key + 1);
    markActivity();
    return `Annullato: torno come prima (${snapshot.label}).`;
  };
  const applyPersonalizationPatch = (patch: PersonalizationPatch) => {
    writeChoicesPatch(patch);
    setView('personalizzazione');
    if (sheetUi !== 'personalizzazione') setSheetUi(null);
    avatarRef.current?.sendAssistantCommand({ type: 'personalization-patch', patch });
  };

  const executeVoiceActions = async (
    actions: VoiceAction[], fallbackReply: string,
  ): Promise<{ reply: string; toneKind: 'completed' | 'neutral' | 'confirmation' | 'error' }> => {
    const validation = validateVoiceSequence(actions);
    if (!validation.ok) return { reply: validation.error, toneKind: 'error' };
    if (validation.requiresTouch) {
      return { reply: 'Questa azione resta con il tuo tocco per sicurezza.', toneKind: 'error' };
    }
    const safeActions = validation.actions;
    if (safeActions.length === 1 && safeActions[0].id === 'context.undo') {
      const reply = restoreVoiceUndo();
      return { reply, toneKind: reply.startsWith('Annullato') ? 'completed' : 'error' };
    }
    if (safeActions.length === 1 && safeActions[0].id === 'context.again') {
      const repeatable = voiceContextRef.current.lastRepeatable;
      if (!repeatable?.length) return { reply: 'Non ho un’azione recente da ripetere in sicurezza.', toneKind: 'error' };
      return executeVoiceActions(repeatable, 'Ancora una volta.');
    }

    const configAction = safeActions.find((a) => a.id.startsWith('configuration.'));
    if (configAction) {
      const snapshot = await readPersonalization();
      const findConfig = (name: string) => snapshot.configurations.find(
        (c) => c.nome.toLocaleLowerCase('it-IT') === name.toLocaleLowerCase('it-IT'));
      if (configAction.id === 'configuration.save') {
        const existing = findConfig(configAction.name);
        const save = async () => {
          await writePersonalization(snapshot.current, [{
            nome: existing?.nome ?? configAction.name,
            data: new Date().toISOString(), dati: snapshot.current,
          }]);
          return 'salvata';
        };
        if (existing) {
          pendingConfirmRef.current = {
            label: `configurazione “${existing.nome}” sovrascritta`,
            run: save,
            doneReply: `Fatto: configurazione “${existing.nome}” aggiornata con il look attuale.`,
          };
          return {
            reply: `Esiste già “${existing.nome}”. Vuoi sovrascriverla con il look attuale? Dimmi “sì” oppure “annulla”.`,
            toneKind: 'confirmation',
          };
        }
        await save();
        return { reply: `Configurazione “${configAction.name}” salvata solo su questo dispositivo.`, toneKind: 'completed' };
      }
      if (configAction.id === 'configuration.recall') {
        const found = findConfig(configAction.name);
        if (!found) return { reply: `Non ho trovato la configurazione “${configAction.name}”.`, toneKind: 'error' };
        snapshotVoiceUndo(`prima di richiamare “${found.nome}”`);
        await writePersonalization(found.dati, []);
        setPanel(null); setSheetUi(null); setView('personalizzazione');
        setAvatarReloadKey((key) => key + 1);
        return { reply: `Configurazione “${found.nome}” richiamata. Puoi dire “annulla”.`, toneKind: 'completed' };
      }
      if (configAction.id === 'configuration.duplicate') {
        const found = findConfig(configAction.name);
        if (!found) return { reply: `Non ho trovato la configurazione “${configAction.name}”.`, toneKind: 'error' };
        const taken = new Set(snapshot.configurations.map((c) => c.nome.toLocaleLowerCase('it-IT')));
        let copyName = `${found.nome} copia`.slice(0, 40).trim();
        for (let n = 2; taken.has(copyName.toLocaleLowerCase('it-IT')); n++) {
          copyName = `${found.nome} copia ${n}`.slice(0, 40).trim();
        }
        await writePersonalization(snapshot.current, [{
          nome: copyName, data: new Date().toISOString(), dati: found.dati,
        }]);
        return { reply: `Duplicata come “${copyName}”.`, toneKind: 'completed' };
      }
      if (configAction.id === 'configuration.rename') {
        const found = findConfig(configAction.name);
        if (!found) return { reply: `Non ho trovato la configurazione “${configAction.name}”.`, toneKind: 'error' };
        const clash = snapshot.configurations.some((c) => c.nome !== found.nome
          && c.nome.toLocaleLowerCase('it-IT') === configAction.newName.toLocaleLowerCase('it-IT'));
        if (clash) return { reply: `Esiste già una configurazione chiamata “${configAction.newName}”.`, toneKind: 'error' };
        const next = snapshot.configurations.map((c) => c.nome === found.nome
          ? { ...c, nome: configAction.newName } : c);
        await writePersonalization(snapshot.current, next, true);
        return { reply: `Rinominata in “${configAction.newName}”.`, toneKind: 'completed' };
      }
      if (configAction.id === 'configuration.delete') {
        const found = findConfig(configAction.name);
        if (!found) return { reply: `Non ho trovato la configurazione “${configAction.name}”.`, toneKind: 'error' };
        pendingConfirmRef.current = {
          label: `configurazione “${found.nome}” eliminata`,
          run: async () => {
            const fresh = await readPersonalization();
            await writePersonalization(
              fresh.current,
              fresh.configurations.filter((c) => c.nome !== found.nome),
              true,
            );
            return 'eliminata';
          },
          doneReply: `Configurazione “${found.nome}” eliminata. Il look attuale non è cambiato.`,
        };
        return {
          reply: `Vuoi eliminare davvero la configurazione “${found.nome}”? Dimmi “sì” oppure “annulla”.`,
          toneKind: 'confirmation',
        };
      }
    }

    const needsUndo = safeActions.some((a) => a.id.startsWith('personalization.')
      || a.id.startsWith('navigation.') || a.id === 'context.adjust-color'
      || a.id === 'micro.archive');
    if (needsUndo) snapshotVoiceUndo(fallbackReply.replace(/^Fatto: /, '').replace(/\.$/, ''));

    const patch: PersonalizationPatch = {};
    const motions: Motion[] = [];
    const microIds: string[] = [];
    let studioPreset = false;
    let navigationReply: string | null = null;
    const colorKeys: Record<ColorPart, string> = {
      body: 'bodyColor', mask: 'maskColor', border: 'borderColor',
      eyes: 'eyeColor', skin: 'maskColor',
    };
    const accessoryKeys: AccessoryId[] = ['bow', 'cap', 'glasses', 'star', 'heart', 'headphones', 'scarf'];
    const current = readChoicesObject();

    for (const action of safeActions) {
      switch (action.id) {
        case 'navigation.open': {
          voiceNavHistoryRef.current = [...voiceNavHistoryRef.current.slice(-9), {
            panel, view, sheetUi, section: voiceContextRef.current.section,
          }];
          setDockVisible(true); markActivity();
          if (action.target === 'personalizza') {
            setPanel(null); setView('personalizzazione'); setSheetUi('personalizzazione');
            if (action.section) {
              voiceContextRef.current.section = action.section;
              avatarRef.current?.sendAssistantCommand({
                type: 'personalization-section', section: action.section,
              });
            }
          } else if (action.target === 'animazioni') {
            voiceContextRef.current.section = null;
            setPanel(null); setView('animazioni'); setSheetUi('animazioni');
          } else if (action.target === 'movimenti' || action.target === 'altro') {
            voiceContextRef.current.section = null;
            setSheetUi(null); setPanel(action.target);
          } else {
            voiceContextRef.current.section = null;
            setSheetUi(null); setPanel(action.target);
            setVisitedPanels((prev) => prev.includes(action.target as SecondaryPanel)
              ? prev : [...prev, action.target as SecondaryPanel]);
          }
          break;
        }
        case 'navigation.close':
          voiceNavHistoryRef.current = [...voiceNavHistoryRef.current.slice(-9), {
            panel, view, sheetUi, section: voiceContextRef.current.section,
          }];
          if (!action.target || panel === action.target) setPanel(null);
          if (!action.target || action.target === 'personalizza' || action.target === 'animazioni') {
            setSheetUi(null); voiceContextRef.current.section = null;
          }
          setDockVisible(true); markActivity();
          break;
        case 'navigation.home':
          voiceNavHistoryRef.current = [...voiceNavHistoryRef.current.slice(-9), {
            panel, view, sheetUi, section: voiceContextRef.current.section,
          }];
          setPanel(null); setSheetUi(null); voiceContextRef.current.section = null;
          setDockVisible(true); markActivity();
          break;
        case 'navigation.back': {
          const previous = voiceNavHistoryRef.current.pop();
          if (!previous) navigationReply = 'Non ho una vista precedente a cui tornare.';
          else {
            setPanel(previous.panel); setView(previous.view); setSheetUi(previous.sheetUi);
            voiceContextRef.current.section = previous.section;
            if (previous.sheetUi === 'personalizzazione' && previous.section) {
              avatarRef.current?.sendAssistantCommand({
                type: 'personalization-section', section: previous.section,
              });
            }
          }
          setDockVisible(true); markActivity();
          break;
        }
        case 'help.context':
          break;
        case 'personalization.color':
          patch[colorKeys[action.part]] = action.color;
          if (action.part === 'eyes') patch.irisColor = action.color;
          voiceContextRef.current.lastColorPart = action.part;
          voiceContextRef.current.lastColorHex = action.color;
          voiceContextRef.current.lastColorLabel = action.label;
          break;
        case 'personalization.accessory':
          patch[action.accessory] = action.enabled;
          if (action.color) {
            patch[`${action.accessory}Color`] = action.color;
            voiceContextRef.current.lastColorPart = action.accessory;
            voiceContextRef.current.lastColorHex = action.color;
            voiceContextRef.current.lastColorLabel = action.label;
          }
          break;
        case 'personalization.accessories-off':
          accessoryKeys.forEach((key) => { patch[key] = false; });
          break;
        case 'personalization.accessory-only':
          accessoryKeys.forEach((key) => { patch[key] = key === action.accessory; });
          if (action.color) {
            patch[`${action.accessory}Color`] = action.color;
            voiceContextRef.current.lastColorPart = action.accessory;
            voiceContextRef.current.lastColorHex = action.color;
            voiceContextRef.current.lastColorLabel = action.label;
          }
          break;
        case 'personalization.mask':
          patch.maskType = action.maskType;
          patch.maskFace = action.maskType === 'viso';
          break;
        case 'personalization.border-invisible':
          patch.borderInvisible = action.enabled;
          break;
        case 'personalization.eye-shape':
          patch.roundEyes = action.roundEyes;
          break;
        case 'personalization.iris':
          patch.irisColor = action.color; patch.eyeColor = action.color;
          voiceContextRef.current.lastColorPart = 'iris';
          voiceContextRef.current.lastColorHex = action.color;
          voiceContextRef.current.lastColorLabel = action.label;
          break;
        case 'personalization.hair':
          patch.hairColor = action.color;
          voiceContextRef.current.lastColorPart = 'hair';
          voiceContextRef.current.lastColorHex = action.color;
          voiceContextRef.current.lastColorLabel = action.label;
          break;
        case 'personalization.mouth':
          patch.mouthType = action.mouthType;
          break;
        case 'personalization.expression':
          patch.expression = action.expression;
          break;
        case 'personalization.proportion': {
          const ranges: Record<string, [number, number]> = {
            headScale: [0.85, 1.15], bodyScale: [0.85, 1.15], armLength: [0.8, 1.25],
            legLength: [0.8, 1.25], legWidth: [0.8, 1.2], footSize: [0.8, 1.25],
          };
          const base = typeof current[action.key] === 'number' ? Number(current[action.key]) : 1;
          const value = action.value ?? base + (action.delta ?? 0);
          patch[action.key] = Math.round(Math.max(ranges[action.key][0],
            Math.min(ranges[action.key][1], value)) * 100) / 100;
          break;
        }
        case 'personalization.background':
          if (action.background === 'studio-moderno') studioPreset = true;
          else {
            patch.backgroundMode = 'galleria';
            patch.backgroundGallery = action.background;
            patch.backgroundFit = 'cover';
            if (patch.sceneSize === undefined) patch.sceneSize = 'automatica';
          }
          break;
        case 'personalization.preset':
          patch.backgroundMode = 'preset'; patch.backgroundPreset = action.preset;
          patch.sceneSize = 'automatica';
          break;
        case 'personalization.original-background':
          patch.backgroundMode = 'preset'; patch.backgroundPreset = 'azzurro';
          patch.sceneSize = 'automatica';
          break;
        case 'personalization.room':
          patch.backgroundMode = 'stanza';
          if (action.light) patch.roomLight = action.light;
          if (action.variant) patch.roomVariant = action.variant;
          patch.sceneSize = 'automatica';
          break;
        case 'personalization.scene-size':
          patch.sceneSize = action.size;
          break;
        case 'personalization.comic':
          patch.comicEnabled = action.enabled;
          break;
        case 'personalization.emotion':
          patch.emotionSymbol = action.emotion;
          break;
        case 'personalization.look':
          if (action.look === 'studio-moderno') studioPreset = true;
          else Object.assign(patch, LOOKS[action.look].patch);
          break;
        case 'context.adjust-color': {
          const part = voiceContextRef.current.lastColorPart;
          const hex = voiceContextRef.current.lastColorHex;
          if (!part || !hex) return { reply: 'Prima dimmi quale colore cambiare.', toneKind: 'error' };
          const nextHex = adjustColor(hex, action.adjustment);
          if (part === 'iris') { patch.irisColor = nextHex; patch.eyeColor = nextHex; }
          else if (part === 'hair') patch.hairColor = nextHex;
          else if (accessoryKeys.includes(part as AccessoryId)) {
            patch[part] = true; patch[`${part}Color`] = nextHex;
          } else {
            patch[colorKeys[part as ColorPart]] = nextHex;
            if (part === 'eyes') patch.irisColor = nextHex;
          }
          voiceContextRef.current.lastColorHex = nextHex;
          break;
        }
        case 'local-ai.connect':
          void connectLocalAiRef.current();
          break;
        case 'micro.play':
          microIds.push(action.microId);
          break;
        case 'micro.archive':
          voiceNavHistoryRef.current = [...voiceNavHistoryRef.current.slice(-9), {
            panel, view, sheetUi, section: voiceContextRef.current.section,
          }];
          if (action.category !== undefined) setMicroCategoryFilter(action.category);
          if (action.lot !== undefined) setMicroLotFilter(action.lot);
          if (action.view !== undefined) setMicroArchiveView(action.view);
          resetMicroArchivePage();
          setSheetUi(null);
          setPanel('movimenti');
          setDockVisible(true);
          markActivity();
          break;
        case 'motion.play': {
          const map: Record<string, Motion> = {
            idle: 'idle', wave: 'wave', walk: 'walking', dance: 'dance',
            jump: 'jump', yes: 'yes', no: 'no', bow: 'bow', sit: 'sitting',
            clap: 'bravo', hug: 'hug',
          };
          motions.push(map[action.motion]);
          break;
        }
        default:
          break;
      }
    }

    const repeatable = safeActions.filter((a) => a.id === 'motion.play' || a.id === 'micro.play' || a.id === 'micro.archive'
      || a.id === 'context.adjust-color'
      || (a.id === 'personalization.proportion' && a.delta !== undefined));
    if (repeatable.length) voiceContextRef.current.lastRepeatable = repeatable;

    if (studioPreset) {
      applyStudioPreset();
      const delayedPatch = { ...patch };
      const delayedMotions = [...motions];
      window.setTimeout(() => {
        if (Object.keys(delayedPatch).length) applyPersonalizationPatch(delayedPatch);
        delayedMotions.forEach((motion) => avatarRef.current?.sendMotion(motion));
        microIds.forEach((id, index) => window.setTimeout(
          () => activateMicroById(id, true, true), index * 650));
      }, 950);
    } else {
      if (Object.keys(patch).length) applyPersonalizationPatch(patch);
      microIds.forEach((id, index) => {
        if (index === 0) activateMicroById(id, true, true);
        else window.setTimeout(() => activateMicroById(id, true, true), 650 * index);
      });
      motions.forEach((motion) => {
        if (microIds.length) window.setTimeout(() => avatarRef.current?.sendMotion(motion), 900);
        else avatarRef.current?.sendMotion(motion);
      });
    }
    if (navigationReply) return { reply: navigationReply, toneKind: 'error' };
    return {
      reply: fallbackReply,
      toneKind: safeActions.some((a) => a.id.startsWith('personalization.') || a.id === 'motion.play' || a.id === 'micro.play')
        ? 'completed' : 'neutral',
    };
  };

  const updateVoiceSettings = (next: VoiceSettings, announce = false) => {
    const saved = saveVoiceSettings(next);
    voiceSettingsRef.current = saved;
    setVoiceSettings(saved);
    if (!saved.enabled) {
      speechRef.current?.stop();
      setVoiceStatus(continuousDesiredRef.current
        ? 'Voce spenta. Ascolto continuo attivo, risposte scritte.'
        : 'Voce spenta. Le risposte restano scritte in chat e nel fumetto.');
      resumeContinuousListening();
      return;
    }
    if (!speechRef.current?.supported) {
      setVoiceStatus('Sintesi vocale non supportata da questo browser: le risposte restano scritte.');
      return;
    }
    setVoiceStatus(continuousDesiredRef.current
      ? 'Voce accesa. Ascolto continuo attivo.'
      : 'Voce accesa. Tocca “Parla” per una frase, oppure scrivi.');
    if (announce) {
      setView('personalizzazione');
      setSheetUi(null);
      finalExpressionRef.current = 'felice';
      const announceTone = toneFor('greeting', 'normal', saved);
      const announceText = applyToneToText(
        'Voce accesa! Ora posso leggerti le risposte.',
        announceTone,
        'greeting',
        { enabled: saved.adaptiveTone, seed: 'voce-accesa' },
      );
      avatarRef.current?.sendAssistantCommand({
        type: 'comic-text', robot: announceText, user: '',
      });
      avatarRef.current?.sendAssistantCommand({ type: 'emotion', value: 'comprensione' });
      avatarRef.current?.sendExpression('parla');
      activateMicroById('ai.voice-ready', true);
      speakReply(announceText, saved, announceTone);
    }
  };

  const toggleListening = () => {
    if (continuousDesiredRef.current) {
      stopContinuousListening('Ascolto continuo fermato.', true);
      return;
    }
    if (listeningRef.current) {
      recognitionOutcomeRef.current = 'cancelled';
      recognitionRef.current?.cancel();
      setVoiceStatus('Ascolto annullato.');
      avatarRef.current?.sendExpression('calmo');
      activateMicroById('ai.microphone-off', true);
      return;
    }
    if (speakingRef.current) {
      setVoiceStatus('Aspetta che Robottino finisca di parlare: così non ascolta la propria voce.');
      return;
    }
    recognitionOutcomeRef.current = 'none';
    recognitionModeRef.current = 'single';
    setDraft('');
    recognitionRef.current?.start();
  };

  const stopVoice = () => {
    clearMicroInteraction();
    if (speakingRef.current) speechRef.current?.stop();
    else if (continuousDesiredRef.current) stopContinuousListening('Ascolto continuo fermato.', true);
    else if (listeningRef.current) toggleListening();
  };

  const persistMessages = (next: ChatMessage[]) => {
    if (!memorySettingsRef.current.historyEnabled) return;
    storedMessagesRef.current = next.slice(-100);
    setHistoryCount(storedMessagesRef.current.length);
    memoryStoreRef.current?.saveMessages(storedMessagesRef.current)
      .then((clean) => {
        storedMessagesRef.current = clean;
        setHistoryCount(clean.length);
      })
      .catch(() => undefined);
  };

  const applyMemories = async (next: MemoryRecord[]) => {
    const clean = await memoryStoreRef.current!.saveMemories(next);
    memoriesRef.current = clean;
    setMemories(clean);
    return clean;
  };

  const confirmProposal = async (): Promise<string> => {
    const proposal = pendingProposalRef.current;
    if (!proposal) return 'Non c’è nessun ricordo in attesa.';
    pendingProposalRef.current = null;
    setPendingProposal(null);
    const valid = validateMemoryText(proposal.text);
    if (!valid.ok) return valid.error;
    let next = memoriesRef.current;
    if (proposal.kind === 'nome') next = next.filter((r) => r.kind !== 'nome');
    if (next.length >= MAX_MEMORIES) return `La memoria è piena (${MAX_MEMORIES} ricordi): cancellane uno da Memoria.`;
    const record = memoryStoreRef.current!.makeRecord(proposal.kind, valid.text);
    await applyMemories([...next, record]);
    activateMicroById('system.local-memory', true);
    return proposal.kind === 'nome'
      ? `Fatto: ti chiamerò ${valid.text}. È salvato solo su questo dispositivo.`
      : `Fatto, lo ricordo solo su questo dispositivo: ${valid.text}`;
  };

  const cancelProposal = () => {
    pendingProposalRef.current = null;
    setPendingProposal(null);
  };

  const toggleHistory = (enabled: boolean) => {
    memorySettingsRef.current = { historyEnabled: enabled };
    setMemorySettings(memorySettingsRef.current);
    memoryStoreRef.current?.saveSettings(memorySettingsRef.current).catch(() => undefined);
    if (enabled) {
      setMessages((prev) => {
        const merged = [...storedMessagesRef.current, ...prev]
          .filter((m, i, all) => all.findIndex((x) => x.id === m.id && x.text === m.text) === i)
          .slice(-100);
        persistMessages(merged);
        return merged;
      });
    }
  };

  const addOrganizerItem = (
    item: Omit<OrganizerItem, 'id' | 'createdAt' | 'updatedAt'>,
  ): string | null => {
    if (organizerItemsRef.current.length >= MAX_ORGANIZER_ITEMS) {
      return `L’organizzatore è pieno (${MAX_ORGANIZER_ITEMS} elementi): cancellane uno.`;
    }
    const record = makeOrganizerItem(item.kind, item.text, item);
    void applyOrganizerItems([...organizerItemsRef.current, record]);
    return null;
  };

  const updateOrganizerItem = (item: OrganizerItem): string | null => {
    void applyOrganizerItems(organizerItemsRef.current.map((current) =>
      current.id === item.id ? item : current));
    return null;
  };

  const requestNotifications = async (): Promise<string> => {
    if (!('Notification' in window)) {
      setNotificationPermission('unsupported');
      return 'Questo browser non supporta le notifiche: userò avvisi dentro l’app.';
    }
    let permission = Notification.permission;
    if (permission === 'default') permission = await Notification.requestPermission();
    setNotificationPermission(permission);
    if (permission !== 'granted') {
      activateMicroById('system.access-denied', true);
      organizerSettingsRef.current = { notificationsEnabled: false };
      setOrganizerSettings(organizerSettingsRef.current);
      void organizerStoreRef.current?.saveSettings(organizerSettingsRef.current);
      return 'Permesso non concesso: userò avvisi dentro l’app, senza notifiche di sistema.';
    }
    organizerSettingsRef.current = { notificationsEnabled: true };
    setOrganizerSettings(organizerSettingsRef.current);
    await organizerStoreRef.current?.saveSettings(organizerSettingsRef.current);
    return 'Notifiche attive. Se app/browser sono chiusi o il sistema le blocca, al ritorno troverai comunque l’avviso in app.';
  };

  const disableNotifications = () => {
    organizerSettingsRef.current = { notificationsEnabled: false };
    setOrganizerSettings(organizerSettingsRef.current);
    void organizerStoreRef.current?.saveSettings(organizerSettingsRef.current);
  };

  const dismissDueAlert = () => {
    dueAlertRef.current = null;
    setDueAlert(null);
    window.setTimeout(checkDueItems, 300);
  };

  const applyWellbeing = (next: WellbeingState) => {
    wellbeingRef.current = next;
    setWellbeing(next);
    void wellbeingStoreRef.current?.save(next).then((clean) => {
      wellbeingRef.current = clean;
      setWellbeing(clean);
    }).catch(() => undefined);
  };

  const wellbeingCue = (cue: WellbeingAvatarCue, comic?: string) => {
    setView('personalizzazione');
    setSheetUi(null);
    if (cue === 'breathing' || cue === 'eye-pause' || cue === 'movement-break') {
      activateMicroById(
        cue === 'breathing' ? 'routine.guided-breathing'
          : cue === 'eye-pause' ? 'routine.eye-break'
          : 'routine.movement-break',
        true,
      );
    } else if (activeMicroRef.current?.startsWith('routine.')) {
      clearMicroInteraction(false);
    }
    if (cue === 'calm') {
      avatarRef.current?.sendExpression('calmo');
      avatarRef.current?.sendAssistantCommand({ type: 'emotion', value: 'pensiero' });
    } else if (cue === 'happy') {
      avatarRef.current?.sendExpression('felice');
      avatarRef.current?.sendAssistantCommand({ type: 'emotion', value: 'felicita' });
    } else if (cue === 'win') {
      avatarRef.current?.sendMotion('bravo');
      avatarRef.current?.sendExpression('felice');
      avatarRef.current?.sendAssistantCommand({ type: 'emotion', value: 'felicita' });
    } else if (cue === 'love') {
      avatarRef.current?.sendMotion('hug');
      avatarRef.current?.sendExpression('calmo');
      avatarRef.current?.sendAssistantCommand({ type: 'emotion', value: 'affetto' });
    } else if (cue === 'stretch') {
      avatarRef.current?.sendMotion('bow');
      avatarRef.current?.sendExpression('calmo');
      avatarRef.current?.sendAssistantCommand({ type: 'emotion', value: 'comprensione' });
    } else {
      avatarRef.current?.sendExpression('ascolta');
      avatarRef.current?.sendAssistantCommand({ type: 'emotion', value: 'curiosita' });
    }
    if (comic) {
      avatarRef.current?.sendAssistantCommand({ type: 'comic-text', robot: comic, user: '' });
    }
  };

  const habitToggle = (habit: 'water' | 'movement', enabled: boolean, everyMin: number) => {
    const wb = wellbeingRef.current;
    const minutes = Math.min(480, Math.max(5, Math.round(everyMin) || 60));
    applyWellbeing({
      ...wb,
      settings: {
        ...wb.settings,
        ...(habit === 'water'
          ? { waterOptIn: enabled, waterEveryMin: minutes }
          : { movementOptIn: enabled, movementEveryMin: minutes }),
      },
    });
    const text = habit === 'water' ? WATER_REMINDER_TEXT : MOVEMENT_REMINDER_TEXT;
    const withoutPending = organizerItemsRef.current.filter(
      (item) => !(item.kind === 'promemoria' && item.text === text && !item.done && !item.notifiedAt));
    if (enabled) {
      void applyOrganizerItems([...withoutPending, makeOrganizerItem('promemoria', text, {
        dueAt: Date.now() + minutes * 60_000, done: false,
      })]);
    } else {
      void applyOrganizerItems(withoutPending);
    }
  };

  const setActiveGame = (next: ActiveGame, message: string) => {
    gameRef.current = next;
    setGame(next);
    setGameMessage(message);
  };

  const startGame = (kind: 'number' | 'quiz' | 'word'): string => {
    const wb = wellbeingRef.current;
    if (kind === 'number') {
      const secret = 1 + Math.floor(Math.random() * 100);
      applyWellbeing({ ...wb, scores: { ...wb.scores, numberGames: wb.scores.numberGames + 1 } });
      const msg = 'Ho pensato un numero da 1 a 100. Dimmi un numero e ti dico se è più alto o più basso. “Basta gioco” per uscire.';
      setActiveGame({ kind: 'number', secret, attempts: 0 }, msg);
      lastTopicRef.current = 'giochi';
      return msg;
    }
    if (kind === 'quiz') {
      const index = Math.floor(Math.random() * QUIZ.length);
      const q = QUIZ[index];
      const msg = `Quiz! ${q.q} A. ${q.options[0]} · B. ${q.options[1]} · C. ${q.options[2]}. Rispondi con la lettera o la risposta.`;
      setActiveGame({ kind: 'quiz', index, asked: 0, correct: 0 }, msg);
      lastTopicRef.current = 'giochi';
      return msg;
    }
    const picked = MYSTERY_WORDS[Math.floor(Math.random() * MYSTERY_WORDS.length)];
    applyWellbeing({ ...wb, scores: { ...wb.scores, wordGames: wb.scores.wordGames + 1 } });
    const msg = `Parola misteriosa: ${maskWord(picked.word, [])}. Indizio: ${picked.hint} Dimmi una lettera o prova la parola intera.`;
    setActiveGame({ kind: 'word', word: picked.word, hint: picked.hint, guessed: [], wrong: 0 }, msg);
    lastTopicRef.current = 'giochi';
    return msg;
  };

  const answerGame = (raw: string): { reply: string; won: boolean } | null => {
    const current = gameRef.current;
    if (!current) return null;
    const wb = wellbeingRef.current;
    const text = raw.trim().toLowerCase();
    if (current.kind === 'number') {
      const guess = Number(text.replace(/[^0-9]/g, ''));
      if (!guess || guess < 1 || guess > 100) {
        return { reply: 'Dimmi un numero da 1 a 100, oppure “basta gioco”.', won: false };
      }
      const attempts = current.attempts + 1;
      if (guess === current.secret) {
        const best = wb.scores.numberBestAttempts;
        applyWellbeing({
          ...wb,
          scores: {
            ...wb.scores,
            numberWins: wb.scores.numberWins + 1,
            numberBestAttempts: best ? Math.min(best, attempts) : attempts,
          },
        });
        const msg = `Esatto! Era ${current.secret}: indovinato in ${attempts} tentativ${attempts === 1 ? 'o' : 'i'}. Bravo! Vuoi rigiocare? Dimmi “indovina numero”, “quiz” o “parola misteriosa”.`;
        setActiveGame(null, msg);
        return { reply: msg, won: true };
      }
      const msg = guess < current.secret
        ? `Più alto di ${guess}. Tentativo ${attempts}: riprova!`
        : `Più basso di ${guess}. Tentativo ${attempts}: riprova!`;
      setActiveGame({ ...current, attempts }, msg);
      return { reply: msg, won: false };
    }
    if (current.kind === 'quiz') {
      const q = QUIZ[current.index % QUIZ.length];
      const letter = text.match(/^[abc]$/)?.[0];
      const chosen = letter
        ? 'abc'.indexOf(letter)
        : q.options.findIndex((option) => text.includes(option.toLowerCase()));
      if (chosen < 0) {
        return { reply: `Rispondi con A, B o C. ${q.q}`, won: false };
      }
      const correct = chosen === q.answer;
      const asked = current.asked + 1;
      const correctCount = current.correct + (correct ? 1 : 0);
      applyWellbeing({
        ...wb,
        scores: {
          ...wb.scores,
          quizTotal: wb.scores.quizTotal + 1,
          quizCorrect: wb.scores.quizCorrect + (correct ? 1 : 0),
        },
      });
      const feedback = correct
        ? `Giusto! ${q.why}`
        : `Non proprio: la risposta era ${q.options[q.answer]}. ${q.why}`;
      if (asked >= 5) {
        const msg = `${feedback} Quiz finito: ${correctCount}/5 risposte giuste. Bravo! Dimmi “quiz” per rigiocare.`;
        setActiveGame(null, msg);
        return { reply: msg, won: correctCount >= 3 };
      }
      const nextIndex = (current.index + 1 + Math.floor(Math.random() * 3)) % QUIZ.length;
      const nextQ = QUIZ[nextIndex];
      const msg = `${feedback} Domanda ${asked + 1}/5: ${nextQ.q} A. ${nextQ.options[0]} · B. ${nextQ.options[1]} · C. ${nextQ.options[2]}.`;
      setActiveGame({ kind: 'quiz', index: nextIndex, asked, correct: correctCount }, msg);
      return { reply: msg, won: false };
    }
    // word
    const normalizedGuess = text.normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/[^a-z]/g, '');
    if (!normalizedGuess) return { reply: 'Dimmi una lettera o la parola intera.', won: false };
    if (normalizedGuess.length > 1) {
      if (normalizedGuess === current.word) {
        applyWellbeing({ ...wb, scores: { ...wb.scores, wordWins: wb.scores.wordWins + 1 } });
        const msg = `Esatto, la parola era “${current.word}”! Bravo! Dimmi “parola misteriosa” per rigiocare.`;
        setActiveGame(null, msg);
        return { reply: msg, won: true };
      }
      const wrong = current.wrong + 1;
      const msg = `Non è “${normalizedGuess}”. ${maskWord(current.word, current.guessed)} — indizio: ${current.hint}`;
      setActiveGame({ ...current, wrong }, msg);
      return { reply: msg, won: false };
    }
    if (current.guessed.includes(normalizedGuess)) {
      return { reply: `La lettera ${normalizedGuess.toUpperCase()} l’hai già provata: ${maskWord(current.word, current.guessed)}`, won: false };
    }
    const guessed = [...current.guessed, normalizedGuess];
    const complete = current.word.split('').every((ch) => guessed.includes(ch));
    if (complete) {
      applyWellbeing({ ...wb, scores: { ...wb.scores, wordWins: wb.scores.wordWins + 1 } });
      const msg = `Completata: “${current.word}”! Bravo! Dimmi “parola misteriosa” per rigiocare.`;
      setActiveGame(null, msg);
      return { reply: msg, won: true };
    }
    const present = current.word.includes(normalizedGuess);
    const msg = present
      ? `Sì, la ${normalizedGuess.toUpperCase()} c’è! ${maskWord(current.word, guessed)}`
      : `La ${normalizedGuess.toUpperCase()} non c’è. ${maskWord(current.word, guessed)} — indizio: ${current.hint}`;
    setActiveGame({ ...current, guessed, wrong: current.wrong + (present ? 0 : 1) }, msg);
    return { reply: msg, won: false };
  };


  const currentBackupSnapshot = async (): Promise<BackupCurrent> => ({
    memories: memoriesRef.current,
    memorySettings: memorySettingsRef.current,
    organizerItems: organizerItemsRef.current,
    organizerSettings: organizerSettingsRef.current,
    wellbeing: wellbeingRef.current,
    voice: voiceSettingsRef.current,
    personalization: await readPersonalization(),
  });
  const exportUnifiedBackup = async (): Promise<string> => {
    const backup = buildUnifiedBackup(await currentBackupSnapshot());
    const blob = new Blob([JSON.stringify(backup, null, 2)], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = `robottino-backup-unico-${new Date().toISOString().slice(0, 10)}.json`;
    link.click();
    window.setTimeout(() => URL.revokeObjectURL(url), 1000);
    activateMicroById('system.backup-ready', true);
    return 'Backup unico esportato. Esclude foto fotocamera, immagine personale, testi fumetto, cronologia, audio e permessi.';
  };
  const previewUnifiedBackup = async (file: File) => {
    if (file.size > 2 * 1024 * 1024) {
      activateMicroById('system.retry', true);
      return { ok: false as const, error: 'File troppo grande: massimo 2 MB. Import annullato.' };
    }
    const preview = parseUnifiedBackup(await file.text(), await currentBackupSnapshot());
    if (!preview.ok) activateMicroById('system.retry', true);
    return preview;
  };
  const applyUnifiedBackup = async (preview: BackupPreview): Promise<string> => {
    const before = await currentBackupSnapshot();
    try {
      if (preview.memoryAdded.length) {
        await applyMemories([...memoriesRef.current, ...preview.memoryAdded]);
      }
      memorySettingsRef.current = {
        historyEnabled: preview.backup.memoria.impostazioni.historyEnabled,
      };
      setMemorySettings(memorySettingsRef.current);
      await memoryStoreRef.current!.saveSettings(memorySettingsRef.current);
      if (preview.organizerAdded.length) {
        await applyOrganizerItems([...organizerItemsRef.current, ...preview.organizerAdded]);
      }
      organizerSettingsRef.current = {
        notificationsEnabled: preview.backup.organizzatore.impostazioni.notificationsEnabled,
      };
      setOrganizerSettings(organizerSettingsRef.current);
      await organizerStoreRef.current!.saveSettings(organizerSettingsRef.current);
      const cleanWellbeing = await wellbeingStoreRef.current!.save(preview.mergedWellbeing);
      wellbeingRef.current = cleanWellbeing;
      setWellbeing(cleanWellbeing);
      const savedVoice = saveVoiceSettings(preview.backup.voce);
      voiceSettingsRef.current = savedVoice;
      setVoiceSettings(savedVoice);
      if (!savedVoice.enabled) speechRef.current?.stop();
      await writePersonalization(
        preview.backup.personalizzazione.scelteAttuali,
        preview.configurationsToAdd,
      );
      setAvatarReloadKey((value) => value + 1);
      setDataRefreshKey((value) => value + 1);
      activateMicroById('system.local-sync', true);
      return `Importazione completata: ${preview.counts.memoriesAdded} ricordi, `
        + `${preview.counts.organizerAdded} elementi Organizza, `
        + `${preview.counts.routineAdded} voci routine, `
        + `${preview.counts.moodAdded} registrazioni umore e `
        + `${preview.counts.configurationsAdded} configurazioni aggiunti. `
        + 'Duplicati saltati o rinominati; foto e immagine personale non erano nel file.';
    } catch {
      // Best-effort rollback across separate local stores.
      try {
        await applyMemories(before.memories);
        memorySettingsRef.current = before.memorySettings;
        setMemorySettings(before.memorySettings);
        await memoryStoreRef.current!.saveSettings(before.memorySettings);
        await applyOrganizerItems(before.organizerItems);
        organizerSettingsRef.current = before.organizerSettings;
        setOrganizerSettings(before.organizerSettings);
        await organizerStoreRef.current!.saveSettings(before.organizerSettings);
        const restored = await wellbeingStoreRef.current!.save(before.wellbeing);
        wellbeingRef.current = restored;
        setWellbeing(restored);
        voiceSettingsRef.current = saveVoiceSettings(before.voice);
        setVoiceSettings(voiceSettingsRef.current);
        await writePersonalization(
          before.personalization.current,
          before.personalization.configurations,
          true,
        );
        setAvatarReloadKey((value) => value + 1);
        setDataRefreshKey((value) => value + 1);
      } catch { /* status below stays honest */ }
      activateMicroById('system.retry', true);
      return 'Importazione non riuscita durante la scrittura: ho provato a ripristinare lo stato precedente. Controlla Dati prima di riprovare.';
    }
  };
  const deleteDataCategory = async (category: DataCategory): Promise<string> => {
    if (category === 'memoria') {
      await applyMemories([]);
      cancelProposal();
      return 'Ricordi cancellati. Cronologia, Organizza, Benessere e personalizzazione intatti.';
    }
    if (category === 'cronologia') {
      storedMessagesRef.current = [];
      setHistoryCount(0);
      setMessages([]);
      await memoryStoreRef.current!.clearHistory();
      return 'Cronologia cancellata. I ricordi restano.';
    }
    if (category === 'organizzatore') {
      await applyOrganizerItems([]);
      dueAlertRef.current = null;
      setDueAlert(null);
      return 'Organizza cancellato. Memoria, Benessere e personalizzazione intatti.';
    }
    if (category === 'benessere') {
      const fresh = defaultState(wellbeingRef.current.backend);
      const clean = await wellbeingStoreRef.current!.save(fresh);
      wellbeingRef.current = clean;
      setWellbeing(clean);
      setActiveGame(null, '');
      await applyOrganizerItems(organizerItemsRef.current.filter(
        (item) => !(item.kind === 'promemoria' && !item.done && !item.notifiedAt
          && (item.text === WATER_REMINDER_TEXT || item.text === MOVEMENT_REMINDER_TEXT))));
      return 'Benessere cancellato e promemoria acqua/movimento rimossi. Memoria e personalizzazione intatte.';
    }
    if (category === 'personalizzazione') {
      await clearPersonalization();
      setAvatarReloadKey((value) => value + 1);
      setDataRefreshKey((value) => value + 1);
      return 'Personalizzazione e configurazioni cancellate. Immagine personale, memoria e Organizza intatti.';
    }
    if (category === 'immagine-personale') {
      await clearPersonalImage();
      setAvatarReloadKey((value) => value + 1);
      setDataRefreshKey((value) => value + 1);
      return 'Immagine personale cancellata. Le altre scelte restano.';
    }
    if (category === 'voce') {
      speechRef.current?.stop();
      stopContinuousListening('Ascolto continuo fermato.', false);
      const reset = saveVoiceSettings({
        enabled: false, rate: 1, pitch: 1, voiceURI: '', continuousListening: false,
        adaptiveTone: true,
      });
      voiceSettingsRef.current = reset;
      setVoiceSettings(reset);
      setVoiceStatus('Voce spenta. Accendila se vuoi ascoltare le risposte.');
      return 'Impostazioni voce azzerate.';
    }
    if (cameraPhotoPresentRef.current) setCameraDeleteNonce((value) => value + 1);
    return cameraPhotoPresentRef.current
      ? 'Foto in sessione cancellata. Non era salvata né caricata.'
      : 'Non c’è nessuna foto in sessione da cancellare.';
  };

  const cameraCue = (cue: CameraAvatarCue, comic?: string) => {
    setView('personalizzazione');
    setSheetUi(null);
    if (cue === 'ready') {
      activateMicroById('system.camera-ready', true);
    } else if (cue === 'denied') {
      activateMicroById('system.access-denied', true);
    } else if (cue === 'look') {
      avatarRef.current?.sendExpression('ascolta');
      avatarRef.current?.sendAssistantCommand({ type: 'emotion', value: 'curiosita' });
    } else if (cue === 'happy') {
      avatarRef.current?.sendMotion('bravo');
      avatarRef.current?.sendExpression('felice');
      avatarRef.current?.sendAssistantCommand({ type: 'emotion', value: 'felicita' });
    } else if (cue === 'surprise') {
      avatarRef.current?.sendExpression('sorpreso');
      avatarRef.current?.sendAssistantCommand({ type: 'emotion', value: 'sorpresa' });
    } else {
      avatarRef.current?.sendExpression('calmo');
      avatarRef.current?.sendAssistantCommand({ type: 'emotion', value: 'comprensione' });
    }
    if (comic) {
      avatarRef.current?.sendAssistantCommand({ type: 'comic-text', robot: comic, user: '' });
    }
  };


  const updateLocalAiSettings = (next: LocalAiSettings): string | null => {
    const baseUrl = normalizeLocalAiBaseUrl(next.baseUrl);
    if (!baseUrl) {
      return 'Indirizzo non valido: usa solo http://127.0.0.1:8080 oppure http://localhost:8080.';
    }
    const saved = saveLocalAiSettings({ enabled: next.enabled, baseUrl });
    const wasEnabled = localAiSettingsRef.current.enabled;
    const addressChanged = localAiSettingsRef.current.baseUrl !== saved.baseUrl;
    localAiSettingsRef.current = saved;
    setLocalAiSettings(saved);
    if (!saved.enabled) {
      localAiAbortRef.current?.abort();
      localAiCheckAbortRef.current?.abort();
      setLocalAiConnection('unchecked');
      setLocalAiLastSuccessAt(null);
      setLocalAiStatus('IA locale spenta. I comandi e le risposte locali restano attivi.');
    } else if (!wasEnabled || addressChanged) {
      setLocalAiConnection('unchecked');
      setLocalAiLastSuccessAt(null);
      setLocalAiStatus('IA locale accesa, da verificare. Tocca “Connetti IA locale” per controllare llama-server.');
    } else {
      setLocalAiStatus(`Indirizzo IA locale salvato: ${saved.baseUrl}`);
    }
    return null;
  };

  const checkLocalAi = async (options: { background?: boolean } = {}) => {
    if (localAiCheckingRef.current || localAiBusyRef.current) return;
    if (options.background && !localAiSettingsRef.current.enabled) return;
    // Un solo tocco: accende Usa IA locale e prova solo /health sul
    // loopback salvato/default. Nessuna rete esterna, nessun dato inviato.
    // Il polling di fondo non accende nulla e non mostra micro/stati nuovi,
    // aggiorna solo il badge in modo onesto.
    const enabledSettings = options.background
      ? localAiSettingsRef.current
      : saveLocalAiSettings({ ...localAiSettingsRef.current, enabled: true });
    localAiSettingsRef.current = enabledSettings;
    setLocalAiSettings(enabledSettings);
    const controller = new AbortController();
    localAiCheckAbortRef.current = controller;
    localAiCheckingRef.current = true;
    setLocalAiChecking(true);
    if (!options.background) {
      setLocalAiStatus('Connessione IA locale in corso… provo /health su questo telefono. Chrome potrebbe chiedere il permesso.');
      activateMicroById('ai.waiting-data', true);
    }
    try {
      const wasUnreachable = localAiConnectionRef.current === 'unreachable';
      const result = await checkLocalAiConnection(enabledSettings, {
        signal: controller.signal,
        timeoutMs: options.background ? 3_000 : 6_000,
      });
      const now = Date.now();
      setLocalAiConnection('connected');
      setLocalAiLastSuccessAt(now);
      setLocalAiNow(now);
      setLocalAiStatus(`🟢 IA locale connessa: pronta su ${enabledSettings.baseUrl} (${result.healthStatus}).`);
      if (!options.background) activateMicroById(wasUnreachable ? 'system.recovery-complete' : 'ai.connected', true);
    } catch (error) {
      const cancelled = error instanceof LocalAiError && error.code === 'cancelled';
      if (cancelled) {
        if (!options.background) {
          setLocalAiStatus('Controllo connessione fermato. IA locale resta da verificare.');
        }
      } else {
        setLocalAiConnection('unreachable');
        setLocalAiLastSuccessAt(null);
        setLocalAiNow(Date.now());
        setLocalAiStatus(`🔴 IA locale spenta/non raggiungibile: ${error instanceof LocalAiError ? error.message : 'controlla Termux e riprova.'} Dal browser non posso avviare Termux: tocca il widget Home “Robottino IA” oppure apri Termux, scrivi robottino e poi riprova.`);
        if (!options.background) {
          activateMicroById(
            error instanceof LocalAiError && [401, 403].includes(error.status ?? 0)
              ? 'system.access-denied' : 'ai.offline',
            true,
          );
        }
      }
    } finally {
      if (localAiCheckAbortRef.current === controller) localAiCheckAbortRef.current = null;
      localAiCheckingRef.current = false;
      setLocalAiChecking(false);
    }
  };
  connectLocalAiRef.current = checkLocalAi;

  const stopLocalAiCheck = () => {
    localAiCheckAbortRef.current?.abort();
  };

  const stopLocalAi = () => {
    localAiAbortRef.current?.abort();
    setLocalAiStatus('Fermo la risposta del modello locale…');
  };

  const sendChat = (rawText: string, fromVoice = false) => {
    const text = rawText.trim();
    if (!text || thinking) return;
    // A new command interrupts speech. Continuous listening is paused
    // (not switched off) while Robottino thinks/speaks, avoiding echo;
    // one-phrase listening is cancelled by typed/quick commands.
    speechRef.current?.stop(false);
    speakingRef.current = false;
    setSpeaking(false);
    if (continuousDesiredRef.current) {
      continuousProcessingRef.current = true;
      pauseContinuousRecognition();
    } else if (fromVoice) recognitionRef.current?.stop();
    else if (listeningRef.current) {
      recognitionOutcomeRef.current = 'cancelled';
      recognitionRef.current?.cancel();
    }

    const normalized = normalize(text);
    if (appModeRef.current === 'insieme' && isSensitiveInTogetherMode(text)) {
      const replyTime = new Intl.DateTimeFormat('it-IT', { hour: '2-digit', minute: '2-digit' }).format(new Date());
      setMessages((prev) => [...prev.slice(-99),
        { id: ++messageId.current, role: 'user' as const, text, time: replyTime },
        { id: ++messageId.current, role: 'robot' as const, text: TOGETHER_DEFERRAL_REPLY, time: replyTime }]);
      avatarRef.current?.sendExpression('calmo');
      if (voiceSettingsRef.current.enabled) {
        speakReply(TOGETHER_DEFERRAL_REPLY, voiceSettingsRef.current, toneFor('conversation'));
      }
      return;
    }
    let suppressSpeech = false;
    let voiceHandled = false;
    let voicePromise: Promise<{ reply: string; toneKind: 'completed' | 'neutral' | 'confirmation' | 'error' }> | null = null;
    let voiceToneOverride: { kind: ToneResponseKind; outcome?: ToneOutcome; transformText?: boolean } | null = null;
    let skipPersist = Boolean(sensitiveReason(text));
    // --- Fase 4.3 memory commands (text and voice share this path) ---
    let memoryResult: ReturnType<typeof interpret> | null = null;
    const memReply = (reply: string, expression: Expression = 'felice') => ({
      reply, actions: [{ type: 'emotion', value: 'comprensione' } as AssistantAction],
      expression, needsPersonalisation: true,
    });
    const trimmedNorm = normalized.trim();
    if (pendingProposalRef.current && ['si', 'si salva', 'salva', 'confermo', 'ok salva'].includes(trimmedNorm)) {
      const proposal = pendingProposalRef.current;
      void confirmProposal();
      memoryResult = memReply(proposal.kind === 'nome'
        ? `Fatto: ti chiamerò ${proposal.text}. È salvato solo su questo dispositivo.`
        : `Fatto, lo ricordo solo su questo dispositivo: ${proposal.text}`);
    } else if (pendingProposalRef.current && ['no', 'annulla', 'non salvare'].includes(trimmedNorm)) {
      cancelProposal();
      memoryResult = memReply('Va bene, non salvo niente.', 'calmo');
    } else if (pendingConfirmRef.current && ['si', 'confermo', 'si cancella', 'cancella'].includes(trimmedNorm)) {
      const pending = pendingConfirmRef.current;
      pendingConfirmRef.current = null;
      skipPersist = true;
      void pending.run();
      memoryResult = memReply(pending.doneReply ?? `Fatto: ${pending.label}. Personalizzazione e sfondi sono intatti.`, 'calmo');
    } else if (pendingConfirmRef.current && ['no', 'annulla', 'non cancellare'].includes(trimmedNorm)) {
      pendingConfirmRef.current = null;
      memoryResult = memReply('Va bene, non cancello niente.', 'calmo');
    } else {


      // I comandi espliciti delle Stanze ("stanza, ...", "robottino, ...")
      // e le frasi contestuali che nominano oggetto/ambiente ("dormi nel
      // letto", "mangia in cucina", "fai il bagno") hanno la precedenza sul
      // registro vocale, che altrimenti legge "stanza" come cambio stanza
      // della personalizzazione o "bagno" come azione generica.
      const contestoStanza = /^(?:dormi|mangia|bevi|gioca|leggi|lavati|fai|fa|vai|entra|andiamo|portami|ripara|dipingi|naviga|esplora)\b/.test(trimmedNorm)
        && !/stanza di notte|stanza del giorno|stanza luminosa|stanza scura/.test(trimmedNorm)
        && /(?:\b(?:nel|nella|sul|sulla|in|al|alla|con|il|la|lo|gli|le|un|una)\b)/.test(trimmedNorm);
      const stanzaPrefissata = !memoryResult
        && (/^(?:stanza|robottino)\b/.test(trimmedNorm) || contestoStanza)
        ? parseStanzaCommand(text, true)
        : null;

      // --- Fase 12A controllo vocale: registro azioni prima del fallback/IA,
      // dopo conferme pendenti e senza toccare timer/memoria esistenti.
      if (!memoryResult && !stanzaPrefissata && !sensitiveReason(text)) {
        const currentTopic: HelpTopic = voiceContextRef.current.section
          ?? (sheetUi === 'personalizzazione' ? 'personalizza'
            : panel === 'personaggi' ? 'generale'
              : panel ?? (sheetUi === 'animazioni' ? 'animazioni' : 'generale'));
        const parsedVoice = parseVoiceControl(text, {
          currentTopic,
          lastColorPart: voiceContextRef.current.lastColorPart,
          lastColorLabel: voiceContextRef.current.lastColorLabel,
          hasUndo: Boolean(voiceUndoRef.current),
          hasRepeatable: Boolean(voiceContextRef.current.lastRepeatable?.length),
        });
        if (parsedVoice.status !== 'none') {
          voiceHandled = true;
          lastTopicRef.current = 'controllo-vocale';
          if (parsedVoice.status === 'actions') {
            voicePromise = executeVoiceActions(parsedVoice.actions, parsedVoice.reply);
            memoryResult = {
              reply: parsedVoice.reply,
              actions: [{ type: 'emotion', value: 'comprensione' } as AssistantAction],
              expression: parsedVoice.toneKind === 'completed' ? 'felice' : 'calmo',
              needsPersonalisation: false,
            };
          } else {
            memoryResult = {
              reply: parsedVoice.reply,
              actions: [{ type: 'emotion', value: 'curiosita' } as AssistantAction],
              expression: parsedVoice.status === 'clarify' ? 'ascolta' : 'calmo',
              needsPersonalisation: false,
            };
            voiceToneOverride = parsedVoice.status === 'clarify'
              ? { kind: 'error', outcome: 'failure' }
              : { kind: 'information', outcome: 'normal' };
          }
        }
      }

      // --- Fase 9 dati/privacy: apre solo il pannello; export/import/delete
      // richiedono tocchi e conferme nel pannello.
      if (/\b(apri dati|dati e privacy|backup unico|privacy|inventario dati)\b/.test(` ${trimmedNorm} `)) {
        lastTopicRef.current = 'dati';
        if (appMode === 'adulti') setPanel('dati');
        memoryResult = memReply(
          appMode === 'adulti'
            ? 'Ecco Dati e privacy: inventario locale, backup unico e cancellazioni per categoria. Non esporto, importo o cancello nulla da un comando: servono tocco e conferma nel pannello.'
            : 'Dati, backup e privacy si aprono solo in modalità Adulti. Tocca l’interruttore in alto a sinistra per passare modalità.',
          'calmo',
        );
      }

      // --- Timer attività visibile e controllabile a voce/testo.
      const timerCommand = memoryResult ? null : parseTimerCommand(text);
      if (timerCommand) {
        if (timerCommand.type === 'start') {
          timerEndAtRef.current = Date.now() + timerCommand.durationMs;
          setTimerLabel(timerCommand.label);
          setTimerRemainingMs(timerCommand.durationMs);
          setTimerRunning(true);
          memoryResult = {
            reply: `Timer avviato per ${formatTimerRemaining(timerCommand.durationMs)}${timerCommand.label !== 'Attività' ? ` (${timerCommand.label})` : ''}.`,
            actions: [{ type: 'emotion', value: 'comprensione' } as AssistantAction],
            expression: 'felice' as Expression,
            needsPersonalisation: false,
          };
        } else if (timerCommand.type === 'pause') {
          if (timerRunning && timerEndAtRef.current) {
            const left = Math.max(0, timerEndAtRef.current - Date.now());
            timerEndAtRef.current = null;
            setTimerRemainingMs(left);
            setTimerRunning(false);
            memoryResult = {
              reply: `Timer in pausa a ${formatTimerRemaining(left)}.`,
              actions: [],
              expression: 'calmo' as Expression,
              needsPersonalisation: false,
            };
          } else {
            memoryResult = {
              reply: 'Non c’è nessun timer attivo da mettere in pausa.',
              actions: [],
              expression: 'calmo' as Expression,
              needsPersonalisation: false,
            };
          }
        } else if (timerCommand.type === 'resume') {
          if (!timerRunning && timerRemainingMs > 0) {
            timerEndAtRef.current = Date.now() + timerRemainingMs;
            setTimerRunning(true);
            memoryResult = {
              reply: `Timer ripreso: mancano ${formatTimerRemaining(timerRemainingMs)}.`,
              actions: [],
              expression: 'felice' as Expression,
              needsPersonalisation: false,
            };
          } else {
            memoryResult = {
              reply: 'Non c’è nessun timer in pausa da riprendere.',
              actions: [],
              expression: 'calmo' as Expression,
              needsPersonalisation: false,
            };
          }
        } else if (timerCommand.type === 'stop') {
          timerEndAtRef.current = null;
          setTimerRunning(false);
          setTimerRemainingMs(0);
          setTimerLabel('');
          memoryResult = {
            reply: 'Timer fermato e azzerato.',
            actions: [],
            expression: 'calmo' as Expression,
            needsPersonalisation: false,
          };
        } else {
          memoryResult = {
            reply: timerRemainingMs > 0
              ? `Mancano ${formatTimerRemaining(timerRemainingMs)}${timerLabel && timerLabel !== 'Attività' ? ` per ${timerLabel}` : ''}${timerRunning ? '' : ' (in pausa)'}.`
              : 'Nessun timer attivo. Puoi dirmi ad esempio: “metti un timer di 5 minuti”.',
            actions: [],
            expression: 'ascolta' as Expression,
            needsPersonalisation: false,
          };
        }
      }

      // --- Stanze Robottino: solo con prefisso esplicito ("vai in cucina",
      // "stanza, mangia", "robottino, ferma") per non rubare frasi alle altre
      // funzioni. Cammina fino all'oggetto e fa una azione sola alla volta.
      const stanzaCommand = memoryResult ? null : (stanzaPrefissata ?? parseStanzaCommand(text, true));
      if (stanzaCommand) {
        lastTopicRef.current = 'stanze';
        if (stanzaCommand.tipo === 'ambiguo') {
          memoryResult = {
            reply: 'Una azione alla volta: dimmi quale vuoi fare.',
            actions: [{ type: 'emotion', value: 'curiosita' } as AssistantAction],
            expression: 'ascolta' as Expression,
            needsPersonalisation: false,
          };
        } else if (stanzaCommand.tipo === 'vai') {
          const target = stanzaById(stanzaCommand.stanzaId);
          // Impostiamo la scena prima di aprire il pannello: niente lampo
          // della Biblioteca predefinita quando si cambia stanza da Chat.
          if (target) {
            setStudioSceneEnvironment(target.sceneId);
            setStudioSceneStanzaMode(true);
          }
          setPanel('studio');
          setStanzeRequest({ tipo: 'vai', stanzaId: stanzaCommand.stanzaId, nonce: Date.now() });
          memoryResult = {
            reply: target?.intro ?? 'Apro le Stanze.',
            actions: [{ type: 'emotion', value: 'comprensione' } as AssistantAction],
            expression: 'felice' as Expression,
            needsPersonalisation: false,
          };
        } else if (stanzaCommand.tipo === 'azione') {
          const azione = azioneStanzaById(stanzaCommand.azioneId);
          const oggettoAzione = oggettoPerAzione(stanzaCommand.azioneId);
          const target = oggettoAzione ? STANZE.find((item) => item.oggetti.includes(oggettoAzione)) : undefined;
          if (target) {
            setStudioSceneEnvironment(target.sceneId);
            setStudioSceneStanzaMode(true);
          }
          setPanel('studio');
          setStanzeRequest({ tipo: 'azione', azioneId: stanzaCommand.azioneId, nonce: Date.now() });
          memoryResult = {
            reply: azione?.frase ?? 'Vado!',
            actions: [{ type: 'emotion', value: 'comprensione' } as AssistantAction],
            expression: (azione?.espressione ?? 'felice') as Expression,
            needsPersonalisation: false,
          };
        } else {
          setStanzeRequest({ tipo: 'annulla', nonce: Date.now() });
          memoryResult = {
            reply: 'Fermo l’azione e torno al centro.',
            actions: [],
            expression: 'calmo' as Expression,
            needsPersonalisation: false,
          };
        }
      }

      // --- Fase 8 visione privacy: i comandi aprono solo il pannello.
      // La fotocamera parte esclusivamente dal pulsante nel pannello.
      const visionCommand = memoryResult ? null : parseVisionCommand(text);
      if (visionCommand) {
        lastTopicRef.current = 'fotocamera';
        setPanel('fotocamera');
        const visionReply = (reply: string, expression: Expression = 'ascolta') => ({
          reply,
          actions: [{ type: 'emotion', value: 'curiosita' } as AssistantAction],
          expression,
          needsPersonalisation: true,
        });
        if (visionCommand.type === 'facing') {
          setCameraRequestedFacing(visionCommand.facing);
          setCameraRequestedFacingNonce((value) => value + 1);
          memoryResult = visionReply(
            `Scelta salvata: fotocamera ${cameraFacingLabel(visionCommand.facing)}. `
            + 'Non l’ho accesa: tocca tu “Attiva fotocamera” nel pannello.',
            'calmo',
          );
        } else if (visionCommand.type === 'delete') {
          if (cameraPhotoPresentRef.current) {
            setCameraDeleteNonce((value) => value + 1);
            memoryResult = visionReply('Foto cancellata dalla memoria della sessione. Non era salvata né caricata.', 'calmo');
          } else {
            memoryResult = visionReply('Non c’è nessuna foto in memoria da cancellare.', 'calmo');
          }
        } else if (visionCommand.type === 'download-request') {
          memoryResult = visionReply(cameraPhotoPresentRef.current
            ? 'Ecco la foto: tocca “Salva copia” nel pannello per salvarla esplicitamente. Non scarico nulla da un comando vocale/testuale.'
            : 'Non c’è nessuna foto in memoria. Apri Fotocamera e scatta o scegli un’immagine locale, poi tocca “Salva copia”.', 'calmo');
        } else if (visionCommand.type === 'capture-request') {
          memoryResult = visionReply('Ecco Fotocamera, ancora spenta. Per privacy devi toccare tu “Attiva fotocamera”, poi “Scatta foto”.');
        } else if (visionCommand.type === 'analyze') {
          if (cameraPhotoPresentRef.current) {
            setCameraAnalyzeNonce((value) => value + 1);
            memoryResult = visionReply('Guardo la foto in memoria: ti descrivo luce, colori e nitidezza.');
          } else {
            memoryResult = visionReply('Non c’è ancora una foto in memoria. Apri “Modifica” per attivare la fotocamera o scegliere un’immagine locale, poi tocca “Cosa vedi?”.');
          }
        } else if (visionCommand.type === 'codes') {
          memoryResult = visionReply('Ecco Fotocamera. Attivala con il pulsante o apri una foto, poi tocca “Leggi QR/codici”: la lettura è locale e non apro link automaticamente.');
        } else {
          memoryResult = visionReply('Ecco Fotocamera, spenta. Si accende solo con il pulsante; la foto resta solo nella memoria di questa sessione.');
        }
      }

      // --- Fase 7 personalità / benessere / giochi (testo e voce) ---
      const wbReply = (
        reply: string,
        expression: Expression = 'felice',
        actions: AssistantAction[] = [{ type: 'emotion', value: 'comprensione' }],
      ) => ({ reply, actions, expression, needsPersonalisation: true });
      const wb = wellbeingRef.current;
      const wbCommand = memoryResult ? null : parseWellbeingCommand(text);
      const greetingOnly = /^(ciao|buongiorno|buonasera|buon pomeriggio|salve|ehi)( robottino)?$/.test(trimmedNorm);
      const followUp = ['e poi', 'continua', 'altro', 'ancora', 'e dopo'].includes(trimmedNorm);
      if (!memoryResult && gameRef.current && wbCommand?.type !== 'game-stop'
        && !(wbCommand && ['game-number', 'game-quiz', 'game-word'].includes(wbCommand.type))) {
        const answered = answerGame(text);
        if (answered) {
          memoryResult = answered.won
            ? wbReply(answered.reply, 'felice', [
              { type: 'motion', value: 'bravo' }, { type: 'emotion', value: 'felicita' }])
            : wbReply(answered.reply, 'ascolta', [{ type: 'emotion', value: 'curiosita' }]);
        }
      } else if (wbCommand?.type === 'game-stop') {
        const wasActive = Boolean(gameRef.current);
        setActiveGame(null, 'Gioco fermato.');
        memoryResult = wbReply(wasActive ? 'Va bene, gioco fermato.' : 'Non c’è nessun gioco in corso. Dimmi “indovina numero”, “quiz” o “parola misteriosa”.', 'calmo');
      } else if (wbCommand?.type === 'game-number' || wbCommand?.type === 'game-quiz' || wbCommand?.type === 'game-word') {
        const kind = wbCommand.type === 'game-number' ? 'number' : wbCommand.type === 'game-quiz' ? 'quiz' : 'word';
        memoryResult = wbReply(startGame(kind), 'sorpreso', [{ type: 'emotion', value: 'sorpresa' }]);
      } else if (wbCommand?.type === 'tone') {
        applyWellbeing({ ...wb, settings: { ...wb.settings, tone: wbCommand.tone } });
        lastTopicRef.current = 'personalita';
        memoryResult = wbReply(`Tono ${TONE_LABELS[wbCommand.tone]} attivo. ${wbCommand.tone === 'allegro' ? 'Si sorride!' : wbCommand.tone === 'calmo' ? 'Con calma, insieme.' : wbCommand.tone === 'professionale' ? 'Dimmi pure cosa ti serve.' : 'Eccomi, dolcemente.'}`);
      } else if (wbCommand?.type === 'jokes') {
        applyWellbeing({ ...wb, settings: { ...wb.settings, jokeLevel: wbCommand.level } });
        lastTopicRef.current = 'personalita';
        memoryResult = wbReply(wbCommand.level === 0
          ? 'Va bene: niente battute, resto serio e dolce.'
          : wbCommand.level === 1 ? 'Va bene: solo poche battute, ogni tanto.'
            : wbCommand.level === 3 ? 'Evviva: tante battute in arrivo!' : 'Battute normali, come prima.', 'calmo');
      } else if (wbCommand?.type === 'joke') {
        lastTopicRef.current = 'battute';
        memoryResult = wb.settings.jokeLevel === 0
          ? wbReply('Le battute sono spente, come hai scelto. Dimmi “poche battute” se vuoi riaccenderle.', 'calmo')
          : wbReply(pickAvoid(JOKES7, messageId.current + 3, lastReplyRef.current), 'felice',
            [{ type: 'emotion', value: 'felicita' }]);
      } else if (wbCommand?.type === 'story') {
        lastTopicRef.current = 'storie';
        memoryResult = wbReply(pickAvoid(STORIES7, messageId.current + 5, lastReplyRef.current), 'calmo',
          [{ type: 'emotion', value: 'pensiero' }]);
      } else if (wbCommand?.type === 'routine-query') {
        lastTopicRef.current = 'routine';
        pendingCircumstanceMicroRef.current = 'ai.checklist-ready';
        memoryResult = wbReply(describeRoutine(wb, wbCommand.when), 'calmo');
      } else if (wbCommand?.type === 'routine-add') {
        lastTopicRef.current = 'routine';
        const key = wbCommand.when === 'mattina' ? 'morning' : 'evening';
        if (wb[key].some((i) => i.text.toLowerCase() === wbCommand.text.toLowerCase())) {
          memoryResult = wbReply('Questa voce è già nella routine.', 'calmo');
        } else if (wb[key].length >= 20) {
          memoryResult = wbReply('Routine piena (20 voci): rimuovine una in Benessere → Routine.', 'calmo');
        } else {
          applyWellbeing({ ...wb, [key]: [...wb[key], { id: `r-${Date.now()}`, text: wbCommand.text }] });
          memoryResult = wbReply(`Aggiunto alla routine ${wbCommand.when}: ${wbCommand.text}. Solo su questo dispositivo.`);
        }
      } else if (wbCommand?.type === 'routine-remove') {
        lastTopicRef.current = 'routine';
        const needle = wbCommand.text.toLowerCase();
        const matches = [...wb.morning, ...wb.evening]
          .filter((i) => i.text.toLowerCase().includes(needle));
        if (!matches.length) {
          memoryResult = wbReply(`Non ho trovato “${wbCommand.text}” nella routine.`, 'calmo');
        } else if (matches.length > 1) {
          memoryResult = wbReply(`Ho trovato più voci simili: ${matches.map((m) => m.text).join('; ')}. Dimmi il nome esatto.`, 'ascolta',
            [{ type: 'emotion', value: 'curiosita' }]);
        } else {
          const id = matches[0].id;
          applyWellbeing({
            ...wb,
            morning: wb.morning.filter((i) => i.id !== id),
            evening: wb.evening.filter((i) => i.id !== id),
            checklistDone: wb.checklistDone.filter((d) => d !== id),
          });
          memoryResult = wbReply(`Rimosso dalla routine: ${matches[0].text}.`, 'calmo');
        }
      } else if (wbCommand?.type === 'habit') {
        lastTopicRef.current = 'benessere';
        const every = wbCommand.everyMin
          ?? (wbCommand.habit === 'water' ? wb.settings.waterEveryMin : wb.settings.movementEveryMin);
        habitToggle(wbCommand.habit, wbCommand.enabled, every);
        const label = wbCommand.habit === 'water' ? 'bere acqua' : 'alzarti e muoverti';
        memoryResult = wbReply(wbCommand.enabled
          ? `Fatto: ti ricorderò di ${label} ogni ${every} minuti, con promemoria in Organizza. Puoi spegnerlo quando vuoi.`
          : `Promemoria per ${label} spento.`, wbCommand.enabled ? 'felice' : 'calmo');
      } else if (wbCommand?.type === 'breathing' || wbCommand?.type === 'eye-pause' || wbCommand?.type === 'stretching') {
        lastTopicRef.current = 'benessere';
        setPanel('benessere');
        memoryResult = wbReply(
          wbCommand.type === 'breathing'
            ? 'Apri Benessere → Benessere e tocca “Inizia respirazione”: ti guido con il cerchio, e a voce se l’hai accesa. Puoi fermarla quando vuoi.'
            : wbCommand.type === 'eye-pause'
              ? 'Apri Benessere → Benessere e tocca “Inizia pausa occhi”: guarda lontano per 20 secondi.'
              : 'Apri Benessere → Benessere e tocca “Inizia stretching”: movimenti dolci, senza forzare. Non è un consiglio medico.',
          'calmo', [{ type: 'emotion', value: 'pensiero' }]);
      } else if (wbCommand?.type === 'mood-add') {
        lastTopicRef.current = 'benessere';
        const added = addMood(wb, wbCommand.mood, wbCommand.note);
        if (added.error) memoryResult = wbReply(added.error, 'calmo');
        else {
          applyWellbeing(added.state);
          const labels = ['', 'molto giù', 'giù', 'così così', 'bene', 'molto bene'];
          memoryResult = wbCommand.mood <= 2
            ? wbReply(`Mi dispiace che ti senti ${labels[wbCommand.mood]}. L’ho segnato nel diario locale, solo per te. Vuoi un abbraccio, una respirazione guidata o una piccola storia?`, 'calmo',
              [{ type: 'motion', value: 'hug' }, { type: 'emotion', value: 'affetto' }])
            : wbReply(`Umore registrato: ${labels[wbCommand.mood]}. Resta solo su questo dispositivo, nel diario facoltativo.`, 'felice',
              [{ type: 'emotion', value: 'affetto' }]);
        }
      } else if (wbCommand?.type === 'mood-query') {
        lastTopicRef.current = 'benessere';
        memoryResult = wbReply(describeMood(wb), 'calmo');
      } else if (wbCommand?.type === 'scores') {
        lastTopicRef.current = 'giochi';
        memoryResult = wbReply(describeScores(wb.scores), 'calmo');
      } else if (wbCommand?.type === 'open-panel') {
        lastTopicRef.current = 'giochi';
        setPanel('benessere');
        memoryResult = wbReply('Ecco Benessere e giochi: personalità, routine, respirazione, diario umore e giochi locali. Oppure dimmi “quiz”, “indovina numero” o “parola misteriosa”.');
      } else if (!memoryResult && greetingOnly) {
        lastTopicRef.current = 'saluto';
        const name = memoriesRef.current.find((r) => r.kind === 'nome')?.text;
        const openToday = organizerItemsRef.current.filter((i) => !i.done
          && (i.kind === 'compito' || i.kind === 'spesa'
            || (i.dueAt && dateKey(new Date(i.dueAt)) === dateKey())));
        const extra = openToday.length
          ? `In Organizza hai ${openToday.length} element${openToday.length === 1 ? 'o aperto' : 'i aperti'} per oggi.`
          : undefined;
        memoryResult = wbReply(
          greetingFor(wb.settings, new Date().getHours(), name, messageId.current + 1, lastReplyRef.current, extra),
          'felice',
          [{ type: 'motion', value: 'wave' }, { type: 'emotion', value: 'felicita' }]);
      } else if (!memoryResult && followUp && lastTopicRef.current) {
        const topic = lastTopicRef.current;
        if (topic === 'battute') {
          memoryResult = wb.settings.jokeLevel === 0
            ? wbReply('Le battute sono spente: dimmi “poche battute” per riaccenderle.', 'calmo')
            : wbReply(pickAvoid(JOKES7, messageId.current + 7, lastReplyRef.current), 'felice',
              [{ type: 'emotion', value: 'felicita' }]);
        } else if (topic === 'storie') {
          memoryResult = wbReply(pickAvoid(STORIES7, messageId.current + 11, lastReplyRef.current), 'calmo',
            [{ type: 'emotion', value: 'pensiero' }]);
        } else if (topic === 'routine') {
          memoryResult = wbReply(describeRoutine(wb, 'oggi'), 'calmo');
        } else if (topic === 'giochi') {
          memoryResult = wbReply(`${describeScores(wb.scores)} Dimmi “quiz”, “indovina numero” o “parola misteriosa” per giocare.`, 'calmo');
        } else if (topic === 'benessere') {
          memoryResult = wbReply('Possiamo fare respirazione guidata, pausa occhi o mini stretching: apri Benessere, oppure dimmi “respira con me”.', 'calmo',
            [{ type: 'emotion', value: 'pensiero' }]);
        } else if (topic === 'organizza') {
          memoryResult = wbReply(describeDay(organizerItemsRef.current, 0), 'calmo');
        }
      }

      // --- Fase 6 organizer commands (same text/voice path) ---
      const orgCommand = memoryResult ? null : parseOrganizerCommand(text);
      const orgReply = (
        reply: string,
        expression: Expression = 'felice',
        actions: AssistantAction[] = [{ type: 'emotion', value: 'comprensione' }],
      ) => ({ reply, actions, expression, needsPersonalisation: true });
      if (orgCommand?.type === 'add') {
        const candidate = orgCommand.item;
        const duplicate = organizerItemsRef.current.some((item) => !item.done
          && item.kind === candidate.kind
          && item.text.toLowerCase() === candidate.text.toLowerCase()
          && (item.listName ?? '') === (candidate.listName ?? '')
          && (candidate.kind === 'spesa' || candidate.kind === 'compito'
            || item.dueAt === candidate.dueAt));
        if (duplicate) {
          memoryResult = orgReply(`È già nell’organizzatore: ${candidate.text}.`, 'calmo');
        } else {
          const error = addOrganizerItem(candidate);
          if (error) memoryResult = orgReply(error, 'calmo');
          else if (candidate.kind === 'promemoria') {
            memoryResult = orgReply(
              `Promemoria salvato: ${candidate.text}, ${formatDueAt(candidate.dueAt!)}. Resta solo su questo dispositivo.`,
            );
          } else if (candidate.kind === 'timer') {
            window.setTimeout(() => activateMicroById('assist.timer-running', true), 700);
            memoryResult = orgReply(
              `Timer avviato: ${candidate.text}, ${formatDuration(candidate.durationSec!)}. Ti avviso in app${organizerSettingsRef.current.notificationsEnabled ? ' e con notifica se il sistema lo permette' : ''}.`,
              'sorpreso',
              [{ type: 'emotion', value: 'sorpresa' }],
            );
          } else if (candidate.kind === 'nota') {
            memoryResult = orgReply(`Nota salvata solo su questo dispositivo: ${candidate.text}`);
          } else {
            memoryResult = orgReply(`Aggiunto alla lista ${candidate.listName ?? 'compiti'}: ${candidate.text}.`);
          }
        }
      } else if (orgCommand?.type === 'query-day') {
        lastTopicRef.current = 'organizza';
        if (orgCommand.dayOffset === 0) {
          pendingCircumstanceMicroRef.current = 'routine.calendar-today';
        }
        memoryResult = orgReply(describeDay(organizerItemsRef.current, orgCommand.dayOffset), 'calmo');
      } else if (orgCommand?.type === 'query-list') {
        memoryResult = orgReply(describeList(organizerItemsRef.current, orgCommand.listName), 'calmo');
      } else if (orgCommand?.type === 'query-notes') {
        const notes = orgCommand.query
          ? findItems(organizerItemsRef.current, orgCommand.query, ['nota'])
          : organizerItemsRef.current.filter((item) => item.kind === 'nota');
        memoryResult = orgReply(notes.length
          ? `Le tue note locali:\n${notes.map((n) => `• ${n.text}`).join('\n')}`
          : 'Non ho trovato note nell’organizzatore locale.', 'calmo');
      } else if (orgCommand?.type === 'needs-date') {
        memoryResult = orgReply(
          `Quando devo ricordartelo${orgCommand.text ? `: “${orgCommand.text}”` : ''}? Dimmi per esempio “domani alle 9” oppure “tra 10 minuti”.`,
          'ascolta',
          [{ type: 'emotion', value: 'curiosita' }],
        );
      } else if (orgCommand?.type === 'invalid') {
        memoryResult = orgReply(orgCommand.error, 'calmo');
      } else if (orgCommand?.type === 'complete' || orgCommand?.type === 'reopen') {
        const matches = findItems(organizerItemsRef.current, orgCommand.query)
          .filter((item) => orgCommand.type === 'complete' ? !item.done : item.done);
        if (!matches.length) {
          memoryResult = orgReply(`Non ho trovato “${orgCommand.query}” da ${orgCommand.type === 'complete' ? 'completare' : 'riaprire'} in Organizza.`, 'calmo');
        } else if (matches.length > 1) {
          memoryResult = orgReply(
            `Ho trovato più elementi simili: ${matches.map((m) => itemLabel(m)).join('; ')}. Dimmi il nome esatto, così non sbaglio.`,
            'ascolta',
            [{ type: 'emotion', value: 'curiosita' }],
          );
        } else {
          const target = matches[0];
          void applyOrganizerItems(organizerItemsRef.current.map((item) =>
            item.id === target.id
              ? { ...item, done: orgCommand.type === 'complete', updatedAt: Date.now() }
              : item));
          if (orgCommand.type === 'complete') {
            const sameList = organizerItemsRef.current.filter((item) =>
              item.id !== target.id
              && (target.listName
                ? item.listName === target.listName
                : item.kind === target.kind));
            const listCompleted = Boolean(target.listName)
              && sameList.length > 0 && sameList.every((item) => item.done);
            pendingCircumstanceMicroRef.current =
              listCompleted ? 'routine.list-done' : 'routine.activity-done';
          }
          memoryResult = orgCommand.type === 'complete'
            ? orgReply(`Fatto: ${target.text}. Bravo!`, 'felice', [
              { type: 'motion', value: 'bravo' },
              { type: 'emotion', value: 'felicita' },
            ])
            : orgReply(`Riapro: ${target.text}.`, 'calmo');
        }
      } else if (orgCommand?.type === 'delete') {
        const queryNorm = orgCommand.query.toLowerCase();
        let matches: OrganizerItem[] = [];
        if (orgCommand.all) {
          const kindByWord: Record<string, OrganizerKind> = {
            promemoria: 'promemoria', note: 'nota', compiti: 'compito',
            spesa: 'spesa', timer: 'timer',
          };
          const listMatch = queryNorm.match(/^lista\s+(.+)$/);
          matches = organizerItemsRef.current.filter((item) => listMatch
            ? (item.listName ?? '').toLowerCase() === listMatch[1]
            : item.kind === kindByWord[queryNorm]);
        } else {
          matches = findItems(organizerItemsRef.current, orgCommand.query, orgCommand.kinds);
        }
        if (!matches.length && !/^che\b/i.test(orgCommand.query)) {
          memoryResult = orgReply(`Non ho trovato “${orgCommand.query}” in Organizza, quindi non cancello niente.`, 'calmo');
        } else if (matches.length > 1 && !orgCommand.all) {
          memoryResult = orgReply(
            `Ho trovato più elementi simili: ${matches.map((m) => itemLabel(m)).join('; ')}. Dimmi il nome esatto oppure “cancella tutti…” se vuoi eliminarli tutti.`,
            'ascolta',
            [{ type: 'emotion', value: 'curiosita' }],
          );
        } else if (matches.length) {
          const ids = new Set(matches.map((m) => m.id));
          pendingConfirmRef.current = {
            label: matches.length === 1
              ? `“${matches[0].text}” cancellato da Organizza`
              : `${matches.length} elementi cancellati da Organizza`,
            run: async () => {
              await applyOrganizerItems(organizerItemsRef.current.filter((item) => !ids.has(item.id)));
              return 'cancellato';
            },
          };
          memoryResult = orgReply(
            `Confermi la cancellazione di ${matches.length === 1 ? `“${matches[0].text}”` : `${matches.length} elementi`}? Dimmi “sì” oppure “annulla”.`,
            'calmo',
          );
        }
      }

      const command = memoryResult ? null : parseMemoryCommand(text);
      const sensitive = sensitiveReason(text);
      if (command?.type === 'propose') {
        const valid = validateMemoryText(command.text);
        if (!valid.ok) {
          skipPersist = true;
          memoryResult = memReply(valid.error, 'calmo');
        } else if (memoriesRef.current.some((r) => r.kind === command.kind
          && normalizeMemoryText(r.text) === normalizeMemoryText(valid.text))) {
          memoryResult = memReply('Questo lo ricordo già, solo su questo dispositivo.');
        } else if (command.kind !== 'nome' && memoriesRef.current.length >= MAX_MEMORIES) {
          memoryResult = memReply(`La memoria è piena (${MAX_MEMORIES} ricordi): cancellane uno da Memoria.`, 'calmo');
        } else {
          const proposal = { kind: command.kind, text: valid.text };
          pendingProposalRef.current = proposal;
          setPendingProposal(proposal);
          memoryResult = memReply(command.kind === 'nome'
            ? `Vuoi che ti chiami ${valid.text} e lo ricordi solo su questo dispositivo? Tocca “Salva ricordo” oppure dimmi sì.`
            : `Vuoi che ricordi “${valid.text}”, solo su questo dispositivo? Tocca “Salva ricordo” oppure dimmi sì.`);
        }
      } else if (command?.type === 'query-name') {
        const name = memoriesRef.current.find((r) => r.kind === 'nome');
        memoryResult = memReply(name
          ? `Ti chiami ${name.text}, come mi hai detto di ricordare.`
          : 'Non me lo hai ancora detto. Puoi dirmi “Chiamami…” e ti chiederò conferma.');
      } else if (command?.type === 'query-all') {
        memoryResult = memReply(describeMemories(memoriesRef.current), 'calmo');
      } else if (command?.type === 'history') {
        toggleHistory(command.enabled);
        memoryResult = memReply(command.enabled
          ? 'Cronologia attiva: salvo gli ultimi 100 messaggi solo su questo dispositivo.'
          : 'Cronologia disattivata: non salvo nuovi messaggi. Quelli già salvati puoi cancellarli da Memoria.', 'calmo');
      } else if (command?.type === 'forget-name') {
        if (!memoriesRef.current.some((r) => r.kind === 'nome')) {
          memoryResult = memReply('Non ho nessun nome salvato.', 'calmo');
        } else {
          pendingConfirmRef.current = {
            label: 'nome dimenticato',
            run: async () => { await applyMemories(memoriesRef.current.filter((r) => r.kind !== 'nome')); return 'nome dimenticato'; },
          };
          memoryResult = memReply('Confermi? Dimmi “sì” per dimenticare il tuo nome, oppure “annulla”.', 'calmo');
        }
      } else if (command?.type === 'forget-matching') {
        const needle = normalizeMemoryText(command.text);
        const matches = memoriesRef.current.filter((r) =>
          normalizeMemoryText(r.text).includes(needle) || needle.includes(normalizeMemoryText(r.text)));
        if (!matches.length) {
          memoryResult = memReply('Non ho trovato quel ricordo. Puoi vedere l’elenco in Memoria.', 'calmo');
        } else {
          pendingConfirmRef.current = {
            label: `${matches.length} ricordo/i cancellato/i`,
            run: async () => {
              await applyMemories(memoriesRef.current.filter((r) => !matches.some((m) => m.id === r.id)));
              return 'cancellato';
            },
          };
          memoryResult = memReply(`Ho trovato: ${matches.map((m) => `“${m.text}”`).join(', ')}. Confermi la cancellazione? Dimmi “sì” oppure “annulla”.`, 'calmo');
        }
      } else if (command?.type === 'clear-history') {
        skipPersist = true;
        pendingConfirmRef.current = {
          label: 'cronologia cancellata',
          run: async () => {
            storedMessagesRef.current = [];
            await memoryStoreRef.current!.clearHistory();
            setMessages([]);
            return 'cronologia cancellata';
          },
        };
        memoryResult = memReply('Confermi? Dimmi “sì” per cancellare la cronologia salvata, oppure “annulla”. I ricordi restano.', 'calmo');
      } else if (command?.type === 'clear-all') {
        skipPersist = true;
        pendingConfirmRef.current = {
          label: 'tutta la memoria cancellata',
          run: async () => {
            storedMessagesRef.current = [];
            await memoryStoreRef.current!.clearAll();
            memoriesRef.current = [];
            setMemories([]);
            setMessages([]);
            return 'memoria cancellata';
          },
        };
        memoryResult = memReply('Confermi? Dimmi “sì” per dimenticare tutto (cronologia e ricordi), oppure “annulla”. Personalizzazione e sfondi non vengono toccati.', 'calmo');
      } else if (sensitive) {
        skipPersist = true;
        memoryResult = memReply(`Non lo salvo e non lo ripeto: ${sensitive}. Non darmi mai password, codici o documenti.`, 'calmo');
      }
    }
    let result = memoryResult
      ?? knowledgeReply(text, { items: organizerItemsRef.current, memories: memoriesRef.current })
      ?? interpret(text, messageId.current + 1);
    const localAiCandidate = !memoryResult
      && !sensitiveReason(text)
      && (FALLBACKS.includes(result.reply)
        || result.reply.startsWith('Su questo non ho una spiegazione locale affidabile'));
    if (!memoryResult) {
      if (FALLBACKS.includes(result.reply)) {
        result = { ...result, reply: pickAvoid(FALLBACKS, messageId.current + 13, lastReplyRef.current) };
      }
      const wbSettings = wellbeingRef.current.settings;
      const jokeEvery = wbSettings.jokeLevel === 3 ? 3 : wbSettings.jokeLevel === 2 ? 6
        : wbSettings.jokeLevel === 1 ? 12 : 0;
      if (!localAiCandidate && jokeEvery && wbSettings.tone !== 'professionale'
        && (messageId.current + 1) % jokeEvery === 0
        && !result.reply.includes('?')) {
        result = {
          ...result,
          reply: `${result.reply} ${pickAvoid(JOKES7, messageId.current + 17, lastReplyRef.current)}`,
        };
      }
      if (/\b(balla|salta|saluta|abbracciami|cammina|pensa|rifletti|guarda|vieni|prendi|raccogli|ombrello)\b/.test(normalized)) lastTopicRef.current = 'movimenti';
      else if (/\b(spiaggia|castello|stanza|sfondo|biblioteca|giardino)\b/.test(normalized)) lastTopicRef.current = 'sfondi';
      else if (/\b(voce|parla|microfono)\b/.test(normalized)) lastTopicRef.current = 'voce';
    }
    lastReplyRef.current = result.reply;
    if (!memoryResult && !localAiCandidate) {
      const name = memoriesRef.current.find((r) => r.kind === 'nome');
      if (name && [' ciao ', ' buongiorno ', ' buonasera ', ' salve '].some((g) => normalized.includes(g))) {
        result = { ...result, reply: `Ciao ${name.text}! ${result.reply.replace(/^Ciao[^!]*!\s*/, '')}` };
      }
    }
    if (!memoryResult && isStopListeningCommand(text)) {
      suppressSpeech = true;
      stopContinuousListening('Ascolto continuo fermato.', true);
      result = {
        reply: 'Ascolto continuo fermato.',
        actions: [{ type: 'emotion', value: 'comprensione' }],
        expression: 'calmo',
        needsPersonalisation: true,
      };
    } else if (!memoryResult && [' zitto ', ' silenzio ', ' ferma voce ', ' fermati voce ', ' stop voce ']
      .some((phrase) => normalized.includes(phrase))) {
      suppressSpeech = true;
      result = {
        reply: 'Va bene, faccio silenzio.',
        actions: [{ type: 'emotion', value: 'comprensione' }],
        expression: 'calmo',
        needsPersonalisation: true,
      };
    } else if (!memoryResult && normalized.includes(' attiva voce ') || normalized.includes(' accendi voce ')) {
      const next = { ...voiceSettingsRef.current, enabled: true };
      voiceSettingsRef.current = saveVoiceSettings(next);
      setVoiceSettings(voiceSettingsRef.current);
      result = {
        reply: 'Voce accesa! Ora posso leggerti le risposte.',
        actions: [{ type: 'emotion', value: 'comprensione' }],
        expression: 'felice',
        needsPersonalisation: true,
      };
    } else if (!memoryResult && normalized.includes(' disattiva voce ') || normalized.includes(' spegni voce ')) {
      suppressSpeech = true;
      const next = { ...voiceSettingsRef.current, enabled: false };
      voiceSettingsRef.current = saveVoiceSettings(next);
      setVoiceSettings(voiceSettingsRef.current);
      result = {
        reply: 'Voce spenta. Continuo a risponderti per iscritto.',
        actions: [{ type: 'emotion', value: 'comprensione' }],
        expression: 'calmo',
        needsPersonalisation: true,
      };
    } else if (!memoryResult && normalized.includes(' parla piu piano ') || normalized.includes(' parla lentamente ')) {
      const next = { ...voiceSettingsRef.current, rate: Math.max(0.7, voiceSettingsRef.current.rate - 0.1) };
      voiceSettingsRef.current = saveVoiceSettings(next);
      setVoiceSettings(voiceSettingsRef.current);
      result = { reply: 'Va bene, parlo più piano.', actions: [], expression: 'calmo', needsPersonalisation: false };
    } else if (!memoryResult && normalized.includes(' parla piu veloce ')) {
      const next = { ...voiceSettingsRef.current, rate: Math.min(1.3, voiceSettingsRef.current.rate + 0.1) };
      voiceSettingsRef.current = saveVoiceSettings(next);
      setVoiceSettings(voiceSettingsRef.current);
      result = { reply: 'Va bene, parlo un po’ più veloce.', actions: [], expression: 'felice', needsPersonalisation: false };
    }

    // Circumstantial tone classification uses objective app state only:
    // pending confirmation, response type and outcome. It never uses the
    // user's mood, camera or microphone to choose the tone.
    const replyNorm = normalize(result.reply);
    let toneKind: ToneResponseKind = 'information';
    let toneOutcome: ToneOutcome = 'normal';
    if (pendingConfirmRef.current || pendingProposalRef.current
      || /^\s*(confermi|vuoi che (ricordi|ti chiami))\b/i.test(result.reply)) {
      toneKind = 'irreversible-confirmation';
      toneOutcome = 'confirmation-required';
    } else if (FALLBACKS.includes(result.reply)
      || result.reply.startsWith('Su questo non ho una spiegazione locale affidabile')
      || /\b(non ho trovato|non riesco|non e valido|non valido|errore|non supportata|non ha risposto|non lo so|non ho una risposta|non proprio|memoria e piena|organizzatore e pieno|routine piena)\b/.test(replyNorm)) {
      toneKind = 'error';
      toneOutcome = 'failure';
    } else if (/\b(respirazione|respira con me|respiriamo|pausa occhi|stretching|benessere)\b/.test(normalized)
      || result.reply.startsWith('Apri Benessere')) {
      toneKind = 'wellbeing';
    } else if (/\bBravo!\b/.test(result.reply)
      || /^(Esatto|Giusto!|Completata:|Quiz finito:)/.test(result.reply)
      || /^Fatto:.*Bravo!$/.test(result.reply)) {
      toneKind = 'completed';
      toneOutcome = 'completed';
    } else if (/^(ciao|buongiorno|buonasera|buon pomeriggio|salve|ehi)( robottino)?$/.test(trimmedNorm)) {
      toneKind = 'greeting';
    } else if (/\b(come stai|come va|grazie|battuta|barzelletta|storia|sei bello|sei bravo|ti voglio bene|sei dolce)\b/.test(normalized)) {
      toneKind = 'conversation';
    }
    const toneTransformText = !result.reply.includes('\n')
      && !/\b(lista|note|nota|agenda|cosa ricordi|promemoria di oggi|cosa devo fare)\b/.test(normalized);

    const time = new Intl.DateTimeFormat('it-IT', { hour: '2-digit', minute: '2-digit' }).format(new Date());
    const userMessage: ChatMessage = { id: ++messageId.current, role: 'user', text, time };
    setMessages((prev) => {
      const next = [...prev.slice(-99), userMessage];
      if (!skipPersist) persistMessages(next);
      return next;
    });
    thinkingRef.current = true;
    thinkingStartedRef.current = Date.now();
    setThinking(true);
    if (!voiceHandled) activateMicroById('think.brief', true);
    const shouldSpeak = voiceSettingsRef.current.enabled && !suppressSpeech;
    if ((result.needsPersonalisation || shouldSpeak) && !voiceHandled && !studioPanelRef.current) {
      // Backgrounds/comic/symbols live in Personalizzazione; switch there
      // while keeping sheet controls hidden and the chat panel discreet.
      // Fase 12A navigation already chose the exact view/section: speaking
      // hides windows temporarily via CSS, it must not close them for good.
      setView('personalizzazione');
      setSheetUi(null);
    }
    avatarRef.current?.sendExpression('ascolta');
    if (result.needsPersonalisation || shouldSpeak) {
      avatarRef.current?.sendAssistantCommand({ type: 'emotion', value: 'ascolto' });
    }
    const aiGeneration = aiGenerationRef.current;
    const deliverReply = (
      finalResult: typeof result,
      toneOverride?: {
        kind: ToneResponseKind;
        outcome?: ToneOutcome;
        transformText?: boolean;
      },
    ) => {
      if (aiGeneration !== aiGenerationRef.current) {
        thinkingRef.current = false;
        setThinking(false);
        return;
      }
      const finalToneKind = toneOverride?.kind ?? toneKind;
      const finalTone = toneFor(finalToneKind, toneOverride?.outcome ?? toneOutcome);
      const finalReply = applyToneToText(finalResult.reply, finalTone, finalToneKind, {
        enabled: voiceSettingsRef.current.adaptiveTone,
        seed: messageId.current + 1,
        transformText: toneOverride?.transformText ?? toneTransformText,
      });
      const replyTime = new Intl.DateTimeFormat('it-IT', { hour: '2-digit', minute: '2-digit' }).format(new Date());
      setMessages((prev) => {
        const next = [...prev.slice(-99),
          { id: ++messageId.current, role: 'robot' as const, text: finalReply, time: replyTime }];
        if (!skipPersist) persistMessages(next);
        return next;
      });
      thinkingRef.current = false;
      setThinking(false);
      localAiBusyRef.current = false;
      setLocalAiBusy(false);
      continuousProcessingRef.current = false;
      finalExpressionRef.current = finalResult.expression;
      if (voiceHandled && voiceToneOverride?.kind === 'error') {
        activateMicroById('understand.no', true);
      }
      const pendingCircumstanceId = pendingCircumstanceMicroRef.current;
      pendingCircumstanceMicroRef.current = null;
      const circumstance = pendingCircumstanceId
        ? MICRO_BY_ID.get(pendingCircumstanceId) ?? null
        : microForCircumstances({
          speaking: false,
          notUnderstood: finalToneKind === 'error' && /non ho capito|quale|intendi|dimmi/i.test(finalResult.reply),
          aiOffline: /modello locale non|connessione non riuscita|non ha risposto/i.test(finalResult.reply),
          recoverableError: finalToneKind === 'error',
          completed: finalToneKind === 'completed',
          answerReady: !voiceHandled,
        });
      if (circumstance && !voiceHandled) {
        const immediate = circumstance.id === 'understand.no'
          || circumstance.id === 'ai.offline' || circumstance.id === 'system.error';
        if (immediate || pendingCircumstanceId) {
          window.setTimeout(() => activateMicroInteraction(circumstance,
            { force: true, allowWhileSpeaking: true }), pendingCircumstanceId ? 80 : 0);
        } else window.setTimeout(() => {
          // La stima della durata voce non deve sostituire altoparlante/voce
          // mentre Robottino sta ancora parlando davvero.
          if (circumstance.id === 'answer.ready' && speakingRef.current) return;
          activateMicroInteraction(circumstance, { allowWhileSpeaking: true });
        }, shouldSpeak ? Math.min(6500, 900 + finalReply.length * 45) : 80);
      }
      finalResult.actions.forEach(runAction);
      if (!finalResult.actions.some((action) => action.type === 'emotion')) {
        avatarRef.current?.sendAssistantCommand({ type: 'emotion', value: 'comprensione' });
      }
      // Comic text synchronises with the reply. The bubble itself is shown
      // only if Betty enabled it, or explicitly asked to show it above.
      avatarRef.current?.sendAssistantCommand({ type: 'comic-text', robot: finalReply, user: text });
      avatarRef.current?.sendExpression('parla');
      const spoken = shouldSpeak
        ? speakReply(finalReply, voiceSettingsRef.current, finalTone)
        : false;
      if (!spoken) {
        timers.current.push(window.setTimeout(
          () => avatarRef.current?.sendExpression(finalResult.expression), 1500));
        resumeContinuousListening();
      }
    };

    const stillFallback = FALLBACKS.includes(result.reply)
      || result.reply.startsWith('Su questo non ho una spiegazione locale affidabile');
    if (localAiCandidate && stillFallback && localAiSettingsRef.current.enabled) {
      const controller = new AbortController();
      localAiAbortRef.current = controller;
      localAiBusyRef.current = true;
      setLocalAiBusy(true);
      setLocalAiStatus('Chiedo al modello locale sul telefono…');
      const normalizedRequest = normalize(text);
      const requestMicroId = /\b(traduci|traduzione|translate)\b/.test(normalizedRequest)
        ? 'ai.translation'
        : /\b(riassumi|riassunto|sintesi)\b/.test(normalizedRequest)
          ? 'ai.summary'
          : /\b(grafico|grafici|chart)\b/.test(normalizedRequest)
            ? 'ai.chart-analysis'
            : 'ai.prompt-received';
      activateMicroById(requestMicroId, true);
      window.setTimeout(() => {
        if (localAiBusyRef.current && activeMicroRef.current === requestMicroId) {
          activateMicroById('ai.data-processing', true);
        }
      }, 900);
      void askLocalAi(localAiSettingsRef.current, text, { signal: controller.signal, mode: appMode })
        .then((reply) => {
          lastReplyRef.current = reply;
          const now = Date.now();
          setLocalAiConnection('connected');
          setLocalAiLastSuccessAt(now);
          setLocalAiNow(now);
          setLocalAiStatus('🟢 IA locale connessa: risposta ricevuta dal modello locale.');
          activateMicroById('ai.answer-progress', true);
          deliverReply({
            reply,
            actions: [{ type: 'emotion', value: 'comprensione' }],
            expression: 'felice',
            needsPersonalisation: true,
          }, { kind: 'information', outcome: 'normal', transformText: false });
        })
        .catch((error: unknown) => {
          const cancelled = error instanceof LocalAiError && error.code === 'cancelled';
          const detail = error instanceof LocalAiError
            ? error.message
            : 'Il modello locale non ha risposto.';
          if (!cancelled) {
            setLocalAiConnection('unreachable');
            setLocalAiLastSuccessAt(null);
            setLocalAiNow(Date.now());
            setLocalAiStatus(`🔴 IA locale spenta/non raggiungibile: ${detail}`);
          } else {
            setLocalAiStatus(detail);
          }
          deliverReply(cancelled ? {
            reply: 'Va bene, ho fermato la risposta del modello locale.',
            actions: [{ type: 'emotion', value: 'comprensione' }],
            expression: 'calmo',
            needsPersonalisation: true,
          } : {
            ...result,
            reply: `${result.reply} ${detail}`,
          }, cancelled
            ? { kind: 'conversation', outcome: 'normal' }
            : { kind: 'error', outcome: 'failure' });
        })
        .finally(() => {
          if (localAiAbortRef.current === controller) localAiAbortRef.current = null;
          localAiBusyRef.current = false;
          setLocalAiBusy(false);
        });
    } else if (stillFallback && localAiCandidate && geminiOnlineAllowed() && loadGeminiSettings().enabled && loadGeminiSettings().apiKey) {
      const gemini = loadGeminiSettings();
      void askGeminiText(text, gemini, undefined, appMode)
        .then((reply) => {
          if (reply.ok) {
            lastReplyRef.current = reply.text;
            deliverReply({
              reply: reply.text,
              actions: [{ type: 'emotion', value: 'comprensione' }],
              expression: 'felice',
              needsPersonalisation: true,
            }, { kind: 'information', outcome: 'normal', transformText: false });
          } else {
            deliverReply({
              ...result,
              reply: `${result.reply} ${reply.message}`,
            }, { kind: 'error', outcome: 'failure' });
          }
        });
    } else if (voicePromise) {
      void voicePromise.then((voiceResult) => {
        const override = voiceResult.toneKind === 'completed'
          ? { kind: 'completed' as ToneResponseKind, outcome: 'completed' as ToneOutcome }
          : voiceResult.toneKind === 'confirmation'
            ? { kind: 'irreversible-confirmation' as ToneResponseKind, outcome: 'confirmation-required' as ToneOutcome }
            : voiceResult.toneKind === 'error'
              ? { kind: 'error' as ToneResponseKind, outcome: 'failure' as ToneOutcome }
              : { kind: 'information' as ToneResponseKind, outcome: 'normal' as ToneOutcome };
        timers.current.push(window.setTimeout(
          () => deliverReply({ ...result, reply: voiceResult.reply }, override), 250));
      }).catch(() => {
        timers.current.push(window.setTimeout(() => deliverReply({
          ...result,
          reply: 'Non sono riuscito a completare il comando. Non ho cambiato dati: riprova o usa i pulsanti.',
        }, { kind: 'error', outcome: 'failure' }), 250));
      });
    } else {
      timers.current.push(window.setTimeout(
        () => deliverReply(result, voiceToneOverride ?? undefined), 450));
    }
  };
  sendChatRef.current = sendChat;

  const localAiIndicator = deriveLocalAiIndicator({
    enabled: localAiSettings.enabled,
    checking: localAiChecking,
    busy: localAiBusy,
    connection: localAiConnection,
    lastSuccessAt: localAiLastSuccessAt,
    now: localAiNow,
  });
  const microArchiveItems = filterMicroArchive({
    query: microSearch,
    category: microCategoryFilter,
    lot: microLotFilter,
    view: microArchiveView,
    favorites: microFavorites,
    recent: microRecent,
  });
  const microVisibleItems = microArchiveItems.slice(0, microVisibleCount);
  const microLotCounts = microArchiveCounts();
  const microCategoryCounts = new Map(MICRO_CATEGORIES.map((category) => [
    category.id,
    MICRO_INTERACTIONS.filter((item) => item.category === category.id).length,
  ]));
  const openLocalAiFromBadge = () => {
    markActivity();
    setPanel('chat');
    setSheetUi(null);
    if (!localAiCheckingRef.current && !localAiBusyRef.current) {
      void checkLocalAi();
    }
  };

  return (
    <main
      ref={appRef}
      className={`app${panel ? ' panel-open' : ''}${speaking ? ' speaking' : ''}${dockVisible ? '' : ' dock-hidden'}${!pwaOnline || pwaUpdateReady ? ' pwa-alert' : ''}${panel === 'studio' && studioStanzeWindow ? ' stanze-aperte' : ''}`}
      onPointerDown={handleOutsidePointer}
      onKeyDown={markActivity}
      onFocusCapture={markActivity}
      onInputCapture={markActivity}
    >
      {/* Avatar layer: always large in the foreground. In portrait the
          discreet panel overlays only the empty lower area while the
          character rises at the same size; it does not shrink the stage. */}
      <section className="avatar-stage" aria-label="Robottino">
        <AvatarFrame
          key={avatarReloadKey}
          ref={avatarRef}
          view={view}
          character={selectedCharacter}
          onCharacterResult={({ character, applied }) => {
            const label = CHARACTER_BUTTONS.find((item) => item.id === character)?.label ?? character;
            // Ignore late acknowledgements for a selection that has already
            // been superseded by a newer tap.
            if (character !== selectedCharacter) return;
            if (applied) {
              setAppliedCharacter(character);
              setCharacterStatus(`${label} attivo`);
              try { localStorage.setItem(CHARACTER_STORAGE_KEY, character); } catch { /* storage opzionale */ }
            } else {
              setAppliedCharacter(null);
              setCharacterStatus(`Non riesco ad applicare ${label}. Riprova.`);
            }
          }}
          onViewChange={handleViewChange}
          showSheetControls={sheetUi !== null}
          speaking={speaking}
          onOutsideTap={closeFromOutside}
          onActivity={markActivity}
          onStudioPreset={applyStudioPreset}
          onRestorePreset={restoreStudioPreset}
          onStudioObject={(objectId) => {
            if (panel === 'studio') {
              setStudioSceneObjectRequest((previous) => ({ id: objectId, nonce: (previous?.nonce ?? 0) + 1 }));
            }
          }}
          onStanzaEvent={(tipo) => setStanzeEvent((previous) => ({ tipo, nonce: (previous?.nonce ?? 0) + 1 }))}
          onStanzaMove={(x, z) => {
            avatarRef.current?.sendAssistantCommand({ type: 'stanza-vai-a', x, z });
          }}
          panelOpen={speaking ? false : panel === 'studio' && studioStanzeWindow ? 'stanze' : panel === 'chat' || panel === 'personaggi' || panel === 'altro' || panel === 'organizza' || panel === 'benessere' || panel === 'fotocamera' || panel === 'dati' || panel === 'studio' ? 'chat' : panel !== null}
        />
      </section>

      <PwaStatus
        mode="alerts"
        onOnlineChange={setPwaOnline}
        onUpdateReadyChange={setPwaUpdateReady}
        onUpdateStateChange={(state) => {
          if (state === 'installing') activateMicroById('system.update-progress', true);
          else if (state === 'completed') activateMicroById('system.update-complete', true);
          else if (state === 'ready') activateMicroById('system.update', true);
        }}
        onInstallStateChange={() => activateMicroById('system.app-install', true)}
      />

      <button
        type="button"
        className={`local-ai-indicator is-${localAiIndicator.state}`}
        data-local-ai-state={localAiIndicator.state}
        aria-label={localAiIndicator.ariaLabel}
        aria-live="polite"
        title="Tocca per aprire Chat e controllare l’IA locale"
        onClick={openLocalAiFromBadge}
      >
        <span className="connection-status-dot" aria-hidden="true" />
      </button>

      {timerRemainingMs > 0 && (
        <div className={`robottino-timer-pill${timerRunning ? '' : ' is-paused'}`} role="status" aria-live="polite">
          <span className="robottino-timer-time">{formatTimerRemaining(timerRemainingMs)}</span>
          {timerLabel && <span className="robottino-timer-label">{timerLabel}</span>}
          <button
            type="button"
            onClick={() => {
              if (timerRunning && timerEndAtRef.current) {
                const left = Math.max(0, timerEndAtRef.current - Date.now());
                timerEndAtRef.current = null;
                setTimerRemainingMs(left);
                setTimerRunning(false);
              } else if (timerRemainingMs > 0) {
                timerEndAtRef.current = Date.now() + timerRemainingMs;
                setTimerRunning(true);
              }
            }}
          >
            {timerRunning ? 'Pausa' : 'Riprendi'}
          </button>
          <button
            type="button"
            aria-label="Ferma timer"
            onClick={() => {
              timerEndAtRef.current = null;
              setTimerRunning(false);
              setTimerRemainingMs(0);
              setTimerLabel('');
            }}
          >
            Stop
          </button>
        </div>
      )}

      <button
        type="button"
        className={`app-mode-toggle is-${appMode}`}
        aria-label={appMode === 'adulti' ? 'Modalità Adulti attiva, tocca per passare a Insieme' : 'Modalità Insieme attiva, tocca per passare a Adulti'}
        onClick={handleModeToggle}
      >
        {appMode === 'adulti' ? 'Adulti' : 'Insieme'}
      </button>
      <span className="app-version" aria-label={`Versione ${__APP_VERSION__}`}>v{__APP_VERSION__}</span>
      {adultGateOpen && (
        <section className="panel adult-gate" role="alertdialog" aria-label="Passaggio a modalità Adulti">
          <strong>{adultPinSet ? 'Modalità Adulti' : 'Crea il PIN adulto'}</strong>
          <p>{adultPinSet
            ? 'Inserisci il PIN adulto. L’app si apre sempre in Insieme, così la bambina non trova contenuti da grandi.'
            : 'Scegli un PIN da 4 a 8 cifre: servirà ogni volta per passare da Insieme ad Adulti. Se lo dimentichi, va cancellato dai dati del sito.'}</p>
          <label>
            PIN
            <input type="password" inputMode="numeric" autoComplete="off"
              value={adultPinDraft} onChange={(e) => setAdultPinDraft(e.target.value.replace(/\D/g, '').slice(0, 8))} />
          </label>
          {!adultPinSet && (
            <label>
              Ripeti PIN
              <input type="password" inputMode="numeric" autoComplete="off"
                value={adultPinConfirm} onChange={(e) => setAdultPinConfirm(e.target.value.replace(/\D/g, '').slice(0, 8))} />
            </label>
          )}
          {adultGateError && <p role="alert">{adultGateError}</p>}
          <div className="organizer-actions wrap">
            <button type="button" className="on" onClick={() => void submitAdultGate()}>
              {adultPinSet ? 'Entra in Adulti' : 'Salva PIN ed entra'}
            </button>
            <button type="button" onClick={() => setAdultGateOpen(false)}>Resta in Insieme</button>
          </div>
        </section>
      )}

      {panel === 'studio' && studioStanzeWindow && (
        <div className="stanze-frame" aria-hidden="true" />
      )}

      {panel === null && (
        <div className="robottino-objects-dock" role="group" aria-label="Oggetti interattivi vicino a Robottino">
          <button
            type="button"
            onClick={() => {
              timerEndAtRef.current = Date.now() + 5 * 60_000;
              setTimerLabel('Attività');
              setTimerRemainingMs(5 * 60_000);
              setTimerRunning(true);
              avatarRef.current?.sendExpression('felice');
            }}
          >
            <span aria-hidden="true">⏳</span>
            <span>Timer 5m</span>
          </button>
          {appMode === 'adulti' ? (
            <button
              type="button"
              onClick={() => {
                avatarRef.current?.sendExpression('ascolta');
                setPanel('organizza');
              }}
            >
              <span aria-hidden="true">📋</span>
              <span>Agenda</span>
            </button>
          ) : (
            <button
              type="button"
              onClick={() => {
                avatarRef.current?.sendExpression('ascolta');
                setPanel('studio');
              }}
            >
              <span aria-hidden="true">📓</span>
              <span>Studio</span>
            </button>
          )}
          {appMode === 'adulti' && (
            <button
              type="button"
              onClick={() => {
                avatarRef.current?.sendExpression('ascolta');
                setPanel('fotocamera');
              }}
            >
              <span aria-hidden="true">📷</span>
              <span>Occhi</span>
            </button>
          )}
        </div>
      )}

      {continuousDesired && !speaking && (
        <div className="continuous-listening-indicator" role="status" aria-live="polite">
          <span>{continuousNeedsTap
            ? '● Ascolto continuo in pausa'
            : listening ? '● Ascolto continuo' : '● Ascolto continuo in pausa'}</span>
          {continuousNeedsTap ? (
            <button type="button" onClick={startContinuousListening}>Riprendi ascolto</button>
          ) : (
            <button type="button" onClick={() => stopContinuousListening('Ascolto continuo fermato.', true)}>
              Ferma ascolto
            </button>
          )}
        </div>
      )}

      {speaking && (
        <button
          type="button"
          className="speaking-stop"
          aria-label="Ferma voce"
          onClick={stopVoice}
        >
          Ferma voce
        </button>
      )}

      {dueAlert && appMode === 'adulti' && (
        <section className="due-alert" role="alertdialog" aria-label={dueAlert.title}>
          <strong>{dueAlert.title}</strong>
          <p>{dueAlert.text}</p>
          <div className="organizer-actions wrap">
            {dueAlert.kind === 'promemoria' && (
              <>
                <button
                  type="button" className="on"
                  onClick={() => {
                    void applyOrganizerItems(organizerItemsRef.current.map((item) =>
                      item.id === dueAlert.id
                        ? { ...item, done: true, updatedAt: Date.now() } : item));
                    avatarRef.current?.sendMotion('bravo');
                    avatarRef.current?.sendAssistantCommand({ type: 'emotion', value: 'felicita' });
                    dismissDueAlert();
                  }}
                >
                  Fatto
                </button>
                <button
                  type="button"
                  onClick={() => {
                    void applyOrganizerItems(organizerItemsRef.current.map((item) =>
                      item.id === dueAlert.id
                        ? {
                          ...item, dueAt: Date.now() + 10 * 60_000,
                          notifiedAt: undefined, updatedAt: Date.now(),
                        } : item));
                    dismissDueAlert();
                  }}
                >
                  Rimanda 10 minuti
                </button>
              </>
            )}
            <button type="button" onClick={dismissDueAlert}>Chiudi</button>
          </div>
        </section>
      )}

      {panel === 'personaggi' && (
        <section className="panel characters-panel" aria-label="Selezione personaggi">
          <PanelHeader
            title="Personaggi"
            subtitle="Scegli chi vuoi vedere nella scena 3D."
            extra={<span className="characters-count">10 disponibili</span>}
            onClose={closePanel}
          />
          <div className="character-grid">
            {([
              ['robottino', 'Robottino', '🤖'],
              ['gattino', 'Gattino', '🐱'],
              ['orsetto', 'Orsetto', '🧸'],
              ['coniglietto', 'Coniglietto', '🐰'],
              ['principessa', 'Principessa', '👑'],
              ['unicorno', 'Unicorno', '🦄'],
              ['dinosauro', 'Dinosauro', '🦖'],
              ['leoncino', 'Leoncino', '🦁'],
              ['cagnolino', 'Cagnolino', '🐶'],
              ['pulcino', 'Pulcino', '🐤'],
            ] as Array<[CharacterId, string, string]>).map(([id, label, icon]) => (
              <button
                key={id}
                type="button"
                className={`character-card${appliedCharacter === id ? ' on' : ''}${selectedCharacter === id && appliedCharacter !== id ? ' pending' : ''}`}
                aria-pressed={appliedCharacter === id}
                aria-busy={selectedCharacter === id && appliedCharacter !== id}
                onClick={() => {
                  if (selectedCharacter === id && appliedCharacter === id) return;
                  if (selectedCharacter === id) {
                    // Same requested character: allow a manual retry after a failed ACK.
                    avatarRef.current?.sendCharacter(id);
                  } else {
                    setSelectedCharacter(id);
                  }
                  setCharacterStatus(`Applicazione di ${label}…`);
                  clearMicroInteraction(false);
                  markActivity();
                }}
              >
                <span className="character-card-icon" aria-hidden="true">{icon}</span>
                <span className="character-card-name">{label}</span>
                {appliedCharacter === id && <span className="character-card-check" aria-hidden="true">✓</span>}
              </button>
            ))}
          </div>
          <p className="character-status" role="status" aria-live="polite">
            {characterStatus || (appliedCharacter
              ? `${CHARACTER_BUTTONS.find((item) => item.id === appliedCharacter)?.label ?? 'Robottino'} attivo`
              : 'In attesa della conferma del motore 3D…')}
          </p>
        </section>
      )}

      {panel === 'movimenti' && (
        <section className="panel micro-panel" aria-label="Movimenti, espressioni e micro-interazioni">
          <PanelHeader
            title="Movimenti"
            subtitle="Gesti, espressioni e micro-interazioni di Robottino."
            onClose={closePanel}
          />
          <div className="motion-grid" aria-label="Movimenti base">
            {MOTION_BUTTONS.map(({ motion, label }) => (
              <button key={motion} type="button"
                onClick={() => { clearMicroInteraction(false); avatarRef.current?.sendMotion(motion); markActivity(); }}>
                {label}
              </button>
            ))}
          </div>
          <div className="motion-grid expressions" aria-label="Espressioni base">
            {EXPRESSION_BUTTONS.map(({ expression, label }) => (
              <button key={expression} type="button"
                onClick={() => { clearMicroInteraction(false); finalExpressionRef.current = expression; avatarRef.current?.sendExpression(expression); markActivity(); }}>
                {label}
              </button>
            ))}
          </div>
          <div className="micro-heading">
            <strong>Altri movimenti e gesti</strong>
            <span>{microArchiveItems.length} di {MICRO_INTERACTIONS.length}</span>
          </div>
          <input className="micro-search" type="search" value={microSearch}
            onChange={(event) => {
              setMicroSearch(event.target.value);
              resetMicroArchivePage();
              markActivity();
            }}
            placeholder="Cerca nome, comando, categoria, lotto, atlante…" aria-label="Cerca micro-interazione" />
          <div className="micro-filters" aria-label="Filtri archivio micro-interazioni">
            <div className="micro-filter-row" role="group" aria-label="Vista archivio">
              {([
                ['all', `Tutti ${MICRO_INTERACTIONS.length}`],
                ['favorites', `★ Preferiti ${microFavorites.length}`],
                ['recent', `Recenti ${microRecent.length}`],
              ] as Array<[MicroArchiveView, string]>).map(([view, label]) => (
                <button key={view} type="button" data-micro-view={view}
                  className={microArchiveView === view ? 'on' : ''}
                  aria-pressed={microArchiveView === view}
                  onClick={() => {
                    setMicroArchiveView(view);
                    resetMicroArchivePage();
                    markActivity();
                  }}>
                  {label}
                </button>
              ))}
            </div>
            <div className="micro-filter-row" role="group" aria-label="Filtro lotto">
              <button type="button" data-micro-lot="all"
                className={microLotFilter === 'all' ? 'on' : ''}
                aria-pressed={microLotFilter === 'all'}
                onClick={() => {
                  setMicroLotFilter('all');
                  resetMicroArchivePage();
                  markActivity();
                }}>
                Tutti i lotti
              </button>
              {MICRO_LOTS.map((lot) => (
                <button key={lot.id} type="button" data-micro-lot={lot.id}
                  className={microLotFilter === lot.id ? 'on' : ''}
                  aria-pressed={microLotFilter === lot.id}
                  title={lot.description}
                  onClick={() => {
                    setMicroLotFilter(lot.id);
                    resetMicroArchivePage();
                    markActivity();
                  }}>
                  {lot.label} · {microLotCounts[lot.id]}
                </button>
              ))}
            </div>
            <label className="micro-category-filter">
              <span>Categoria</span>
              <select value={microCategoryFilter} aria-label="Filtra categoria micro-interazioni"
                onChange={(event) => {
                  setMicroCategoryFilter(event.target.value as MicroCategory | 'all');
                  resetMicroArchivePage();
                  markActivity();
                }}>
                <option value="all">Tutte le categorie · {MICRO_INTERACTIONS.length}</option>
                {MICRO_CATEGORIES.map((category) => (
                  <option key={category.id} value={category.id}>
                    {category.label} · {microCategoryCounts.get(category.id) ?? 0}
                  </option>
                ))}
              </select>
            </label>
            <p className="micro-count" role="status">
              Mostro {microVisibleItems.length} di {microArchiveItems.length} filtrati.
              Preferiti e recenti restano solo su questo dispositivo.
            </p>
          </div>
          <div className="micro-groups">
            {microArchiveItems.length === 0 && (
              <p className="micro-empty">
                Nessuno stato con questi filtri. Prova “Tutti”, un altro lotto o cancella la ricerca.
              </p>
            )}
            {MICRO_CATEGORIES.map((category) => {
              const items = microVisibleItems.filter((item) => item.category === category.id);
              if (!items.length) return null;
              return (
                <div key={category.id} className="micro-group">
                  <h3>{category.label} · {microCategoryCounts.get(category.id) ?? 0}</h3>
                  <div className="micro-grid">
                    {items.map((item) => {
                      const favorite = microFavorites.includes(item.id);
                      return (
                        <div key={item.id} className="micro-card">
                          <button type="button" data-micro-id={item.id}
                            className={activeMicroId === item.id ? 'on' : ''}
                            aria-pressed={activeMicroId === item.id}
                            title={`${item.description} Comando: “${item.commands[0]}”`}
                            onClick={() => {
                              activateMicroInteraction(item, { force: true, recordRecent: true });
                              markActivity();
                              window.setTimeout(() => setPanel(null), 320);
                            }}>
                            <span>{item.name}</span>
                            <small>
                              Lotto {item.lot} · {category.label} · “{item.commands[0]}” · {item.status}
                            </small>
                          </button>
                          <button type="button" className={`micro-favorite${favorite ? ' on' : ''}`}
                            data-micro-favorite={item.id}
                            aria-pressed={favorite}
                            aria-label={`${favorite ? 'Togli dai' : 'Aggiungi ai'} preferiti: ${item.name}`}
                            title={favorite ? 'Togli dai preferiti locali' : 'Aggiungi ai preferiti locali'}
                            onClick={() => toggleMicroFavorite(item.id)}>
                            {favorite ? '★' : '☆'}
                          </button>
                        </div>
                      );
                    })}
                  </div>
                </div>
              );
            })}
            {microVisibleItems.length < microArchiveItems.length && (
              <button type="button" className="micro-more"
                onClick={() => {
                  setMicroVisibleCount((count) => count + MICRO_ARCHIVE_PAGE);
                  markActivity();
                }}>
                Mostra altri {Math.min(MICRO_ARCHIVE_PAGE, microArchiveItems.length - microVisibleItems.length)} stati
              </button>
            )}
          </div>
        </section>
      )}

      {(panel === 'chat' || visitedPanels.includes('chat')) && (
        <div className="panel-shell" hidden={panel !== 'chat'}>
          <Suspense fallback={<section className="panel" aria-label="Chat con Robottino"><p role="status">Carico…</p></section>}>
        <AssistantPanel
          onClose={closePanel}
          messages={messages}
          thinking={thinking}
          draft={draft}
          onDraftChange={setDraft}
          onSend={(text) => sendChat(text)}
          voiceSettings={voiceSettings}
          onVoiceSettingsChange={(next) => updateVoiceSettings(
            next,
            next.enabled && !voiceSettings.enabled,
          )}
          synthesisSupported={Boolean(speechRef.current?.supported)}
          recognitionSupported={Boolean(recognitionRef.current?.supported)}
          italianVoices={italianVoices(voices)}
          speaking={speaking}
          listening={listening}
          continuousListening={continuousDesired}
          continuousNeedsTap={continuousNeedsTap}
          onToggleContinuousListening={toggleContinuousListening}
          voiceStatus={voiceStatus}
          onToggleListening={toggleListening}
          onStopVoice={stopVoice}
          memories={memories}
          memorySettings={memorySettings}
          memoryBackend={memoryBackend}
          pendingProposal={pendingProposal}
          onConfirmProposal={() => { void confirmProposal(); }}
          onCancelProposal={cancelProposal}
          onToggleHistory={toggleHistory}
          onEditMemory={(id, text) => {
            const valid = validateMemoryText(text);
            if (!valid.ok) return valid.error;
            const duplicate = memoriesRef.current.some((r) => r.id !== id
              && normalizeMemoryText(r.text) === normalizeMemoryText(valid.text));
            if (duplicate) return 'Esiste già un ricordo uguale.';
            void applyMemories(memoriesRef.current.map((r) =>
              r.id === id ? { ...r, text: valid.text, updatedAt: Date.now() } : r));
            return null;
          }}
          onDeleteMemory={(id) => {
            void applyMemories(memoriesRef.current.filter((r) => r.id !== id));
          }}
          onClearHistory={() => {
            storedMessagesRef.current = [];
            setHistoryCount(0);
            setMessages([]);
            void memoryStoreRef.current?.clearHistory();
          }}
          onClearAllMemory={() => {
            storedMessagesRef.current = [];
            setHistoryCount(0);
            memoriesRef.current = [];
            setMemories([]);
            setMessages([]);
            cancelProposal();
            void memoryStoreRef.current?.clearAll();
          }}
          onExportMemory={() => {
            const data = buildExport(memoriesRef.current, memorySettingsRef.current);
            const blob = new Blob([JSON.stringify(data, null, 2)], { type: 'application/json' });
            const url = URL.createObjectURL(blob);
            const link = document.createElement('a');
            link.href = url;
            link.download = 'robottino-memoria.json';
            link.click();
            activateMicroById('system.exporting', true);
            window.setTimeout(() => URL.revokeObjectURL(url), 1000);
          }}
          onImportMemory={async (file) => {
            const parsed = parseImport(await file.text(), memoriesRef.current);
            if (!parsed.ok) {
              activateMicroById('system.retry', true);
              return parsed.error;
            }
            if (parsed.added.length) {
              await applyMemories([...memoriesRef.current, ...parsed.added]);
            }
            activateMicroById('system.importing', true);
            return `Import completato: ${parsed.added.length} ricordi aggiunti, ${parsed.skipped} saltati (duplicati o limite). Nulla è stato sovrascritto.`;
          }}
          localAiSettings={localAiSettings}
          localAiStatus={localAiStatus}
          localAiChecking={localAiChecking}
          localAiBusy={localAiBusy}
          onLocalAiSettingsChange={updateLocalAiSettings}
          onCheckLocalAi={() => { void checkLocalAi(); }}
          onStopLocalAiCheck={stopLocalAiCheck}
          onStopLocalAi={stopLocalAi}
          sensitiveSettingsAllowed={appMode === 'adulti'}
        />
          </Suspense>
        </div>
      )}

      {appMode === 'adulti' && (panel === 'organizza' || visitedPanels.includes('organizza')) && (
        <div className="panel-shell" hidden={panel !== 'organizza'}>
          <Suspense fallback={<section className="panel" aria-label="Organizza"><p role="status">Carico…</p></section>}>
        <OrganizerPanel
          onClose={closePanel}
          items={organizerItems}
          backend={organizerBackend}
          settings={organizerSettings}
          notificationPermission={notificationPermission}
          onAdd={addOrganizerItem}
          onUpdate={updateOrganizerItem}
          onDelete={(id) => {
            void applyOrganizerItems(organizerItemsRef.current.filter((item) => item.id !== id));
          }}
          onToggleDone={(target) => {
            const nextDone = !target.done;
            void applyOrganizerItems(organizerItemsRef.current.map((item) =>
              item.id === target.id
                ? { ...item, done: nextDone, updatedAt: Date.now() } : item));
            if (nextDone) {
              const sameList = organizerItemsRef.current.filter((item) =>
                item.id !== target.id && target.listName
                && item.listName === target.listName);
              const listCompleted = Boolean(target.listName)
                && sameList.length > 0 && sameList.every((item) => item.done);
              activateMicroById(
                listCompleted ? 'routine.list-done' : 'routine.activity-done', true);
              setView('personalizzazione');
              avatarRef.current?.sendMotion('bravo');
              avatarRef.current?.sendExpression('felice');
              avatarRef.current?.sendAssistantCommand({ type: 'emotion', value: 'felicita' });
              avatarRef.current?.sendAssistantCommand({
                type: 'comic-text', robot: `Fatto: ${target.text}. Bravo!`, user: '',
              });
            }
          }}
          onPauseTimer={(target) => {
            const remaining = Math.max(1, Math.ceil(((target.dueAt ?? Date.now()) - Date.now()) / 1000));
            void applyOrganizerItems(organizerItemsRef.current.map((item) =>
              item.id === target.id
                ? { ...item, pausedRemainingSec: remaining, dueAt: undefined, updatedAt: Date.now() }
                : item));
          }}
          onResumeTimer={(target) => {
            const remaining = target.pausedRemainingSec ?? target.durationSec ?? 60;
            void applyOrganizerItems(organizerItemsRef.current.map((item) =>
              item.id === target.id
                ? {
                  ...item, dueAt: Date.now() + remaining * 1000,
                  pausedRemainingSec: undefined, notifiedAt: undefined,
                  done: false, updatedAt: Date.now(),
                } : item));
          }}
          onExport={() => {
            const data = buildOrganizerExport(organizerItemsRef.current, organizerSettingsRef.current);
            const blob = new Blob([JSON.stringify(data, null, 2)], { type: 'application/json' });
            const url = URL.createObjectURL(blob);
            const link = document.createElement('a');
            link.href = url;
            link.download = 'robottino-organizzatore.json';
            link.click();
            activateMicroById('system.exporting', true);
            window.setTimeout(() => URL.revokeObjectURL(url), 1000);
          }}
          onImport={async (file) => {
            const parsed = parseOrganizerImport(await file.text(), organizerItemsRef.current);
            if (!parsed.ok) {
              activateMicroById('system.retry', true);
              return parsed.error;
            }
            if (parsed.added.length) {
              await applyOrganizerItems([...organizerItemsRef.current, ...parsed.added]);
            }
            activateMicroById('system.importing', true);
            return `Import completato: ${parsed.added.length} elementi aggiunti, ${parsed.skipped} saltati (duplicati o limite). Nulla è stato sovrascritto.`;
          }}
          onRequestNotifications={requestNotifications}
          onDisableNotifications={disableNotifications}
        />
          </Suspense>
        </div>
      )}

      {appMode === 'adulti' && (panel === 'benessere' || visitedPanels.includes('benessere')) && (
        <div className="panel-shell" hidden={panel !== 'benessere'}>
          <Suspense fallback={<section className="panel" aria-label="Benessere"><p role="status">Carico…</p></section>}>
        <WellbeingPanel
          onClose={closePanel}
          state={wellbeing}
          game={game}
          gameMessage={gameMessage}
          voiceEnabled={voiceSettings.enabled}
          onStateChange={applyWellbeing}
          onStartGame={(kind) => {
            const msg = startGame(kind);
            wellbeingCue('think', msg);
          }}
          onGameAnswer={(text) => {
            const answered = answerGame(text);
            if (answered) wellbeingCue(answered.won ? 'win' : 'think', answered.reply);
          }}
          onStopGame={() => {
            setActiveGame(null, 'Gioco fermato.');
            wellbeingCue('calm', 'Va bene, gioco fermato.');
          }}
          onAvatarCue={wellbeingCue}
          onSpeak={(text) => {
            if (voiceSettingsRef.current.enabled) {
              finalExpressionRef.current = 'calmo';
              speakReply(text, voiceSettingsRef.current, toneFor('wellbeing'));
            }
          }}
          onStopSpeech={() => speechRef.current?.stop()}
          onHabitToggle={habitToggle}
          onExport={() => {
            const data = buildWellbeingExport(wellbeingRef.current);
            const blob = new Blob([JSON.stringify(data, null, 2)], { type: 'application/json' });
            const url = URL.createObjectURL(blob);
            const link = document.createElement('a');
            link.href = url;
            link.download = 'robottino-benessere.json';
            link.click();
            activateMicroById('system.exporting', true);
            window.setTimeout(() => URL.revokeObjectURL(url), 1000);
          }}
          onImport={async (file) => {
            const parsed = parseWellbeingImport(await file.text(), wellbeingRef.current.backend);
            if (!parsed.ok) {
              activateMicroById('system.retry', true);
              return parsed.error;
            }
            applyWellbeing(parsed.state);
            activateMicroById('system.importing', true);
            return 'Import benessere completato: personalità, routine, diario e punteggi sostituiti dal file. Memoria e Organizza intatti.';
          }}
          onClearMood={() => applyWellbeing({ ...wellbeingRef.current, mood: [] })}
          onClearAll={() => {
            const fresh = defaultState(wellbeingRef.current.backend);
            applyWellbeing(fresh);
            setActiveGame(null, '');
            // Stop opt-in habit reminders too: settings are back to off.
            void applyOrganizerItems(organizerItemsRef.current.filter(
              (item) => !(item.kind === 'promemoria' && !item.done && !item.notifiedAt
                && (item.text === WATER_REMINDER_TEXT || item.text === MOVEMENT_REMINDER_TEXT))));
          }}
        />
          </Suspense>
        </div>
      )}

      {appMode === 'adulti' && (panel === 'fotocamera' || visitedPanels.includes('fotocamera')) && (
        <div className="panel-shell" hidden={panel !== 'fotocamera'}>
          <Suspense fallback={<section className="panel" aria-label="Fotocamera"><p role="status">Carico…</p></section>}>
      <CameraPanel
        onClose={closePanel}
        active={panel === 'fotocamera'}
        deleteNonce={cameraDeleteNonce}
        analyzeNonce={cameraAnalyzeNonce}
        requestedFacing={cameraRequestedFacing}
        requestedFacingNonce={cameraRequestedFacingNonce}
        onPhotoPresence={(present) => { cameraPhotoPresentRef.current = present; setCameraPhotoPresent(present); }}
        onAvatarCue={cameraCue}
      />
          </Suspense>
        </div>
      )}

      {appMode === 'adulti' && (panel === 'dati' || visitedPanels.includes('dati')) && (
        <div className="panel-shell" hidden={panel !== 'dati'}>
        <Suspense fallback={<section className="panel data-panel" aria-label="Dati e privacy"><p role="status">Carico Dati e privacy…</p></section>}>
          <DataPanel
            onClose={closePanel}
            refreshKey={dataRefreshKey}
            inventory={{
              memories: memories.length,
              memoryBytes: jsonBytes({ memories, settings: memorySettings }),
              history: historyCount,
              organizer: organizerItems.length,
              organizerBytes: jsonBytes({ items: organizerItems, settings: organizerSettings }),
              wellbeingBytes: jsonBytes(wellbeing),
              routine: wellbeing.morning.length + wellbeing.evening.length,
              mood: wellbeing.mood.length,
              voiceBytes: jsonBytes(voiceSettings),
              memoryBackend: memoryBackend === 'indexeddb' ? 'IndexedDB' : 'fallback locale',
              organizerBackend: organizerBackend === 'indexeddb' ? 'IndexedDB' : 'fallback locale',
              wellbeingBackend: wellbeing.backend === 'indexeddb' ? 'IndexedDB' : 'fallback locale',
              notificationPermission,
              cameraPhotoPresent,
            }}
            onExport={exportUnifiedBackup}
            onPreviewImport={previewUnifiedBackup}
            onApplyImport={applyUnifiedBackup}
            onDelete={deleteDataCategory}
          />
        </Suspense>
        </div>
      )}

      {(panel === 'studio' || visitedPanels.includes('studio')) && (
        <div className="panel-shell" hidden={panel !== 'studio'}>
          <Suspense fallback={<section className="panel" aria-label="Studio"><p role="status">Carico Studio…</p></section>}>
            <StudioPanel
              onClose={closePanel}
              voiceEnabled={voiceSettings.enabled}
              onSpeak={(text) => {
                finalExpressionRef.current = 'calmo';
                speakReply(text, voiceSettingsRef.current, toneFor('wellbeing'));
              }}
              onStopSpeech={() => speechRef.current?.stop()}
              onAvatarCue={(motion, expression) => {
                // Resta nella scheda Animazioni: è quella che disegna la stanza 3D.
                setSheetUi(null);
                finalExpressionRef.current = expression;
                avatarRef.current?.sendExpression(expression);
                if (motion) avatarRef.current?.sendMotion(motion);
              }}
              onEnvironment={(background, environmentId, stanzaMode) => {
                setStudioSceneStanzaMode(Boolean(stanzaMode));
                snapshotVoiceUndo('ambiente Studio');
                // Scelta salvata senza cambiare scheda: la stanza 3D resta visibile.
                writeChoicesPatch({
                  backgroundMode: 'galleria', backgroundGallery: background,
                  backgroundFit: 'cover', sceneSize: 'automatica',
                });
                setStudioSceneEnvironment(environmentId);
              }}
              sceneObjectRequest={studioSceneObjectRequest}
              onSceneObjectHandled={() => setStudioSceneObjectRequest(null)}
              stanzaRequest={stanzeRequest}
              onStanzaRequestHandled={() => setStanzeRequest(null)}
              stanzaEvent={stanzeEvent}
              onStanzaEventHandled={() => setStanzeEvent(null)}
              onStanzaAction={(objectId: string, azioneId: AzioneStanzaId) => {
                avatarRef.current?.sendAssistantCommand({ type: 'stanza-azione', objectId, azioneId });
              }}
              onStanzaCancel={() => avatarRef.current?.sendAssistantCommand({ type: 'stanza-annulla' })}
              onStanzaTimeout={() => avatarRef.current?.sendAssistantCommand({ type: 'stanza-tempo-scaduto' })}
              onStanzaCenter={() => avatarRef.current?.sendAssistantCommand({ type: 'stanza-centro' })}
              onStanzeWindowChange={setStudioStanzeWindow}
              onLampada={(evening) => {
                snapshotVoiceUndo('lampada Biblioteca');
                applyPersonalizationPatch(evening
                  ? { backgroundMode: 'stanza', roomLight: 'notte', sceneSize: 'automatica' }
                  : { backgroundMode: 'galleria', backgroundGallery: 'biblioteca-elegante', backgroundFit: 'cover', sceneSize: 'automatica' });
              }}
            />
          </Suspense>
        </div>
      )}

      {panel === 'altro' && (
        <section className="panel altro-panel" aria-label="Altre funzioni">
          <PanelHeader title="Altro" onClose={closePanel} />
          <div className="altro-grid">
            <button type="button" onClick={() => togglePanel('studio')}>Studio: storie e aiuto</button>
            <button type="button" className={sheetUi === 'animazioni' ? 'on' : ''} aria-pressed={sheetUi === 'animazioni'} onClick={() => toggleSheet('animazioni')}>Animazioni</button>
            {appMode === 'adulti' && (
              <>
                <button type="button" onClick={() => togglePanel('organizza')}>Organizza</button>
                <button type="button" onClick={() => togglePanel('benessere')}>Benessere</button>
                <button type="button" onClick={() => togglePanel('fotocamera')}>Fotocamera</button>
                <button type="button" onClick={() => togglePanel('dati')}>Dati</button>
                <button type="button" onClick={applyStudioPreset}>Studio moderno</button>
                <button type="button" disabled={!studioSnapshot} onClick={restoreStudioPreset}>Ripristina precedente</button>
              </>
            )}
          </div>
          {appMode !== 'adulti' && (
            <p className="altro-note">
              Organizza, Benessere, Fotocamera e Dati si aprono in modalità Adulti.
            </p>
          )}
          <PwaStatus mode="full" />
        </section>
      )}

      {!dockVisible && !speaking && (
        <button type="button" className="dock-handle" aria-label="Mostra comandi" onClick={() => { markActivity(); setDockVisible(true); }}>
          <span aria-hidden="true" />
        </button>
      )}

      <footer className="bottom-bar" aria-label="Comandi principali">
        <button type="button" className={panel === 'chat' ? 'on' : ''} aria-pressed={panel === 'chat'} onClick={() => togglePanel('chat')}>Chat</button>
        <button type="button" className={panel === 'personaggi' ? 'on' : ''} aria-pressed={panel === 'personaggi'} onClick={() => togglePanel('personaggi')}>Personaggi</button>
        <button type="button" className={panel === 'movimenti' ? 'on' : ''} aria-pressed={panel === 'movimenti'} onClick={() => togglePanel('movimenti')}>Movimenti</button>
        <button type="button" className={sheetUi === 'personalizzazione' ? 'on' : ''} aria-pressed={sheetUi === 'personalizzazione'} onClick={() => toggleSheet('personalizzazione')}>Aspetto</button>
        <button type="button" className={panel === 'altro' || panel === 'organizza' || panel === 'benessere' || panel === 'fotocamera' || panel === 'dati' || panel === 'studio' || sheetUi === 'animazioni' ? 'on' : ''} aria-pressed={panel === 'altro'} onClick={() => togglePanel('altro')}>Altro</button>
      </footer>
    </main>
  );
}
