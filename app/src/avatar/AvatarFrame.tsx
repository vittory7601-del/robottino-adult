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

export type PersonalizationSection =
  | 'nome' | 'colori' | 'maschera' | 'aspetto' | 'accessori'
  | 'personalita' | 'sfondo' | 'fumetto' | 'salva';
export type AssistantCommand =
  | { type: 'background' | 'preset' | 'room-light' | 'room-variant' | 'scene-size' | 'emotion' | 'comic'; value: string }
  | { type: 'room' | 'original-background' }
  | { type: 'comic-text'; robot: string; user: string }
  | { type: 'personalization-patch'; patch: Record<string, string | number | boolean> }
  | { type: 'personalization-section'; section: PersonalizationSection };

export interface AvatarHandle {
  sendMotion: (motion: Motion) => void;
  sendExpression: (expression: Expression) => void;
  sendAssistantCommand: (command: AssistantCommand) => void;
}

const MOTIONS: Motion[] = ['idle', 'wave', 'walking', 'dance', 'jump', 'yes', 'no', 'bow', 'sitting', 'bravo', 'hug'];
const EXPRESSIONS: Expression[] = ['felice', 'calmo', 'sorpreso', 'triste', 'ascolta', 'parla'];
const BACKGROUNDS = ['studio-moderno','salotto-moderno','studio-domestico','camera-letto','giardino-parco','spiaggia-tropicale','montagna-natura','paesaggio-invernale','ambiente-spaziale','aula-scolastica','castello-fantasy','caffetteria','biblioteca-elegante'];
const PRESETS = ['azzurro','rosa','notte','verde','tramonto'];
const EMOTIONS = ['nessuno','felicita','curiosita','sorpresa','pensiero','affetto','sonno','ascolto','comprensione','tristezza'];

