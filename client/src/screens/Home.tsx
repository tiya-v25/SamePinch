import { useEffect, useRef, useState, type FormEvent } from 'react';
import { FACES } from '../../../shared/types.ts';
import { DEPARTMENTS } from '../../../shared/departments.ts';
import { Board } from '../components/Board.tsx';
import { Face } from '../components/Face.tsx';
import { HowTo, knowsHow } from '../components/HowTo.tsx';
import { setSound, wakeSound } from '../sound.ts';
import { remember, savedSeat, type Game } from '../useGame.ts';

type Mode = 'start' | 'join' | 'create' | 'demo' | 'howto' | 'lesson';
// The home page plays one tiny round after another.
const TASTE: [string, string, number][] = [['Samosa', 'Pizza', 20], ['Chai', 'Coffee', 45], ['Window', 'Aisle', 15], ['Chai', 'Chai', 97], ['Mountains', 'Beach', 30], ['WFH', 'WFH', 97]];
const randomFace = () => Math.floor(Math.random() * FACES);

export function Home({ game, notice }: { game: Game; notice: string | null }) {
  const fromLink = location.pathname.match(/^\/r\/([a-z]{4})$/i)?.[1]?.toUpperCase() ?? '';
  const [mode, setMode] = useState<Mode>(fromLink ? 'join' : 'start');
  const [code, setCode] = useState(fromLink);
  const [name, setName] = useState(remember.get('localStorage', 'same-pinch:name') ?? '');
  const [team, setTeam] = useState(remember.get('localStorage', 'same-pinch:team') ?? '');
  const [face, setFace] = useState(() => Number(remember.get('localStorage', 'same-pinch:face') ?? randomFace()));
  const [rejoinAs, setRejoinAs] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(notice);
  const [busy, setBusy] = useState(false);

  const peek = async (value: string) => {
    const reply = await game.call<{ rejoinAs: string | null }>('peek', { code: value, token: savedSeat(value) });
    if (!reply.ok) { setError(reply.error); return false; }
    setRejoinAs(reply.rejoinAs);
    return true;
  };
  useEffect(() => { if (fromLink) void peek(fromLink).then((ok) => { if (!ok) setMode('start'); }); }, []);

  const run = async (action: () => Promise<{ ok: boolean; error?: string }>) => {
    if (busy) return;
    setBusy(true);
    wakeSound();
    const reply = await action();
    if (!reply.ok) {
      setMode((m) => (m === 'lesson' ? 'demo' : m)); // back to the form, where the error shows
      setError(reply.error ?? 'Something went wrong. Try again.');
    }
    setBusy(false);
  };
  const go = (next: Mode) => { setError(null); setMode(next); scrollTo(0, 0); };

  const play = () => { setSound(true); void run(() => game.enter('demo', { name, face })); }; // you're playing alone, so sound won't bother the room
  const submit = (e: FormEvent) => {
    e.preventDefault();
    remember.set('localStorage', 'same-pinch:name', name);
    remember.set('localStorage', 'same-pinch:team', team);
    remember.set('localStorage', 'same-pinch:face', String(face));
    if (mode === 'demo') { if (knowsHow()) play(); else { wakeSound(); go('lesson'); } return; }
    void run(() => game.enter(mode === 'join' ? 'join' : 'create', { code, name, team, face }));
  };

  if (mode === 'howto') return <HowTo face={face} done="Got it" onDone={() => go('start')} />;
  if (mode === 'lesson') return busy ? <p className="notice">Getting your game ready…</p> : <HowTo face={face} done="Start playing" onDone={play} />;
  if (mode === 'start') {
    return (
      <main className="home">
        <Taste faces={[face, 73]} />
        <div className="home-panel">
          <h1 className="logo">Same Pinch!</h1>
          <p className="lead">Answer silly office questions with a secret partner. Then find out who in the office thinks exactly like you.</p>
          <CodeForm code={code} setCode={setCode} busy={busy} onSubmit={() => run(async () => { if (await peek(code)) go('join'); return { ok: true }; })} />
          {error && <p className="error" role="alert">{error}</p>}
          <div className="home-actions">
            <button className="button" onClick={() => go('create')}>Start a game</button>
            <button className="button button-you" onClick={() => go('demo')}>Play with bots</button>
          </div>
          <button className="button button-line" onClick={() => go('howto')}>How to play</button>
          <p className="fine">Works for 2 people or 200. No app, no login.</p>
        </div>
      </main>
    );
  }

  const title = mode === 'join' ? `Joining ${code}` : mode === 'create' ? 'Start a game' : 'Play with 7 bots';
  return (
    <main className="stage scroll on-paper form-page">
      <button className="link back" onClick={() => go('start')}>Back</button>
      <button type="button" className="face-picker" onClick={() => setFace(randomFace())} aria-label="Change your face">
        <Face key={face} n={face} who="you" /><span>Tap for a new face</span>
      </button>
      <h1>{title}</h1>
      {mode === 'demo' && <p className="lead">Three quick rounds and a final, about five minutes.</p>}
      {rejoinAs && mode === 'join' && (
        <button className="button button-you" disabled={busy} onClick={() => run(() => game.enter('resume', { code, token: savedSeat(code) }))}>Rejoin as {rejoinAs}</button>
      )}
      <form onSubmit={submit} className="details">
        <label htmlFor="name">Your name</label>
        <input id="name" value={name} maxLength={16} onChange={(e) => setName(e.target.value)} placeholder="What colleagues call you" autoComplete="given-name" required />
        {mode !== 'demo' && (
          <>
            <label htmlFor="team">Your department</label>
            <input id="team" value={team} maxLength={22} onChange={(e) => setTeam(e.target.value)} placeholder="Type or pick one" autoComplete="off" required />
            <div className="chips">
              {DEPARTMENTS.map((t) => <button type="button" key={t} className={t === team ? 'chip chip-on' : 'chip'} onClick={() => setTeam(t)}>{t}</button>)}
            </div>
          </>
        )}
        {error && <p className="error" role="alert">{error}</p>}
        <button className="button" disabled={busy}>{mode === 'join' ? 'Join game' : mode === 'create' ? 'Create game' : 'Start playing'}</button>
      </form>
      {mode === 'create' && (
        <button className="link" disabled={busy} onClick={() => { setSound(true); void run(() => game.enter('create', { playing: false })); }}>I’m only hosting, show it on a big screen</button>
      )}
      <p className="fine">Your partner sees your answers after each round, and everyone sees the finalists’ answers. Nobody else sees yours.</p>
    </main>
  );
}

