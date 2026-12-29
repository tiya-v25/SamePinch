import { Features, type Mood } from './Face.tsx';
import { meet } from './Eclipse.tsx';
import { Sticker } from './Sticker.tsx';

interface Side { word: string | null; face?: number; mood?: Mood; note?: string }
interface Props { left: Side; right: Side; close: number | null; badge?: string; className?: string }

/** The game board: two big circles, each with a word, sliding together as the words get closer. */
export function Board({ left, right, close, badge, className = '' }: Props) {
  return (
    <div className={`board ${className}`} style={meet(close)}>
      <div className="disc disc-them" />
      <div className="disc disc-you"><div className="disc-both" /></div>
      {[left, right].map((side, i) => (
        <div key={i} className={`half ${i ? 'half-them' : 'half-you'}`}>
          {side.face !== undefined && <div className="half-face"><Features n={side.face} mood={side.mood} /></div>}
          {side.word !== null && <Sticker key={side.word} text={side.word} />}
          {side.note && <span className="half-note">{side.note}</span>}
        </div>
      ))}
      {badge && <output className="badge" key={badge}>{badge}</output>}
    </div>
  );
}
