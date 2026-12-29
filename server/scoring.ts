import type { Answer, Question } from '../shared/types.ts';

export const GUESS_POINTS = 100;
const SKIP_POINTS = 30;

/** 100 is a "same pinch". Sliders lose 2 points for every step apart. */
export function matchPoints(q: Question, a: number, b: number): number {
  if (q.kind === 'choice') return a === b ? 100 : 0;
  const gap = Math.abs(a - b);
  return gap <= 5 ? 100 : Math.max(0, 100 - 2 * gap);
}

/**
 * Points for both partners on one question. They nearly always score the same.
 * Skipping is allowed and costs little, so nobody is pushed into answering.
 * If a partner drops off, they get nothing and you aren't punished for it.
 */
export function scorePair(q: Question, a?: Answer, b?: Answer): [number, number] {
  if (a === undefined || b === undefined) {
    return [a === undefined ? 0 : SKIP_POINTS, b === undefined ? 0 : SKIP_POINTS];
  }
  if (a === 'skip' || b === 'skip') return [SKIP_POINTS, SKIP_POINTS];
  const points = matchPoints(q, a, b);
  return [points, points];
}

type Answers = Map<string, Answer>;

/** How alike two people are over every question both answered, 0-100. Gentler than the round score. */
export function similarity(questions: Question[], a: Answers, b: Answers): { match: number; shared: number } {
  let sum = 0;
  let shared = 0;
  for (const q of questions) {
    const x = a.get(q.id);
    const y = b.get(q.id);
    if (typeof x !== 'number' || typeof y !== 'number') continue;
    shared++;
    sum += q.kind === 'choice' ? (x === y ? 100 : 0) : 100 - Math.abs(x - y);
  }
  return { match: shared ? Math.round(sum / shared) : 0, shared };
}

/** Things two people agreed on, rarest in the room first, because "we both said chai" is less fun than an odd one. */
export function agreements(questions: Question[], a: Answers, b: Answers, room: Answers[], limit = 3): string[] {
  const found: { text: string; rarity: number }[] = [];
  for (const q of questions) {
    const x = a.get(q.id);
    const y = b.get(q.id);
    if (typeof x !== 'number' || typeof y !== 'number') continue;
    const near = (v: Answer | undefined) => typeof v === 'number' && (q.kind === 'choice' ? v === x : Math.abs(v - x) <= 10);
    if (!near(y)) continue;
    const rarity = room.filter((r) => near(r.get(q.id))).length / room.length;
    const value = q.kind === 'choice' ? `“${q.options[x]}”`.replace('““', '“').replace('””', '”') : `${Math.round((x + y) / 2)}/100`;
    found.push({ text: `${q.short}: ${value}`, rarity });
  }
  return found.sort((m, n) => m.rarity - n.rarity).slice(0, limit).map((f) => f.text);
}

/** The room's typical answer. The Office Plant uses it when it fills in for an odd player out. */
export function popularAnswer(q: Question, answers: Answer[], rng: () => number): number {
  const nums = answers.filter((v): v is number => typeof v === 'number');
  if (q.kind === 'scale') {
    if (!nums.length) return Math.round(rng() * 100);
    return nums.sort((x, y) => x - y)[Math.floor(nums.length / 2)];
  }
  if (!nums.length) return Math.floor(rng() * q.options.length);
  const counts = q.options.map((_, i) => nums.filter((v) => v === i).length);
  return counts.indexOf(Math.max(...counts));
}
