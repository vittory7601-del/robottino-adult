import { useRef, useState } from 'react';
import AvatarFrame, {
  type AvatarHandle,
  type AvatarView,
  type Expression,
  type Motion,
} from './avatar/AvatarFrame';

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
  const [chatText, setChatText] = useState('');
  const [messages, setMessages] = useState<string[]>([]);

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

  const sendChat = () => {
    const text = chatText.trim();
    if (!text) return;
    setMessages((prev) => [...prev, text]);
    setChatText('');
    // Chat placeholder, unchanged in Fase 3.1: react with expressions only.
    // Real assistant replies come in a later phase; no paid services.
    avatarRef.current?.sendExpression('parla');
    window.setTimeout(() => avatarRef.current?.sendExpression('felice'), 1600);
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
          panelOpen={panel !== null}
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
        <section className="panel chat-panel" aria-label="Chat">
          <div className="chat-messages">
            {messages.length === 0 ? (
              <p className="chat-empty">Scrivi qualcosa a Robottino…</p>
            ) : (
              messages.map((message, index) => <p key={index}>{message}</p>)
            )}
          </div>
          <div className="chat-input-row">
            <input
              value={chatText}
              onChange={(event) => setChatText(event.target.value)}
              onKeyDown={(event) => event.key === 'Enter' && sendChat()}
              placeholder="Scrivi qui"
              aria-label="Messaggio"
            />
            <button type="button" onClick={sendChat}>
              Invia
            </button>
          </div>
        </section>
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
