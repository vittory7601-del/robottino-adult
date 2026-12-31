import { useEffect, useRef, useState } from 'react';
import PanelHeader from './PanelHeader';
import {
  BREATHING_PHASES, JOKE_LABELS, MAX_ROUTINE_ITEMS, MOOD_LABELS, QUIZ,
  STRETCH_STEPS, TONE_LABELS, WELLBEING_DISCLAIMER, addMood, allRoutineItems,
  describeScores, maskWord, routineProgress, toggleChecklist,
  type ActiveGame, type JokeLevel, type Tone, type WellbeingState,
} from './wellbeing';

type Tab = 'personalita' | 'routine' | 'benessere' | 'giochi' | 'diario';
export type WellbeingAvatarCue = 'calm' | 'happy' | 'win' | 'think' | 'stretch' | 'love' | 'breathing' | 'eye-pause' | 'movement-break';

interface Props {
  state: WellbeingState;
  game: ActiveGame;
  gameMessage: string;
  voiceEnabled: boolean;
  onStateChange: (next: WellbeingState) => void;
  onStartGame: (kind: 'number' | 'quiz' | 'word') => void;
  onGameAnswer: (text: string) => void;
  onStopGame: () => void;
  onAvatarCue: (cue: WellbeingAvatarCue, comic?: string) => void;
  onSpeak: (text: string) => void;
  onStopSpeech: () => void;
  onHabitToggle: (habit: 'water' | 'movement', enabled: boolean, everyMin: number) => void;
  onExport: () => void;
  onImport: (file: File) => Promise<string>;
  onClearMood: () => void;
  onClearAll: () => void;
  onClose: () => void;
}

