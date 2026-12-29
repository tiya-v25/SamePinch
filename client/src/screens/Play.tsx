import { useEffect, type ReactNode } from 'react';
import type { Answer, Comparison, MeView, PublicView } from '../../../shared/types.ts';
import { Board } from '../components/Board.tsx';
import { CheerButtons, CheerRain } from '../components/Cheers.tsx';
import { Confetti } from '../components/Confetti.tsx';
import { Face } from '../components/Face.tsx';
import { FinalPairs } from '../components/FinalPairs.tsx';
import { QuestionCard, showAnswer } from '../components/QuestionCard.tsx';
import { Leaderboard } from '../components/Tables.tsx';
import { Timer } from '../components/Timer.tsx';
import { sounds } from '../sound.ts';
import type { Game } from '../useGame.ts';

type Props = { snap: { pub: PublicView; me: MeView; at: number }; game: Game };
const pinched = (me: MeView) => me.comparisons.some((c) => c.points === 100);

export function Bar({ pub, at, right }: { pub: PublicView; at: number; right?: ReactNode }) {
  return (
    <header className="topbar">
      <span className="where">{pub.phase.startsWith('final') ? 'The final' : <>Round {pub.round}<span className="rounds" aria-hidden="true">{Array.from({ length: pub.rounds }, (_, i) => <i key={i} className={i < pub.round ? 'on' : ''} />)}</span></>}</span>
      <Timer msLeft={pub.msLeft} msTotal={pub.msTotal} at={at} />
      <span className="topbar-right">{right}</span>
    </header>
  );
}

export function Play({ snap, game }: Props) {
  const { pub, me, at } = snap;
  const inFinal = pub.phase.startsWith('final');
  const tone = pub.phase === 'guess' ? 'on-pink' : pub.phase === 'reveal' ? (pinched(me) ? 'on-red' : 'on-paper') : inFinal ? 'on-ink' : pub.phase === 'pairing' ? 'on-pink' : pub.step === 2 ? 'on-paper' : 'on-you';
  return (
    <main className={`stage scroll play ${tone}`}>
      <Bar pub={pub} at={at} right={<span className="worth">{me.score.toLocaleString('en-IN')} <small>pts</small></span>} />
      <Body snap={snap} game={game} />
      <Ready pub={pub} me={me} game={game} />
      {inFinal && <CheerRain game={game} />}
    </main>
  );
}

/** Reading screens stay up long enough for slow readers, and end early once everyone taps ready. */
function Ready({ pub, me, game }: { pub: PublicView; me: MeView; game: Game }) {
  const reading = (pub.phase === 'reveal' && me.inRound) || pub.phase === 'finalReveal' || (pub.phase === 'finalIntro' && (me.finalPair !== null || me.backed !== null));
  if (!reading) return null;
  const left = pub.expected - pub.answered;
  return (
    <div className="ready">
      {me.ready
        ? <p className="waiting" role="status">{left > 0 ? `Waiting for ${left} more to be ready.` : 'Here we go!'}</p>
        : <button className="button" onClick={() => game.call('ready')}>I’m ready</button>}
      {me.isHost && me.ready && left > 0 && <button className="link" onClick={() => game.call('next')}>Go on without them</button>}
    </div>
  );
}

function Body({ snap: { pub, me, at }, game }: Props) {
  const endsAt = at + pub.msLeft;
  const answer = (value: Answer) => { void game.call('answer', { questionId: pub.question!.id, value }); };
  if (!pub.phase.startsWith('final') && !me.inRound) return <section className="pairing"><h1>You’re in!</h1><p className="lead">This round has already started. You’ll get a partner in the next one.</p></section>;

  switch (pub.phase) {
    case 'pairing':
      return (
        <section className="pairing">
          <span className="face mystery mystery-big">?</span>
          <h1>{pub.count === 2 ? 'It’s just you two' : pub.round === 1 ? 'You have a secret partner' : 'New secret partner!'}</h1>
          <p className="lead">{pub.count === 2 ? 'You both get the same questions. Think like each other.' : 'They’re somewhere in this game, and they get the same questions as you.'}</p>
        </section>
      );
    case 'question':
      return (
        <>
          <span className="face mystery lurker" aria-hidden="true">?</span>
          <QuestionCard key={pub.question!.id} question={pub.question!} answer={me.answer} endsAt={endsAt} face={me.face} onAnswer={answer} />
          <Waiting pub={pub} show={me.answer !== null} />
        </>
      );
    case 'guess':
      return <Guess pub={pub} me={me} game={game} />;
    case 'reveal':
      return <Reveal key={pub.round} pub={pub} me={me} />;
    case 'finalIntro':
      return (
        <section className="final-head">
          <h1 className="shout">{me.finalPair !== null ? 'You’re in the final!' : 'Who will win?'}</h1>
          <p className="lead">{me.finalPair !== null
            ? 'This time you know your partner. Three questions. Think like them. Everyone will see your answers.'
            : me.backed === null ? 'Tap the pair you think will match best.' : 'Good pick. Cheer loudly.'}</p>
          <FinalPairs pairs={pub.final} mine={me.finalPair} picked={me.backed} onPick={me.finalPair === null && me.backed === null ? (pair) => { sounds.lock(); void game.call('back', { pair }); } : undefined} />
        </section>
      );
    case 'finalQuestion':
      return (
        <>
          <p className="partner-tag">{me.finalPair !== null ? <>Your partner is <b>{partnerName(pub, me)}</b></> : <><b>Play along.</b> No points now, but it helps find your office twin.</>}</p>
          <QuestionCard key={pub.question!.id} question={pub.question!} answer={me.answer} endsAt={endsAt} face={me.face} onAnswer={answer} />
          <Waiting pub={pub} show={me.answer !== null} />
          {me.finalPair === null && me.answer !== null && <CheerButtons game={game} />}
        </>
      );
    case 'finalReveal':
      return (
        <section className="final-head">
          <h1>{pub.question!.prompt}</h1>
          {me.finalPair === null && me.answer !== null && <p>You said <b>{showAnswer(pub.question!, me.answer)}</b>.</p>}
          <FinalPairs pairs={pub.final} mine={me.finalPair} picked={me.backed} asked={pub.step} question={pub.question} lead />
          <CheerButtons game={game} />
        </section>
      );
    default:
      return null;
  }
}

