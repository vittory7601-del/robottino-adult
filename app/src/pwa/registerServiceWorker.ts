export type ServiceWorkerUpdateHandler = (registration: ServiceWorkerRegistration) => void;
export const UPDATE_COMPLETED_KEY = 'robottino-adult-update-completed-v1';

let registrationPromise: Promise<ServiceWorkerRegistration | null> | null = null;

/**
 * Register only the production build served over HTTPS.
 *
 * The script and scope are relative to the current document, so the same
 * build works at the GitHub Pages project path (/robottino-adult/) and at
 * any other HTTPS sub-path without hard-coding the repository name.
 */
export function registerServiceWorker(
  onUpdateReady?: ServiceWorkerUpdateHandler,
): Promise<ServiceWorkerRegistration | null> {
  if (registrationPromise) return registrationPromise;

  registrationPromise = (async () => {
    if (!import.meta.env.PROD) return null;
    if (window.location.protocol !== 'https:') return null;
    if (!('serviceWorker' in navigator)) return null;

    try {
      const scriptUrl = new URL('./sw.js', window.location.href);
      const scope = new URL('./', window.location.href).pathname;
      const registration = await navigator.serviceWorker.register(scriptUrl, {
        scope,
        updateViaCache: 'none',
      });

      const notifyIfWaiting = () => {
        if (registration.waiting && navigator.serviceWorker.controller) {
          onUpdateReady?.(registration);
        }
      };

      registration.addEventListener('updatefound', () => {
        const installing = registration.installing;
        if (!installing) return;
        installing.addEventListener('statechange', () => {
          if (installing.state === 'installed') notifyIfWaiting();
        });
      });
      notifyIfWaiting();

      // Check for a newer worker when the installed app returns to the
      // foreground; the user still decides when to activate it.
      document.addEventListener('visibilitychange', () => {
        if (document.visibilityState === 'visible') {
          void registration.update().catch(() => undefined);
        }
      });

      return registration;
    } catch {
      // Offline support must never prevent the avatar from opening.
      return null;
    }
  })();

  return registrationPromise;
}

export function activateServiceWorkerUpdate(
  registration: ServiceWorkerRegistration,
): void {
  if (!registration.waiting) return;
  let reloading = false;
  navigator.serviceWorker.addEventListener('controllerchange', () => {
    if (reloading) return;
    reloading = true;
    try { sessionStorage.setItem(UPDATE_COMPLETED_KEY, '1'); } catch { /* reload still proceeds */ }
    window.location.reload();
  }, { once: true });
  registration.waiting.postMessage({ type: 'SKIP_WAITING' });
}
