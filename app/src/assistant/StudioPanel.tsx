import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import PanelHeader from './PanelHeader';
import {
  argomentiStudio, domandeQuiz, storie, vocaboli,
  type MovimentoSuggerito,
} from './studio-content';
import {
  STUDIO_ENVIRONMENTS, quizFeedback, readingChunks, summarizeLocalText,
  type StudioEnvironment, type StudioExpression, type StudioMotion,
  type StudioObject,
} from './studio';
import type { BackgroundId } from './action-registry';
import {
  STANZE, STATO_INIZIALE, annullaAzione, avviaAzione, azioneInCorso,
  azioneStanzaById, concludiAzione, durataTotaleMs, oggettoPerAzione,
  stanzaById,
  type AzioneStanzaId, type RichiestaStanza, type StanzaId, type StatoStanza,
} from './stanze';

type Tab = 'ambienti' | 'stanze' | 'storie' | 'studia' | 'quiz' | 'leggi' | 'parole';

interface Props {
  voiceEnabled: boolean;
  onSpeak: (text: string) => void;
  onStopSpeech: () => void;
  onAvatarCue: (motion: StudioMotion | null, expression: StudioExpression) => void;
  onEnvironment: (background: BackgroundId, environmentId: string, stanzaMode?: boolean) => void;
  onLampada: (evening: boolean) => void;
  sceneObjectRequest: { id: string; nonce: number } | null;
  onSceneObjectHandled: () => void;
  /** Stanze Robottino: comandi arrivati da Chat/voce e eventi dalla scena 3D. */
  stanzaRequest: RichiestaStanza | null;
  onStanzaRequestHandled: () => void;
  stanzaEvent: { tipo: 'finita' | 'annullata'; nonce: number } | null;
  onStanzaEventHandled: () => void;
  onStanzaAction: (oggettoId: string, azioneId: AzioneStanzaId) => void;
  onStanzaCancel: () => void;
  onStanzaTimeout: () => void;
  onStanzaCenter: () => void;
  /** true quando è aperta la scheda Stanze: scena 3D ed elenco in un'unica finestra. */
  onStanzeWindowChange?: (open: boolean) => void;
  /** Chiude la finestra Studio e torna alla scena. */
  onClose: () => void;
}

const OBJECT_ICONS: Record<string, string> = {
  lavagna: '🧑‍🏫', lampada: '💡', scrivania: '🪑',
  fiore: '🌸', albero: '🌳', panchina: '🪑', farfalla: '🦋',
  tazza: '☕', pianta: '🪴', finestra: '🪟', tavolo: '🍽️',
  ombrellone: '⛱️', barchetta: '⛵', onde: '🌊', sabbia: '🏖️',
  telescopio: '🔭', pianeta: '🪐', stella: '⭐', luna: '🌙',
  colori: '🎨', banco: '✏️', 'lavagna-aula': '🖍️', 'libro-aula': '📚',
  robot: '🤖', ingranaggio: '⚙️', pannello: '🎛️', attrezzi: '🧰',
  pianoforte: '🎹', chitarra: '🎸', altoparlante: '🔊', divano: '🛋️',
  cuscino: '🛏️', orologio: '🕰️', comodino: '🪑', 'finestra-camera': '🪟',
  torre: '🏰', scudo: '🛡️', scrigno: '🧰', ponte: '🌉',
  piatto: '🍽️', bicchiere: '🥛', palla: '⚽', blocchi: '🧱', lavandino: '🧼', letto: '🛏️', vasca: '🛁',
  annaffiatoio: '🚿', scaffale: '📚', gabinetto: '🚽',
  'robot-Officina': '🤖', 'tavolo-pittura': '🎨', 'sabbia-castello': '🏰',
};

const MOTION_MAP: Record<MovimentoSuggerito, StudioMotion> = {
  saluta: 'wave', balla: 'dance', bravo: 'bravo', abbraccio: 'hug', inchino: 'bow',
};