function Taste({ faces }: { faces: [number, number] }) {
  const [i, setI] = useState(0);
  useEffect(() => { const id = setInterval(() => setI((n) => (n + 1) % TASTE.length), 2400); return () => clearInterval(id); }, []);
  const [a, b, close] = TASTE[i];
  return <div className="demo" aria-hidden="true"><Board left={{ word: a, face: faces[0], mood: a === b ? 'happy' : undefined }} right={{ word: b, face: faces[1], mood: a === b ? 'happy' : undefined }} close={a === b ? 74 : close} badge={a === b ? 'Same pinch!' : undefined} /></div>;
}

/** Four circles, one per letter. A single hidden input does the work, so paste and autofill still behave. */
function CodeForm({ code, setCode, busy, onSubmit }: { code: string; setCode: (c: string) => void; busy: boolean; onSubmit: () => void }) {
  const input = useRef<HTMLInputElement>(null);
  return (
    <form className="code-form" onSubmit={(e) => { e.preventDefault(); if (code.length === 4) onSubmit(); }}>
      <label htmlFor="code">Got a game code?</label>
      <div className="code-row">
        <div className="code-circles" onClick={() => input.current?.focus()}>
          <input
            id="code" ref={input} value={code} autoComplete="off" autoCapitalize="characters" spellCheck={false} enterKeyHint="go"
            onChange={(e) => setCode(e.target.value.toUpperCase().replace(/[^A-Z]/g, '').slice(0, 4))}
          />
          {[0, 1, 2, 3].map((i) => <span key={i} className={code[i] ? 'full' : i === code.length ? 'next' : ''} aria-hidden="true">{code[i] ?? ''}</span>)}
        </div>
        <button className="button" disabled={code.length !== 4 || busy}>Join</button>
      </div>
    </form>
  );
}