export default function WellbeingPanel({
  state, game, gameMessage, voiceEnabled, onStateChange, onStartGame,
  onGameAnswer, onStopGame, onAvatarCue, onSpeak, onStopSpeech,
  onHabitToggle, onExport, onImport, onClearMood, onClearAll, onClose,
}: Props) {
  const [tab, setTab] = useState<Tab>('personalita');
  const [newMorning, setNewMorning] = useState('');
  const [newEvening, setNewEvening] = useState('');
  const [moodNote, setMoodNote] = useState('');
  const [guess, setGuess] = useState('');
  const [status, setStatus] = useState('');
  const [breathing, setBreathing] = useState<{ phase: number; cycle: number; left: number } | null>(null);
  const [eyeLeft, setEyeLeft] = useState<number | null>(null);
  const [stretchStep, setStretchStep] = useState<number | null>(null);
  const timers = useRef<number[]>([]);
  const stateRef = useRef(state);
  stateRef.current = state;

  const clearTimers = () => {
    timers.current.forEach((t) => window.clearTimeout(t));
    timers.current = [];
  };
  useEffect(() => () => { clearTimers(); }, []);

  const settings = state.settings;
  const patchSettings = (patch: Partial<WellbeingState['settings']>) =>
    onStateChange({ ...stateRef.current, settings: { ...stateRef.current.settings, ...patch } });

  const stopExercises = () => {
    clearTimers();
    setBreathing(null);
    setEyeLeft(null);
    setStretchStep(null);
    onStopSpeech();
    setStatus('Esercizio fermato. Va bene così.');
    onAvatarCue('calm');
  };

  const startBreathing = () => {
    clearTimers();
    setEyeLeft(null); setStretchStep(null);
    const totalCycles = 4;
    let cycle = 1;
    const runPhase = (phase: number) => {
      const current = BREATHING_PHASES[phase];
      setBreathing({ phase, cycle, left: current.seconds });
      onAvatarCue('breathing', current.label);
      if (settings.breathingVoice && voiceEnabled) onSpeak(current.label);
      let left = current.seconds;
      const tick = () => {
        left -= 1;
        if (left > 0) {
          setBreathing({ phase, cycle, left });
          timers.current.push(window.setTimeout(tick, 1000));
          return;
        }
        if (phase < BREATHING_PHASES.length - 1) runPhase(phase + 1);
        else if (cycle < totalCycles) { cycle += 1; runPhase(0); }
        else {
          setBreathing(null);
          setStatus('Respirazione completata. Come ti senti?');
          onAvatarCue('happy', 'Respirazione completata. Come ti senti?');
          if (settings.breathingVoice && voiceEnabled) onSpeak('Respirazione completata. Come ti senti?');
        }
      };
      timers.current.push(window.setTimeout(tick, 1000));
    };
    setStatus('Respirazione guidata: 4 cicli. Puoi fermarla quando vuoi.');
    runPhase(0);
  };

  const startEyePause = () => {
    clearTimers();
    setBreathing(null); setStretchStep(null);
    let left = 20;
    setEyeLeft(left);
    onAvatarCue('eye-pause', 'Guarda lontano per 20 secondi…');
    const tick = () => {
      left -= 1;
      if (left > 0) {
        setEyeLeft(left);
        timers.current.push(window.setTimeout(tick, 1000));
      } else {
        setEyeLeft(null);
        setStatus('Pausa occhi completata: sbatti le palpebre e torna pure qui.');
        onAvatarCue('happy', 'Pausa occhi completata.');
      }
    };
    timers.current.push(window.setTimeout(tick, 1000));
  };

  const startStretching = () => {
    clearTimers();
    setBreathing(null); setEyeLeft(null);
    setStretchStep(0);
    onAvatarCue('movement-break', STRETCH_STEPS[0]);
  };
  const nextStretch = () => {
    if (stretchStep === null) return;
    if (stretchStep >= STRETCH_STEPS.length - 1) {
      setStretchStep(null);
      setStatus('Mini stretching completato, con dolcezza.');
      onAvatarCue('win', 'Mini stretching completato!');
      return;
    }
    const next = stretchStep + 1;
    setStretchStep(next);
    onAvatarCue('movement-break', STRETCH_STEPS[next]);
  };

  const addRoutine = (when: 'morning' | 'evening') => {
    const text = (when === 'morning' ? newMorning : newEvening).trim();
    if (!text) return;
    const list = state[when];
    if (list.length >= MAX_ROUTINE_ITEMS) {
      setStatus(`Routine piena (${MAX_ROUTINE_ITEMS} voci).`);
      return;
    }
    if (allRoutineItems(state).some((i) => i.text.toLowerCase() === text.toLowerCase())) {
      setStatus('Questa voce è già nella routine.');
      return;
    }
    onStateChange({
      ...state,
      [when]: [...list, { id: `r-${Date.now()}`, text: text.slice(0, 90) }],
    });
    if (when === 'morning') setNewMorning(''); else setNewEvening('');
    setStatus('Voce aggiunta alla routine, solo su questo dispositivo.');
  };
  const removeRoutine = (when: 'morning' | 'evening', id: string) =>
    onStateChange({
      ...state,
      [when]: state[when].filter((i) => i.id !== id),
      checklistDone: state.checklistDone.filter((doneId) => doneId !== id),
    });

  const progress = routineProgress(state);
  const quiz = game?.kind === 'quiz' ? QUIZ[game.index % QUIZ.length] : null;

  const routineSection = (when: 'morning' | 'evening', title: string) => (
    <div className="wellbeing-block">
      <strong>{title}</strong>
      <ul className="wellbeing-list">
        {state[when].map((item) => (
          <li key={item.id}>
            <label className="wellbeing-check">
              <input
                type="checkbox"
                checked={state.checklistDone.includes(item.id)}
                onChange={() => {
                  const next = toggleChecklist(stateRef.current, item.id);
                  onStateChange(next);
                  const p = routineProgress(next);
                  if (p.total > 0 && p.done >= p.total) {
                    onAvatarCue('win', `Routine completata! Serie: ${next.streakCount} giorni.`);
                    setStatus(`Routine di oggi completata! Serie: ${next.streakCount} giorni.`);
                  }
                }}
              />
              <span>{item.text}</span>
            </label>
            <button type="button" aria-label={`Rimuovi ${item.text}`}
              onClick={() => removeRoutine(when, item.id)}>Rimuovi</button>
          </li>
        ))}
        {state[when].length === 0 && <li className="wellbeing-empty">Nessuna voce: aggiungine una qui sotto.</li>}
      </ul>
      <div className="wellbeing-add">
        <input
          value={when === 'morning' ? newMorning : newEvening}
          onChange={(e) => (when === 'morning' ? setNewMorning(e.target.value) : setNewEvening(e.target.value))}
          onKeyDown={(e) => e.key === 'Enter' && addRoutine(when)}
          placeholder={when === 'morning' ? 'Nuova voce mattina…' : 'Nuova voce sera…'}
          aria-label={`Nuova voce routine ${title}`}
          maxLength={90}
        />
        <button type="button" onClick={() => addRoutine(when)}>Aggiungi</button>
      </div>
    </div>
  );

  return (
    <section className="panel wellbeing-panel" aria-label="Personalità, benessere e giochi">
      <PanelHeader
        title="Benessere e giochi"
        extra={<span>{state.backend === 'indexeddb' ? 'IndexedDB locale' : 'Archivio locale del browser'}</span>}
        onClose={onClose}
      />
      <p className="organizer-privacy">
        Tutto resta su questo dispositivo, anche offline. Niente account, API o
        costi. Promemoria acqua/movimento solo se li attivi tu.
      </p>
      <div className="organizer-filters" role="tablist" aria-label="Sezioni benessere">
        {([
          ['personalita', 'Personalità'], ['routine', 'Routine'],
          ['benessere', 'Benessere'], ['giochi', 'Giochi'], ['diario', 'Diario'],
        ] as [Tab, string][]).map(([id, label]) => (
          <button key={id} type="button" role="tab" aria-selected={tab === id}
            className={tab === id ? 'on' : ''} onClick={() => setTab(id)}>
            {label}
          </button>
        ))}
      </div>

      <div className="wellbeing-body">
        {tab === 'personalita' && (
          <>
            <div className="wellbeing-block">
              <strong>Tono di Robottino</strong>
              <div className="organizer-actions wrap">
                {(Object.keys(TONE_LABELS) as Tone[]).map((tone) => (
                  <button key={tone} type="button" aria-pressed={settings.tone === tone}
                    className={settings.tone === tone ? 'on' : ''}
                    onClick={() => { patchSettings({ tone }); setStatus(`Tono ${TONE_LABELS[tone]} attivo.`); }}>
                    {TONE_LABELS[tone]}
                  </button>
                ))}
              </div>
              <label className="wellbeing-field">
                Quantità di battute
                <select value={settings.jokeLevel}
                  onChange={(e) => patchSettings({ jokeLevel: Number(e.target.value) as JokeLevel })}>
                  {JOKE_LABELS.map((label, i) => <option key={label} value={i}>{label}</option>)}
                </select>
              </label>
              <p className="wellbeing-note">
                Il saluto usa ora del dispositivo, il nome ricordato (se lo hai
                salvato in Memoria) e le risposte variano senza ripetersi subito.
                In chat puoi dire “tono allegro” o “poche battute”.
              </p>
            </div>
            <div className="wellbeing-block">
              <strong>Abitudini con promemoria (opt-in)</strong>
              <label className="wellbeing-toggle">
                <input type="checkbox" checked={settings.waterOptIn}
                  onChange={(e) => onHabitToggle('water', e.target.checked, settings.waterEveryMin)} />
                <span>Ricordami di bere acqua</span>
              </label>
              <label className="wellbeing-field">
                Ogni (minuti)
                <input type="number" min={5} max={480} value={settings.waterEveryMin}
                  onChange={(e) => patchSettings({ waterEveryMin: Math.min(480, Math.max(5, Number(e.target.value) || 60)) })} />
              </label>
              <label className="wellbeing-toggle">
                <input type="checkbox" checked={settings.movementOptIn}
                  onChange={(e) => onHabitToggle('movement', e.target.checked, settings.movementEveryMin)} />
                <span>Ricordami di alzarmi e muovermi</span>
              </label>
              <label className="wellbeing-field">
                Ogni (minuti)
                <input type="number" min={5} max={480} value={settings.movementEveryMin}
                  onChange={(e) => patchSettings({ movementEveryMin: Math.min(480, Math.max(5, Number(e.target.value) || 45)) })} />
              </label>
              <p className="wellbeing-note">
                I promemoria entrano in Organizza come normali promemoria
                locali e si rinnovano finché restano attivi. Le notifiche di
                sistema restano quelle di Organizza, solo con il tuo permesso.
              </p>
            </div>
          </>
        )}

        {tab === 'routine' && (
          <>
            <p className="wellbeing-note">
              Oggi: {progress.done}/{progress.total} fatte · Serie: {state.streakCount} giorni
              {' '}· Giorni completati in totale: {state.streakTotalDays}. La
              checklist si azzera da sola al cambio di data.
            </p>
            {routineSection('morning', 'Routine mattina')}
            {routineSection('evening', 'Routine sera')}
          </>
        )}

        {tab === 'benessere' && (
          <>
            <p className="wellbeing-note">{WELLBEING_DISCLAIMER}</p>
            <div className="wellbeing-block">
              <strong>Respirazione guidata</strong>
              {breathing ? (
                <>
                  <div className={`breathing-circle phase-${breathing.phase}`} aria-live="polite">
                    <span>{BREATHING_PHASES[breathing.phase].label}</span>
                    <strong>{breathing.left}</strong>
                    <small>Ciclo {breathing.cycle}/4</small>
                  </div>
                  <button type="button" className="danger" onClick={stopExercises}>Ferma respirazione</button>
                </>
              ) : (
                <>
                  <label className="wellbeing-toggle">
                    <input type="checkbox" checked={settings.breathingVoice}
                      onChange={(e) => patchSettings({ breathingVoice: e.target.checked })} />
                    <span>Guida vocale (se la voce è accesa in Chat)</span>
                  </label>
                  <button type="button" className="on" onClick={startBreathing}>Inizia respirazione</button>
                </>
              )}
            </div>
            <div className="wellbeing-block">
              <strong>Pausa occhi 20 secondi</strong>
              {eyeLeft !== null ? (
                <>
                  <p className="wellbeing-big" aria-live="polite">Guarda lontano… {eyeLeft}</p>
                  <button type="button" className="danger" onClick={stopExercises}>Ferma pausa</button>
                </>
              ) : (
                <button type="button" onClick={startEyePause}>Inizia pausa occhi</button>
              )}
            </div>
            <div className="wellbeing-block">
              <strong>Mini stretching dolce</strong>
              {stretchStep !== null ? (
                <>
                  <p aria-live="polite">{STRETCH_STEPS[stretchStep]}</p>
                  <div className="organizer-actions wrap">
                    <button type="button" className="on" onClick={nextStretch}>
                      {stretchStep >= STRETCH_STEPS.length - 1 ? 'Finisci' : 'Avanti'}
                    </button>
                    <button type="button" className="danger" onClick={stopExercises}>Ferma</button>
                  </div>
                </>
              ) : (
                <button type="button" onClick={startStretching}>Inizia stretching</button>
              )}
            </div>
          </>
        )}

        {tab === 'giochi' && (
          <>
            <p className="wellbeing-note">{describeScores(state.scores)}</p>
            {!game && (
              <div className="organizer-actions wrap">
                <button type="button" onClick={() => onStartGame('number')}>Indovina numero</button>
                <button type="button" onClick={() => onStartGame('quiz')}>Quiz cultura</button>
                <button type="button" onClick={() => onStartGame('word')}>Parola misteriosa</button>
              </div>
            )}
            {gameMessage && <p className="wellbeing-game" aria-live="polite">{gameMessage}</p>}
            {game?.kind === 'word' && (
              <p className="wellbeing-big" aria-label="Parola da indovinare">{maskWord(game.word, game.guessed)}</p>
            )}
            {quiz && (
              <div className="wellbeing-block">
                <strong>{quiz.q}</strong>
                <div className="organizer-actions wrap">
                  {quiz.options.map((option, i) => (
                    <button key={option} type="button"
                      onClick={() => onGameAnswer(String.fromCharCode(65 + i))}>
                      {String.fromCharCode(65 + i)}. {option}
                    </button>
                  ))}
                </div>
              </div>
            )}
            {game && game.kind !== 'quiz' && (
              <div className="wellbeing-add">
                <input value={guess} onChange={(e) => setGuess(e.target.value)}
                  onKeyDown={(e) => {
                    if (e.key === 'Enter' && guess.trim()) { onGameAnswer(guess); setGuess(''); }
                  }}
                  inputMode={game.kind === 'number' ? 'numeric' : 'text'}
                  placeholder={game.kind === 'number' ? 'Il tuo numero 1–100…' : 'Una lettera o la parola…'}
                  aria-label="Risposta del gioco" />
                <button type="button" disabled={!guess.trim()}
                  onClick={() => { onGameAnswer(guess); setGuess(''); }}>
                  Prova
                </button>
              </div>
            )}
            {game && (
              <button type="button" onClick={onStopGame}>Basta gioco</button>
            )}
            <p className="wellbeing-note">
              Puoi giocare anche in Chat o a voce: “indovina numero”, “quiz”,
              “parola misteriosa”, poi rispondi normalmente. “Basta gioco” per uscire.
            </p>
          </>
        )}

        {tab === 'diario' && (
          <>
            <div className="wellbeing-block">
              <strong>Come ti senti ora? (facoltativo)</strong>
              <div className="organizer-actions wrap">
                {([1, 2, 3, 4, 5] as const).map((mood) => (
                  <button key={mood} type="button"
                    onClick={() => {
                      const result = addMood(stateRef.current, mood, moodNote);
                      if (result.error) { setStatus(result.error); return; }
                      onStateChange(result.state);
                      setMoodNote('');
                      setStatus(`Umore registrato: ${MOOD_LABELS[mood]}. Solo su questo dispositivo.`);
                      onAvatarCue(mood >= 4 ? 'happy' : mood <= 2 ? 'love' : 'calm',
                        `Umore registrato: ${MOOD_LABELS[mood]}.`);
                    }}>
                    {mood} · {MOOD_LABELS[mood]}
                  </button>
                ))}
              </div>
              <input value={moodNote} onChange={(e) => setMoodNote(e.target.value)}
                placeholder="Nota breve facoltativa (niente dati sensibili)…"
                aria-label="Nota umore facoltativa" maxLength={160} />
            </div>
            <ul className="wellbeing-list">
              {state.mood.slice(0, 10).map((entry) => (
                <li key={entry.id}>
                  <span>{entry.date} · {MOOD_LABELS[entry.mood]}{entry.note ? ` — ${entry.note}` : ''}</span>
                  <button type="button" aria-label="Cancella registrazione umore"
                    onClick={() => onStateChange({
                      ...stateRef.current,
                      mood: stateRef.current.mood.filter((e) => e.id !== entry.id),
                    })}>
                    Cancella
                  </button>
                </li>
              ))}
              {state.mood.length === 0 && <li className="wellbeing-empty">Diario vuoto.</li>}
            </ul>
            <div className="organizer-actions wrap">
              <button type="button" onClick={onExport}>Esporta benessere JSON</button>
              <label className="wellbeing-import">
                Importa JSON
                <input type="file" accept="application/json,.json" hidden
                  onChange={async (e) => {
                    const file = e.target.files?.[0];
                    e.target.value = '';
                    if (file) setStatus(await onImport(file));
                  }} />
              </label>
              <button type="button" className="danger"
                onClick={() => {
                  if (window.confirm('Cancellare tutto il diario umore? Routine e punteggi restano.')) onClearMood();
                }}>
                Cancella diario
              </button>
              <button type="button" className="danger"
                onClick={() => {
                  if (window.confirm('Cancellare tutti i dati Benessere (personalità, routine, diario, punteggi)? Memoria, Organizza e personalizzazione restano intatti.')) onClearAll();
                }}>
                Cancella dati Benessere
              </button>
            </div>
          </>
        )}
      </div>
      {status && <p className="organizer-status" role="status" aria-live="polite">{status}</p>}
    </section>
  );
}
