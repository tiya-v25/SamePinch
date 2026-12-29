import { describe, expect, it } from 'vitest';
import type { Question } from '../../shared/types.ts';
import { makePairs, type Pairable } from '../pairing.ts';
import { isRude } from '../clean.ts';
import { drawQuestions, QUESTIONS } from '../questions.ts';
import { DURATION, Room } from '../room.ts';
import { matchPoints, scorePair, similarity } from '../scoring.ts';
import { buildWrapped, publicView, snapshotFor } from '../view.ts';

/** Small seeded random generator, so every test run is the same. */
function seeded(seed = 1) {
  return () => {
    seed = (seed * 1664525 + 1013904223) % 4294967296;
    return seed / 4294967296;
  };
}

const scale = QUESTIONS.find((q) => q.kind === 'scale')!;
const choice = QUESTIONS.find((q) => q.kind === 'choice' && q.options.length === 4)!;

describe('scoring', () => {
  it('gives 100 for the same pick or a slider within 5', () => {
    expect(matchPoints(choice, 2, 2)).toBe(100);
    expect(matchPoints(choice, 2, 1)).toBe(0);
    expect(matchPoints(scale, 50, 55)).toBe(100);
    expect(matchPoints(scale, 50, 60)).toBe(80);
    expect(matchPoints(scale, 0, 100)).toBe(0);
  });
  it('protects you when your partner skips or disappears', () => {
    expect(scorePair(choice, 1, 'skip')).toEqual([30, 30]);
    expect(scorePair(choice, 1, undefined)).toEqual([30, 0]);
    expect(scorePair(choice, undefined, undefined)).toEqual([0, 0]);
  });
  it('ignores skipped questions when finding a twin', () => {
    const a = new Map<string, number | 'skip'>([[scale.id, 40], [choice.id, 'skip']]);
    const b = new Map<string, number | 'skip'>([[scale.id, 60], [choice.id, 1]]);
    expect(similarity([scale, choice], a, b)).toEqual({ match: 80, shared: 1 });
  });
});

describe('questions', () => {
  it('has plenty, and each one is complete', () => {
    expect(QUESTIONS.length).toBeGreaterThanOrEqual(130);
    expect(new Set(QUESTIONS.map((q) => q.id)).size).toBe(QUESTIONS.length);
    expect(new Set(QUESTIONS.map((q) => q.prompt)).size).toBe(QUESTIONS.length);
    for (const q of QUESTIONS) {
      expect(q.prompt.length, q.id).toBeLessThan(90);
      if (q.kind === 'choice') expect(new Set(q.options).size, q.id).toBe(q.options.length);
    }
  });
  it('doesn’t repeat one for six full games in the same room', () => {
    const rng = seeded(8);
    const seen = new Set<string>();
    const asked: string[] = [];
    for (let game = 0; game < 6; game++) { const { main, final } = drawQuestions(5, rng, seen); asked.push(...[...main, ...final].map((q) => q.id)); }
    expect(new Set(asked).size).toBe(asked.length);
    for (let game = 0; game < 20; game++) expect(drawQuestions(5, rng, seen).main).toHaveLength(10);
  });
  it('mixes topics inside one game', () => {
    const { main, final } = drawQuestions(5, seeded(2), new Set());
    expect(new Set([...main, ...final].map((q) => q.topic)).size).toBeGreaterThanOrEqual(8);
  });
  it('plays the host’s own questions first', () => {
    const { room } = setup(2);
    room.addOwnQuestion('Who breaks the printer most?', ['Sales', 'Design']);
    room.start(3);
    expect(room.main[1].prompt).toBe('Who breaks the printer most?');
    expect(() => room.addOwnQuestion('Same?', ['Yes', 'yes'])).toThrow();
  });
});

describe('names', () => {
  it('lets real names through and refuses rude ones', () => {
    for (const ok of ['Harshit', 'Ishita', 'Poonam', 'Kshitij']) expect(isRude(ok), ok).toBe(false);
    for (const no of ['chutiya', 'sh1t']) expect(isRude(no), no).toBe(true);
  });
});

describe('pairing', () => {
  const people = (n: number, teams: number): Pairable[] =>
    Array.from({ length: n }, (_, i) => ({ id: `p${i}`, team: `t${i % teams}`, met: new Map() }));

  it('never repeats a partner over 5 rounds, and mixes departments', () => {
    const group = people(12, 3);
    const rng = seeded(4);
    let sameTeam = 0;
    for (let round = 0; round < 5; round++) {
      const pairs = makePairs(group, rng);
      expect(new Set(pairs.flat().map((p) => p.id)).size).toBe(12);
      for (const [a, b] of pairs) {
        expect(a.met.has(b.id)).toBe(false);
        a.met.set(b.id, 1);
        b.met.set(a.id, 1);
        if (a.team === b.team) sameTeam++;
      }
    }
    expect(sameTeam).toBeLessThanOrEqual(3);
  });
  it('is fast enough for a whole office', () => {
    const started = performance.now();
    makePairs(people(250, 8), seeded(2));
    expect(performance.now() - started).toBeLessThan(100);
  });
});

