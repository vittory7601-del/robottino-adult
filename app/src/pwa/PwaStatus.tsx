import { useEffect, useRef, useState } from 'react';
import {
  activateServiceWorkerUpdate,
  registerServiceWorker,
} from './registerServiceWorker';

interface BeforeInstallPromptEvent extends Event {
  prompt: () => Promise<void>;
  userChoice: Promise<{ outcome: 'accepted' | 'dismissed'; platform: string }>;
}

function isStandalone(): boolean {
  const nav = window.navigator as Navigator & { standalone?: boolean };
  return window.matchMedia('(display-mode: standalone)').matches || nav.standalone === true;
}

let deferredInstallPrompt: BeforeInstallPromptEvent | null = null;

export default function PwaStatus({ mode = 'full', onOnlineChange, onUpdateReadyChange }: {
  mode?: 'alerts' | 'full';
  onOnlineChange?: (online: boolean) => void;
  onUpdateReadyChange?: (ready: boolean) => void;
}) {
  const [online, setOnline] = useState(() => navigator.onLine);
  const [installed, setInstalled] = useState(() => isStandalone());
  const [canInstall, setCanInstall] = useState(() => deferredInstallPrompt !== null);
  const [showHelp, setShowHelp] = useState(false);
  const [updateRegistration, setUpdateRegistration] =
    useState<ServiceWorkerRegistration | null>(null);
  const installPromptRef = useRef<BeforeInstallPromptEvent | null>(deferredInstallPrompt);

  useEffect(() => {
    const onOnline = () => { setOnline(true); onOnlineChange?.(true); };
    const onOffline = () => { setOnline(false); onOnlineChange?.(false); };
    const onBeforeInstall = (event: Event) => {
      event.preventDefault();
      deferredInstallPrompt = event as BeforeInstallPromptEvent;
      installPromptRef.current = deferredInstallPrompt;
      setCanInstall(true);
    };
    const onInstalled = () => {
      deferredInstallPrompt = null;
      installPromptRef.current = null;
      setCanInstall(false);
      setInstalled(true);
      setShowHelp(false);
    };

    window.addEventListener('online', onOnline);
    window.addEventListener('offline', onOffline);
    window.addEventListener('beforeinstallprompt', onBeforeInstall);
    window.addEventListener('appinstalled', onInstalled);

    onOnlineChange?.(navigator.onLine);
    void registerServiceWorker((registration) => {
      setUpdateRegistration(registration);
      onUpdateReadyChange?.(true);
    });

    return () => {
      window.removeEventListener('online', onOnline);
      window.removeEventListener('offline', onOffline);
      window.removeEventListener('beforeinstallprompt', onBeforeInstall);
      window.removeEventListener('appinstalled', onInstalled);
    };
  }, [onOnlineChange, onUpdateReadyChange]);

  const install = async () => {
    const prompt = installPromptRef.current;
    if (!prompt) {
      setShowHelp((current) => !current);
      return;
    }
    setShowHelp(false);
    await prompt.prompt();
    const choice = await prompt.userChoice.catch(() => null);
    deferredInstallPrompt = null;
    installPromptRef.current = null;
    setCanInstall(false);
    if (choice?.outcome === 'dismissed') setShowHelp(true);
  };

  if (mode === 'alerts' && online && !updateRegistration && !showHelp) return null;

  return (
    <div className={`pwa-status${mode === 'full' ? ' pwa-status-full' : ''}`} aria-live="polite">
      <div className="pwa-status-row">
        <span className={`pwa-dot${online ? ' online' : ' offline'}`} aria-hidden="true" />
        <span>{online ? (mode === 'full' ? 'Online' : 'Aggiornamento disponibile') : 'Offline · funzioni locali attive'}</span>
        {mode === 'full' && !installed && (
          <button type="button" onClick={() => { void install(); }} aria-expanded={showHelp}>
            {canInstall ? 'Installa' : 'Installa…'}
          </button>
        )}
        {updateRegistration && (
          <button
            type="button"
            className="pwa-update"
            onClick={() => activateServiceWorkerUpdate(updateRegistration)}
          >
            Aggiornamento pronto
          </button>
        )}
      </div>

      {showHelp && !installed && (
        <section className="pwa-help" aria-label="Come installare Robottino">
          <strong>Installa Robottino</strong>
          <p>
            <b>Android (Chrome):</b> menu ⋮ → <b>Installa app</b> oppure
            <b> Aggiungi a schermata Home</b>.
          </p>
          <p>
            <b>iPhone/iPad (Safari):</b> <b>Condividi</b> → <b>Aggiungi a Home</b>.
          </p>
          <p>
            Apri Robottino una prima volta online: avatar, chat locale e memoria
            restano disponibili offline. Personalizzazione, sfondi e pannelli
            secondari vengono salvati quando li apri la prima volta, quindi la
            prima apertura può richiedere la connessione. Il riconoscimento
            vocale del browser può richiedere Internet.
          </p>
          <button type="button" onClick={() => setShowHelp(false)}>Chiudi</button>
        </section>
      )}
    </div>
  );
}
