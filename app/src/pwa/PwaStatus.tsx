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

export default function PwaStatus() {
  const [online, setOnline] = useState(() => navigator.onLine);
  const [installed, setInstalled] = useState(() => isStandalone());
  const [canInstall, setCanInstall] = useState(false);
  const [showHelp, setShowHelp] = useState(false);
  const [updateRegistration, setUpdateRegistration] =
    useState<ServiceWorkerRegistration | null>(null);
  const installPromptRef = useRef<BeforeInstallPromptEvent | null>(null);

  useEffect(() => {
    const onOnline = () => setOnline(true);
    const onOffline = () => setOnline(false);
    const onBeforeInstall = (event: Event) => {
      event.preventDefault();
      installPromptRef.current = event as BeforeInstallPromptEvent;
      setCanInstall(true);
    };
    const onInstalled = () => {
      installPromptRef.current = null;
      setCanInstall(false);
      setInstalled(true);
      setShowHelp(false);
    };

    window.addEventListener('online', onOnline);
    window.addEventListener('offline', onOffline);
    window.addEventListener('beforeinstallprompt', onBeforeInstall);
    window.addEventListener('appinstalled', onInstalled);

    void registerServiceWorker((registration) => {
      setUpdateRegistration(registration);
    });

    return () => {
      window.removeEventListener('online', onOnline);
      window.removeEventListener('offline', onOffline);
      window.removeEventListener('beforeinstallprompt', onBeforeInstall);
      window.removeEventListener('appinstalled', onInstalled);
    };
  }, []);

  const install = async () => {
    const prompt = installPromptRef.current;
    if (!prompt) {
      setShowHelp((current) => !current);
      return;
    }
    setShowHelp(false);
    await prompt.prompt();
    const choice = await prompt.userChoice.catch(() => null);
    installPromptRef.current = null;
    setCanInstall(false);
    if (choice?.outcome === 'dismissed') setShowHelp(true);
  };

  return (
    <div className="pwa-status" aria-live="polite">
      <div className="pwa-status-row">
        <span className={`pwa-dot${online ? ' online' : ' offline'}`} aria-hidden="true" />
        <span>{online ? 'Online' : 'Offline · funzioni locali attive'}</span>
        {!installed && (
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
            Apri Robottino una prima volta online: poi avatar, personalizzazione,
            chat locale, sfondi e memoria restano disponibili offline. Il
            riconoscimento vocale del browser può invece richiedere Internet.
          </p>
          <button type="button" onClick={() => setShowHelp(false)}>Chiudi</button>
        </section>
      )}
    </div>
  );
}
