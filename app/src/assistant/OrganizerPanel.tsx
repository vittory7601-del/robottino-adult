import { useEffect, useMemo, useRef, useState } from 'react';
import PanelHeader from './PanelHeader';
import {
  formatDueAt, formatDuration, itemLabel, kindLabel, validateOrganizerText,
  type OrganizerItem, type OrganizerKind, type OrganizerSettings,
} from './organizer';

type Filter = 'oggi' | 'promemoria' | 'liste' | 'note' | 'timer' | 'tutti';

interface Props {
  items: OrganizerItem[];
  backend: 'indexeddb' | 'localstorage';
  settings: OrganizerSettings;
  notificationPermission: NotificationPermission | 'unsupported';
  onAdd: (item: Omit<OrganizerItem, 'id' | 'createdAt' | 'updatedAt'>) => string | null;
  onUpdate: (item: OrganizerItem) => string | null;
  onDelete: (id: string) => void;
  onToggleDone: (item: OrganizerItem) => void;
  onPauseTimer: (item: OrganizerItem) => void;
  onResumeTimer: (item: OrganizerItem) => void;
  onExport: () => void;
  onImport: (file: File) => Promise<string>;
  onRequestNotifications: () => Promise<string>;
  onDisableNotifications: () => void;
  onClose: () => void;
}

