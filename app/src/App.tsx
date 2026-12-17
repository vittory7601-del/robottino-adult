import { useEffect, useRef, useState } from 'react';
import AvatarFrame, {
  type AvatarHandle,
  type AvatarView,
  type Expression,
  type Motion,
} from './avatar/AvatarFrame';
import AssistantPanel from './assistant/AssistantPanel';
import PwaStatus from './pwa/PwaStatus';
import { interpret, normalize } from './assistant/intents';
import {
  RecognitionController,
  SpeechController,
  isClearTranscript,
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
import OrganizerPanel from './assistant/OrganizerPanel';
import {
  MAX_ORGANIZER_ITEMS, OrganizerStore, buildOrganizerExport, describeDay,
  describeList, findItems, formatDueAt, formatDuration, itemLabel,
  makeOrganizerItem, parseOrganizerCommand, parseOrganizerImport,
  type OrganizerItem, type OrganizerKind, type OrganizerSettings,
} from './assistant/organizer';
import { knowledgeReply } from './assistant/knowledge';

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
];

const EXPRESSION_BUTTONS: { expression: Expression; label: string }[] = [
  { expression: 'felice', label: 'Felice' },
  { expression: 'calmo', label: 'Calmo' },
  { expression: 'sorpreso', label: 'Sorpreso' },
  { expression: 'triste', label: 'Triste' },
  { expression: 'ascolta', label: 'Ascolta' },
  { expression: 'parla', label: 'Parla' },
];

type Panel = 'chat' | 'movimenti' | 'organizza' | null;

interface DueAlert {
  id: string;
  kind: OrganizerKind;
  title: string;
  text: string;
}
type SheetUi = AvatarView | null;