// Sezione Studio (19 dic 2026): contenuti originali locali, nessuna
// cronologia salvata, nessun invio di dati. Il pannello resta basso e
// a scomparsa come gli altri; mentre Robottino parla sparisce (CSS App)
// e resta solo "Ferma voce".
export default function StudioPanel({
  voiceEnabled, onSpeak, onStopSpeech, onAvatarCue, onEnvironment, onLampada,
  sceneObjectRequest, onSceneObjectHandled,
  stanzaRequest, onStanzaRequestHandled, stanzaEvent, onStanzaEventHandled,
  onStanzaAction, onStanzaCancel, onStanzaTimeout, onStanzaCenter, onStanzeWindowChange, onClose,
}: Props) {
  const [environment, setEnvironment] = useState<StudioEnvironment>(STUDIO_ENVIRONMENTS[0]);
  const [evening, setEvening] = useState(false);
  const [message, setMessage] = useState(
    'Scegli un ambiente e tocca un oggetto, oppure apri Storie, Studia o Quiz.',
  );
  const [storyId, setStoryId] = useState(storie[0]?.id ?? '');
  const [paragraph, setParagraph] = useState(0);
  const [topicId, setTopicId] = useState(argomentiStudio[0]?.id ?? '');
  const [checkIndex, setCheckIndex] = useState(0);
  const [checkShown, setCheckShown] = useState(false);
  const [quizIndex, setQuizIndex] = useState(0);
  const [quizScore, setQuizScore] = useState(0);
  const [quizAnswered, setQuizAnswered] = useState<number | null>(null);
  const [readText, setReadText] = useState('');
  const [readChunk, setReadChunk] = useState(0);
  const [summary, setSummary] = useState('');
  const [wordIndex, setWordIndex] = useState(0);
  const [wordShown, setWordShown] = useState(false);

  // --- Stanze Robottino: quattro stanze, sei azioni, una alla volta. ---
  const [tab, setTab] = useState<Tab>('ambienti');
  const [stanzaId, setStanzaId] = useState<StanzaId>('cucina');
  const [statoStanza, setStatoStanza] = useState<StatoStanza>(STATO_INIZIALE);
  const statoStanzaRef = useRef<StatoStanza>(STATO_INIZIALE);
  const stanzaIdRef = useRef<StanzaId>('cucina');
  const stanzaTimerRef = useRef<number | null>(null);
  const stanza = stanzaById(stanzaId) ?? STANZE[0];
  const azioneStanzaCorrente = azioneInCorso(statoStanza);
  statoStanzaRef.current = statoStanza;
  stanzaIdRef.current = stanzaId;
  // I callback del genitore possono cambiare a ogni render: teniamo sempre
  // quelli più recenti in un ref, così gli effetti non si riavviano.
  const stanzaCbRef = useRef({ onEnvironment, onSpeak, onStanzaAction, onStanzaCancel, onStanzaTimeout, onStanzaCenter,
    onStanzaRequestHandled, onStanzaEventHandled, voiceEnabled });
  stanzaCbRef.current = { onEnvironment, onSpeak, onStanzaAction, onStanzaCancel, onStanzaTimeout, onStanzaCenter,
    onStanzaRequestHandled, onStanzaEventHandled, voiceEnabled };

  const fermaTimerStanza = () => {
    if (stanzaTimerRef.current !== null) {
      window.clearTimeout(stanzaTimerRef.current);
      stanzaTimerRef.current = null;
    }
  };

  const entraInStanza = useCallback((id: StanzaId) => {
    const target = stanzaById(id);
    if (!target) return;
    fermaTimerStanza();
    stanzaCbRef.current.onStanzaCancel();
    setStatoStanza(STATO_INIZIALE);
    setStanzaId(id);
    stanzaCbRef.current.onEnvironment(target.background as BackgroundId, target.sceneId, true);
    setMessage(target.intro);
  }, []);

  const concludiStanza = useCallback(() => {
    fermaTimerStanza();
    setStatoStanza((corrente) => concludiAzione(corrente));
  }, []);

  const avviaAzioneStanza = useCallback((azioneId: AzioneStanzaId, conVoce: boolean) => {
    const azione = azioneStanzaById(azioneId);
    const oggetto = oggettoPerAzione(azioneId);
    const target = oggetto ? STANZE.find((item) => item.oggetti.includes(oggetto)) : undefined;
    if (!azione || !oggetto || !target) return;
    const esito = avviaAzione(statoStanzaRef.current, azioneId, target.id, Date.now());
    const cb = stanzaCbRef.current;
    if (!esito.ok) {
      setMessage(esito.messaggio);
      if (conVoce && cb.voiceEnabled) cb.onSpeak(esito.messaggio);
      return;
    }
    if (stanzaIdRef.current !== target.id) {
      setStanzaId(target.id);
      stanzaIdRef.current = target.id;
      cb.onEnvironment(target.background as BackgroundId, target.sceneId, true);
    }
    statoStanzaRef.current = esito.stato;
    setStatoStanza(esito.stato);
    setMessage(azione.frase);
    if (conVoce && cb.voiceEnabled) cb.onSpeak(azione.frase);
    cb.onStanzaAction(esito.stato.oggettoId, azioneId);
    fermaTimerStanza();
    // Rete di sicurezza se la scena 3D non risponde (WebGL assente, scheda nascosta).
    stanzaTimerRef.current = window.setTimeout(() => {
      stanzaTimerRef.current = null;
      // Rete di sicurezza: il motore della scena applica P5 (tempo scaduto) e
      // riporta Robottino fermo al centro; qui il pannello conclude l'azione.
      stanzaCbRef.current.onStanzaTimeout();
      statoStanzaRef.current = STATO_INIZIALE;
      setStatoStanza((corrente) => concludiAzione(corrente, azioneId));
      setMessage('Robottino ha finito e torna al centro.');
    }, durataTotaleMs(azioneId) + 900);
  }, []);

  const fermaAzioneStanza = useCallback(() => {
    fermaTimerStanza();
    stanzaCbRef.current.onStanzaCancel();
    setStatoStanza((corrente) => annullaAzione(corrente));
    statoStanzaRef.current = STATO_INIZIALE;
    setMessage('Robottino si ferma e torna al centro.');
  }, []);

  // Uscendo dal pannello l'azione in corso viene sempre annullata.
  useEffect(() => () => {
    fermaTimerStanza();
    stanzaCbRef.current.onStanzaCancel();
  }, []);

  // Se l'app va in background (schermo spento, altra app) la scena 3D si ferma
  // e il timer non deve concludere l'azione da solo: si annulla e si torna fermi.
  useEffect(() => {
    if (typeof document === 'undefined') return undefined;
    const onVisibility = () => {
      if (document.visibilityState === 'visible') return;
      if (!azioneInCorso(statoStanzaRef.current)) return;
      fermaTimerStanza();
      stanzaCbRef.current.onStanzaCancel();
      statoStanzaRef.current = STATO_INIZIALE;
      setStatoStanza((corrente) => annullaAzione(corrente));
      setMessage('Robottino si ferma e torna al centro.');
    };
    document.addEventListener('visibilitychange', onVisibility);
    return () => document.removeEventListener('visibilitychange', onVisibility);
  }, []);

  // Stanze 29 dic: scena 3D ed elenco oggetti in un'unica finestra.
  // Si segnala al genitore quando la scheda Stanze è aperta; l'altezza del
  // pannello serve al CSS per ritagliare la scena 3D esattamente sopra.
  const panelSectionRef = useRef<HTMLElement | null>(null);
  const onStanzeWindowChangeRef = useRef(onStanzeWindowChange);
  onStanzeWindowChangeRef.current = onStanzeWindowChange;
  useEffect(() => {
    onStanzeWindowChangeRef.current?.(tab === 'stanze');
    return () => { onStanzeWindowChangeRef.current?.(false); };
  }, [tab]);
  useEffect(() => {
    if (tab !== 'stanze' || typeof ResizeObserver === 'undefined') return undefined;
    const el = panelSectionRef.current;
    if (!el) return undefined;
    const root = document.documentElement;
    const bar = document.querySelector<HTMLElement>('.bottom-bar');
    if (!bar) return undefined;
    const update = () => {
      const r = el.getBoundingClientRect();
      // Nascosto (pannello chiuso) il pannello misura zero: si tiene l'ultimo valore.
      if (r.height <= 1) return;
      root.style.setProperty('--stanze-panel-h', `${Math.round(r.height)}px`);
      // Quanto abbassare il bordo inferiore della scena: dalla cima del
      // pannello fino al fondo del palcoscenico (dove inizia la barra in
      // basso). La scena si accorcia davvero, così la telecamera rifà
      // l'inquadratura e Robottino resta tutto sopra l'elenco.
      const barTop = bar.getBoundingClientRect().top;
      root.style.setProperty('--stanze-clip-bottom', `${Math.max(0, Math.round(barTop - r.top))}px`);
    };
    update();
    const ro = new ResizeObserver(update);
    ro.observe(el);
    ro.observe(bar);
    window.addEventListener('resize', update);
    window.addEventListener('orientationchange', update);
    return () => {
      ro.disconnect();
      window.removeEventListener('resize', update);
      window.removeEventListener('orientationchange', update);
    };
  }, [tab]);

  // Aprendo la scheda Stanze si entra nella stanza scelta (scena 3D + sfondo).
  useEffect(() => {
    if (tab !== 'stanze') return;
    const target = stanzaById(stanzaIdRef.current) ?? STANZE[0];
    stanzaCbRef.current.onEnvironment(target.background as BackgroundId, target.sceneId, true);
  }, [tab]);

  // Tocco sulla scheda Stanze: se non c'è un'azione in corso, il messaggio
  // diventa quello della stanza (non resta quello dell'ambiente precedente).
  const apriScheda = (id: Tab) => {
    // Uscendo dalla scheda Stanze la stanza 3D lascia il posto allo sfondo
    // personale: un'azione ancora in corso si ferma e Robottino torna al centro.
    if (tab === 'stanze' && id !== 'stanze' && azioneInCorso(statoStanzaRef.current)) {
      fermaAzioneStanza();
    }
    if (id === 'stanze' && tab !== 'stanze' && !azioneInCorso(statoStanzaRef.current)) {
      const target = stanzaById(stanzaIdRef.current) ?? STANZE[0];
      setMessage(target.intro);
    }
    setTab(id);
  };

  // Eventi dalla scena 3D: fine naturale o annullamento (es. trascinamento).
  useEffect(() => {
    if (!stanzaEvent) return;
    fermaTimerStanza();
    if (stanzaEvent.tipo === 'annullata') {
      setStatoStanza((corrente) => annullaAzione(corrente));
      statoStanzaRef.current = STATO_INIZIALE;
      setMessage('Azione fermata: Robottino torna al centro.');
    } else {
      setStatoStanza((corrente) => concludiAzione(corrente));
      statoStanzaRef.current = STATO_INIZIALE;
    }
    stanzaCbRef.current.onStanzaEventHandled();
  }, [stanzaEvent]);

  // Comandi arrivati da Chat o voce: vai in una stanza, fai un'azione, ferma.
  useEffect(() => {
    if (!stanzaRequest) return;
    setTab('stanze');
    if (stanzaRequest.tipo === 'vai') {
      entraInStanza(stanzaRequest.stanzaId);
    } else if (stanzaRequest.tipo === 'azione') {
      avviaAzioneStanza(stanzaRequest.azioneId, false);
    } else {
      fermaAzioneStanza();
    }
    stanzaCbRef.current.onStanzaRequestHandled();
  }, [stanzaRequest, entraInStanza, avviaAzioneStanza, fermaAzioneStanza]);

  const story = useMemo(() => storie.find((s) => s.id === storyId) ?? storie[0], [storyId]);
  const topic = useMemo(
    () => argomentiStudio.find((t) => t.id === topicId) ?? argomentiStudio[0], [topicId],
  );
  const quiz = domandeQuiz[quizIndex % domandeQuiz.length];
  const chunks = useMemo(() => readingChunks(readText), [readText]);
  const word = vocaboli[wordIndex % vocaboli.length];

  const [longParts, setLongParts] = useState<string[]>([]);
  const [longIndex, setLongIndex] = useState(0);
  const speak = (text: string) => {
    const parts = readingChunks(text, 450);
    setLongParts(parts.length > 1 ? parts : []);
    setLongIndex(0);
    setMessage(text);
    if (voiceEnabled) onSpeak(parts[0] ?? text);
  };
  const speakNextPart = () => {
    const next = longIndex + 1;
    if (next >= longParts.length) return;
    setLongIndex(next);
    if (voiceEnabled) onSpeak(longParts[next]);
  };

  const chooseEnvironment = (env: StudioEnvironment) => {
    setEnvironment(env);
    // Ogni ambiente parte dalla propria luce diurna: non riutilizzare
    // lo stato "sera" della Biblioteca quando si cambia stanza.
    setEvening(false);
    onEnvironment(env.background, env.id);
    onAvatarCue('wave', 'felice');
    speak(`${env.intro} Resta come sfondo anche dopo: di’ “annulla” in Chat per tornare indietro.`);
  };

  const touchObject = (object: StudioObject) => {
    onAvatarCue(object.motion, object.expression);
    if (object.action === 'luce') {
      const next = !evening;
      setEvening(next);
      onLampada(next);
      speak(next
        ? 'Lampada accesa: stanza di notte, luce calda per leggere. Di’ “annulla” in Chat per tornare indietro.'
        : 'Lampada spenta: torniamo in biblioteca con la luce del giorno.');
      return;
    }
    speak(object.phrase);
    if (object.action === 'storia') setTab('storie');
    if (object.action === 'quiz') setTab('quiz');
    if (object.action === 'studio') setTab('studia');
  };

  // Un tocco su un oggetto disegnato nella scena rientra qui e riusa
  // esattamente la stessa azione del corrispondente oggetto nel pannello.
  useEffect(() => {
    if (!sceneObjectRequest) return;
    if (tab === 'stanze') {
      const stanzaObject = stanza.oggetti.find((item) => item.id === sceneObjectRequest.id);
      // Oggetto senza azione (N3): si guarda, non parte nulla e nessun messaggio.
      if (stanzaObject?.azioneId) avviaAzioneStanza(stanzaObject.azioneId, true);
      onSceneObjectHandled();
      return;
    }
    const object = environment.objects.find((item) => item.id === sceneObjectRequest.id);
    if (object) touchObject(object);
    onSceneObjectHandled();
  }, [sceneObjectRequest, environment, stanza, tab, onSceneObjectHandled, avviaAzioneStanza]);

  const readParagraph = (index: number) => {
    if (!story) return;
    const item = story.paragrafi[index];
    if (!item) return;
    setParagraph(index);
    onAvatarCue(item.movimento ? MOTION_MAP[item.movimento] : null, item.espressione);
    speak(item.testo);
  };

  const answerQuiz = (option: number) => {
    if (quizAnswered !== null || !quiz) return;
    setQuizAnswered(option);
    const correct = option === quiz.indiceRispostaCorretta;
    if (correct) setQuizScore((score) => score + 1);
    onAvatarCue(correct ? 'bravo' : 'bow', correct ? 'felice' : 'calmo');
    speak(quizFeedback(
      correct, quiz.opzioni[quiz.indiceRispostaCorretta], quiz.spiegazione,
    ).message);
  };

  const nextQuiz = () => {
    setQuizAnswered(null);
    setQuizIndex((index) => (index + 1) % domandeQuiz.length);
    setMessage('Nuova domanda: scegli con calma, una alla volta.');
  };

  return (
    <section
      ref={panelSectionRef}
      className={`panel studio-panel${tab === 'stanze' ? ' studio-panel-stanze' : ''}`}
      aria-label={tab === 'stanze' ? 'Stanze: scena 3D ed elenco oggetti' : 'Studio: storie, aiuto per studiare e quiz'}
    >
      <PanelHeader
        title="Studio"
        subtitle={tab === 'stanze' ? undefined : 'Storie, aiuto per studiare, quiz e parole.'}
        onClose={onClose}
      />
      <div className="studio-tabs" role="tablist" aria-label="Sezioni Studio">
        {([
          ['ambienti', 'Ambienti'], ['stanze', 'Stanze'], ['storie', 'Storie'],
          ['studia', 'Studia'], ['quiz', 'Quiz'], ['leggi', 'Leggi'], ['parole', 'Parole'],
        ] as Array<[Tab, string]>).map(([id, label]) => (
          <button
            key={id} type="button" role="tab" aria-selected={tab === id}
            className={tab === id ? 'on' : ''} onClick={() => apriScheda(id)}
          >
            {label}
          </button>
        ))}
      </div>

      <p className="studio-message" role="status" aria-live="polite">{message}</p>
      {longParts.length > 1 && longIndex < longParts.length - 1 && (
        <div className="studio-actions">
          <button type="button" className="on" onClick={speakNextPart}>
            Continua a leggere ({longIndex + 2}/{longParts.length})
          </button>
        </div>
      )}
      {!voiceEnabled && (
        <p className="studio-note studio-note-voce">
          La voce è spenta: leggi qui. Per ascoltare, accendi la voce in Chat.
        </p>
      )}

      {tab === 'ambienti' && (
        <div className="studio-block">
          <div className="studio-grid studio-environments" aria-label="Scegli ambiente">
            {STUDIO_ENVIRONMENTS.map((env) => (
              <button
                key={env.id} type="button" aria-pressed={environment.id === env.id}
                className={environment.id === env.id ? 'on' : ''}
                onClick={() => chooseEnvironment(env)}
              >
                {env.label}
              </button>
            ))}
          </div>
          <p className="studio-note">
            {environment.label}{environment.id === 'biblioteca'
              ? (evening ? ' · luce da sera' : ' · luce del giorno') : ''}
            {' '}— tocca un oggetto:
          </p>
          <div className="studio-grid" aria-label={`Oggetti in ${environment.label}`}>
            {environment.objects.map((object) => (
              <button
                key={object.id}
                type="button"
                className="studio-object"
                aria-label={`Tocca ${object.label}`}
                onClick={() => touchObject(object)}
              >
                <span className="studio-object-icon" aria-hidden="true">
                  {OBJECT_ICONS[object.id] ?? '✨'}
                </span>
                <span>{object.label}</span>
              </button>
            ))}
          </div>
        </div>
      )}

      {tab === 'stanze' && (
        <div className="studio-block studio-block-stanze">
          <div className="studio-grid studio-rooms" aria-label="Scegli stanza">
            {STANZE.map((item) => (
              <button
                key={item.id} type="button" aria-pressed={stanzaId === item.id}
                className={stanzaId === item.id ? 'on' : ''}
                onClick={() => entraInStanza(item.id)}
              >
                {item.label}
              </button>
            ))}
          </div>
          <p className="studio-note studio-note-hint">
            <span className="hint-long">
              {stanza.label} — tocca un oggetto nella scena 3D o qui sotto, oppure tocca un punto
              libero della stanza o dello sfondo per far camminare Robottino fin lì:
            </span>
            <span className="hint-short">Tocca un oggetto o un punto libero della scena.</span>
          </p>
          <div className="studio-grid studio-objects" aria-label={`Oggetti in ${stanza.label}`}>
            {stanza.oggetti.map((object) => {
              const azione = object.azioneId ? azioneStanzaById(object.azioneId) : undefined;
              return (
                <button
                  key={object.id}
                  type="button"
                  className="studio-object"
                  disabled={Boolean(azioneStanzaCorrente) || !azione}
                  aria-label={azione
                    ? `Tocca ${object.label} per ${azione.label.toLowerCase()}`
                    : `Tocca ${object.label}`}
                  onClick={() => { if (object.azioneId) avviaAzioneStanza(object.azioneId, true); }}
                >
                  <span className="studio-object-icon" aria-hidden="true">
                    {OBJECT_ICONS[object.id] ?? '✨'}
                  </span>
                  <span>{azione ? `${object.label} · ${azione.label}` : object.label}</span>
                </button>
              );
            })}
          </div>
          <div className="studio-actions">
            {azioneStanzaCorrente ? (
              <button type="button" className="on" onClick={fermaAzioneStanza}>Ferma azione</button>
            ) : (
              <>
                <button type="button" onClick={() => stanzaCbRef.current.onStanzaCenter()}>
                  Torna al centro
                </button>
                <span className="studio-note studio-note-fermo">
                  Robottino è fermo: scegli un oggetto o un punto.
                </span>
              </>
            )}
          </div>
          <p className="studio-note studio-note-help">
            Una sola azione alla volta: se Robottino sta facendo qualcosa, finisce prima di
            muoversi. In Chat o a voce: “vai in cucina”,
            “stanza, gioca con la palla”, “robottino, laviamoci le mani”,
            “stanza, ferma”. Niente viene salvato.
          </p>
        </div>
      )}

      {tab === 'storie' && story && (
        <div className="studio-block">
          <label className="studio-field">
            <span>Storia</span>
            <select
              value={story.id} aria-label="Scegli storia"
              onChange={(event) => { setStoryId(event.target.value); setParagraph(0); }}
            >
              {storie.map((item) => (
                <option key={item.id} value={item.id}>
                  {item.titolo} · {item.tema} · circa {item.durataStimataMinuti} min
                </option>
              ))}
            </select>
          </label>
          <p className="studio-note">
            Parte {paragraph + 1} di {story.paragrafi.length}. Storie originali,
            scritte per Robottino.
          </p>
          <div className="studio-actions">
            <button type="button" className="on" onClick={() => readParagraph(paragraph)}>
              {paragraph === 0 ? 'Racconta' : 'Ripeti questa parte'}
            </button>
            <button
              type="button" disabled={paragraph >= story.paragrafi.length - 1}
              onClick={() => readParagraph(paragraph + 1)}
            >
              Continua
            </button>
            <button type="button" onClick={() => speak(story.finaleAlternativo)}>
              Finale diverso
            </button>
            <button type="button" onClick={onStopSpeech}>Fermati</button>
          </div>
        </div>
      )}

      {tab === 'studia' && topic && (
        <div className="studio-block">
          <label className="studio-field">
            <span>Argomento</span>
            <select
              value={topic.id} aria-label="Scegli argomento"
              onChange={(event) => {
                setTopicId(event.target.value); setCheckIndex(0); setCheckShown(false);
              }}
            >
              {argomentiStudio.map((item) => (
                <option key={item.id} value={item.id}>{item.titolo} · {item.categoria}</option>
              ))}
            </select>
          </label>
          <div className="studio-actions">
            <button
              type="button" className="on"
              onClick={() => {
                onAvatarCue('wave', 'parla');
                speak(`${topic.titolo}. ${topic.spiegazione.join(' ')} Esempio: ${topic.esempio}`);
              }}
            >
              Spiegami semplice
            </button>
            <button
              type="button"
              onClick={() => speak(`Punti chiave. ${topic.puntiChiave.join('. ')}.`)}
            >
              Punti chiave
            </button>
            <button type="button" onClick={onStopSpeech}>Fermati</button>
          </div>
          <p className="studio-note">
            Domanda di verifica {checkIndex + 1} di {topic.domandeVerifica.length}:{' '}
            {topic.domandeVerifica[checkIndex]?.domanda}
          </p>
          {checkShown && (
            <p className="studio-note">
              Risposta: {topic.domandeVerifica[checkIndex]?.rispostaCorretta}.{' '}
              {topic.domandeVerifica[checkIndex]?.spiegazione}
            </p>
          )}
          <div className="studio-actions">
            <button type="button" onClick={() => setCheckShown(true)}>Mostra risposta</button>
            <button
              type="button"
              onClick={() => {
                setCheckShown(false);
                setCheckIndex((index) => (index + 1) % topic.domandeVerifica.length);
              }}
            >
              Altra domanda
            </button>
          </div>
          <p className="studio-note">
            Niente viene salvato: se vuoi conservare un appunto, chiedimi di
            ricordarlo in Chat o scrivilo in Organizza → Note.
          </p>
        </div>
      )}

      {tab === 'quiz' && quiz && (
        <div className="studio-block">
          <p className="studio-note">
            {quiz.categoria} · {quiz.difficolta} · punti in questa sessione: {quizScore}
            {' '}(non salvati)
          </p>
          <p className="studio-question">{quiz.domanda}</p>
          <div className="studio-grid">
            {quiz.opzioni.map((option, index) => (
              <button
                key={option} type="button" disabled={quizAnswered !== null}
                className={quizAnswered === index ? 'on' : ''}
                onClick={() => answerQuiz(index)}
              >
                {option}
              </button>
            ))}
          </div>
          <div className="studio-actions">
            <button type="button" className="on" onClick={nextQuiz}>Prossima domanda</button>
            <button type="button" onClick={() => speak(quiz.domanda)}>Leggi la domanda</button>
          </div>
        </div>
      )}

      {tab === 'leggi' && (
        <div className="studio-block">
          <label className="studio-field">
            <span>Incolla un testo: lo leggo e lo riassumo qui, sul telefono</span>
            <textarea
              value={readText} rows={4} aria-label="Testo da leggere o riassumere"
              placeholder="Incolla qui il testo…"
              onChange={(event) => {
                setReadText(event.target.value); setReadChunk(0); setSummary('');
              }}
            />
          </label>
          {!readText.trim() && (
            <p className="studio-note">
              Incolla prima un testo qui sopra: Leggi, Parte successiva e Riassumi si attivano.
            </p>
          )}
          <div className="studio-actions">
            <button
              type="button" className="on" disabled={!chunks.length}
              onClick={() => {
                onAvatarCue(null, 'parla');
                speak(chunks[readChunk] ?? '');
              }}
            >
              Leggi {chunks.length ? `(${readChunk + 1}/${chunks.length})` : ''}
            </button>
            <button
              type="button" disabled={readChunk >= chunks.length - 1}
              onClick={() => setReadChunk((index) => index + 1)}
            >
              Parte successiva
            </button>
            <button
              type="button" disabled={!readText.trim()}
              onClick={() => {
                const result = summarizeLocalText(readText);
                setSummary(result.summary);
                speak(result.summary
                  ? `Riassunto semplice dalle prime frasi: ${result.summary}`
                  : 'Non ho trovato frasi da riassumere.');
              }}
            >
              Riassumi semplice
            </button>
            <button type="button" onClick={onStopSpeech}>Fermati</button>
          </div>
          {summary && <p className="studio-note">Riassunto: {summary}</p>}
          <p className="studio-note">
            Limite onesto: senza IA attiva il riassunto usa le prime frasi del
            testo e non capisce tutto. Il testo non viene salvato e resta in
            questa schermata finché non lo cancelli; la lettura a voce usa la
            sintesi del browser, che su alcuni telefoni può elaborare online.
          </p>
        </div>
      )}

      {tab === 'parole' && word && (
        <div className="studio-block">
          <p className="studio-question">{word.italiano}</p>
          {wordShown ? (
            <p className="studio-note">
              In inglese: <strong>{word.inglese}</strong>. {word.fraseEsempioItaliano}{' '}
              {word.fraseEsempioInglese}
            </p>
          ) : (
            <p className="studio-note">Prova a dirla in inglese, poi mostra la risposta.</p>
          )}
          <div className="studio-actions">
            <button type="button" className="on" onClick={() => setWordShown(true)}>
              Mostra risposta
            </button>
            <button
              type="button"
              onClick={() => speak(`${word.italiano}. In inglese: ${word.inglese}. ${word.fraseEsempioInglese}`)}
            >
              Ascolta
            </button>
            <button
              type="button"
              onClick={() => {
                setWordShown(false);
                setWordIndex((index) => (index + 1) % vocaboli.length);
              }}
            >
              Altra parola
            </button>
          </div>
        </div>
      )}
    </section>
  );
}
