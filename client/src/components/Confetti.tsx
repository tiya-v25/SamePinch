import { useEffect, useRef } from 'react';

const INKS = ['#ffc21a', '#e0156e', '#ffffff', '#14174d'];

/** One burst of paper circles, from the middle of its box. */
export function Confetti({ count = 90, delay = 0 }: { count?: number; delay?: number }) {
  const ref = useRef<HTMLCanvasElement>(null);
  useEffect(() => {
    const canvas = ref.current!;
    if (matchMedia('(prefers-reduced-motion: reduce)').matches) return;
    const scale = Math.min(2, devicePixelRatio);
    const { clientWidth: w, clientHeight: h } = canvas;
    canvas.width = w * scale;
    canvas.height = h * scale;
    const c = canvas.getContext('2d')!;
    const power = Math.hypot(w, h);
    const bits = Array.from({ length: count }, (_, i) => {
      const angle = Math.random() * Math.PI * 2;
      const speed = power * (0.35 + Math.random() * 0.85);
      return { x: w / 2, y: h * 0.45, vx: Math.cos(angle) * speed, vy: Math.sin(angle) * speed - power * 0.35, r: 3 + Math.random() * power * 0.009, spin: Math.random() * 6, ink: INKS[i % INKS.length] };
    });
    let frame = 0;
    let before = 0;
    const start = performance.now() + delay;
    const draw = (now: number) => {
      frame = requestAnimationFrame(draw);
      if (now < start) return;
      const dt = Math.min(0.03, before ? (now - before) / 1000 : 0.016);
      before = now;
      c.setTransform(scale, 0, 0, scale, 0, 0);
      c.clearRect(0, 0, w, h);
      const drag = Math.exp(-2.4 * dt);
      for (const b of bits) {
        b.vx *= drag;
        b.vy = b.vy * drag + power * 0.75 * dt;
        b.x += b.vx * dt;
        b.y += b.vy * dt;
        c.fillStyle = b.ink;
        c.beginPath();
        c.ellipse(b.x, b.y, b.r, b.r * Math.abs(Math.cos(b.spin + now / 160)), b.spin, 0, Math.PI * 2);
        c.fill();
      }
      if (now - start > 4000) cancelAnimationFrame(frame);
    };
    frame = requestAnimationFrame(draw);
    return () => cancelAnimationFrame(frame);
  }, [count, delay]);
  return <canvas ref={ref} className="confetti" aria-hidden="true" />;
}