function localDateTimeValue(timestamp: number): string {
  const date = new Date(timestamp);
  const pad = (n: number) => String(n).padStart(2, '0');
  return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}`
    + `T${pad(date.getHours())}:${pad(date.getMinutes())}`;
}

export default function OrganizerPanel({
  items, backend, settings, notificationPermission,
  onAdd, onUpdate, onDelete, onToggleDone, onPauseTimer, onResumeTimer,
  onExport, onImport, onRequestNotifications, onDisableNotifications, onClose,
}: Props) {
  const [filter, setFilter] = useState<Filter>('oggi');
  const [kind, setKind] = useState<OrganizerKind>('promemoria');
  const [text, setText] = useState('');
  const [listName, setListName] = useState('spesa');
  const [due, setDue] = useState(() => localDateTimeValue(Date.now() + 3600_000));
  const [minutes, setMinutes] = useState('5');
  const [editingId, setEditingId] = useState<string | null>(null);
  const [editText, setEditText] = useState('');
  const [editDue, setEditDue] = useState('');
  const [editList, setEditList] = useState('');
  const [confirmDeleteId, setConfirmDeleteId] = useState<string | null>(null);
  const [status, setStatus] = useState('');
  const [now, setNow] = useState(Date.now());
  const fileRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    const timer = window.setInterval(() => setNow(Date.now()), 1000);
    return () => window.clearInterval(timer);
  }, []);

  const visible = useMemo(() => {
    const today = new Date(now).toDateString();
    const filtered = items.filter((item) => {
      if (filter === 'tutti') return true;
      if (filter === 'promemoria') return item.kind === 'promemoria';
      if (filter === 'liste') return item.kind === 'compito' || item.kind === 'spesa';
      if (filter === 'note') return item.kind === 'nota';
      if (filter === 'timer') return item.kind === 'timer';
      return (!item.done && item.dueAt && new Date(item.dueAt).toDateString() === today)
        || (!item.done && (item.kind === 'compito' || item.kind === 'spesa'))
        || (!item.done && item.kind === 'promemoria' && item.dueAt && item.dueAt < now);
    });
    return [...filtered].sort((a, b) => {
      if (a.done !== b.done) return a.done ? 1 : -1;
      return (a.dueAt ?? a.createdAt) - (b.dueAt ?? b.createdAt);
    });
  }, [items, filter, now]);

  const submit = () => {
    const valid = validateOrganizerText(text);
    if (!valid.ok) { setStatus(valid.error); return; }
    let item: Omit<OrganizerItem, 'id' | 'createdAt' | 'updatedAt'>;
    if (kind === 'promemoria') {
      const dueAt = new Date(due).getTime();
      if (!Number.isFinite(dueAt)) { setStatus('Scegli data e ora del promemoria.'); return; }
      item = { kind, text: valid.text, dueAt, done: false };
    } else if (kind === 'timer') {
      const mins = Number(minutes.replace(',', '.'));
      if (!Number.isFinite(mins) || mins <= 0 || mins > 7 * 24 * 60) {
        setStatus('Durata timer non valida: usa minuti da 0,1 a 10080.');
        return;
      }
      const seconds = Math.round(mins * 60);
      item = {
        kind, text: valid.text, dueAt: Date.now() + seconds * 1000,
        durationSec: seconds, done: false,
      };
    } else if (kind === 'spesa' || kind === 'compito') {
      item = {
        kind, text: valid.text, done: false,
        listName: kind === 'spesa' ? 'spesa' : (listName.trim() || 'compiti'),
      };
    } else {
      item = { kind, text: valid.text, done: false };
    }
    const error = onAdd(item);
    if (error) { setStatus(error); return; }
    setText('');
    setStatus(kind === 'promemoria'
      ? `Promemoria salvato per ${formatDueAt(item.dueAt!)}.`
      : kind === 'timer'
        ? `Timer avviato: ${formatDuration(item.durationSec!)}.`
        : `${kindLabel(kind)} salvata/o solo su questo dispositivo.`);
  };

  const startEdit = (item: OrganizerItem) => {
    setEditingId(item.id);
    setEditText(item.text);
    setEditDue(item.dueAt ? localDateTimeValue(item.dueAt) : '');
    setEditList(item.listName ?? '');
    setConfirmDeleteId(null);
  };

  const saveEdit = (item: OrganizerItem) => {
    const valid = validateOrganizerText(editText);
    if (!valid.ok) { setStatus(valid.error); return; }
    const next: OrganizerItem = {
      ...item,
      text: valid.text,
      listName: item.kind === 'compito' ? (editList.trim() || 'compiti') : item.listName,
      updatedAt: Date.now(),
      notifiedAt: item.kind === 'promemoria' ? undefined : item.notifiedAt,
    };
    if (item.kind === 'promemoria' || (item.kind === 'timer' && !item.pausedRemainingSec)) {
      const dueAt = new Date(editDue).getTime();
      if (!Number.isFinite(dueAt)) { setStatus('Data/ora non valida.'); return; }
      next.dueAt = dueAt;
      if (item.kind === 'timer') {
        next.durationSec = Math.max(1, Math.round((dueAt - Date.now()) / 1000));
        next.done = false;
        next.notifiedAt = undefined;
      }
    }
    const error = onUpdate(next);
    if (error) { setStatus(error); return; }
    setEditingId(null);
    setStatus('Elemento aggiornato.');
  };

  const notificationText = notificationPermission === 'unsupported'
    ? 'Questo browser non supporta le notifiche: userò avvisi dentro l’app.'
    : notificationPermission === 'granted' && settings.notificationsEnabled
      ? 'Notifiche attive con il tuo permesso. Se app/browser sono chiusi o il sistema le blocca, l’avviso può non arrivare: al ritorno troverai l’avviso in app.'
      : notificationPermission === 'denied'
        ? 'Permesso notifiche negato nel browser: userò avvisi dentro l’app. Puoi cambiarlo nelle impostazioni del sito.'
        : 'Notifiche spente. Le attivo solo se tocchi il pulsante e concedi il permesso; senza permesso uso avvisi dentro l’app.';

  return (
    <section className="panel organizer-panel" aria-label="Organizzatore locale">
      <PanelHeader
        title="Organizza"
        extra={<span>{items.filter((i) => !i.done).length} aperti · {backend === 'indexeddb' ? 'IndexedDB' : 'archivio locale'}</span>}
        onClose={onClose}
      />
      <p className="organizer-privacy">
        Solo su questo dispositivo, separato da memoria e personalizzazione.
        Non inserire password, codici o dati sensibili.
      </p>

      <div className="organizer-filters" role="tablist" aria-label="Sezioni organizzatore">
        {([
          ['oggi', 'Oggi'], ['promemoria', 'Promemoria'], ['liste', 'Liste'],
          ['note', 'Note'], ['timer', 'Timer'], ['tutti', 'Tutti'],
        ] as [Filter, string][]).map(([value, label]) => (
          <button
            key={value} type="button" role="tab" aria-selected={filter === value}
            className={filter === value ? 'on' : ''} onClick={() => setFilter(value)}
          >
            {label}
          </button>
        ))}
      </div>

      <form
        className="organizer-form"
        onSubmit={(event) => { event.preventDefault(); submit(); }}
      >
        <label>
          Tipo
          <select value={kind} onChange={(e) => setKind(e.target.value as OrganizerKind)}>
            <option value="promemoria">Promemoria</option>
            <option value="compito">Compito / lista</option>
            <option value="spesa">Lista spesa</option>
            <option value="nota">Nota</option>
            <option value="timer">Timer</option>
          </select>
        </label>
        <label className="organizer-text-label">
          Testo
          <input
            value={text} maxLength={260} onChange={(e) => setText(e.target.value)}
            placeholder={kind === 'spesa' ? 'Es. latte' : kind === 'timer' ? 'Es. pasta' : 'Scrivi qui…'}
            aria-label="Testo elemento"
          />
        </label>
        {kind === 'promemoria' && (
          <label>
            Data e ora
            <input type="datetime-local" value={due} onChange={(e) => setDue(e.target.value)} />
          </label>
        )}
        {kind === 'timer' && (
          <label>
            Minuti
            <input inputMode="decimal" value={minutes} onChange={(e) => setMinutes(e.target.value)} />
          </label>
        )}
        {kind === 'compito' && (
          <label>
            Lista
            <input value={listName} maxLength={40} onChange={(e) => setListName(e.target.value)} />
          </label>
        )}
        <button type="submit" className="on organizer-add">Aggiungi</button>
      </form>

      <div className="organizer-list" aria-live="polite">
        {visible.length === 0 && (
          <p className="organizer-empty">
            Niente qui. Aggiungi sopra, oppure in Chat dimmi “ricordami domani alle 9…”, “aggiungi latte alla lista spesa” o “timer 5 minuti”.
          </p>
        )}
        <ul>
          {visible.map((item) => {
            const remaining = item.kind === 'timer' && !item.done
              ? item.pausedRemainingSec ?? Math.max(0, Math.ceil(((item.dueAt ?? now) - now) / 1000))
              : null;
            return (
              <li key={item.id} className={item.done ? 'done' : ''}>
                {editingId === item.id ? (
                  <div className="organizer-edit">
                    <input value={editText} maxLength={260} aria-label="Modifica testo"
                      onChange={(e) => setEditText(e.target.value)} />
                    {(item.kind === 'promemoria' || item.kind === 'timer') && (
                      <input type="datetime-local" value={editDue} aria-label="Modifica data e ora"
                        onChange={(e) => setEditDue(e.target.value)} />
                    )}
                    {item.kind === 'compito' && (
                      <input value={editList} maxLength={40} aria-label="Modifica lista"
                        onChange={(e) => setEditList(e.target.value)} />
                    )}
                    <span className="organizer-actions">
                      <button type="button" onClick={() => saveEdit(item)}>Salva</button>
                      <button type="button" onClick={() => setEditingId(null)}>Annulla</button>
                    </span>
                  </div>
                ) : (
                  <>
                    <label className="organizer-check">
                      {item.kind !== 'nota' && (
                        <input
                          type="checkbox" checked={item.done}
                          aria-label={`${item.done ? 'Riapri' : 'Completa'} ${item.text}`}
                          onChange={() => onToggleDone(item)}
                        />
                      )}
                      <span>
                        <small>{kindLabel(item.kind)}{item.listName && item.kind === 'compito' ? ` · ${item.listName}` : ''}</small>
                        <span>{itemLabel(item, new Date(now))}</span>
                        {remaining !== null && <strong> ⏳ {formatDuration(remaining)}</strong>}
                      </span>
                    </label>
                    <span className="organizer-actions">
                      {item.kind === 'timer' && !item.done && (
                        item.pausedRemainingSec
                          ? <button type="button" onClick={() => onResumeTimer(item)}>Riprendi</button>
                          : <button type="button" onClick={() => onPauseTimer(item)}>Pausa</button>
                      )}
                      <button type="button" onClick={() => startEdit(item)}>Modifica</button>
                      {confirmDeleteId === item.id ? (
                        <>
                          <button type="button" className="danger" onClick={() => {
                            onDelete(item.id); setConfirmDeleteId(null); setStatus('Elemento cancellato.');
                          }}>Conferma cancella</button>
                          <button type="button" onClick={() => setConfirmDeleteId(null)}>Annulla</button>
                        </>
                      ) : (
                        <button type="button" onClick={() => setConfirmDeleteId(item.id)}>Cancella</button>
                      )}
                    </span>
                  </>
                )}
              </li>
            );
          })}
        </ul>
      </div>

      <details className="organizer-notifications">
        <summary>Notifiche, export e import</summary>
        <p>{notificationText}</p>
        <div className="organizer-actions wrap">
          {settings.notificationsEnabled && notificationPermission === 'granted' ? (
            <button type="button" onClick={() => { onDisableNotifications(); setStatus('Notifiche disattivate nell’app; restano gli avvisi interni.'); }}>
              Disattiva notifiche
            </button>
          ) : (
            <button
              type="button" disabled={notificationPermission === 'unsupported'}
              onClick={async () => setStatus(await onRequestNotifications())}
            >
              Attiva notifiche
            </button>
          )}
          <button type="button" onClick={onExport}>Esporta JSON</button>
          <button type="button" onClick={() => fileRef.current?.click()}>Importa JSON</button>
          <input
            ref={fileRef} type="file" accept="application/json,.json" hidden
            aria-label="Importa organizzatore JSON"
            onChange={async (event) => {
              const file = event.target.files?.[0];
              event.target.value = '';
              if (file) setStatus(await onImport(file));
            }}
          />
        </div>
      </details>
      {status && <p className="organizer-status" role="status" aria-live="polite">{status}</p>}
    </section>
  );
}
