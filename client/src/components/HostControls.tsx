import { useState, type FormEvent } from 'react';
import type { PublicView } from '../../../shared/types.ts';
import type { Game } from '../useGame.ts';

export function HostControls({ pub, game }: { pub: PublicView; game: Game }) {
  const [rounds, setRounds] = useState<3 | 5>(5);
  const [error, setError] = useState<string | null>(null);
  const act = async (event: string, body = {}) => {
    const reply = await game.call(event, body);
    setError(reply.ok ? null : reply.error);
    return reply.ok;
  };
  const hasBots = pub.people.some((p) => p.bot);
  return (
    <section className="host">
      <fieldset>
        <legend>How long have you got?</legend>
        {([[3, '3 rounds, about 5 min'], [5, '5 rounds, about 8 min']] as const).map(([n, text]) => (
          <label key={n} className={rounds === n ? 'chip chip-on' : 'chip'}><input type="radio" name="rounds" checked={rounds === n} onChange={() => setRounds(n)} />{text}</label>
        ))}
      </fieldset>
      <p>{pub.finalSize ? `The top ${pub.finalSize} will play a final in pairs, and everyone else cheers.` : 'With 6 or more players there’s also a final.'}</p>
      <OwnQuestions pub={pub} act={act} />
      {error && <p className="error" role="alert">{error}</p>}
      <button className="button" onClick={() => act('start', { rounds })}>Start the game</button>
      <div className="host-row">
        <button className="link" onClick={() => act('bots', { add: true })}>Add 3 bots</button>
        {hasBots && <button className="link" onClick={() => act('bots', { add: false })}>Remove bots</button>}
      </div>
    </section>
  );
}

/** Inside jokes welcome: the host's own questions are played first. */
function OwnQuestions({ pub, act }: { pub: PublicView; act: (event: string, body?: object) => Promise<boolean> }) {
  const [prompt, setPrompt] = useState('');
  const [options, setOptions] = useState(['', '', '', '']);
  const add = async (e: FormEvent) => {
    e.preventDefault();
    if (await act('ownQuestion', { prompt, options })) { setPrompt(''); setOptions(['', '', '', '']); }
  };
  return (
    <details className="own">
      <summary>Add your own questions{pub.ownQuestions.length > 0 && ` (${pub.ownQuestions.length})`}</summary>
      <form onSubmit={add}>
        <input value={prompt} maxLength={90} onChange={(e) => setPrompt(e.target.value)} placeholder="Who breaks the printer most?" aria-label="Your question" />
        <div>{options.map((o, i) => <input key={i} value={o} maxLength={28} onChange={(e) => setOptions(options.map((x, n) => (n === i ? e.target.value : x)))} placeholder={i < 2 ? `Answer ${i + 1}` : `Answer ${i + 1}, optional`} aria-label={`Answer ${i + 1}`} />)}</div>
        <button className="button button-light" disabled={!prompt.trim() || options.filter((o) => o.trim()).length < 2}>Add question</button>
      </form>
      {pub.ownQuestions.map((q, i) => <p key={q + i} className="own-row">{q}<button className="link" onClick={() => act('ownQuestion', { drop: i })} aria-label={`Remove ${q}`}>Remove</button></p>)}
    </details>
  );
}