export default function App() {
  const avatarRef = useRef<AvatarHandle>(null);
  const [view, setView] = useState<AvatarView>('animazioni');
  const [panel, setPanel] = useState<Panel>(null);
  const [sheetUi, setSheetUi] = useState<SheetUi>(null);
  const [messages, setMessages] = useState<ChatMessage[]>([]);
  const [thinking, setThinking] = useState(false);
  const [draft, setDraft] = useState('');
  const [voiceSettings, setVoiceSettings] = useState<VoiceSettings>(() => loadVoiceSettings());
  const [voices, setVoices] = useState<VoiceLike[]>([]);
  const [speaking, setSpeaking] = useState(false);
  const [listening, setListening] = useState(false);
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
  const messageId = useRef(0);
  const timers = useRef<number[]>([]);
  const voiceSettingsRef = useRef(voiceSettings);
  const speakingRef = useRef(false);
  const listeningRef = useRef(false);
  const finalExpressionRef = useRef<Expression>('felice');
  const recognitionOutcomeRef = useRef<'none' | 'final' | 'error' | 'cancelled'>('none');
  const sendChatRef = useRef<(text: string, fromVoice?: boolean) => void>(() => undefined);
  const memoryStoreRef = useRef<MemoryStore | null>(null);
  if (!memoryStoreRef.current) memoryStoreRef.current = new MemoryStore();
  const memoriesRef = useRef<MemoryRecord[]>([]);
  const memorySettingsRef = useRef<MemorySettings>({ historyEnabled: false });
  const pendingProposalRef = useRef<PendingProposal | null>(null);
  const pendingConfirmRef = useRef<{ label: string; run: () => Promise<string> } | null>(null);
  const storedMessagesRef = useRef<ChatMessage[]>([]);
  const organizerStoreRef = useRef<OrganizerStore | null>(null);
  if (!organizerStoreRef.current) organizerStoreRef.current = new OrganizerStore();
  const organizerItemsRef = useRef<OrganizerItem[]>([]);
  const organizerSettingsRef = useRef<OrganizerSettings>({ notificationsEnabled: false });
  const dueAlertRef = useRef<DueAlert | null>(null);

  const speechRef = useRef<SpeechController | null>(null);
  if (!speechRef.current) {
    speechRef.current = new SpeechController({
      onStart: () => {
        speakingRef.current = true;
        setSpeaking(true);
        setVoiceStatus('Robottino sta parlando…');
        avatarRef.current?.sendExpression('parla');
      },
      onEnd: (reason) => {
        speakingRef.current = false;
        setSpeaking(false);
        avatarRef.current?.sendExpression(finalExpressionRef.current);
        if (reason === 'stopped') setVoiceStatus('Voce fermata.');
        else if (reason === 'timeout') setVoiceStatus('Voce fermata per sicurezza: il browser non ha segnalato la fine.');
        else if (reason === 'ended') setVoiceStatus('Voce accesa. Tocca “Parla” per una frase, oppure scrivi.');
      },
      onError: (message) => setVoiceStatus(message),
      onVoices: (nextVoices) => setVoices(nextVoices),
    });
  }

  const recognitionRef = useRef<RecognitionController | null>(null);
  if (!recognitionRef.current) {
    recognitionRef.current = new RecognitionController({
      onStart: () => {
        listeningRef.current = true;
        setListening(true);
        setVoiceStatus('Sto ascoltando una frase…');
        setView('personalizzazione');
        setSheetUi(null);
        avatarRef.current?.sendExpression('ascolta');
        avatarRef.current?.sendAssistantCommand({ type: 'emotion', value: 'ascolto' });
      },
      onInterim: (text) => {
        setDraft(text);
        setVoiceStatus('Sto ascoltando…');
      },
      onFinal: (text, confidence) => {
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
      onError: (message) => {
        recognitionOutcomeRef.current = 'error';
        setVoiceStatus(message);
        if (!speakingRef.current) avatarRef.current?.sendExpression('calmo');
      },
      onEnd: () => {
        listeningRef.current = false;
        setListening(false);
        if (recognitionOutcomeRef.current === 'none') {
          setVoiceStatus('Ascolto terminato. Puoi riprovare o scrivere.');
        }
      },
    });
  }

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
    finalExpressionRef.current = 'felice';
    avatarRef.current?.sendMotion(alert.kind === 'timer' ? 'jump' : 'bravo');
    avatarRef.current?.sendExpression('sorpreso');
    avatarRef.current?.sendAssistantCommand({ type: 'emotion', value: 'sorpresa' });
    avatarRef.current?.sendAssistantCommand({
      type: 'comic-text', robot: `${alert.title}: ${alert.text}`, user: '',
    });
    void showSystemNotification(alert);
    if (voiceSettingsRef.current.enabled) {
      speechRef.current?.speak(`${alert.title}. ${alert.text}`, voiceSettingsRef.current);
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
    void applyOrganizerItems(next);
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
    // Fase 4.3: load controllable local memory (separate IndexedDB).
    memoryStoreRef.current?.load().then((state) => {
      memoriesRef.current = state.memories;
      setMemories(state.memories);
      memorySettingsRef.current = state.settings;
      setMemorySettings(state.settings);
      setMemoryBackend(state.backend);
      storedMessagesRef.current = state.messages;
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
    } else if (voiceSettingsRef.current.enabled) {
      setVoiceStatus('Voce accesa. Tocca “Parla” per una frase, oppure scrivi.');
    }
    return () => {
      window.clearInterval(dueTimer);
      timers.current.forEach((timer) => window.clearTimeout(timer));
      speechRef.current?.dispose();
      recognitionRef.current?.cancel();
    };
    // Controllers and initial status are intentionally created once.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const stopVoiceAndListening = () => {
    speechRef.current?.stop();
    if (listeningRef.current) {
      recognitionOutcomeRef.current = 'cancelled';
      recognitionRef.current?.cancel();
    }
  };

  const togglePanel = (next: Exclude<Panel, null>) => {
    if (panel === 'chat' && next !== 'chat') stopVoiceAndListening();
    if (panel === 'chat' && next === 'chat') stopVoiceAndListening();
    setSheetUi(null);
    setPanel((current) => (current === next ? null : next));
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

  const runAction = (action: AssistantAction) => {
    if (action.type === 'motion') avatarRef.current?.sendMotion(action.value);
    else if (action.type === 'expression') avatarRef.current?.sendExpression(action.value);
    else avatarRef.current?.sendAssistantCommand(action);
  };

  const updateVoiceSettings = (next: VoiceSettings, announce = false) => {
    const saved = saveVoiceSettings(next);
    voiceSettingsRef.current = saved;
    setVoiceSettings(saved);
    if (!saved.enabled) {
      speechRef.current?.stop();
      setVoiceStatus('Voce spenta. Le risposte restano scritte in chat e nel fumetto.');
      return;
    }
    if (!speechRef.current?.supported) {
      setVoiceStatus('Sintesi vocale non supportata da questo browser: le risposte restano scritte.');
      return;
    }
    setVoiceStatus('Voce accesa. Tocca “Parla” per una frase, oppure scrivi.');
    if (announce) {
      setView('personalizzazione');
      setSheetUi(null);
      finalExpressionRef.current = 'felice';
      avatarRef.current?.sendAssistantCommand({
        type: 'comic-text', robot: 'Voce accesa! Ora posso leggerti le risposte.', user: '',
      });
      avatarRef.current?.sendAssistantCommand({ type: 'emotion', value: 'comprensione' });
      avatarRef.current?.sendExpression('parla');
      speechRef.current.speak('Voce accesa! Ora posso leggerti le risposte.', saved);
    }
  };

  const toggleListening = () => {
    if (listeningRef.current) {
      recognitionOutcomeRef.current = 'cancelled';
      recognitionRef.current?.cancel();
      setVoiceStatus('Ascolto annullato.');
      avatarRef.current?.sendExpression('calmo');
      return;
    }
    if (speakingRef.current) {
      setVoiceStatus('Aspetta che Robottino finisca di parlare: così non ascolta la propria voce.');
      return;
    }
    recognitionOutcomeRef.current = 'none';
    setDraft('');
    recognitionRef.current?.start();
  };

  const stopVoice = () => {
    if (speakingRef.current) speechRef.current?.stop();
    else if (listeningRef.current) toggleListening();
  };

  const persistMessages = (next: ChatMessage[]) => {
    storedMessagesRef.current = next.slice(-100);
    if (memorySettingsRef.current.historyEnabled) {
      memoryStoreRef.current?.saveMessages(storedMessagesRef.current)
        .then((clean) => { storedMessagesRef.current = clean; })
        .catch(() => undefined);
    }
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

  const sendChat = (rawText: string, fromVoice = false) => {
    const text = rawText.trim();
    if (!text || thinking) return;
    // A new typed/quick command interrupts speech and any manual listening.
    // A final voice result only stops recognition gracefully.
    speechRef.current?.stop(false);
    speakingRef.current = false;
    setSpeaking(false);
    if (fromVoice) recognitionRef.current?.stop();
    else if (listeningRef.current) {
      recognitionOutcomeRef.current = 'cancelled';
      recognitionRef.current?.cancel();
    }

    const normalized = normalize(text);
    let suppressSpeech = false;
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
      memoryResult = memReply(`Fatto: ${pending.label}. Personalizzazione e sfondi sono intatti.`, 'calmo');
    } else if (pendingConfirmRef.current && ['no', 'annulla', 'non cancellare'].includes(trimmedNorm)) {
      pendingConfirmRef.current = null;
      memoryResult = memReply('Va bene, non cancello niente.', 'calmo');
    } else {
      // --- Fase 6 organizer commands (same text/voice path) ---
      const orgCommand = parseOrganizerCommand(text);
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
    if (!memoryResult) {
      const name = memoriesRef.current.find((r) => r.kind === 'nome');
      if (name && [' ciao ', ' buongiorno ', ' buonasera ', ' salve '].some((g) => normalized.includes(g))) {
        result = { ...result, reply: `Ciao ${name.text}! ${result.reply.replace(/^Ciao[^!]*!\s*/, '')}` };
      }
    }
    if (!memoryResult && [' zitto ', ' silenzio ', ' ferma voce ', ' fermati voce ', ' stop voce ']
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

    const time = new Intl.DateTimeFormat('it-IT', { hour: '2-digit', minute: '2-digit' }).format(new Date());
    const userMessage: ChatMessage = { id: ++messageId.current, role: 'user', text, time };
    setMessages((prev) => {
      const next = [...prev.slice(-99), userMessage];
      if (!skipPersist) persistMessages(next);
      return next;
    });
    setThinking(true);
    const shouldSpeak = voiceSettingsRef.current.enabled && !suppressSpeech;
    if (result.needsPersonalisation || shouldSpeak) {
      // Backgrounds/comic/symbols live in Personalizzazione; switch there
      // while keeping sheet controls hidden and the chat panel discreet.
      setView('personalizzazione');
      setSheetUi(null);
    }
    avatarRef.current?.sendExpression('ascolta');
    if (result.needsPersonalisation || shouldSpeak) {
      avatarRef.current?.sendAssistantCommand({ type: 'emotion', value: 'ascolto' });
    }
    timers.current.push(window.setTimeout(() => {
      const replyTime = new Intl.DateTimeFormat('it-IT', { hour: '2-digit', minute: '2-digit' }).format(new Date());
      setMessages((prev) => {
        const next = [...prev.slice(-99),
          { id: ++messageId.current, role: 'robot' as const, text: result.reply, time: replyTime }];
        if (!skipPersist) persistMessages(next);
        return next;
      });
      setThinking(false);
      finalExpressionRef.current = result.expression;
      result.actions.forEach(runAction);
      if (!result.actions.some((action) => action.type === 'emotion')) {
        avatarRef.current?.sendAssistantCommand({ type: 'emotion', value: 'comprensione' });
      }
      // Comic text synchronises with the reply. The bubble itself is shown
      // only if Betty enabled it, or explicitly asked to show it above.
      avatarRef.current?.sendAssistantCommand({ type: 'comic-text', robot: result.reply, user: text });
      avatarRef.current?.sendExpression('parla');
      const spoken = shouldSpeak
        ? speechRef.current?.speak(result.reply, voiceSettingsRef.current)
        : false;
      if (!spoken) {
        timers.current.push(window.setTimeout(
          () => avatarRef.current?.sendExpression(result.expression), 1500));
      }
    }, 450));
  };
  sendChatRef.current = sendChat;

  return (
    <main className={`app${panel ? ' panel-open' : ''}`}>
      {/* Avatar layer: always large in the foreground. In portrait the
          discreet panel overlays only the empty lower area while the
          character rises at the same size; it does not shrink the stage. */}
      <section className="avatar-stage" aria-label="Robottino">
        <AvatarFrame
          ref={avatarRef}
          view={view}
          onViewChange={handleViewChange}
          showSheetControls={sheetUi !== null}
          panelOpen={panel === 'chat' || panel === 'organizza' ? 'chat' : panel !== null}
        />
      </section>

      <PwaStatus />

      {dueAlert && (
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

      {panel === 'movimenti' && (
        <section className="panel" aria-label="Movimenti ed espressioni">
          <div className="panel-row">
            {MOTION_BUTTONS.map(({ motion, label }) => (
              <button
                key={motion}
                type="button"
                onClick={() => avatarRef.current?.sendMotion(motion)}
              >
                {label}
              </button>
            ))}
          </div>
          <div className="panel-row">
            {EXPRESSION_BUTTONS.map(({ expression, label }) => (
              <button
                key={expression}
                type="button"
                onClick={() => avatarRef.current?.sendExpression(expression)}
              >
                {label}
              </button>
            ))}
          </div>
        </section>
      )}

      {panel === 'chat' && (
        <AssistantPanel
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
            setMessages([]);
            void memoryStoreRef.current?.clearHistory();
          }}
          onClearAllMemory={() => {
            storedMessagesRef.current = [];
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
            window.setTimeout(() => URL.revokeObjectURL(url), 1000);
          }}
          onImportMemory={async (file) => {
            const parsed = parseImport(await file.text(), memoriesRef.current);
            if (!parsed.ok) return parsed.error;
            if (parsed.added.length) {
              await applyMemories([...memoriesRef.current, ...parsed.added]);
            }
            return `Import completato: ${parsed.added.length} ricordi aggiunti, ${parsed.skipped} saltati (duplicati o limite). Nulla è stato sovrascritto.`;
          }}
        />
      )}

      {panel === 'organizza' && (
        <OrganizerPanel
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
            window.setTimeout(() => URL.revokeObjectURL(url), 1000);
          }}
          onImport={async (file) => {
            const parsed = parseOrganizerImport(await file.text(), organizerItemsRef.current);
            if (!parsed.ok) return parsed.error;
            if (parsed.added.length) {
              await applyOrganizerItems([...organizerItemsRef.current, ...parsed.added]);
            }
            return `Import completato: ${parsed.added.length} elementi aggiunti, ${parsed.skipped} saltati (duplicati o limite). Nulla è stato sovrascritto.`;
          }}
          onRequestNotifications={requestNotifications}
          onDisableNotifications={disableNotifications}
        />
      )}

      <footer className="bottom-bar">
        <button
          type="button"
          className={sheetUi === 'animazioni' ? 'on' : ''}
          aria-pressed={sheetUi === 'animazioni'}
          onClick={() => toggleSheet('animazioni')}
        >
          Animazioni
        </button>
        <button
          type="button"
          className={sheetUi === 'personalizzazione' ? 'on' : ''}
          aria-pressed={sheetUi === 'personalizzazione'}
          onClick={() => toggleSheet('personalizzazione')}
        >
          Personalizza
        </button>
        <button
          type="button"
          className={panel === 'movimenti' ? 'on' : ''}
          aria-pressed={panel === 'movimenti'}
          onClick={() => togglePanel('movimenti')}
        >
          Movimenti
        </button>
        <button
          type="button"
          className={panel === 'chat' ? 'on' : ''}
          aria-pressed={panel === 'chat'}
          onClick={() => togglePanel('chat')}
        >
          Chat
        </button>
        <button
          type="button"
          className={panel === 'organizza' ? 'on' : ''}
          aria-pressed={panel === 'organizza'}
          onClick={() => togglePanel('organizza')}
        >
          Organizza
        </button>
      </footer>
    </main>
  );
}
