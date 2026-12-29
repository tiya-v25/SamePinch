import { useEffect, useState } from 'react';
import { sounds } from '../sound.ts';

export function useSecondsLeft(msLeft: number, at: number) {
  const [now, setNow] = useState(performance.now());
  useEffect(() => {
    const id = setInterval(() => setNow(performance.now()), 200);
    return () => clearInterval(id);
  }, []);
  return Math.max(0, msLeft - Math.max(0, now - at)) / 1000;
}

/** A clock that gets eaten. Beats for the last ten seconds. */
export function Timer({ msLeft, msTotal, at }: { msLeft: number; msTotal: number; at: number }) {
  const left = useSecondsLeft(msLeft, at);
  const seconds = Math.ceil(left);
  const low = seconds <= 10 && msTotal > 15_000;
  useEffect(() => { if (low && seconds > 0 && seconds <= 5) sounds.hurry(); }, [low, seconds]);
  return (
    <span className={low ? 'timer timer-low' : 'timer'} role="timer" aria-label={`${seconds} seconds left`} style={{ '--left': msTotal ? (left * 1000) / msTotal : 0 } as React.CSSProperties}>
      <b key={low ? seconds : 'calm'}>{seconds}</b>
    </span>
  );
}