function setup(humans: number, bots = 0) {
  let time = 1_000_000;
  const room = new Room('TEST', () => time, seeded(humans + bots));
  for (let i = 0; i < humans; i++) room.addPlayer({ id: `h${i}`, token: `t${i}`, name: `Human ${i}`, team: i % 2 ? 'Sales' : 'Design' });
  room.addBots(bots);
  const pass = (ms: number) => { time += ms; room.tick(); };
  const value = (q: Question, i: number) => (q.kind === 'scale' ? (i * 17) % 101 : i % q.options.length);
  const play = () => {
    const seen: string[] = [];
    for (let guard = 0; room.phase !== 'results' && guard < 100; guard++) {
      seen.push(room.phase);
      if (room.question) for (let i = 0; i < humans; i++) room.answer(`h${i}`, room.question.id, value(room.question, i));
      if (room.phase === 'guess') for (let i = 0; i < humans; i++) room.guess(`h${i}`, room.partners.get(`h${i}`)!);
      pass(30_000);
    }
    return seen;
  };
  return { room, pass, play, now: () => time };
}

describe('a full game', () => {
  it('works with only two people, and skips the guessing', () => {
    const { room, play } = setup(2);
    room.start(3);
    const seen = play();
    expect(room.phase).toBe('results');
    expect(seen).not.toContain('guess');
    expect(seen).not.toContain('finalIntro');
    expect(room.champions.length).toBeGreaterThan(0);
  });
  it('fills an odd group with the Office Plant, which never ranks', () => {
    const { room, play } = setup(5);
    room.start(3);
    expect(room.partners.size).toBe(6);
    play();
    expect(room.ranking().map((p) => p.name)).not.toContain('Office Plant');
  });
  it('sends the top 8 to a final in a big room', () => {
    const { room, play, now } = setup(30);
    room.start(5);
    const seen = play();
    expect(seen.filter((s) => s === 'finalQuestion')).toHaveLength(3);
    expect(room.final).toHaveLength(4);
    expect(room.champions).toHaveLength(2);
    const wrapped = buildWrapped(room, publicView(room, now()).ranks);
    expect(wrapped.size).toBe(30);
    expect(wrapped.get('h3')!.twin!.match).toBeGreaterThan(50);
  });
  it('moves on early once everyone has answered', () => {
    const { room, pass } = setup(2);
    room.start(3);
    pass(4_000);
    expect(room.phase).toBe('question');
    const first = room.question!;
    room.answer('h0', first.id, 1);
    pass(1_000);
    expect(room.question).toBe(first);
    room.answer('h1', first.id, 1);
    pass(1_000);
    expect(room.question).not.toBe(first);
  });
  it('does not wait for someone whose phone dropped, and passes on the host', () => {
    const { room, pass } = setup(4);
    room.start(3);
    pass(4_000);
    room.setConnected('h0', false);
    for (const id of ['h1', 'h2', 'h3']) room.answer(id, room.question!.id, 1);
    pass(1_000);
    expect(room.step).toBe(1);
    pass(25_000);
    expect(room.hostId).toBe('h1');
  });
  it('keeps every reading and answering screen up for at least 15 seconds', () => {
    for (const [phase, ms] of Object.entries(DURATION)) if (phase !== 'pairing') expect(ms).toBeGreaterThanOrEqual(15_000);
  });
  it('ends the reveal early only when everyone is ready', () => {
    const { room, pass } = setup(4);
    room.start(3);
    while (room.phase !== 'reveal') pass(30_000);
    for (const id of ['h0', 'h1', 'h2']) room.markReady(id);
    pass(14_000);
    expect(room.phase).toBe('reveal');
    room.markReady('h3');
    pass(1_000);
    expect(room.phase).toBe('pairing');
  });
  it('lets the audience play along in the final, and doesn’t cut them off', () => {
    const { room, pass } = setup(8);
    room.start(3);
    while (room.phase !== 'finalQuestion') pass(30_000);
    const q = room.question!;
    const finalists = room.final.flatMap((f) => [f.a, f.b]);
    const watcher = room.contestants().find((p) => !finalists.includes(p.id))!;
    room.answer(watcher.id, q.id, 1);
    expect(watcher.answers.get(q.id)).toBe(1);
    for (const id of finalists) room.answer(id, q.id, 1);
    pass(5_000);
    expect(room.phase).toBe('finalQuestion');
    for (const p of room.contestants()) room.answer(p.id, q.id, 1);
    pass(1_000);
    expect(room.phase).toBe('finalReveal');
  });
  it('rejects bad answers, second answers and late answers', () => {
    const { room, pass } = setup(2);
    room.start(3);
    pass(4_000);
    const q = room.question!;
    room.answer('h0', q.id, 9999);
    room.answer('h0', q.id, Number.NaN);
    room.answer('h0', 'other', 1);
    expect(room.players.get('h0')!.answers.size).toBe(0);
    room.answer('h0', q.id, 1);
    room.answer('h0', q.id, 2);
    expect(room.players.get('h0')!.answers.get(q.id)).toBe(1);
  });
});

describe('secrets', () => {
  it('never sends your partner’s identity before the reveal', () => {
    const { room, pass, now } = setup(6);
    room.start(3);
    for (let i = 0; i < 40 && room.phase !== 'reveal'; i++) {
      for (const p of room.contestants()) {
        const { me } = snapshotFor(room, publicView(room, now()), p, null);
        expect(me!.partner).toBeNull();
        if (room.phase !== 'guess') expect(JSON.stringify(me)).not.toContain(`"${room.partners.get(p.id)}"`);
      }
      pass(26_000);
    }
    const me = snapshotFor(room, publicView(room, now()), room.players.get('h0'), null).me!;
    expect(me.partner!.id).toBe(room.partners.get('h0'));
  });
});
