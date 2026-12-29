import { useEffect, useRef, useState } from 'react';
import { FACES, type MeView, type PublicView } from '../../../shared/types.ts';
import { Face } from '../components/Face.tsx';
import { HowTo, knowsHow } from '../components/HowTo.tsx';
import { HostControls } from '../components/HostControls.tsx';
import { joinUrl, Qr } from '../components/Qr.tsx';
import { sounds } from '../sound.ts';
import { remember, type Game } from '../useGame.ts';

export function Lobby({ pub, me, game }: { pub: PublicView; me: MeView; game: Game }) {
  const [copied, setCopied] = useState(false);
  const [learning, setLearning] = useState(() => !knowsHow()); // the first time, you see the rules before anything else
  const invite = async () => {
    const url = joinUrl(pub.code);
    try {
      if (navigator.share) await navigator.share({ title: 'Same Pinch!', text: `Join my game with code ${pub.code}`, url });
      else { await navigator.clipboard.writeText(url); setCopied(true); setTimeout(() => setCopied(false), 2000); }
    } catch { /* they closed the share sheet */ }
  };
  const newFace = () => {
    const face = Math.floor(Math.random() * FACES);
    remember.set('localStorage', 'same-pinch:face', String(face));
    void game.call('face', { face });
  };
  if (learning) return <HowTo face={me.face} done="I’m ready to play" onDone={() => setLearning(false)} />;
  return (
    <main className="stage scroll on-you lobby">
      <header className="lobby-head">
        <div><p>Game code</p><h1>{pub.code}</h1><button className="link" onClick={invite}>{copied ? 'Link copied' : 'Send an invite'}</button></div>
        <Qr code={pub.code} />
      </header>
      <section>
        <h2>{pub.count === 1 ? 'Just you so far' : `${pub.count} people are in`}</h2>
        <People pub={pub} meId={me.id} onKick={me.isHost ? (id) => void game.call('kick', { id }) : undefined} onMe={newFace} />
      </section>
      <button className="button button-light" onClick={() => { scrollTo(0, 0); setLearning(true); }}>How to play</button>
      {me.isHost
        ? <><HostControls pub={pub} game={game} /><a className="link" href={`/screen/${pub.code}`} target="_blank" rel="noreferrer">Open the big screen for a TV or projector</a></>
        : <p className="waiting">Waiting for {pub.hostName} to start.</p>}
      <button className="link" onClick={game.leave}>Leave game</button>
    </main>
  );
}

/** Everyone in the room as a crowd of faces. */
export function People({ pub, meId, onKick, onMe }: { pub: PublicView; meId?: string; onKick?: (id: string) => void; onMe?: () => void }) {
  const [asking, setAsking] = useState<string | null>(null);
  const before = useRef(pub.people.length);
  useEffect(() => {
    if (pub.people.length > before.current) sounds.join();
    before.current = pub.people.length;
  }, [pub.people.length]);
  return (
    <ul className={pub.people.length > 40 ? 'people people-many' : 'people'} style={{ '--size': `${Math.min(9, Math.max(3.4, 36 / Math.sqrt(pub.people.length || 1)))}rem` } as React.CSSProperties}>
      {pub.people.map((p, i) => {
        const you = p.id === meId;
        const face = <><Face key={p.face} n={p.face} who={you || (!meId && i % 2 === 0) ? 'you' : 'them'} /><b>{you ? 'You' : p.name}</b><small>{p.team}</small></>;
        const tap = you ? onMe : onKick && !p.bot ? () => setAsking(asking === p.id ? null : p.id) : undefined;
        return (
          <li key={p.id} className={p.connected ? '' : 'away'}>
            {tap ? <button onClick={tap} aria-label={you ? 'Change your face' : `Options for ${p.name}`}>{face}</button> : <div>{face}</div>}
            {asking === p.id && <button className="kick" onClick={() => { onKick!(p.id); setAsking(null); }}>Remove</button>}
          </li>
        );
      })}
    </ul>
  );
}
