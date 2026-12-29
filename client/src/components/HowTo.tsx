import { useState } from 'react';
import { PLANT_FACE } from '../../../shared/types.ts';
import { sounds } from '../sound.ts';
import { remember } from '../useGame.ts';
import { Board } from './Board.tsx';
import { Face } from './Face.tsx';

export const knowsHow = () => remember.get('localStorage', 'same-pinch:knows') === 'yes';

/** Four small steps you can try. Tapping beats reading. */
export function HowTo({ face, done, onDone }: { face: number; done: string; onDone: () => void }) {
  const [step, setStep] = useState(0);
  const [said, setSaid] = useState<string | null>(null);
  const [guess, setGuess] = useState<string | null>(null);
  const finish = () => { remember.set('localStorage', 'same-pinch:knows', 'yes'); onDone(); };
  const next = () => { sounds.swish(); if (step === 3) finish(); else setStep(step + 1); };
  const tap = (f: () => void, good = true) => { if (good) sounds.pinch(); else sounds.lock(); f(); };
  const waiting = (step === 1 && !said) || (step === 2 && !guess);
  return (
    <main className={`stage scroll howto ${['on-you', said ? 'on-red' : 'on-you', 'on-pink', 'on-ink'][step]}`}>
      <div className="howto-top"><p>How to play</p><span className="rounds" aria-label={`Step ${step + 1} of 4`}>{[0, 1, 2, 3].map((i) => <i key={i} className={i <= step ? 'on' : ''} />)}</span><button className="link" onClick={finish}>Skip</button></div>
      <div className="howto-body" key={step}>
        {step === 0 && <>
          <div className="squash howto-pair"><Face n={face} who="you" /><span className="face face-them mystery">?</span></div>
          <h1>You get a secret partner</h1>
          <p className="lead">Someone in the game, probably from another department. You don’t know who, and neither do they.</p>
        </>}
        {step === 1 && <>
          {said ? <Board left={{ word: null, face, mood: 'happy' }} right={{ word: null, face: 73, mood: 'happy' }} close={62} badge="+100 each" /> : null}
          <h1>{said ? 'Same pinch!' : 'You both get the same question'}</h1>
          <p className="lead">{said ? `Your partner said ${said} too. The closer your answers, the more you both score.` : 'Try to answer the way your partner will. Tap one:'}</p>
          {!said && <div className="options options-two">{['Samosa', 'Pizza'].map((o) => <button key={o} className="option" onClick={() => tap(() => setSaid(o))}>{o}</button>)}</div>}
        </>}
        {step === 2 && <>
          <h1>{!guess ? 'Now guess who it was' : guess === 'Neha' ? 'You found her!' : 'Nope, it was Neha'}</h1>
          <p className="lead">{guess ? 'A right guess is worth 100 points. Then you get a new partner for the next round.' : `Your partner answered “${said ?? 'Samosa'}” and leaves work at 6 sharp. Who does that sound like?`}</p>
          <div className="suspects">{([['Neha', 'Finance', 73], ['Office Plant', 'Reception', PLANT_FACE]] as const).map(([n, t, f], i) => <button key={n} style={{ '--i': i } as React.CSSProperties} className={guess ? (n === 'Neha' ? 'right' : 'wrong') : ''} disabled={!!guess} onClick={() => tap(() => setGuess(n), n === 'Neha')}><Face n={f} mood={guess && n === 'Neha' ? 'happy' : undefined} /><b>{n}</b><small>{t}</small></button>)}</div>
        </>}
        {step === 3 && <>
          <div className="squash howto-pair"><Face n={face} who="you" mood="happy" /><Face n={73} mood="happy" /></div>
          <h1>Find your office twin</h1>
          <p className="lead">After 3 or 5 rounds, the top players pair up for a final and everyone else cheers. Then you find out who in the office thinks most like you.</p>
          <p className="lead">There are no wrong answers, and you can skip any question.</p>
        </>}
      </div>
      {!waiting && <button className="button" onClick={next}>{step === 3 ? done : 'Next'}</button>}
    </main>
  );
}