const partnerName = (pub: PublicView, me: MeView) => {
  const pair = pub.final[me.finalPair!];
  return pair.a.id === me.id ? pair.b.name : pair.a.name;
};

function Waiting({ pub, show }: { pub: PublicView; show: boolean }) {
  const left = pub.expected - pub.answered;
  return <p className="waiting" role="status">{!show ? '' : left > 0 ? `Locked in. Waiting for ${left} more.` : 'Everyone’s in!'}</p>;
}

function Answers({ rows, them }: { rows: Comparison[]; them: string }) {
  return (
    <div className="answers">
      {rows.map((c, i) => (
        <article key={c.question.id} className={c.points === 100 ? 'pinched' : ''} style={{ '--i': i } as React.CSSProperties}>
          <h3>{c.question.prompt}</h3>
          <dl>
            <div><dt>You</dt><dd>{showAnswer(c.question, c.mine)}</dd></div>
            <div><dt>{them}</dt><dd>{showAnswer(c.question, c.theirs)}</dd></div>
            <div className="answers-points"><dd>+{c.points}</dd></div>
          </dl>
        </article>
      ))}
    </div>
  );
}

function Guess({ pub, me, game }: { pub: PublicView; me: MeView; game: Game }) {
  return (
    <section className="guess">
      <h1>Who is it?</h1>
      <p className="lead">This is how your partner answered. Guess right for 100 points.</p>
      <Answers rows={me.comparisons} them="Them" />
      <div className="suspects">
        {me.guessOptions.map((p, i) => (
          <button key={p.id} style={{ '--i': i } as React.CSSProperties} className={me.guess ? (me.guess === p.id ? 'chosen' : 'wrong') : ''} disabled={me.guess !== null} onClick={() => { sounds.lock(); void game.call('guess', { id: p.id }); }}>
            <Face n={p.face} /><b>{p.name}</b><small>{p.team}</small>
          </button>
        ))}
      </div>
      <Waiting pub={pub} show={me.guess !== null} />
    </section>
  );
}

function headline(me: MeView) {
  if (me.comparisons.every((c) => c.points === 100)) return 'Double same pinch!!';
  if (pinched(me)) return 'Same pinch!';
  if (me.match >= 60) return 'So close!';
  if (me.match >= 30) return 'Half a brain each';
  return 'Total opposites';
}

function Reveal({ pub, me }: { pub: PublicView; me: MeView }) {
  const pinch = pinched(me);
  useEffect(() => {
    const id = setTimeout(() => { if (pinch) { sounds.pinch(); navigator.vibrate?.([40, 60, 120]); } else sounds.meet(me.match); }, 450);
    return () => clearTimeout(id);
  }, []);
  const partner = me.partner!;
  return (
    <section className={pinch ? 'reveal reveal-pinch' : 'reveal'}>
      <h1 className="shout">{headline(me)}</h1>
      <Board left={{ word: null, face: me.face, mood: pinch ? 'happy' : undefined }} right={{ word: null, face: partner.face, mood: pinch ? 'happy' : undefined }} close={Math.min(me.match, 92)} badge={`${me.match}% alike`} />
      <p className="lead">It was <b>{partner.name}</b>{partner.team && ` from ${partner.team}`}. {me.guess && (me.guessedRight ? 'You guessed it!' : 'You guessed someone else.')}</p>
      <Answers rows={me.comparisons} them={partner.name} />
      <p className="standing"><b>+{me.roundPoints}</b> this round{me.guessedRight && ', with 100 for the guess'}. You’re number {me.rank} of {pub.count}.</p>
      <Leaderboard rows={pub.top.slice(0, 5)} meId={me.id} />
      {pinch && <Confetti delay={350} />}
    </section>
  );
}
