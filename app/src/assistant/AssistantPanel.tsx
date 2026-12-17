import { useEffect, useRef, useState } from 'react';
import type { ChatMessage } from './types';

const QUICK = ['Saluta', 'Balla', 'Spiaggia', 'Stanza', 'Fumetto', 'Aiuto'];

interface Props {
  messages: ChatMessage[];
  thinking: boolean;
  onSend: (text: string) => void;
}

export default function AssistantPanel({ messages, thinking, onSend }: Props) {
  const [text, setText] = useState('');
  const listRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const el = listRef.current;
    if (el) el.scrollTop = el.scrollHeight;
  }, [messages, thinking]);

  const submit = (value = text) => {
    const clean = value.trim();
    if (!clean || thinking) return;
    setText('');
    onSend(clean);
  };

  return (
    <section className="panel chat-panel" aria-label="Chat con Robottino">
      <div className="chat-quick" aria-label="Comandi rapidi">
        {QUICK.map((label) => (
          <button key={label} type="button" disabled={thinking}
            onClick={() => submit(label === 'Fumetto' ? 'Mostra fumetto' : label)}>
            {label}
          </button>
        ))}
      </div>
      <div className="chat-messages" ref={listRef} aria-live="polite">
        {messages.length === 0 && (
          <p className="chat-empty">Ciao! Scrivimi o tocca un comando. La conversazione resta solo in questa sessione.</p>
        )}
        {messages.map((message) => (
          <div key={message.id} className={`chat-bubble ${message.role}`}>
            <span>{message.text}</span>
            <time>{message.time}</time>
          </div>
        ))}
        {thinking && <div className="chat-bubble robot thinking">Robottino sta pensando…</div>}
      </div>
      <div className="chat-input-row">
        <input
          value={text}
          onChange={(event) => setText(event.target.value)}
          onKeyDown={(event) => event.key === 'Enter' && submit()}
          placeholder="Scrivi a Robottino…"
          aria-label="Messaggio per Robottino"
          autoComplete="off"
          enterKeyHint="send"
        />
        <button type="button" disabled={thinking || !text.trim()} onClick={() => submit()}>
          Invia
        </button>
      </div>
    </section>
  );
}
