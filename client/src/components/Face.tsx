import { PLANT_FACE } from '../../../shared/types.ts';

export type Mood = 'thinking' | 'typing' | 'locked' | 'happy';

const Dot = ({ x, y = 42, r = 5 }: { x: number; y?: number; r?: number }) => <circle cx={x} cy={y} r={r} />;
const line = { fill: 'none', stroke: 'currentColor', strokeWidth: 4.5, strokeLinecap: 'round', strokeLinejoin: 'round' } as const;

// Every face is one pair of eyes, one mouth and one extra, all from a single number.
const EYES = [
  <><ellipse cx="37" cy="42" rx="4.6" ry="8.5" /><ellipse cx="63" cy="42" rx="4.6" ry="8.5" /></>,
  <><Dot x={36} r={6} /><Dot x={64} r={6} /></>,
  <g {...line}><path d="M29 45q8-10 16 0" /><path d="M55 45q8-10 16 0" /></g>,
  <><path d="M28 41h18a9 9 0 0 1-18 0zM54 41h18a9 9 0 0 1-18 0z" /></>,
  <><circle cx="35" cy="41" r="11" fill="#fff" /><circle cx="65" cy="41" r="11" fill="#fff" /><Dot x={39} y={42} r={5.5} /><Dot x={69} y={42} r={5.5} /></>,
  <><Dot x={36} r={6} /><path {...line} d="M56 43h15" /></>,
  <><Dot x={37} r={5.5} /><Dot x={63} r={5.5} /><path {...line} strokeWidth={3.4} d="M27 35l5 3M31 29l4 5M73 35l-5 3M69 29l-4 5" /></>,
  <><Dot x={42} r={4.5} /><Dot x={58} r={4.5} /></>,
];
const MOUTHS = [
  <path {...line} d="M38 62q12 11 24 0" />,
  <circle cx="50" cy="65" r="5.5" />,
  <path d="M34 60h32a16 15 0 0 1-32 0z" />,
  <path {...line} d="M41 65h18" />,
  <path {...line} d="M43 67q11 1 17-7" />,
  <><path d="M34 60h32a16 15 0 0 1-32 0z" /><path d="M36 60h28v5H36z" fill="#fff" /></>,
  <><path {...line} d="M36 62h28" /><path d="M49 63h12v6a6 6 0 0 1-12 0z" fill="#ff8fb8" stroke="currentColor" strokeWidth="3.4" /></>,
];
const EXTRAS = [
  null,
  <g {...line} strokeWidth={3.8}><circle cx="35" cy="42" r="13.5" /><circle cx="65" cy="42" r="13.5" /><path d="M48.5 41q1.5-2 3 0" /></g>,
  <path d="M50 58c-5-5-15-4-18 3 6 1 13 1 18-2 5 3 12 3 18 2-3-7-13-8-18-3z" />,
  <g className="cheeks"><circle cx="24" cy="58" r="7" /><circle cx="76" cy="58" r="7" /></g>,
  <path d="M27 19q6-14 14-6 6-12 13-3 9-8 13 4 9 0 7 11-11-7-24-6-12-1-23 6-4-2 0-6z" />,
  <g opacity=".55"><Dot x={24} y={54} r={2} /><Dot x={30} y={58} r={2} /><Dot x={23} y={61} r={2} /><Dot x={76} y={54} r={2} /><Dot x={70} y={58} r={2} /><Dot x={77} y={61} r={2} /></g>,
  <path d="M50 87l-15-7v14zM50 87l15-7v14z" />,
];
const LEAVES = <path d="M50 26C48 10 38 3 27 5c1 11 9 19 21 21zM50 26C52 8 63 0 76 4c-2 12-12 21-25 22zM50 27c-7-9-6-19 0-27 6 8 7 18 0 27z" />;

const MOODS: Record<Mood, React.ReactNode> = {
  thinking: <><g className="look"><ellipse cx="37" cy="40" rx="4.6" ry="8.5" /><ellipse cx="63" cy="40" rx="4.6" ry="8.5" /></g><path {...line} d="M43 66h12" /></>,
  typing: <><ellipse cx="37" cy="44" rx="4.6" ry="8.5" /><ellipse cx="63" cy="44" rx="4.6" ry="8.5" /><g className="mumble"><Dot x={39} y={67} r={3.6} /><Dot x={50} y={67} r={3.6} /><Dot x={61} y={67} r={3.6} /></g></>,
  locked: <>{EYES[2]}<path {...line} d="M42 63q8 7 16 0" /></>,
  happy: <>{EYES[2]}<path d="M34 58h32a16 17 0 0 1-32 0z" /></>,
};

/** Just the features, to sit on top of any circle. */
export function Features({ n, mood }: { n: number; mood?: Mood }) {
  const extra = n === PLANT_FACE ? LEAVES : EXTRAS[Math.floor(n / (EYES.length * MOUTHS.length)) % EXTRAS.length];
  return (
    <svg className="features" viewBox="0 0 100 100" fill="currentColor" aria-hidden="true">
      {mood ? <>{MOODS[mood]}{n === PLANT_FACE && LEAVES}</> : <><g className="blink">{EYES[n % EYES.length]}</g>{MOUTHS[Math.floor(n / EYES.length) % MOUTHS.length]}{extra}</>}
    </svg>
  );
}

/** A person, as a circle with a face. Yellow is always you, pink is always somebody else. */
export function Face({ n, who = 'them', mood }: { n: number; who?: 'you' | 'them' | 'both'; mood?: Mood }) {
  return <span className={`face face-${who}`}><Features n={n} mood={mood} /></span>;
}
