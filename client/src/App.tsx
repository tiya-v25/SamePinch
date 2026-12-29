import { useEffect, useState } from 'react';
import { BigScreen } from './screens/BigScreen.tsx';
import { Home } from './screens/Home.tsx';
import { Lobby } from './screens/Lobby.tsx';
import { Play } from './screens/Play.tsx';
import { Results } from './screens/Results.tsx';
import { setSound, soundOn } from './sound.ts';
import { useGame } from './useGame.ts';

const watchCode = location.pathname.match(/^\/screen\/([a-z]{4})$/i)?.[1]?.toUpperCase() ?? null;

export function App() {
  const game = useGame(watchCode);
  const { snap, online, closed, ready } = game;
  useEffect(() => {
    const back = () => location.reload();
    addEventListener('popstate', back);
    return () => removeEventListener('popstate', back);
  }, []);
  useEffect(() => { scrollTo(0, 0); }, [snap?.pub.phase, snap?.pub.round, snap?.pub.step]);

  const onBigScreen = !!snap && (!snap.me || !snap.me.playing);
  return (
    <>
      {!online && <p className="offline" role="status">Reconnecting… your seat is saved.</p>}
      {!snap && watchCode && <p className="notice">{closed ?? 'Opening the big screen…'}</p>}
      {!snap && !watchCode && (ready ? <Home game={game} notice={closed} /> : <Waking />)}
      {snap && onBigScreen && <BigScreen snap={snap} game={game} />}
      {snap && !onBigScreen && snap.me && (
        snap.pub.phase === 'lobby' ? <Lobby pub={snap.pub} me={snap.me} game={game} />
        : snap.pub.phase === 'results' ? <Results pub={snap.pub} me={snap.me} game={game} />
        : <Play snap={{ ...snap, me: snap.me }} game={game} />
      )}
      {snap && <SoundButton />}
    </>
  );
}

/** The free server naps when nobody plays, so the first visit can take a while. */
function Waking() {
  const [slow, setSlow] = useState(false);
  useEffect(() => { const id = setTimeout(() => setSlow(true), 2500); return () => clearTimeout(id); }, []);
  return <p className="notice"><span className="waking" aria-hidden="true"><i /><i /></span>{slow ? 'Waking the server up. The first visit can take a minute.' : 'Connecting…'}</p>;
}

function SoundButton() {
  const [on, setOn] = useState(soundOn());
  return (
    <button className="sound" aria-pressed={on} aria-label={on ? 'Turn sound off' : 'Turn sound on'} onClick={() => { setSound(!on); setOn(!on); }}>
      <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 9.5v5h3.5L12 18.5v-13L7.5 9.5z" />{on ? <path className="stroke" d="M15.5 9a4 4 0 0 1 0 6M18 6.5a8 8 0 0 1 0 11" /> : <path className="stroke" d="M16 9.5l5 5M21 9.5l-5 5" />}</svg>
    </button>
  );
}
