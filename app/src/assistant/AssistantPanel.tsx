import { useEffect, useRef, useState } from 'react';
import type { ChatMessage } from './types';
import type { VoiceLike, VoiceSettings } from './speech';
import MemoryPanel, { type PendingProposal } from './MemoryPanel';
import PanelHeader from './PanelHeader';
import type { MemoryRecord, MemorySettings } from './memory';
import type { LocalAiSettings } from './localAi';
import {
  clearGeminiSettings,
  GEMINI_MODEL,
  loadGeminiSettings,
  saveGeminiSettings,
  testGeminiConnection,
} from './geminiAi';

const QUICK = ['Cosa posso dire qui?', 'Inclina la testa', 'Pensa profondamente', 'Aiuto'];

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
  continuousListening: boolean;
  continuousNeedsTap: boolean;
  onToggleContinuousListening: (enabled: boolean) => void;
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
  localAiSettings: LocalAiSettings;
  localAiStatus: string;
  localAiChecking: boolean;
  localAiBusy: boolean;
  onLocalAiSettingsChange: (settings: LocalAiSettings) => string | null;
  onCheckLocalAi: () => void;
  onStopLocalAiCheck?: () => void;
  onStopLocalAi: () => void;
  sensitiveSettingsAllowed: boolean;
  onClose: () => void;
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
  continuousListening,
  continuousNeedsTap,
  onToggleContinuousListening,
  voiceStatus,
  onToggleListening,
  onStopVoice,
  memories, memorySettings, memoryBackend, pendingProposal,
  onConfirmProposal, onCancelProposal, onToggleHistory, onEditMemory,
  onDeleteMemory, onClearHistory, onClearAllMemory, onExportMemory, onImportMemory,
  localAiSettings, localAiStatus, localAiChecking, localAiBusy,
  onLocalAiSettingsChange, onCheckLocalAi, onStopLocalAi, onStopLocalAiCheck,
  sensitiveSettingsAllowed, onClose,
}: Props) {
  const listRef = useRef<HTMLDivElement>(null);
  const [localAiUrlDraft, setLocalAiUrlDraft] = useState(localAiSettings.baseUrl);
  const [localAiUrlError, setLocalAiUrlError] = useState('');
  const [geminiEnabled, setGeminiEnabled] = useState(() => loadGeminiSettings().enabled);
  const [geminiKeyDraft, setGeminiKeyDraft] = useState(() => loadGeminiSettings().apiKey);
  const [geminiHasKey, setGeminiHasKey] = useState(() => loadGeminiSettings().apiKey.length > 0);
  const [geminiStatus, setGeminiStatus] = useState('');
  const [geminiChecking, setGeminiChecking] = useState(false);

  useEffect(() => {
    setLocalAiUrlDraft(localAiSettings.baseUrl);
  }, [localAiSettings.baseUrl]);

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
      <PanelHeader
        title="Parla con Robottino"
        subtitle="Scrivi qui sotto oppure scegli una frase pronta."
        extra={<span className="chat-heading-mark" aria-hidden="true">✦</span>}
        onClose={onClose}
      />
      <div className="chat-suggestions">
        <span>Prova a chiedere</span>
        <div className="chat-quick" aria-label="Esempi di messaggi">
          {QUICK.map((label) => (
            <button key={label} type="button" disabled={thinking} onClick={() => submit(label)}>
              {label}
            </button>
          ))}
        </div>
      </div>
      <div className="chat-messages" ref={listRef} aria-live="polite">
        {messages.length === 0 && (
          <p className="chat-empty">Ciao! Sono qui. Puoi scrivermi oppure scegliere un esempio qui sopra.</p>
        )}
        {messages.map((message) => (
          <div key={message.id} className={`chat-bubble ${message.role}`}>
            <span>{message.text}</span>
            <time>{message.time}</time>
          </div>
        ))}
        {thinking && (
          <div className="chat-bubble robot thinking">
            {localAiBusy ? 'Il modello locale sta pensando…' : 'Robottino sta pensando…'}
            {localAiBusy && (
              <button type="button" className="thinking-stop" onClick={onStopLocalAi}>
                Ferma
              </button>
            )}
          </div>
        )}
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
      <div className="voice-tools">
        <span className="voice-tools-title">Comandi vocali</span>
        <div className="voice-bar" aria-label="Comandi vocali e connessione">
          <button type="button" className={voiceSettings.enabled ? 'connection-dot voice-action is-on' : 'connection-dot voice-action'}
            aria-label={voiceSettings.enabled ? 'Disattiva voce' : 'Attiva voce'}
            aria-pressed={voiceSettings.enabled} title={voiceSettings.enabled ? 'Voce attiva' : 'Voce spenta'}
            disabled={!synthesisSupported} onClick={() => updateVoice({ enabled: !voiceSettings.enabled })}>
            <span className="voice-action-icon" aria-hidden="true">🔊</span><span className="voice-action-label">Voce</span>
          </button>
          <button type="button" className={listening ? 'connection-dot voice-action is-listening' : 'connection-dot voice-action'}
            aria-label={listening ? 'Ferma ascolto' : 'Ascolta una frase'} aria-pressed={listening}
            disabled={!recognitionSupported || thinking || speaking || continuousListening}
            title={continuousListening ? 'Ascolto continuo attivo' : listening ? 'Ascolto in corso' : 'Ascolta una frase'}
            onClick={onToggleListening}><span className="voice-action-icon" aria-hidden="true">🎙</span><span className="voice-action-label">Parla</span></button>
          <button type="button" className={continuousListening ? 'connection-dot voice-action is-on' : 'connection-dot voice-action'}
            aria-label={continuousNeedsTap ? 'Riprendi ascolto continuo' : continuousListening ? 'Ferma ascolto continuo' : 'Attiva ascolto continuo'}
            aria-pressed={continuousListening} disabled={!recognitionSupported}
            title={continuousNeedsTap ? 'Ascolto in pausa' : continuousListening ? 'Ascolto continuo attivo' : 'Ascolto continuo'}
            onClick={() => onToggleContinuousListening(continuousNeedsTap || !continuousListening)}><span className="voice-action-icon" aria-hidden="true">∞</span><span className="voice-action-label">Continuo</span></button>
          {speaking && <button type="button" className="connection-dot voice-action is-speaking"
            aria-label="Ferma voce" title="Ferma voce" onClick={onStopVoice}><span className="voice-action-icon" aria-hidden="true">■</span><span className="voice-action-label">Ferma</span></button>}
          <button type="button" className={`connection-dot voice-action local-ai-quick ${localAiChecking ? 'is-checking' : localAiBusy ? 'is-speaking' : localAiStatus.toLowerCase().includes('connessa') ? 'is-on' : localAiStatus.toLowerCase().includes('non raggiungibile') ? 'is-error' : ''}`}
            aria-label="Riprova connessione IA locale" title="Riprova connessione IA locale"
            disabled={localAiChecking || localAiBusy} onClick={onCheckLocalAi}><span className="voice-action-icon" aria-hidden="true">◎</span><span className="voice-action-label">IA locale</span></button>
        </div>
      </div>
        <details className="voice-settings">
          <summary aria-label="Impostazioni voce">Impostazioni voce</summary>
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
            <label className="memory-toggle">
              <input
                type="checkbox"
                checked={voiceSettings.adaptiveTone}
                onChange={(event) => updateVoice({ adaptiveTone: event.target.checked })}
              />
              <span>Adatta il tono alle circostanze</span>
            </label>
            <p className="voice-privacy tone-privacy">
              Il tono cambia solo parole, velocità, altezza e volume in base a
              ora, tipo di risposta ed esito. Non è un’emozione reale e non
              rileva il tuo stato d’animo; il tono calcolato non viene salvato.
            </p>
            <p className="voice-privacy">
              “Parla” ascolta una frase. “Ascolto continuo” resta acceso finché
              non lo fermi e a ogni apertura richiede comunque il tuo tocco.
              Il riconoscimento del browser può usare internet; l’app non salva
              l’audio. Può consumare batteria e sentire voci o TV vicine.
            </p>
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

      <p className="voice-status" role="status" aria-live="polite">{voiceStatus}</p>
      {continuousListening && (
        <p className="continuous-privacy">
          Microfono acceso finché non tocchi “Ferma ascolto”. Il riconoscimento
          può usare internet e consumare batteria; l’app non salva l’audio.
        </p>
      )}

      {sensitiveSettingsAllowed && (
      <details className="local-ai-panel">
        <summary>IA locale {localAiSettings.enabled ? 'accesa' : 'spenta'}</summary>
        <div className="local-ai-body">
          <label className="memory-toggle">
            <input
              type="checkbox"
              checked={localAiSettings.enabled}
              onChange={(event) => {
                setLocalAiUrlError(onLocalAiSettingsChange({
                  ...localAiSettings,
                  enabled: event.target.checked,
                }) ?? '');
              }}
            />
            <span>
              Usa il modello sul telefono per le domande conversazionali non gestite dai comandi locali.
              È spenta di default.
            </span>
          </label>
          <label className="local-ai-url">
            Indirizzo llama-server (solo questo telefono)
            <input
              value={localAiUrlDraft}
              onChange={(event) => setLocalAiUrlDraft(event.target.value)}
              inputMode="url"
              autoComplete="off"
              spellCheck={false}
              aria-describedby="local-ai-privacy"
            />
          </label>
          <div className="memory-actions wrap">
            <button
              type="button"
              onClick={() => setLocalAiUrlError(onLocalAiSettingsChange({
                ...localAiSettings,
                baseUrl: localAiUrlDraft,
              }) ?? '')}
            >
              Salva indirizzo
            </button>
            <button type="button" className={`connection-dot local-ai-quick ${localAiChecking ? 'is-checking' : localAiStatus.toLowerCase().includes('connessa') ? 'is-on' : localAiStatus.toLowerCase().includes('non raggiungibile') ? 'is-error' : ''}`}
              aria-label="Verifica connessione IA locale" title="Verifica connessione IA locale"
              disabled={localAiChecking || localAiBusy} onClick={onCheckLocalAi}><span aria-hidden="true" /></button>
            {localAiChecking && onStopLocalAiCheck && (
              <button type="button" onClick={onStopLocalAiCheck}>Ferma controllo</button>
            )}
            {localAiBusy && (
              <button type="button" onClick={onStopLocalAi}>Ferma risposta</button>
            )}
          </div>
          <p className="local-ai-status" role="status" aria-live="polite">
            {localAiUrlError || localAiStatus}
          </p>
          <p className="memory-privacy" id="local-ai-privacy">
            “Connetti IA locale” accende l’interruttore e prova solo GET /health. Accetta solo http://127.0.0.1 o http://localhost, senza API key. Dal browser non posso avviare Termux: se è spento, usa il widget Home o apri Termux e scrivi robottino.
            Al modello invio solo la domanda corrente e un breve prompt di sistema:
            niente memoria, cronologia, organizzatore, foto o allegati.
            Chrome può chiedere il permesso di accesso alla rete locale.
          </p>
        </div>
      </details>
      )}

      {sensitiveSettingsAllowed ? (
      <details className="local-ai-settings">
        <summary>
          Gemini 2.5 Flash-Lite (chiave personale)
          <span className="local-ai-pill">
            {geminiEnabled && geminiHasKey ? 'Attiva' : 'Spenta'}
          </span>
        </summary>
        <div className="local-ai-body">
          <label className="memory-toggle">
            <input
              type="checkbox"
              checked={geminiEnabled}
              disabled={!geminiHasKey && !geminiKeyDraft.trim()}
              onChange={(event) => {
                const nextEnabled = event.target.checked;
                setGeminiEnabled(nextEnabled);
                saveGeminiSettings({ enabled: nextEnabled, apiKey: geminiKeyDraft });
                setGeminiHasKey(geminiKeyDraft.trim().length > 0);
                setGeminiStatus(nextEnabled ? 'Gemini 2.5 Flash-Lite attivata.' : 'Gemini 2.5 Flash-Lite spenta.');
              }}
            />
            <span>
              Usa la tua chiave API per <code>{GEMINI_MODEL}</code>. È spenta di default.
            </span>
          </label>
          <label className="local-ai-url">
            Chiave API Gemini (solo questo dispositivo)
            <input
              type="password"
              value={geminiKeyDraft}
              onChange={(event) => setGeminiKeyDraft(event.target.value)}
              placeholder="AIza…"
              autoComplete="off"
              spellCheck={false}
              aria-describedby="gemini-privacy"
            />
          </label>
          <div className="memory-actions wrap">
            <button
              type="button"
              onClick={() => {
                const clean = geminiKeyDraft.trim();
                saveGeminiSettings({ enabled: geminiEnabled && clean.length > 0, apiKey: clean });
                setGeminiKeyDraft(clean);
                setGeminiHasKey(clean.length > 0);
                if (!clean) setGeminiEnabled(false);
                setGeminiStatus(clean ? 'Chiave salvata solo su questo dispositivo.' : 'Nessuna chiave salvata.');
              }}
            >
              Salva chiave
            </button>
            <button
              type="button"
              disabled={geminiChecking || !geminiKeyDraft.trim()}
              onClick={() => {
                setGeminiChecking(true);
                setGeminiStatus('Verifica in corso…');
                void testGeminiConnection(geminiKeyDraft).then((result) => {
                  setGeminiChecking(false);
                  setGeminiStatus(result.ok ? 'Chiave valida: connessione a Gemini 2.5 Flash-Lite riuscita.' : result.message);
                });
              }}
            >
              {geminiChecking ? 'Verifico…' : 'Verifica'}
            </button>
            <button
              type="button"
              disabled={!geminiHasKey && !geminiKeyDraft}
              onClick={() => {
                clearGeminiSettings();
                setGeminiKeyDraft('');
                setGeminiHasKey(false);
                setGeminiEnabled(false);
                setGeminiStatus('Chiave rimossa da questo dispositivo.');
              }}
            >
              Rimuovi chiave
            </button>
          </div>
          {geminiStatus && (
            <p className="local-ai-status" role="status" aria-live="polite">
              {geminiStatus}
            </p>
          )}
          <p className="memory-privacy" id="gemini-privacy">
            La chiave resta solo in questo browser: non è nel codice e non entra nei backup.
            Quando attivi e usi Gemini, le richieste inviate escono dal telefono verso i server di Google.
          </p>
        </div>
      </details>
      ) : (
        <p className="memory-privacy">
          Memoria, impostazioni IA, Dati e privacy sono disponibili solo in modalità Adulti (PIN adulto).
        </p>
      )}

      {sensitiveSettingsAllowed && (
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
      )}


    </section>
  );
}
