import { useEffect, useRef, useState } from 'react';
import { CHEERS } from '../../../shared/types.ts';
import type { Game } from '../useGame.ts';

interface Floating { id: number; emoji: string; x: number; size: number }

/** Emojis from the crowd float up on every screen in the room. */
export function CheerRain({ game }: { game: Game }) {
  const [flying, setFlying] = useState<Floating[]>([]);
  const next = useRef(0);
  useEffect(() => game.onCheers((counts) => {
    const fresh = counts.flatMap((n, i) => Array.from({ length: Math.min(n, 8) }, () => ({ id: next.current++, emoji: CHEERS[i], x: 6 + Math.random() * 88, size: 1.8 + Math.random() * 1.6 })));
    setFlying((all) => [...all, ...fresh].slice(-40));
    setTimeout(() => setFlying((all) => all.filter((f) => !fresh.includes(f))), 2600);
  }), [game.onCheers]);
  return <div className="cheer-rain" aria-hidden="true">{flying.map((f) => <span key={f.id} style={{ left: `${f.x}%`, fontSize: `${f.size}rem` }}>{f.emoji}</span>)}</div>;
}

export function CheerButtons({ game }: { game: Game }) {
  return (
    <div className="cheer-buttons">
      {CHEERS.map((emoji, i) => <button key={emoji} aria-label={`Send ${emoji}`} onClick={() => { navigator.vibrate?.(10); void game.call('cheer', { i }); }}>{emoji}</button>)}
    </div>
  );
}
