import { useEffect, useRef, useState } from 'react';
import AvatarFrame, {
  type AvatarHandle,
  type AvatarView,
  type Expression,
  type Motion,
} from './avatar/AvatarFrame';
import AssistantPanel from './assistant/AssistantPanel';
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
  const messageId = useRef(0);
  const timers = useRef<number[]>([]);
  const voiceSettingsRef = useRef(voiceSettings);
  const speakingRef = useRef(false);
  const listeningRef = useRef(false);
  const finalExpressionRef = useRef<Expression>('felice');
  const recognitionOutcomeRef = useRef<'none' | 'final' | 'error' | 'cancelled'>('none');
  const sendChatRef = useRef<(text: string, fromVoice?: boolean) => void>(() => undefined);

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
    let result = interpret(text, messageId.current + 1);
    if ([' zitto ', ' silenzio ', ' ferma voce ', ' fermati voce ', ' stop voce ']
      .some((phrase) => normalized.includes(phrase))) {
      suppressSpeech = true;
      result = {
        reply: 'Va bene, faccio silenzio.',
        actions: [{ type: 'emotion', value: 'comprensione' }],
        expression: 'calmo',
        needsPersonalisation: true,
      };
    } else if (normalized.includes(' attiva voce ') || normalized.includes(' accendi voce ')) {
      const next = { ...voiceSettingsRef.current, enabled: true };
      voiceSettingsRef.current = saveVoiceSettings(next);
      setVoiceSettings(voiceSettingsRef.current);
      result = {
        reply: 'Voce accesa! Ora posso leggerti le risposte.',
        actions: [{ type: 'emotion', value: 'comprensione' }],
        expression: 'felice',
        needsPersonalisation: true,
      };
    } else if (normalized.includes(' disattiva voce ') || normalized.includes(' spegni voce ')) {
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
    } else if (normalized.includes(' parla piu piano ') || normalized.includes(' parla lentamente ')) {
      const next = { ...voiceSettingsRef.current, rate: Math.max(0.7, voiceSettingsRef.current.rate - 0.1) };
      voiceSettingsRef.current = saveVoiceSettings(next);
      setVoiceSettings(voiceSettingsRef.current);
      result = { reply: 'Va bene, parlo più piano.', actions: [], expression: 'calmo', needsPersonalisation: false };
    } else if (normalized.includes(' parla piu veloce ')) {
      const next = { ...voiceSettingsRef.current, rate: Math.min(1.3, voiceSettingsRef.current.rate + 0.1) };
      voiceSettingsRef.current = saveVoiceSettings(next);
      setVoiceSettings(voiceSettingsRef.current);
      result = { reply: 'Va bene, parlo un po’ più veloce.', actions: [], expression: 'felice', needsPersonalisation: false };
    }

    const time = new Intl.DateTimeFormat('it-IT', { hour: '2-digit', minute: '2-digit' }).format(new Date());
    const userMessage: ChatMessage = { id: ++messageId.current, role: 'user', text, time };
    setMessages((prev) => [...prev.slice(-39), userMessage]);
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
      setMessages((prev) => [...prev.slice(-39),
        { id: ++messageId.current, role: 'robot', text: result.reply, time: replyTime }]);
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
        />
      )}

      <footer className="bottom-bar">
        <button
          type="button"
          className={sheetUi === 'animazioni' ? 'on' : ''}
          onClick={() => toggleSheet('animazioni')}
        >
          Animazioni
        </button>
        <button
          type="button"
          className={sheetUi === 'personalizzazione' ? 'on' : ''}
          onClick={() => toggleSheet('personalizzazione')}
        >
          Personalizza
        </button>
        <button
          type="button"
          className={panel === 'movimenti' ? 'on' : ''}
          onClick={() => togglePanel('movimenti')}
        >
          Movimenti
        </button>
        <button
          type="button"
          className={panel === 'chat' ? 'on' : ''}
          onClick={() => togglePanel('chat')}
        >
          Chat
        </button>
      </footer>
    </main>
  );
}
