import { useEffect, useRef, useState } from 'react';
import AvatarFrame, {
  type AvatarHandle,
  type AvatarView,
  type Expression,
  type Motion,
} from './avatar/AvatarFrame';
import AssistantPanel from './assistant/AssistantPanel';
import { interpret } from './assistant/intents';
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
  const messageId = useRef(0);
  const timers = useRef<number[]>([]);
  useEffect(() => () => timers.current.forEach((timer) => window.clearTimeout(timer)), []);

  const togglePanel = (next: Exclude<Panel, null>) => {
    setSheetUi(null);
    setPanel((current) => (current === next ? null : next));
  };

  // Fase 3.1 default: ONLY Robottino, large and centred. Sheet tabs appear
  // only when Betty taps Animazioni or Personalizza; tapping the active
  // sheet button again hides its controls without covering the character.
  const toggleSheet = (next: AvatarView) => {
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

  const sendChat = (rawText: string) => {
    const text = rawText.trim();
    if (!text || thinking) return;
    const time = new Intl.DateTimeFormat('it-IT', { hour: '2-digit', minute: '2-digit' }).format(new Date());
    const userMessage: ChatMessage = { id: ++messageId.current, role: 'user', text, time };
    setMessages((prev) => [...prev.slice(-39), userMessage]);
    setThinking(true);
    const result = interpret(text, messageId.current);
    if (result.needsPersonalisation) {
      // Backgrounds/comic live in Personalizzazione; switch there while
      // keeping sheet controls hidden and the discreet chat panel open.
      setView('personalizzazione');
      setSheetUi(null);
    }
    avatarRef.current?.sendExpression('ascolta');
    timers.current.push(window.setTimeout(() => {
      const replyTime = new Intl.DateTimeFormat('it-IT', { hour: '2-digit', minute: '2-digit' }).format(new Date());
      setMessages((prev) => [...prev.slice(-39),
        { id: ++messageId.current, role: 'robot', text: result.reply, time: replyTime }]);
      setThinking(false);
      result.actions.forEach(runAction);
      // Comic text is synchronised as text only. The bubble itself is shown
      // only if Betty enabled it, or explicitly asked to show it above.
      avatarRef.current?.sendAssistantCommand({ type: 'comic-text', robot: result.reply, user: text });
      avatarRef.current?.sendExpression('parla');
      timers.current.push(window.setTimeout(
        () => avatarRef.current?.sendExpression(result.expression), 1500));
    }, 450));
  };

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
        <AssistantPanel messages={messages} thinking={thinking} onSend={sendChat} />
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
