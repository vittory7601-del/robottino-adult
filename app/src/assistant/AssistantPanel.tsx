import { useEffect, useRef } from 'react';
import type { ChatMessage } from './types';
import type { VoiceLike, VoiceSettings } from './speech';
import MemoryPanel, { type PendingProposal } from './MemoryPanel';
import type { MemoryRecord, MemorySettings } from './memory';

const QUICK = ['Saluta', 'Balla', 'Oggi', 'Lista spesa', 'Spiaggia', 'Stanza', 'Fumetto', 'Aiuto'];

interface Props {
  messages: ChatMessage[];
  thinking: boolean;
  draft: string;
  onDraftChange: (text: string) => void;
  onSend: (text: string) => void;
  voiceSettings: VoiceSettings;
  onVoiceSettingsChange: (settings: VoiceSettings) => void;
  synthesisSupported: boolean;
  recognitionSupported: boolean;
  italianVoices: VoiceLike[];
  speaking: boolean;
  listening: boolean;
  voiceStatus: string;
  onToggleListening: () => void;
  onStopVoice: () => void;
  memories: MemoryRecord[];
  memorySettings: MemorySettings;
  memoryBackend: 'indexeddb' | 'localstorage';
  pendingProposal: PendingProposal | null;
  onConfirmProposal: () => void;
  onCancelProposal: () => void;
  onToggleHistory: (enabled: boolean) => void;
  onEditMemory: (id: string, text: string) => string | null;
  onDeleteMemory: (id: string) => void;
  onClearHistory: () => void;
  onClearAllMemory: () => void;
  onExportMemory: () => void;
  onImportMemory: (file: File) => Promise<string>;
}

export default function AssistantPanel({
  messages,
  thinking,
  draft,
  onDraftChange,
  onSend,
  voiceSettings,
  onVoiceSettingsChange,
  synthesisSupported,
  recognitionSupported,
  italianVoices,
  speaking,
  listening,
  voiceStatus,
  onToggleListening,
  onStopVoice,
  memories, memorySettings, memoryBackend, pendingProposal,
  onConfirmProposal, onCancelProposal, onToggleHistory, onEditMemory,
  onDeleteMemory, onClearHistory, onClearAllMemory, onExportMemory, onImportMemory,
}: Props) {
  const listRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const el = listRef.current;
    if (el) el.scrollTop = el.scrollHeight;
  }, [messages, thinking]);

  const submit = (value = draft) => {
    const clean = value.trim();
    if (!clean || thinking) return;
    onDraftChange('');
    onSend(clean);
  };

  const updateVoice = (patch: Partial<VoiceSettings>) =>
    onVoiceSettingsChange({ ...voiceSettings, ...patch });

  return (
    <section className="panel chat-panel" aria-label="Chat con Robottino">
      <div className="voice-bar" aria-label="Controlli voce">
        <button
          type="button"
          className={voiceSettings.enabled ? 'on' : ''}
          aria-pressed={voiceSettings.enabled}
          disabled={!synthesisSupported}
          onClick={() => updateVoice({ enabled: !voiceSettings.enabled })}
        >
          {!synthesisSupported ? 'Voce non disponibile' : voiceSettings.enabled ? 'Voce accesa' : 'Voce spenta'}
        </button>
        <button
          type="button"
          className={listening ? 'on listening' : ''}
          aria-pressed={listening}
          disabled={!recognitionSupported || thinking || speaking}
          title={speaking ? 'Aspetta che Robottino finisca di parlare' : undefined}
          onClick={onToggleListening}
        >
          {listening ? '● Ascolto… ferma' : '🎙 Parla'}
        </button>
        {speaking && (
          <button type="button" onClick={onStopVoice}>Ferma voce</button>
        )}
        <details className="voice-settings">
          <summary>Voce</summary>
          <div className="voice-settings-body">
            <label>
              Voce italiana
              <select
                value={voiceSettings.voiceURI}
                disabled={!synthesisSupported || italianVoices.length === 0}
                onChange={(event) => updateVoice({ voiceURI: event.target.value })}
              >
                <option value="">
                  {italianVoices.length ? 'Automatica italiana' : 'Predefinita (italiana non trovata)'}
                </option>
                {italianVoices.map((voice) => (
                  <option key={voice.voiceURI} value={voice.voiceURI}>
                    {voice.name} ({voice.lang})
                  </option>
                ))}
              </select>
            </label>
            <label>
              Velocità {voiceSettings.rate.toFixed(2)}×
              <input
                type="range" min="0.7" max="1.3" step="0.05"
                value={voiceSettings.rate}
                disabled={!synthesisSupported}
                onChange={(event) => updateVoice({ rate: Number(event.target.value) })}
              />
            </label>
            <label>
              Tono {voiceSettings.pitch.toFixed(2)}
              <input
                type="range" min="0.8" max="1.2" step="0.05"
                value={voiceSettings.pitch}
                disabled={!synthesisSupported}
                onChange={(event) => updateVoice({ pitch: Number(event.target.value) })}
              />
            </label>
          </div>
        </details>
      </div>

      <p className="voice-status" role="status" aria-live="polite">{voiceStatus}</p>
      <p className="voice-privacy">
        Il microfono parte solo quando tocchi “Parla” e ascolta una frase.
        Il riconoscimento del browser può usare un servizio online, quindi non
        è garantito offline; l’app non salva l’audio.
      </p>

      <MemoryPanel
        memories={memories}
        settings={memorySettings}
        backend={memoryBackend}
        pendingProposal={pendingProposal}
        onConfirmProposal={onConfirmProposal}
        onCancelProposal={onCancelProposal}
        onToggleHistory={onToggleHistory}
        onEditMemory={onEditMemory}
        onDeleteMemory={onDeleteMemory}
        onClearHistory={onClearHistory}
        onClearAll={onClearAllMemory}
        onExport={onExportMemory}
        onImport={onImportMemory}
      />

      <div className="chat-quick" aria-label="Comandi rapidi">
        {QUICK.map((label) => (
          <button key={label} type="button" disabled={thinking}
            onClick={() => submit(
              label === 'Fumetto' ? 'Mostra fumetto'
                : label === 'Oggi' ? 'Cosa devo fare oggi?'
                  : label === 'Lista spesa' ? 'Mostra lista spesa'
                    : label,
            )}>
            {label}
          </button>
        ))}
      </div>
      <div className="chat-messages" ref={listRef} aria-live="polite">
        {messages.length === 0 && (
          <p className="chat-empty">Ciao! Scrivimi, tocca un comando o premi “Parla”. La cronologia si salva solo se la attivi in Memoria.</p>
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
          value={draft}
          onChange={(event) => onDraftChange(event.target.value)}
          onKeyDown={(event) => event.key === 'Enter' && submit()}
          placeholder={listening ? 'Sto ascoltando…' : 'Scrivi a Robottino…'}
          aria-label="Messaggio per Robottino"
          autoComplete="off"
          enterKeyHint="send"
        />
        <button type="button" disabled={thinking || !draft.trim()} onClick={() => submit()}>
          Invia
        </button>
      </div>
    </section>
  );
}
