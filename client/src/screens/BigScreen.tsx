import { useEffect } from 'react';
import type { PublicView, RoomSplit, Snapshot } from '../../../shared/types.ts';
import { CheerRain } from '../components/Cheers.tsx';
import { Confetti } from '../components/Confetti.tsx';
import { Face } from '../components/Face.tsx';
import { FinalPairs } from '../components/FinalPairs.tsx';
import { HostControls } from '../components/HostControls.tsx';
import { Qr } from '../components/Qr.tsx';
import { Leaderboard, TeamTable } from '../components/Tables.tsx';
import { TopicTag } from '../components/Topic.tsx';
import { sounds } from '../sound.ts';
import type { Game } from '../useGame.ts';
import { People } from './Lobby.tsx';
import { Bar } from './Play.tsx';
import { championLine, roomLine } from './Results.tsx';

/** For a TV or projector. Read-only, unless the person who opened it is the host. */
export function BigScreen({ snap, game }: { snap: Snapshot & { at: number }; game: Game }) {
  const { pub, me } = snap;
  const isHost = !!me?.isHost;
  const running = pub.phase !== 'lobby' && pub.phase !== 'results';
  const inFinal = pub.phase.startsWith('final');
  const tone = pub.phase === 'guess' || pub.phase === 'pairing' ? 'on-pink' : inFinal ? 'on-ink' : pub.phase === 'reveal' || pub.phase === 'results' ? 'on-paper' : 'on-you';
  useEffect(() => {
    if (pub.phase === 'pairing') sounds.drop();
    if (pub.phase === 'reveal' || pub.phase === 'finalReveal' || pub.phase === 'results') sounds.pinch();
  }, [pub.phase, pub.step]);
  return (
    <main className={`big ${tone}`}>
      {running && <Bar pub={pub} at={snap.at} right={<><span>Join with <b>{pub.code}</b></span>{isHost && <button className="link" onClick={() => game.call('next')}>Skip</button>}</>} />}

      {pub.phase === 'lobby' && (
        <>
          <div className="big-lobby">
            <section>
              <h1 className="logo">Same Pinch!</h1>
              <p className="lead">Scan with your phone, or go to <b>{location.host}</b> and type</p>
              <p className="big-code">{[...pub.code].map((c, i) => <span key={i}>{c}</span>)}</p>
              {isHost && <HostControls pub={pub} game={game} />}
            </section>
            <ol className="big-rules"><li>You get a <b>secret partner</b>.</li><li>You both answer the same questions. <b>Think alike</b> to score.</li><li><b>Guess who it was</b> for 100 more.</li></ol>
            <Qr code={pub.code} />
          </div>
          <h2>{pub.count === 0 ? 'Be the first one in' : pub.count === 1 ? '1 person is in' : `${pub.count} people are in`}</h2>
          <People pub={pub} onKick={isHost ? (id) => void game.call('kick', { id }) : undefined} />
        </>
      )}
      {pub.phase === 'pairing' && <div className="big-centre"><h1 className="shout">Everyone has a new secret partner</h1><p className="lead">Look at your phone. No talking yet.</p></div>}
      {pub.phase === 'question' && <div className="big-centre"><TopicTag topic={pub.question!.topic} /><h1>{pub.question!.prompt}</h1><ul className="big-options">{(pub.question!.kind === 'choice' ? pub.question!.options : [`0: ${pub.question!.low}`, `100: ${pub.question!.high}`]).map((o) => <li key={o}>{o}</li>)}</ul><Count pub={pub} /></div>}
      {pub.phase === 'guess' && <div className="big-centre"><h1 className="shout">Who’s your partner?</h1><p className="lead">Read their answers. Look around the room.</p><Count pub={pub} /></div>}
      {pub.phase === 'reveal' && (
        <div className="big-columns">
          <section>{pub.splits.map((s) => <Split key={s.question.id} {...s} />)}{!pub.splits.length && <h1>Go say hi to your partner</h1>}</section>
          <section><Leaderboard rows={pub.top.slice(0, 8)} cut={pub.finalSize} /></section>
        </div>
      )}
      {inFinal && (
        <div className="big-final">
          <h1>{pub.phase === 'finalIntro' ? 'Who will win the final?' : pub.question!.prompt}</h1>
          <FinalPairs pairs={pub.final} asked={pub.phase === 'finalIntro' ? 0 : pub.phase === 'finalReveal' ? pub.step : pub.step - 1} question={pub.phase === 'finalReveal' ? pub.question : null} lead={pub.phase === 'finalReveal'} />
          <CheerRain game={game} />
        </div>
      )}
      {pub.phase === 'results' && (
        <>
          <div className="big-champions">
            <div className="squash">{pub.champions.map((p, i) => <Face key={p.id} n={p.face} who={i ? 'them' : 'you'} mood="happy" />)}</div>
            <div><h1 className="logo">{championLine(pub)}!</h1><p className="lead">{pub.pinches > 0 && roomLine(pub)} Your office twin is on your phone.</p></div>
          </div>
          <div className="big-columns"><section><Leaderboard rows={pub.top.slice(0, 8)} title="Final table" /></section><section><TeamTable rows={pub.teams} />{isHost && <button className="button" onClick={() => game.call('lobby')}>Play again</button>}</section></div>
          <Confetti count={220} />
        </>
      )}
    </main>
  );
}

const Count = ({ pub }: { pub: PublicView }) => <p className="count"><b>{pub.answered}</b> of {pub.expected} have answered</p>;

function Split({ question, split }: RoomSplit) {
  return (
    <article className="split">
      <h2>{question.prompt}</h2>
      {question.kind === 'scale' ? (
        <div className="split-scale"><div><i style={{ left: `${split[0]}%` }}>{split[0]}</i></div><p><span>{question.low}</span><span>{question.high}</span></p></div>
      ) : (
        <ul>{question.options.map((o, i) => <li key={o}><i style={{ width: `${split[i]}%` }} /><span>{o}</span><b>{split[i]}%</b></li>)}</ul>
      )}
    </article>
  );
}
