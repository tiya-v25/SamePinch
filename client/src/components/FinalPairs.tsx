import type { FinalPairView, Question } from '../../../shared/types.ts';
import { Board } from './Board.tsx';
import { showAnswer } from './QuestionCard.tsx';

interface Props { pairs: FinalPairView[]; mine?: number | null; picked?: number | null; onPick?: (pair: number) => void; asked?: number; question?: Question | null; lead?: boolean }

/** The finalists. Their circles close in with every question they match on. */
export function FinalPairs({ pairs, mine = null, picked = null, onPick, asked = 0, question, lead }: Props) {
  const best = Math.max(...pairs.map((p) => p.total));
  return (
    <div className={pairs.length < 3 ? 'finalists finalists-few' : 'finalists'}>
      {pairs.map((p, i) => {
        const tag = i === mine ? 'Your pair' : i === picked ? 'Your pick' : p.backers ? `${p.backers} backing them` : '';
        const body = <>
          <Board left={{ word: null, face: p.a.face, mood: p.last === 100 && question ? 'happy' : undefined }} right={{ word: null, face: p.b.face, mood: p.last === 100 && question ? 'happy' : undefined }} close={asked ? Math.min(97, p.total / asked) : null} />
          <span className="finalist-names">{p.a.name} and {p.b.name}<small>{tag}</small></span>
          {asked > 0 && <span className="finalist-state">{p.total}{question && <small>+{p.last ?? 0}</small>}</span>}
          {question && p.answers && <span className="finalist-answers"><b>{showAnswer(question, p.answers[0])}</b> and <b>{showAnswer(question, p.answers[1])}</b></span>}
        </>;
        const cls = `finalist${i === mine || i === picked ? ' finalist-mine' : ''}${lead && p.total === best && best > 0 ? ' finalist-won' : ''}`;
        return onPick ? <button key={i} className={cls} onClick={() => onPick(i)}>{body}</button> : <div key={i} className={cls}>{body}</div>;
      })}
    </div>
  );
}
