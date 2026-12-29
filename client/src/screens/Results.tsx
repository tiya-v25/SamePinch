import { useEffect, useState } from 'react';
import type { MeView, PublicView } from '../../../shared/types.ts';
import { Leaderboard, TeamTable } from '../components/Tables.tsx';
import { Board } from '../components/Board.tsx';
import { Confetti } from '../components/Confetti.tsx';
import { shareCard } from '../shareCard.ts';
import { sounds } from '../sound.ts';
import type { Game } from '../useGame.ts';

export function championLine(pub: PublicView) {
  const names = pub.champions.map((p) => p.name);
  if (pub.final.length) return `${names.join(' and ')} won the final`;
  return names.length > 1 ? `${names.join(' and ')} tied for first` : `${names[0]} won`;
}

export function roomLine(pub: PublicView) {
  const across = pub.crossTeamPinches === pub.pinches ? 'all of them' : `${pub.crossTeamPinches} of them`;
  return pub.pinches === 1 ? 'This room had 1 same pinch.' : `This room had ${pub.pinches} same pinches, ${across} across departments.`;
}

export function Results({ pub, me, game }: { pub: PublicView; me: MeView; game: Game }) {
  const [saved, setSaved] = useState('');
  const w = me.wrapped;
  useEffect(() => { sounds.pinch(); }, []);
  const save = async () => {
    try { setSaved((await shareCard(me, w!)) === 'saved' ? 'Saved to your downloads.' : ''); } catch { /* they closed the share sheet */ }
  };
  return (
    <main className="stage scroll on-paper results">
      <p className="winner">{championLine(pub)}{w?.champion ? '. That’s you!' : w?.backedWinner ? '. You called it!' : '.'}</p>
      {w?.twin && (
        <section className="twin">
          <h1>Your office twin is {w.twin.name}</h1>
          <Board left={{ word: null, face: me.face, mood: 'happy' }} right={{ word: null, face: w.twin.face, mood: 'happy' }} close={Math.min(w.twin.match, 94)} badge={`${w.twin.match}% alike`} />
          {w.twin.agreements.length > 0 && <><h2>You both said</h2><ul>{w.twin.agreements.map((a) => <li key={a}>{a}</li>)}</ul></>}
        </section>
      )}
      {w && (
        <section className="vibe">
          <h2>{w.vibe.title}</h2>
          <p>{w.vibe.line}</p>
          <dl>
            <div><dd>{w.rank}<small> of {w.outOf}</small></dd><dt>Your place</dt></div>
            <div><dd>{w.pinches}</dd><dt>Same pinches</dt></div>
            {w.outOf > 2 && <div><dd>{w.guessesRight}<small> of {w.rounds}</small></dd><dt>Partners guessed</dt></div>}
          </dl>
        </section>
      )}
      {w && <button className="button" onClick={save}>Save my card</button>}
      {saved && <p role="status">{saved}</p>}
      {pub.pinches > 0 && <p className="lead">{roomLine(pub)}</p>}
      <Leaderboard rows={pub.top} meId={me.id} />
      <TeamTable rows={pub.teams} />
      {me.isHost
        ? <button className="button button-you" onClick={() => game.call('lobby')}>Play again</button>
        : <p className="waiting">Another game? Ask {pub.hostName}.</p>}
      <button className="link" onClick={game.leave}>Leave game</button>
      {w?.champion && <Confetti count={140} />}
    </main>
  );
}
