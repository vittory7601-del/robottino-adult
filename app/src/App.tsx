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

type Panel = 'chat' | 'movimenti' | null;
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

  useEffect(() => {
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
    let skipPersist = false;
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
      const command = parseMemoryCommand(text);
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
    let result = memoryResult ?? interpret(text, messageId.current + 1);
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
          panelOpen={panel === 'chat' ? 'chat' : panel !== null}
        />
      </section>

      <PwaStatus />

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
      </footer>
    </main>
  );
}
