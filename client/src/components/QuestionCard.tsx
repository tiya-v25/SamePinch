import { useEffect, useRef, useState } from 'react';
import type { Answer, Question } from '../../../shared/types.ts';
import { sounds } from '../sound.ts';
import { Face } from './Face.tsx';
import { TopicTag } from './Topic.tsx';

export function showAnswer(q: Question, a: Answer | null): string {
  if (a === null) return 'No answer';
  if (a === 'skip') return 'Skipped';
  return q.kind === 'choice' ? q.options[a] : `${a} / 100`;
}

interface Props { question: Question; answer: Answer | null; endsAt: number; face: number; onAnswer: (a: Answer) => void }

/** Remount this with key={question.id} so the slider starts fresh every time. */
export function QuestionCard({ question, answer, endsAt, face, onAnswer }: Props) {
  // null until you touch the slider, so nobody can score by locking in an untouched 50.
  const [value, setValue] = useState<number | null>(typeof answer === 'number' ? answer : null);
  const [sent, setSent] = useState<Answer | null>(answer);
  const locked = sent !== null;
  const send = (a: Answer) => {
    if (locked) return;
    setSent(a);
    sounds.lock();
    navigator.vibrate?.(15);
    onAnswer(a);
  };

  // Moved the slider but forgot to lock it in? Send it just before time runs out.
  const latest = useRef(() => {});
  latest.current = () => { if (question.kind === 'scale' && value !== null) send(value); };
  useEffect(() => {
    const id = setTimeout(() => latest.current(), Math.max(0, endsAt - performance.now() - 600));
    return () => clearTimeout(id);
  }, [endsAt]);

  const two = question.kind === 'choice' && question.options.length === 2;
  return (
    <section className="question-card">
      <TopicTag topic={question.topic} />
      <h1>{question.prompt}</h1>
      {question.kind === 'choice' ? (
        <div className={two ? 'options options-two' : 'options'}>
          {question.options.map((text, i) => (
            <button key={text} style={{ '--i': i } as React.CSSProperties} className={sent === i ? 'option option-on' : 'option'} disabled={locked} onClick={() => send(i)}>{text}</button>
          ))}
        </div>
      ) : (
        <div className="scale" style={{ '--v': (value ?? 50) / 100 } as React.CSSProperties}>
          <output htmlFor="scale">{value ?? '?'}</output>
          <div className={locked ? 'slide slide-locked' : value === null ? 'slide slide-fresh' : 'slide'}>
            <Face n={face} who="you" mood={locked ? 'happy' : undefined} />
            <input id="scale" type="range" min={0} max={100} value={value ?? 50} disabled={locked} aria-label={`${question.low} to ${question.high}`}
              onPointerDown={() => setValue((v) => v ?? 50)} onChange={(e) => setValue(Number(e.target.value))} />
          </div>
          <div className="ends"><span>{question.low}</span><span>{question.high}</span></div>
          {!locked && <button className="button" disabled={value === null} onClick={() => send(value!)}>{value === null ? 'Drag your face' : 'Lock it in'}</button>}
        </div>
      )}
      {!locked && <button className="link" onClick={() => send('skip')}>Skip this one</button>}
    </section>
  );
}
