import { useEffect, useRef, useState } from 'react';
import PanelHeader from './PanelHeader';
import {
  formatBytes, readPersonalization,
  type BackupPreview, type PersonalizationSnapshot,
} from './backup';

export type DataCategory =
  | 'memoria' | 'cronologia' | 'organizzatore' | 'benessere'
  | 'personalizzazione' | 'immagine-personale' | 'voce' | 'foto-session';

export interface DataInventory {
  memories: number; memoryBytes: number; history: number;
  organizer: number; organizerBytes: number;
  wellbeingBytes: number; routine: number; mood: number;
  voiceBytes: number;
  memoryBackend: string; organizerBackend: string; wellbeingBackend: string;
  notificationPermission: string;
  cameraPhotoPresent: boolean;
}
interface Props {
  inventory: DataInventory;
  refreshKey: number;
  onExport: () => Promise<string>;
  onPreviewImport: (file: File) => Promise<
    { ok: true; preview: BackupPreview } | { ok: false; error: string }>;
  onApplyImport: (preview: BackupPreview) => Promise<string>;
  onDelete: (category: DataCategory) => Promise<string>;
  onClose: () => void;
}
const DELETE_ITEMS: { id: DataCategory; label: string; detail: string }[] = [
  { id: 'memoria', label: 'Cancella ricordi', detail: 'Solo i ricordi confermati; cronologia e personalizzazione restano.' },
  { id: 'cronologia', label: 'Cancella cronologia', detail: 'Solo i messaggi salvati; i ricordi restano.' },
  { id: 'organizzatore', label: 'Cancella Organizza', detail: 'Promemoria, note, liste, compiti e timer.' },
  { id: 'benessere', label: 'Cancella Benessere', detail: 'Personalità, routine, diario, punteggi e promemoria acqua/movimento.' },
  { id: 'personalizzazione', label: 'Cancella personalizzazione', detail: 'Scelte attuali e configurazioni con nome; immagine personale esclusa.' },
  { id: 'immagine-personale', label: 'Cancella immagine personale', detail: 'Solo lo sfondo personale locale.' },
  { id: 'voce', label: 'Azzera impostazioni voce', detail: 'Voce spenta, velocità e tono iniziali.' },
  { id: 'foto-session', label: 'Cancella foto in sessione', detail: 'Solo la foto temporanea della fotocamera, se presente.' },
];

