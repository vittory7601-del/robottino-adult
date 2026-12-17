import { forwardRef, useEffect, useImperativeHandle, useRef, useState } from 'react';
// Avatar code moved into app/src/ unchanged (brief: do not rewrite it).
// The standalone sheets are imported as raw HTML modules and shown via srcDoc,
// so their embedded 3D library keeps working offline with no CDN. Each sheet
// is loaded lazily, one at a time, to keep the first load light on the phone.
const loadSheet = (view: AvatarView): Promise<string> =>
  view === 'animazioni'
    ? import('./scheda-animazioni-v4.html?raw').then((m) => m.default)
    : import('./scheda-personalizzazione-v23.html?raw').then((m) => m.default);

export type AvatarView = 'animazioni' | 'personalizzazione';
export type Motion =
  | 'idle' | 'wave' | 'walking' | 'dance' | 'jump' | 'yes' | 'no'
  | 'bow' | 'sitting' | 'bravo' | 'hug';
export type Expression = 'felice' | 'calmo' | 'sorpreso' | 'triste' | 'ascolta' | 'parla';

export interface AvatarHandle {
  sendMotion: (motion: Motion) => void;
  sendExpression: (expression: Expression) => void;
}

const MOTIONS: Motion[] = ['idle', 'wave', 'walking', 'dance', 'jump', 'yes', 'no', 'bow', 'sitting', 'bravo', 'hug'];
const EXPRESSIONS: Expression[] = ['felice', 'calmo', 'sorpreso', 'triste', 'ascolta', 'parla'];

// Small controlled bridge injected into the sheet at runtime (sheet files on
// disk stay byte-identical to Betty's originals). It only accepts allowlisted
// motion/expression values from the parent app and clicks the sheet's own
// buttons, so avatar logic is not rewritten. Cross-sheet links are turned
// into view-switch messages to the parent instead of broken file links.
const BRIDGE = `<style>#sheetLink{display:none!important}</style><script>
(function () {
  var MOTIONS = ${JSON.stringify(MOTIONS)};
  var EXPRESSIONS = ${JSON.stringify(EXPRESSIONS)};
  window.addEventListener('message', function (event) {
    if (event.origin !== window.location.origin) return;
    var data = event.data;
    if (!data || data.source !== 'robottino-app') return;
    var selector = null;
    if (data.type === 'motion' && MOTIONS.indexOf(data.value) >= 0) {
      selector = '[data-motion="' + data.value + '"]';
    } else if (data.type === 'expression' && EXPRESSIONS.indexOf(data.value) >= 0) {
      selector = '[data-expression="' + data.value + '"]';
    }
    if (selector) {
      var btn = document.querySelector(selector);
      if (btn) btn.click();
    }
  });
  document.addEventListener('click', function (event) {
    var link = event.target.closest ? event.target.closest('a[href*="scheda-"]') : null;
    if (!link) return;
    event.preventDefault();
    var view = link.getAttribute('href').indexOf('personalizzazione') >= 0
      ? 'personalizzazione' : 'animazioni';
    window.parent.postMessage(
      { source: 'robottino-avatar', type: 'view', value: view },
      window.location.origin
    );
  });
})();
</script>`;

function withBridge(html: string): string {
  return html.includes('</body>') ? html.replace('</body>', `${BRIDGE}</body>`) : html + BRIDGE;
}

interface Props {
  view: AvatarView;
  onViewChange: (view: AvatarView) => void;
}

const AvatarFrame = forwardRef<AvatarHandle, Props>(function AvatarFrame(
  { view, onViewChange },
  ref,
) {
  const iframeRef = useRef<HTMLIFrameElement>(null);
  const [srcDoc, setSrcDoc] = useState('');
  useEffect(() => {
    let cancelled = false;
    loadSheet(view).then((html) => {
      if (!cancelled) setSrcDoc(withBridge(html));
    });
    return () => {
      cancelled = true;
    };
  }, [view]);

  useImperativeHandle(ref, () => ({
    sendMotion: (motion) =>
      iframeRef.current?.contentWindow?.postMessage(
        { source: 'robottino-app', type: 'motion', value: motion },
        window.location.origin,
      ),
    sendExpression: (expression) =>
      iframeRef.current?.contentWindow?.postMessage(
        { source: 'robottino-app', type: 'expression', value: expression },
        window.location.origin,
      ),
  }));

  useEffect(() => {
    const onMessage = (event: MessageEvent) => {
      if (event.origin !== window.location.origin) return;
      const data = event.data as { source?: string; type?: string; value?: string };
      if (data?.source === 'robottino-avatar' && data.type === 'view') {
        if (data.value === 'animazioni' || data.value === 'personalizzazione') {
          onViewChange(data.value);
        }
      }
    };
    window.addEventListener('message', onMessage);
    return () => window.removeEventListener('message', onMessage);
  }, [onViewChange]);

  return (
    <iframe
      ref={iframeRef}
      className="avatar-frame"
      title={view === 'animazioni' ? 'Robottino — animazioni' : 'Robottino — personalizzazione'}
      srcDoc={srcDoc}
    />
  );
});

export default AvatarFrame;
