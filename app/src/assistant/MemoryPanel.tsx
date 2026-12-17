import { useRef, useState } from 'react';
import {
  MAX_MEMORIES, MAX_MESSAGES, memoryLabel,
  type MemoryKind, type MemoryRecord, type MemorySettings,
} from './memory';

export interface PendingProposal { kind: MemoryKind; text: string }

interface Props {
  memories: MemoryRecord[];
  settings: MemorySettings;
  backend: 'indexeddb' | 'localstorage';
  pendingProposal: PendingProposal | null;
  onConfirmProposal: () => void;
  onCancelProposal: () => void;
  onToggleHistory: (enabled: boolean) => void;
  onEditMemory: (id: string, text: string) => string | null;
  onDeleteMemory: (id: string) => void;
  onClearHistory: () => void;
  onClearAll: () => void;
  onExport: () => void;
  onImport: (file: File) => Promise<string>;
}

export default function MemoryPanel({
  memories, settings, backend, pendingProposal,
  onConfirmProposal, onCancelProposal, onToggleHistory,
  onEditMemory, onDeleteMemory, onClearHistory, onClearAll, onExport, onImport,
}: Props) {
  const [editingId, setEditingId] = useState<string | null>(null);
  const [editText, setEditText] = useState('');
  const [confirm, setConfirm] = useState<'history' | 'all' | string | null>(null);
  const [status, setStatus] = useState('');
  const fileRef = useRef<HTMLInputElement>(null);

  const saveEdit = (id: string) => {
    const error = onEditMemory(id, editText);
    if (error) { setStatus(error); return; }
    setEditingId(null);
    setStatus('Ricordo aggiornato.');
  };

  return (
    <>
      {pendingProposal && (
        <div className="memory-proposal" role="alertdialog" aria-label="Conferma ricordo">
          <p>
            Vuoi che ricordi questo, solo su questo dispositivo?
            <strong> {memoryLabel({ id: '', createdAt: 0, updatedAt: 0, ...pendingProposal })}</strong>
          </p>
          <div className="memory-actions">
            <button type="button" className="on" onClick={onConfirmProposal}>Salva ricordo</button>
            <button type="button" onClick={onCancelProposal}>Annulla</button>
          </div>
        </div>
      )}

      <details className="memory-panel">
        <summary>Memoria ({memories.length})</summary>
        <div className="memory-body">
          <p className="memory-privacy">
            Memoria solo su questo dispositivo ({backend === 'indexeddb' ? 'IndexedDB' : 'archivio locale di riserva'}),
            separata da personalizzazione, sfondi e configurazioni: cancellarla non li tocca.
            Non salvare mai password, codici, documenti o dati sensibili: li rifiuto.
          </p>
          <label className="memory-toggle">
            <input
              type="checkbox"
              checked={settings.historyEnabled}
              onChange={(event) => {
                onToggleHistory(event.target.checked);
                setStatus(event.target.checked
                  ? `Cronologia attiva: salvo al massimo gli ultimi ${MAX_MESSAGES} messaggi.`
                  : 'Cronologia disattivata: non salvo nuovi messaggi. Quelli già salvati restano finché non li cancelli.');
              }}
            />
            Salva cronologia chat (ultimi {MAX_MESSAGES} messaggi)
          </label>

          {memories.length === 0 && (
            <p className="memory-empty">Nessun ricordo. Di’ “Ricorda che…” e ti chiederò conferma.</p>
          )}
          <ul className="memory-list">
            {memories.map((record) => (
              <li key={record.id}>
                {editingId === record.id ? (
                  <>
                    <input
                      value={editText}
                      maxLength={260}
                      aria-label="Modifica ricordo"
                      onChange={(event) => setEditText(event.target.value)}
                    />
                    <span className="memory-actions">
                      <button type="button" onClick={() => saveEdit(record.id)}>Salva</button>
                      <button type="button" onClick={() => setEditingId(null)}>Annulla</button>
                    </span>
                  </>
                ) : (
                  <>
                    <span>{memoryLabel(record)}</span>
                    <span className="memory-actions">
                      <button type="button" onClick={() => { setEditingId(record.id); setEditText(record.text); }}>
                        Modifica
                      </button>
                      {confirm === record.id ? (
                        <>
                          <button type="button" className="danger" onClick={() => { onDeleteMemory(record.id); setConfirm(null); setStatus('Ricordo cancellato.'); }}>
                            Conferma cancella
                          </button>
                          <button type="button" onClick={() => setConfirm(null)}>Annulla</button>
                        </>
                      ) : (
                        <button type="button" onClick={() => setConfirm(record.id)}>Cancella</button>
                      )}
                    </span>
                  </>
                )}
              </li>
            ))}
          </ul>
          <p className="memory-limit">Massimo {MAX_MEMORIES} ricordi.</p>

          <div className="memory-actions wrap">
            <button type="button" onClick={onExport}>Esporta JSON</button>
            <button type="button" onClick={() => fileRef.current?.click()}>Importa JSON</button>
            <input
              ref={fileRef}
              type="file"
              accept="application/json,.json"
              hidden
              aria-label="Importa memoria JSON"
              onChange={async (event) => {
                const file = event.target.files?.[0];
                event.target.value = '';
                if (file) setStatus(await onImport(file));
              }}
            />
            {confirm === 'history' ? (
              <>
                <button type="button" className="danger" onClick={() => { onClearHistory(); setConfirm(null); setStatus('Cronologia cancellata. I ricordi restano.'); }}>
                  Conferma: cancella cronologia
                </button>
                <button type="button" onClick={() => setConfirm(null)}>Annulla</button>
              </>
            ) : (
              <button type="button" onClick={() => setConfirm('history')}>Cancella cronologia</button>
            )}
            {confirm === 'all' ? (
              <>
                <button type="button" className="danger" onClick={() => { onClearAll(); setConfirm(null); setStatus('Memoria cancellata: cronologia e ricordi. Personalizzazione e sfondi intatti.'); }}>
                  Conferma: dimentica tutto
                </button>
                <button type="button" onClick={() => setConfirm(null)}>Annulla</button>
              </>
            ) : (
              <button type="button" onClick={() => setConfirm('all')}>Dimentica tutto</button>
            )}
          </div>
          {status && <p className="memory-status" role="status" aria-live="polite">{status}</p>}
        </div>
      </details>
    </>
  );
}