export default function DataPanel({
  inventory, refreshKey, onExport, onPreviewImport, onApplyImport, onDelete, onClose,
}: Props) {
  const headingRef = useRef<HTMLHeadingElement>(null);
  const [personal, setPersonal] = useState<PersonalizationSnapshot | null>(null);
  const [status, setStatus] = useState(
    'Tutto resta su questo dispositivo. Il backup unico esclude foto, immagine personale, testi fumetto e cronologia.',
  );
  const [preview, setPreview] = useState<BackupPreview | null>(null);
  const [confirmDelete, setConfirmDelete] = useState<DataCategory | null>(null);
  const [busy, setBusy] = useState(false);
  const [online, setOnline] = useState(() => navigator.onLine);

  useEffect(() => { headingRef.current?.focus(); }, []);
  useEffect(() => {
    let cancelled = false;
    readPersonalization().then((snapshot) => {
      if (!cancelled) setPersonal(snapshot);
    }).catch(() => undefined);
    return () => { cancelled = true; };
  }, [refreshKey]);
  useEffect(() => {
    const update = () => setOnline(navigator.onLine);
    window.addEventListener('online', update);
    window.addEventListener('offline', update);
    return () => {
      window.removeEventListener('online', update);
      window.removeEventListener('offline', update);
    };
  }, []);

  const run = async (action: () => Promise<string>) => {
    setBusy(true);
    try { setStatus(await action()); }
    catch { setStatus('Operazione non riuscita: nessuna modifica dichiarata. Riprova.'); }
    finally { setBusy(false); }
  };
  const personalBytes = personal
    ? new TextEncoder().encode(JSON.stringify({
      current: personal.current, configurations: personal.configurations,
    })).length : 0;
  const totalBytes = inventory.memoryBytes + inventory.organizerBytes
    + inventory.wellbeingBytes + inventory.voiceBytes + personalBytes;

  return (
    <section className="panel data-panel" aria-label="Dati e privacy">
      <PanelHeader title="Dati e privacy" titleRef={headingRef} onClose={onClose} />
      <p className="data-intro">
        Inventario locale, backup unico e cancellazioni per categoria.
        Nessun account, analytics o invio in rete dall’app.
      </p>

      <nav className="data-jump" aria-label="Vai alle sezioni di Dati e privacy">
        <a href="#data-inventario">Inventario</a>
        <a href="#data-backup">Backup</a>
        <a href="#data-permessi">Permessi</a>
        <a href="#data-cancella">Cancellazioni</a>
      </nav>

      <div className="data-grid" id="data-inventario" aria-label="Inventario dati locali">
        <div><strong>Memoria</strong><span>{inventory.memories} ricordi · {inventory.history} messaggi cronologia · circa {formatBytes(inventory.memoryBytes)} · {inventory.memoryBackend}</span></div>
        <div><strong>Organizza</strong><span>{inventory.organizer} elementi · circa {formatBytes(inventory.organizerBytes)} · {inventory.organizerBackend}</span></div>
        <div><strong>Benessere</strong><span>{inventory.routine} voci routine · {inventory.mood} registrazioni umore · circa {formatBytes(inventory.wellbeingBytes)} · {inventory.wellbeingBackend}</span></div>
        <div><strong>Personalizzazione</strong><span>{personal ? `${personal.configurations.length} configurazioni · scelte ${personal.currentPresent ? 'salvate' : 'iniziali'} · circa ${formatBytes(personalBytes)} · ${personal.backend === 'indexeddb' ? 'IndexedDB' : 'fallback locale'}` : 'Lettura in corso…'}</span></div>
        <div><strong>Immagine personale</strong><span>{personal?.personalImagePresent ? `Presente, circa ${formatBytes(personal.personalImageBytes)}; esclusa dal backup` : 'Nessuna immagine personale salvata'}</span></div>
        <div><strong>Foto fotocamera</strong><span>{inventory.cameraPhotoPresent ? 'Una foto temporanea solo in memoria di sessione; esclusa dal backup' : 'Nessuna foto in sessione'}</span></div>
        <div><strong>Voce</strong><span>Impostazioni locali circa {formatBytes(inventory.voiceBytes)}; audio mai salvato dall’app</span></div>
        <div><strong>Totale stimato</strong><span>Circa {formatBytes(totalBytes)} di dati strutturati, esclusa l’immagine personale. La cache offline dell’app è separata.</span></div>
      </div>

      <div className="data-card" id="data-backup">
        <h3>Backup unico locale</h3>
        <p>
          Include memoria e impostazioni, Organizza, personalità/routine/
          benessere/giochi, voce, scelte attuali e configurazioni.
          Esclude foto fotocamera, immagine personale, testi delle nuvolette,
          cronologia chat, audio e permessi.
        </p>
        <div className="data-actions">
          <button type="button" disabled={busy} onClick={() => void run(onExport)}>
            Esporta backup unico
          </button>
          <label className="data-import">
            Importa backup…
            <input
              type="file" accept=".json,application/json" hidden
              aria-label="Importa backup unico JSON"
              onChange={(event) => {
                const file = event.target.files?.[0];
                event.target.value = '';
                if (!file) return;
                setPreview(null);
                void run(async () => {
                  const result = await onPreviewImport(file);
                  if (!result.ok) return result.error;
                  setPreview(result.preview);
                  return 'Anteprima pronta: controlla i conteggi. Nulla è ancora stato importato.';
                });
              }}
            />
          </label>
        </div>
        {preview && (
          <div className="data-preview" role="alertdialog" aria-label="Anteprima importazione backup">
            <h4>Anteprima importazione</h4>
            <ul>
              <li>Ricordi: {preview.counts.memoriesIncoming} nel file, {preview.counts.memoriesAdded} da aggiungere, {preview.counts.memoriesSkipped} duplicati/limite saltati.</li>
              <li>Organizza: {preview.counts.organizerIncoming} nel file, {preview.counts.organizerAdded} da aggiungere, {preview.counts.organizerSkipped} saltati.</li>
              <li>Routine: {preview.counts.routineIncoming} voci, {preview.counts.routineAdded} nuove. Diario umore: {preview.counts.moodIncoming}, {preview.counts.moodAdded} nuove, {preview.counts.moodSkipped} saltate.</li>
              <li>Configurazioni: {preview.counts.configurationsIncoming} nel file, {preview.counts.configurationsAdded} da aggiungere ({preview.counts.configurationsRenamed} rinominate), {preview.counts.configurationsSkipped} saltate.</li>
            </ul>
            <p>{preview.settingsNote}</p>
            <p>Validazione completa già eseguita: se confermi, l’applicazione prova a scrivere tutto e, in caso di errore, ripristina lo stato precedente per quanto possibile.</p>
            <div className="data-actions">
              <button type="button" className="on" disabled={busy} onClick={() => void run(async () => {
                const message = await onApplyImport(preview);
                setPreview(null);
                return message;
              })}>
                Conferma importazione
              </button>
              <button type="button" disabled={busy} onClick={() => {
                setPreview(null);
                setStatus('Importazione annullata: nulla è cambiato.');
              }}>
                Annulla
              </button>
            </div>
          </div>
        )}
      </div>

      <details className="data-card" id="data-permessi">
        <summary>Permessi e offline</summary>
        <ul className="data-list">
          <li><strong>Fotocamera:</strong> solo dopo il tocco su Attiva fotocamera; scatto singolo e spegnimento automatico. Foto solo in sessione.</li>
          <li><strong>Microfono:</strong> solo dopo il tocco su Parla, una frase alla volta. Il riconoscimento del browser può usare un servizio online e non è garantito offline; l’app non salva audio.</li>
          <li><strong>Notifiche:</strong> solo dopo Attiva notifiche e permesso del browser (stato attuale: {inventory.notificationPermission}). Importare un backup non concede il permesso. Con app/browser chiusi la consegna non è garantita.</li>
          <li><strong>Offline:</strong> stato rete {online ? 'online' : 'offline'}. Dopo il primo caricamento completo, app, sfondi e dati locali restano disponibili dalla cache/archivi del dispositivo. Cancellare dati/cache del sito può rimuoverli.</li>
          <li><strong>Service worker:</strong> gestisce solo file dell’app della stessa origine; non intercetta foto, immagini personali o dati IndexedDB.</li>
        </ul>
      </details>

      <div className="data-card" id="data-cancella">
        <h3>Cancella per categoria</h3>
        <p>Ogni cancellazione chiede conferma e riguarda solo la categoria scelta.</p>
        <div className="data-delete-list">
          {DELETE_ITEMS.map((item) => (
            <div key={item.id}>
              <span><strong>{item.label}</strong><small>{item.detail}</small></span>
              {confirmDelete === item.id ? (
                <span className="data-actions compact">
                  <button type="button" className="danger" disabled={busy} onClick={() => void run(async () => {
                    const message = await onDelete(item.id);
                    setConfirmDelete(null);
                    return message;
                  })}>
                    Conferma
                  </button>
                  <button type="button" disabled={busy} onClick={() => setConfirmDelete(null)}>
                    Annulla
                  </button>
                </span>
              ) : (
                <button type="button" disabled={busy} onClick={() => setConfirmDelete(item.id)}>
                  {item.label}
                </button>
              )}
            </div>
          ))}
        </div>
      </div>
      <p className="data-status" role="status" aria-live="polite">{status}</p>
    </section>
  );
}
