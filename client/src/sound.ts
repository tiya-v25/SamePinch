// Small synth sounds, so there are no audio files to load. Phones in a shared room stay quiet
// unless you turn sound on. The big screen, and a solo game with bots, make noise by default.

let context: AudioContext | null = null;
let on = false;

export const soundOn = () => on;
export function setSound(value: boolean) {
  on = value;
  if (on) wakeSound();
}
/** Browsers only allow sound after a tap, so call this from one. */
export function wakeSound() {
  if (!on) return;
  context ??= new AudioContext();
  void context.resume();
}

function note(hz: number, at = 0, length = 0.18, volume = 0.12, shape: OscillatorType = 'triangle') {
  if (!on || !context || context.state !== 'running') return;
  const t = context.currentTime + at;
  const gain = context.createGain();
  gain.gain.setValueAtTime(0, t);
  gain.gain.linearRampToValueAtTime(volume, t + 0.012);
  gain.gain.exponentialRampToValueAtTime(0.0001, t + length);
  gain.connect(context.destination);
  const osc = context.createOscillator();
  osc.type = shape;
  osc.frequency.value = hz;
  osc.connect(gain);
  osc.start(t);
  osc.stop(t + length + 0.05);
}
const up = (hz: number, semitones: number) => hz * 2 ** (semitones / 12);

export const sounds = {
  swish: () => { note(330, 0, 0.1, 0.08, 'sine'); note(495, 0.06, 0.12, 0.08, 'sine'); },
  lock: () => { note(520, 0, 0.09); note(780, 0.05, 0.1); },
  /** Two notes that start far apart and meet as your words do. At 100% they'd be the same note. */
  meet: (close: number | null) => {
    const gap = Math.round((1 - (close ?? 0) / 100) * 13);
    note(392, 0, 0.35, 0.1);
    note(up(392, gap), 0.09, 0.4, 0.1);
  },
  pinch: () => [0, 4, 7, 12, 16].forEach((s, i) => note(up(392, s), i * 0.07, 0.5, 0.13)),
  drop: () => { note(220, 0, 0.12, 0.16, 'sine'); note(165, 0.06, 0.16, 0.14, 'sine'); },
  join: () => note(up(523, Math.floor(Math.random() * 5) * 2), 0, 0.12, 0.08),
  hurry: () => note(880, 0, 0.05, 0.05, 'square'),
};