// Small controlled bridge injected into the sheet at runtime (sheet files on
// disk stay byte-identical to Betty's originals). It only accepts allowlisted
// motion/expression values from the parent app and clicks the sheet's own
// buttons, so avatar logic is not rewritten. Cross-sheet links are turned
// into view-switch messages to the parent instead of broken file links.
const BRIDGE = `<style>
/* Fase 1: only Robottino in the foreground. Title, hint and cross-sheet
   link never show inside the app; sheet tabs/panels show only when Betty
   taps Animazioni/Personalizza in the app's discreet bottom bar. */
#previewName,#hint,#sheetLink{display:none!important}
body:not(.app-ui) #tabs,body:not(.app-ui) section.panel,body:not(.app-ui) #btns{display:none!important}
body:not(.app-ui) #app{bottom:0!important}
/* Keep Robottino the same large size when controls open: the canvas keeps
   its full height and rises above the discreet lower panel instead of the
   stage shrinking (which made the character visibly smaller). */
#app{transition:bottom .35s ease,transform .35s ease!important}
body.app-ui section.panel{max-height:24dvh}
body.app-ui.panel-open #app{bottom:0!important;transform:translateY(-15dvh)}
body.app-panel-open #app{bottom:0!important;transform:translateY(-56px)}
body.app-chat-open #app{bottom:0!important;transform:translateY(-23dvh)}
@media (orientation:landscape) and (max-height:540px){
  body.app-ui section.panel{max-height:26dvh}
  body.app-ui.panel-open #app{bottom:calc(64px + 26dvh)!important;transform:none}
  body.app-panel-open #app{transform:translateY(-44px)}
  body.app-chat-open #app{transform:translateY(-24dvh)}
}
/* Mentre parla: niente finestre della scheda sopra Robottino. Le classi
   .open restano intatte per il ripristino; fumetto robot ridotto in alto,
   fumetto utente nascosto, simboli piccoli nell'angolo. */
body.app-speaking #tabs,body.app-speaking section.panel,body.app-speaking #btns,body.app-speaking #saveToast{display:none!important}
body.app-speaking #userBubble{display:none!important}
.studio-preset{display:grid;gap:8px;margin:10px 0;padding:12px;border:1px solid rgba(148,197,255,.35);border-radius:16px;background:rgba(10,20,38,.72);color:#eef2f7}
.studio-preset strong{font-size:15px}.studio-preset p{margin:0;font-size:12.5px;line-height:1.4;opacity:.86}
.studio-preset .row{display:flex;gap:8px;flex-wrap:wrap}
.studio-preset button{min-height:44px;border-radius:12px;border:1px solid rgba(226,235,245,.25);background:rgba(255,255,255,.08);color:#fff;padding:9px 14px;font:inherit}
.studio-preset button.primary{background:#7cc4ff;color:#0a1626;font-weight:700;border-color:transparent}
body.app-speaking.comic-on #app{top:128px!important}
body.app-speaking #robotBubble{top:calc(10px + env(safe-area-inset-top))!important;max-width:min(62%,300px)!important;max-height:116px;overflow:hidden;font-size:14px!important;padding:9px 12px!important}
body.app-speaking #emotionSymbols{top:calc(10px + env(safe-area-inset-top))!important;transform:scale(.72);transform-origin:top left}
body.app-speaking[data-comic-position="sinistra"] #emotionSymbols{transform-origin:top right}
@media (orientation:landscape) and (max-height:540px){
  body.app-speaking.comic-on #app{top:82px!important}
  body.app-speaking #robotBubble{max-height:64px;font-size:14px!important}
}
</style><script>
(function () {
  var MOTIONS = ${JSON.stringify(MOTIONS)};
  var EXPRESSIONS = ${JSON.stringify(EXPRESSIONS)};
  var BACKGROUNDS = ${JSON.stringify(BACKGROUNDS)};
  var PRESETS = ${JSON.stringify(PRESETS)};
  var EMOTIONS = ${JSON.stringify(EMOTIONS)};
  var pending = [];
  function clickSelector(selector) {
    var btn = document.querySelector(selector);
    if (!btn) return false;
    btn.click();
    return true;
  }
  function setComicText(id, value) {
    var el = document.getElementById(id);
    if (!el) return false;
    el.value = String(value || '').slice(0, 140);
    el.dispatchEvent(new Event('input', { bubbles: true }));
    return true;
  }

  var SECTIONS = ['nome','colori','maschera','aspetto','accessori','personalita','sfondo','fumetto','salva'];
  function fire(el, type) { el.dispatchEvent(new Event(type, { bubbles: true })); }
  function setColorInput(id, value) {
    var el = document.getElementById(id);
    if (!el || !/^#[0-9a-f]{6}$/i.test(String(value))) return false;
    el.value = String(value).toLowerCase();
    fire(el, 'input'); fire(el, 'change');
    return true;
  }
  function setCheckbox(id, value) {
    var el = document.getElementById(id);
    if (!el || typeof value !== 'boolean') return false;
    if (el.checked !== value) { el.checked = value; fire(el, 'change'); fire(el, 'click'); }
    return true;
  }
  function applyPatch(patch) {
    if (!patch || typeof patch !== 'object' || Array.isArray(patch)) return true;
    var ok = true;
    var colorInputs = {
      bodyColor: 'colorPicker', maskColor: 'maskColorPicker',
      borderColor: 'borderColorPicker', eyeColor: 'eyeColorPicker',
      bowColor: 'accBowColor', capColor: 'accCapColor',
      glassesColor: 'accGlassesColor', starColor: 'accStarColor',
      heartColor: 'accHeartColor', headphonesColor: 'accHeadphonesColor',
      scarfColor: 'accScarfColor', hairColor: 'hairColorPicker'
    };
    var checkboxes = {
      bow: 'accBow', cap: 'accCap', glasses: 'accGlasses', star: 'accStar',
      heart: 'accHeart', headphones: 'accHeadphones', scarf: 'accScarf',
      comicEnabled: 'comicEnabled', comicUserEnabled: 'comicUserEnabled'
    };
    var ranges = {
      headScale: [0.85, 1.15], bodyScale: [0.85, 1.15], armLength: [0.8, 1.25],
      legLength: [0.8, 1.25], legWidth: [0.8, 1.2], footSize: [0.8, 1.25]
    };
    // Tipo maschera prima di iride/capelli: i pulsanti Dolce non devono
    // ribaltare una scelta Classica/Con viso dello stesso patch.
    if (patch.maskType !== undefined) {
      if (['classica','viso','dolce'].indexOf(patch.maskType) < 0) ok = false;
      else {
        var radio = document.querySelector('input[name="maskType"][value="' + patch.maskType + '"]');
        if (!radio) ok = false;
        else if (!radio.checked) radio.click();
      }
    }
    Object.keys(patch).forEach(function(key) {
      var value = patch[key];
      if (key === 'maskType' || key === 'maskFace') return;
      if (colorInputs[key]) { if (!setColorInput(colorInputs[key], value)) ok = false; return; }
      if (checkboxes[key]) { if (!setCheckbox(checkboxes[key], value)) ok = false; return; }
      if (ranges[key]) {
        var range = document.getElementById(key);
        if (!range || typeof value !== 'number' || value < ranges[key][0] || value > ranges[key][1]) ok = false;
        else { range.value = String(value); fire(range, 'input'); fire(range, 'change'); }
        return;
      }
      if (key === 'irisColor') {
        var iris = document.querySelector('#irisBtns button[data-iris="' + String(value).toLowerCase() + '"]');
        if (iris) iris.click();
        else if (!setColorInput('eyeColorPicker', value)) ok = false;
        return;
      }
      if (key === 'mouthType') {
        if (['cuoricino','sorrisetto','gattino'].indexOf(value) < 0 ||
            !clickSelector('#mouthBtns button[data-mouth="' + value + '"]')) ok = false;
        return;
      }
      if (key === 'expression') {
        if (EXPRESSIONS.indexOf(value) < 0 ||
            !clickSelector('[data-expression="' + value + '"]')) ok = false;
        return;
      }
      if (key === 'roundEyes') {
        var eyeBtn = null;
        document.querySelectorAll('#btns button').forEach(function(btn) {
          if (/^Occhi (tondi|felici)$/.test(btn.textContent.trim())) eyeBtn = btn;
        });
        if (!eyeBtn || typeof value !== 'boolean') ok = false;
        else {
          var currentRound = eyeBtn.textContent.trim() === 'Occhi felici';
          if (currentRound !== value) eyeBtn.click();
        }
        return;
      }
      if (key === 'backgroundGallery') {
        if (BACKGROUNDS.indexOf(value) < 0 ||
            !clickSelector('[data-background-gallery="' + value + '"]')) ok = false;
        return;
      }
      if (key === 'backgroundPreset' && patch.backgroundMode === 'preset') {
        if (PRESETS.indexOf(value) < 0 ||
            !clickSelector('[data-background="' + value + '"]')) ok = false;
        return;
      }
      if (key === 'sceneSize') {
        if (['automatica','grande','media','piccola'].indexOf(value) < 0 ||
            !clickSelector('[data-scene-size="' + value + '"]')) ok = false;
        return;
      }
      if (key === 'roomLight') {
        if (['giorno','notte'].indexOf(value) < 0 ||
            !clickSelector('[data-room-light="' + value + '"]')) ok = false;
        return;
      }
      if (key === 'roomVariant') {
        if (['azzurra','rosa'].indexOf(value) < 0 ||
            !clickSelector('[data-room-variant="' + value + '"]')) ok = false;
        return;
      }
      if (key === 'emotionSymbol') {
        if (EMOTIONS.indexOf(value) < 0 ||
            !clickSelector('[data-emotion-symbol="' + value + '"]')) ok = false;
        return;
      }
      if (key === 'backgroundMode') {
        if (value === 'stanza' && !clickSelector('#roomChoice')) ok = false;
        return;
      }
      if (key === 'backgroundFit') return; // cover default for gallery/preset
      ok = false; // chiave non in allowlist: mai selettori arbitrari
    });
    return ok;
  }
  function openSection(section) {
    if (SECTIONS.indexOf(section) < 0) return true;
    var panel = document.getElementById('panel-' + section);
    var tab = document.querySelector('#tabs button[data-panel="panel-' + section + '"]');
    if (!panel || !tab) return false;
    if (!panel.classList.contains('open')) tab.click();
    return true;
  }
  function runCommand(command) {
    if (command.kind === 'motion') {
      // Direct allowlisted setter in Personalizzazione: hidden quick-motion
      // buttons must not be the only path for Salta/Abbraccio. Animazioni
      // sheet has visible buttons and falls back to click below.
      if (typeof window.__robottinoSetMotion === 'function' &&
          window.__robottinoSetMotion(command.value)) return true;
      return clickSelector('[data-motion="' + command.value + '"]');
    }
    if (command.kind === 'click') return clickSelector(command.selector);
    if (command.kind === 'comic-toggle') {
      var box = document.getElementById(command.id);
      if (!box) return false;
      if (box.checked !== command.checked) box.click();
      return true;
    }
    if (command.kind === 'comic-text') {
      var a = setComicText('robotComicText', command.robot);
      var b = setComicText('userComicText', command.user);
      return a && b;
    }
    if (command.kind === 'personalization-patch') return applyPatch(command.patch);
    if (command.kind === 'personalization-section') return openSection(command.section);
    return true;
  }
  function tryPending() {
    pending = pending.filter(function(command) { return !runCommand(command); });
  }
  function queue(command) {
    pending.push(command);
    tryPending();
    var tries = 0;
    var timer = setInterval(function() {
      tryPending();
      if (!pending.length || ++tries > 40) clearInterval(timer);
    }, 250);
  }
  window.addEventListener('message', function (event) {
    // srcDoc iframes can report an opaque origin ("null") on some phone
    // browsers, which silently rejected every app command. The parent
    // window identity + allowlisted values are the real check here.
    if (event.source !== window.parent) return;
    var data = event.data;
    if (!data || data.source !== 'robottino-app') return;
    var selector = null;
    if (data.type === 'motion' && MOTIONS.indexOf(data.value) >= 0) {
      queue({ kind: 'motion', value: data.value });
      return;
    } else if (data.type === 'expression' && EXPRESSIONS.indexOf(data.value) >= 0) {
      selector = '[data-expression="' + data.value + '"]';
    } else if (data.type === 'background' && BACKGROUNDS.indexOf(data.value) >= 0) {
      selector = '[data-background-gallery="' + data.value + '"]';
    } else if (data.type === 'preset' && PRESETS.indexOf(data.value) >= 0) {
      selector = '[data-background="' + data.value + '"]';
    } else if (data.type === 'room') {
      selector = '#roomChoice';
    } else if (data.type === 'original-background') {
      selector = '#originalBackgroundBtn';
    } else if (data.type === 'room-light' && ['giorno','notte'].indexOf(data.value) >= 0) {
      selector = '[data-room-light="' + data.value + '"]';
    } else if (data.type === 'room-variant' && ['azzurra','rosa'].indexOf(data.value) >= 0) {
      selector = '[data-room-variant="' + data.value + '"]';
    } else if (data.type === 'scene-size' && ['automatica','grande','media','piccola'].indexOf(data.value) >= 0) {
      selector = '[data-scene-size="' + data.value + '"]';
    } else if (data.type === 'emotion' && EMOTIONS.indexOf(data.value) >= 0) {
      selector = '[data-emotion-symbol="' + data.value + '"]';
    } else if (data.type === 'comic' && ['show','hide','user-show','user-hide'].indexOf(data.value) >= 0) {
      queue({ kind: 'comic-toggle',
        id: data.value.indexOf('user-') === 0 ? 'comicUserEnabled' : 'comicEnabled',
        checked: data.value === 'show' || data.value === 'user-show' });
      return;
    } else if (data.type === 'comic-text') {
      queue({ kind: 'comic-text', robot: data.robot, user: data.user });
      return;
    } else if (data.type === 'personalization-patch') {
      queue({ kind: 'personalization-patch', patch: data.patch });
      return;
    } else if (data.type === 'personalization-section') {
      queue({ kind: 'personalization-section', section: data.section });
      return;
    }
    if (data.type === 'panel') {
      document.body.classList.toggle('app-panel-open', data.value === 'open');
      document.body.classList.toggle('app-chat-open', data.value === 'chat');
      return;
    }
    if (data.type === 'speaking') {
      document.body.classList.toggle('app-speaking', data.value === 'on');
      return;
    }
    if (data.type === 'ui') {
      var show = data.value === 'show';
      document.body.classList.toggle('app-ui', show);
      if (!show) {
        document.body.classList.remove('panel-open');
        document.querySelectorAll('section.panel.open').forEach(function (el) {
          el.classList.remove('open');
        });
        document.querySelectorAll('#tabs button.on').forEach(function (el) {
          el.classList.remove('on');
        });
      }
      if (show && !document.querySelector('section.panel.open')) {
        var base = document.querySelector('#tabs button[data-panel="panel-base"]');
        if (base) base.click();
      }
      window.dispatchEvent(new Event('resize'));
      return;
    }
    if (selector) queue({ kind: 'click', selector: selector });
  });
  // Fase 11 preset: evident in Personalizza > Sfondo, applied by the app
  // with an exact snapshot so Betty's previous choices can be restored.
  var gallery = document.getElementById('backgroundGalleryChoices');
  if (gallery && !document.querySelector('.studio-preset')) {
    var box = document.createElement('div');
    box.className = 'studio-preset';
    box.innerHTML = '<strong>Studio moderno</strong>'
      + '<p>Combinazione matura: loft al crepuscolo, Robottino più piccolo sul tappeto, maschera blu notte e nessun accessorio. Le tue scelte precedenti vengono conservate.</p>'
      + '<div class="row"><button type="button" class="primary" data-studio-preset>Prova Studio moderno</button>'
      + '<button type="button" data-studio-restore>Ripristina precedente</button></div>';
    gallery.parentNode.insertBefore(box, gallery);
    box.querySelector('[data-studio-preset]').addEventListener('click', function () {
      window.parent.postMessage({ source: 'robottino-avatar', type: 'preset-studio' }, '*');
    });
    box.querySelector('[data-studio-restore]').addEventListener('click', function () {
      window.parent.postMessage({ source: 'robottino-avatar', type: 'preset-restore' }, '*');
    });
  }
  document.addEventListener('pointerdown', function (event) {
    var interactive = event.target.closest
      ? event.target.closest('#tabs,section.panel,#btns,button,input,select,textarea,a,summary,label')
      : null;
    window.parent.postMessage(
      { source: 'robottino-avatar', type: interactive ? 'activity' : 'outside' },
      '*'
    );
  });
  document.addEventListener('keydown', function () {
    window.parent.postMessage({ source: 'robottino-avatar', type: 'activity' }, '*');
  });
  document.addEventListener('click', function (event) {
    var link = event.target.closest ? event.target.closest('a[href*="scheda-"]') : null;
    if (!link) return;
    event.preventDefault();
    var view = link.getAttribute('href').indexOf('personalizzazione') >= 0
      ? 'personalizzazione' : 'animazioni';
    window.parent.postMessage(
      { source: 'robottino-avatar', type: 'view', value: view },
      '*'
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
  /** Show the sheet's own tabs/panels (only after Betty taps a control). */
  showSheetControls: boolean;
  /** App Movimenti/Chat panel: raise character without shrinking it. */
  panelOpen: boolean | 'chat';
  /** While speaking, sheet windows hide temporarily without losing state. */
  speaking: boolean;
  onOutsideTap?: () => void;
  onActivity?: () => void;
  onStudioPreset?: () => void;
  onRestorePreset?: () => void;
}

const AvatarFrame = forwardRef<AvatarHandle, Props>(function AvatarFrame(
  { view, onViewChange, showSheetControls, panelOpen, speaking, onOutsideTap, onActivity, onStudioPreset, onRestorePreset },
  ref,
) {
  const iframeRef = useRef<HTMLIFrameElement>(null);
  const [srcDoc, setSrcDoc] = useState('');
  const [srcDocView, setSrcDocView] = useState<AvatarView | null>(null);
  const [loadedView, setLoadedView] = useState<AvatarView | null>(null);
  const pendingRef = useRef<Record<string, unknown>[]>([]);
  const loadedViewRef = useRef<AvatarView | null>(null);
  const readyRef = useRef(false);
  readyRef.current = Boolean(srcDoc && srcDocView === view && loadedView === view);

  useEffect(() => {
    let cancelled = false;
    loadedViewRef.current = null;
    setLoadedView(null);
    loadSheet(view).then((html) => {
      if (!cancelled) {
        setSrcDoc(withBridge(html));
        setSrcDocView(view);
      }
    });
    return () => {
      cancelled = true;
    };
  }, [view]);

  const postCommand = (command: Record<string, unknown>) => {
    const message = { source: 'robottino-app', ...command };
    const needsPersonalization =
      command.type === 'personalization-patch' || command.type === 'personalization-section';
    if (!readyRef.current || (needsPersonalization && loadedViewRef.current !== 'personalizzazione')) {
      // Chat/voice can switch Animazioni -> Personalizzazione and issue a
      // motion/background/comic command before the new sheet has loaded.
      // Queue in the parent instead of posting to the previous iframe,
      // where the command would be lost when srcDoc is replaced.
      pendingRef.current = [...pendingRef.current.slice(-29), message];
      return;
    }
    iframeRef.current?.contentWindow?.postMessage(message, '*');
  };

  const flushPending = () => {
    const pending = pendingRef.current;
    pendingRef.current = [];
    pending.forEach((message) =>
      iframeRef.current?.contentWindow?.postMessage(message, '*'));
  };

  useImperativeHandle(ref, () => ({
    sendMotion: (motion) => postCommand({ type: 'motion', value: motion }),
    sendExpression: (expression) => postCommand({ type: 'expression', value: expression }),
    sendAssistantCommand: (command) => postCommand({ ...command }),
  }));

  const sendUi = () => {
    iframeRef.current?.contentWindow?.postMessage(
      { source: 'robottino-app', type: 'ui', value: showSheetControls ? 'show' : 'hide' },
      '*',
    );
    iframeRef.current?.contentWindow?.postMessage(
      { source: 'robottino-app', type: 'panel', value: panelOpen === 'chat' ? 'chat' : panelOpen ? 'open' : 'closed' },
      '*',
    );
    iframeRef.current?.contentWindow?.postMessage(
      { source: 'robottino-app', type: 'speaking', value: speaking ? 'on' : 'off' },
      '*',
    );
  };

  useEffect(sendUi, [showSheetControls, panelOpen, speaking, srcDoc]);

  useEffect(() => {
    const onMessage = (event: MessageEvent) => {
      if (event.source !== iframeRef.current?.contentWindow) return;
      const data = event.data as { source?: string; type?: string; value?: string };
      if (data?.source === 'robottino-avatar' && data.type === 'view') {
        if (data.value === 'animazioni' || data.value === 'personalizzazione') {
          onViewChange(data.value);
        }
      }
      if (data?.source === 'robottino-avatar' && data.type === 'outside') onOutsideTap?.();
      if (data?.source === 'robottino-avatar' && data.type === 'activity') onActivity?.();
      if (data?.source === 'robottino-avatar' && data.type === 'preset-studio') onStudioPreset?.();
      if (data?.source === 'robottino-avatar' && data.type === 'preset-restore') onRestorePreset?.();
    };
    window.addEventListener('message', onMessage);
    return () => window.removeEventListener('message', onMessage);
  }, [onViewChange, onOutsideTap, onActivity, onStudioPreset, onRestorePreset]);

  return (
    <iframe
      ref={iframeRef}
      className="avatar-frame"
      title={view === 'animazioni' ? 'Robottino — animazioni' : 'Robottino — personalizzazione'}
      srcDoc={srcDoc}
      onLoad={() => {
        if (srcDoc && srcDocView === view) {
          loadedViewRef.current = view;
          setLoadedView(view);
          readyRef.current = true;
          sendUi();
          flushPending();
        }
      }}
    />
  );
});

export default AvatarFrame;
