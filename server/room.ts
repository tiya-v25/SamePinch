import { department } from '../shared/departments.ts';
import { FACES, PLANT_FACE, type Answer, type Phase, type Question } from '../shared/types.ts';
import { drawQuestions } from './questions.ts';
import { shuffle } from './random.ts';
import { makePairs } from './pairing.ts';
import { GUESS_POINTS, popularAnswer, scorePair } from './scoring.ts';

export interface Player {
  id: string;
  token: string; // secret, lets a dropped phone get its seat back
  name: string;
  team: string;
  face: number;
  bot: boolean;
  playing: boolean; // false = someone hosting from a big screen
  connected: boolean;
  lastSeen: number;
  score: number;
  guessesRight: number;
  pinches: number;
  roundsPlayed: number;
  answers: Map<string, Answer>;
  met: Map<string, number>;
}

export interface FinalPair { a: string; b: string; total: number; last: number | null }
export interface RoundResult { points: number; match: number; guessedRight: boolean }

// These are upper limits. A phase ends early once everyone has answered or tapped "I'm ready".
export const DURATION: Record<Exclude<Phase, 'lobby' | 'results'>, number> = {
  pairing: 4_000,
  question: 25_000,
  guess: 25_000,
  reveal: 20_000,
  finalIntro: 20_000,
  finalQuestion: 25_000,
  finalReveal: 15_000,
};
export const MAX_PLAYERS = 250;
const AWAY_GRACE = 20_000; // a locked phone still gets a partner for this long
const PLANT_ID = 'plant';

const BOTS: [string, string][] = [
  ['Chai Bot', 'Pantry'], ['Excel Bot', 'Finance'], ['Wifi Bot', 'IT'], ['Calendar Bot', 'Operations'],
  ['Stapler Bot', 'Admin'], ['Biryani Bot', 'Pantry'], ['Snooze Bot', 'Design'], ['Printer Bot', 'IT'],
  ['Invoice Bot', 'Finance'], ['Lift Bot', 'Admin'], ['Sticky Bot', 'Design'], ['Lanyard Bot', 'People'],
];

/**
 * One game. This class holds all the rules and knows nothing about sockets.
 * Time only moves when tick() is called, so tests can play a whole game in milliseconds.
 */
export class Room {
  phase: Phase = 'lobby';
  hostId = '';
  round = 0;
  rounds = 5;
  step = 0;
  deadline = 0;
  duration = 0;
  main: Question[] = [];
  finalQuestions: Question[] = [];
  ownQuestions: Question[] = []; // written by the host, played first
  players = new Map<string, Player>();
  partners = new Map<string, string>();
  guessOptions = new Map<string, string[]>();
  guesses = new Map<string, string>();
  results = new Map<string, RoundResult>();
  final: FinalPair[] = [];
  backs = new Map<string, number>();
  ready = new Set<string>(); // done reading the current screen
  champions: string[] = [];
  pinches = 0;
  crossTeamPinches = 0;
  lastActive: number;
  /** 'all' = everyone needs a new snapshot, 'progress' = only the answered count moved. */
  dirty: 'all' | 'progress' | null = null;
  private asked = new Set<string>();
  private ownCount = 0;

  constructor(
    readonly code: string,
    private now: () => number = Date.now,
    private rng: () => number = Math.random,
    private speed = 1,
  ) {
    this.lastActive = now();
  }

  // ---------- people ----------

  addPlayer(input: { id: string; token: string; name: string; team: string; face?: number; playing?: boolean; bot?: boolean }): Player {
    if (this.players.size >= MAX_PLAYERS) throw new Error('This room is full.');
    const player: Player = {
      ...input,
      name: this.uniqueName(input.name),
      team: input.bot ? input.team : department(input.team),
      face: input.face ?? Math.floor(this.rng() * FACES),
      playing: input.playing ?? true,
      bot: input.bot ?? false,
      connected: true,
      lastSeen: this.now(),
      score: 0, guessesRight: 0, pinches: 0, roundsPlayed: 0,
      answers: new Map(), met: new Map(),
    };
    this.players.set(player.id, player);
    if (!this.hostId && !player.bot) this.hostId = player.id;
    this.touch();
    return player;
  }

  private uniqueName(name: string) {
    const taken = new Set([...this.players.values()].map((p) => p.name.toLowerCase()));
    let candidate = name;
    for (let n = 2; taken.has(candidate.toLowerCase()); n++) candidate = `${name} ${n}`;
    return candidate;
  }

  addBots(count: number) {
    const used = new Set([...this.players.values()].filter((p) => p.bot).map((p) => p.name));
    for (const [name, team] of shuffle(BOTS.filter(([n]) => !used.has(n)), this.rng).slice(0, count)) {
      const id = `bot-${name.toLowerCase().replace(' ', '-')}`;
      this.addPlayer({ id, token: '', name, team, bot: true });
    }
  }

  removeBots() {
    for (const p of [...this.players.values()]) if (p.bot) this.players.delete(p.id);
    this.touch();
  }

  setConnected(id: string, connected: boolean) {
    const p = this.players.get(id);
    if (!p) return;
    p.connected = connected;
    p.lastSeen = this.now();
    this.touch();
  }

  remove(id: string) {
    this.players.delete(id);
    if (this.hostId === id) this.passHost();
    this.touch();
  }

  private passHost() {
    const next = [...this.players.values()].find((p) => !p.bot && p.connected);
    if (next) this.hostId = next.id;
  }

  /** Everyone in the contest, including people who dropped. The plant only fills gaps, so it never ranks. */
  contestants() {
    return [...this.players.values()].filter((p) => p.playing && p.id !== PLANT_ID);
  }

  humansOnline() {
    return [...this.players.values()].filter((p) => !p.bot && p.connected).length;
  }

  ranking() {
    return this.contestants().sort((a, b) => b.score - a.score || b.guessesRight - a.guessesRight || b.pinches - a.pinches);
  }

  // ---------- flow ----------

  start(rounds: number) {
    if (this.phase !== 'lobby' && this.phase !== 'results') throw new Error('The game is already running.');
    if (this.contestants().length < 2) throw new Error('You need at least 2 players. Add some bots to try it out.');
    this.rounds = rounds;
    const drawn = drawQuestions(rounds, this.rng, this.asked, this.ownQuestions.splice(0, rounds));
    this.main = drawn.main;
    this.finalQuestions = drawn.final;
    for (const p of this.players.values()) {
      Object.assign(p, { score: 0, guessesRight: 0, pinches: 0, roundsPlayed: 0 });
      p.answers.clear();
    }
    this.final = [];
    this.backs.clear();
    this.champions = [];
    this.pinches = this.crossTeamPinches = 0;
    this.round = -1;
    this.nextRound();
  }

  addOwnQuestion(prompt: string, options: string[]) {
    if (this.ownQuestions.length >= 5) throw new Error('Five of your own is plenty for one game.');
    if (new Set(options.map((o) => o.toLowerCase())).size < options.length) throw new Error('Two of those answers are the same.');
    this.ownQuestions.push({ id: `own-${++this.ownCount}`, kind: 'choice', topic: 'own', prompt, options, short: prompt.replace(/[?:.!\s]+$/, '') });
    this.touch();
  }

  /** Same room, another game. People who left a while ago don't come along. */
  backToLobby() {
    if (this.phase !== 'results') return;
    for (const p of [...this.players.values()]) {
      if (p.id === PLANT_ID || (!p.bot && !p.connected && this.now() - p.lastSeen > 3 * AWAY_GRACE)) this.players.delete(p.id);
    }
    this.enter('lobby');
  }

  private enter(phase: Phase) {
    this.phase = phase;
    this.ready.clear();
    this.duration = phase === 'lobby' || phase === 'results' ? 0 : DURATION[phase] * this.speed;
    this.deadline = this.now() + this.duration;
    this.touch();
  }

  /** Called a few times a second. Moves the game on when time is up. */
  tick() {
    const host = this.players.get(this.hostId);
    if (!host || (!host.connected && this.now() - host.lastSeen > AWAY_GRACE)) {
      const before = this.hostId;
      this.passHost();
      if (before !== this.hostId) this.touch();
    }
    if (this.phase !== 'lobby' && this.phase !== 'results' && this.now() >= this.deadline) this.advance();
  }

  advance() {
    switch (this.phase) {
      case 'pairing':
        this.step = 0;
        return this.enter('question');
      case 'question':
        this.fillBotAnswers(this.question!, [...this.partners.keys()]);
        if (this.step === 0) {
          this.step = 1;
          return this.enter('question');
        }
        // With only two people there's nobody to guess between.
        return this.guessOptions.size ? this.enter('guess') : this.finishRound();
      case 'guess':
        return this.finishRound();
      case 'reveal':
        return this.round + 1 < this.rounds ? this.nextRound() : this.startFinal();
      case 'finalIntro':
        this.step = 0;
        return this.enter('finalQuestion');
      case 'finalQuestion':
        return this.scoreFinalQuestion();
      case 'finalReveal':
        if (this.step + 1 < this.finalQuestions.length) {
          this.step++;
          return this.enter('finalQuestion');
        }
        return this.finish();
    }
  }

  get question(): Question | null {
    if (this.phase === 'question') return this.main[this.round * 2 + this.step];
    if (this.phase === 'finalQuestion' || this.phase === 'finalReveal') return this.finalQuestions[this.step];
    return null;
  }

  roundQuestions() {
    return this.main.slice(this.round * 2, this.round * 2 + 2);
  }

  private isAround(p: Player) {
    return p.bot || p.connected || this.now() - p.lastSeen < AWAY_GRACE;
  }

  private nextRound() {
    this.round++;
    this.step = 0;
    this.partners.clear();
    this.guessOptions.clear();
    this.guesses.clear();
    this.results.clear();

    this.players.delete(PLANT_ID);
    let people = this.contestants().filter((p) => this.isAround(p));
    if (people.length % 2) {
      this.players.set(PLANT_ID, {
        id: PLANT_ID, token: '', name: 'Office Plant', team: 'Reception', face: PLANT_FACE, bot: true, playing: true, connected: true,
        lastSeen: 0, score: 0, guessesRight: 0, pinches: 0, roundsPlayed: 0, answers: new Map(), met: new Map(),
      });
      people = [...people, this.players.get(PLANT_ID)!];
    }
    for (const [a, b] of makePairs(people, this.rng)) {
      this.partners.set(a.id, b.id);
      this.partners.set(b.id, a.id);
      a.met.set(b.id, (a.met.get(b.id) ?? 0) + 1);
      b.met.set(a.id, (b.met.get(a.id) ?? 0) + 1);
    }
    if (people.length > 2) {
      for (const p of people) {
        const partner = this.partners.get(p.id)!;
        const others = people.map((o) => o.id).filter((id) => id !== p.id && id !== partner);
        this.guessOptions.set(p.id, shuffle([partner, ...shuffle(others, this.rng).slice(0, 3)], this.rng));
      }
    }
    this.enter('pairing');
  }

  private fillBotAnswers(q: Question, ids: string[]) {
    const inPlay = ids.map((id) => this.players.get(id)).filter((p): p is Player => !!p);
    for (const p of inPlay) {
      if (!p.bot || p.id === PLANT_ID || p.answers.has(q.id)) continue;
      // Bots lean the way the room does about half the time, so they feel like people and not dice.
      const others = inPlay.map((o) => o.answers.get(q.id)).filter((a) => a !== undefined);
      const lean = this.rng() < 0.5 && others.length > 0;
      const base = lean ? popularAnswer(q, others, this.rng) : q.kind === 'scale' ? this.rng() * 100 : Math.floor(this.rng() * q.options.length);
      const value = q.kind === 'scale' ? Math.min(100, Math.max(0, Math.round(base + (this.rng() - 0.5) * 24))) : base;
      p.answers.set(q.id, value);
    }
    const plant = inPlay.find((p) => p.id === PLANT_ID);
    if (plant) {
      const all = inPlay.filter((p) => p !== plant).map((p) => p.answers.get(q.id)).filter((a) => a !== undefined);
      plant.answers.set(q.id, popularAnswer(q, all, this.rng));
    }
  }

  private finishRound() {
    const done = new Set<string>();
    for (const [idA, idB] of this.partners) {
      if (done.has(idA)) continue;
      done.add(idB);
      const a = this.players.get(idA);
      const b = this.players.get(idB);
      let sumA = 0;
      let sumB = 0;
      for (const q of this.roundQuestions()) {
        const [x, y] = scorePair(q, a?.answers.get(q.id), b?.answers.get(q.id));
        sumA += x;
        sumB += y;
        if (x === 100 && y === 100 && a && b) {
          a.pinches++;
          b.pinches++;
          this.pinches++;
          if (a.team.toLowerCase() !== b.team.toLowerCase()) this.crossTeamPinches++;
        }
      }
      this.settle(a, idB, sumA);
      this.settle(b, idA, sumB);
    }
    this.enter('reveal');
  }

  private settle(p: Player | undefined, partnerId: string, sum: number) {
    if (!p) return;
    const bots = p.bot && p.id !== PLANT_ID && this.guessOptions.size > 0 && this.rng() < 0.3;
    const guessedRight = bots || this.guesses.get(p.id) === partnerId;
    const points = sum + (guessedRight ? GUESS_POINTS : 0);
    p.score += points;
    p.roundsPlayed++;
    if (guessedRight) p.guessesRight++;
    this.results.set(p.id, { points, match: Math.round(sum / 2), guessedRight });
  }

  // ---------- final ----------

  /** Big rooms send 8 through, small teams 4. Under 6 people the top score simply wins. */
  static finalSize(players: number) {
    return players >= 12 ? 8 : players >= 6 ? 4 : 0;
  }

  private startFinal() {
    const here = this.ranking().filter((p) => this.isAround(p));
    const size = Room.finalSize(here.length);
    if (!size) return this.finish();
    const seeds = here.slice(0, size);
    // Strongest with weakest, so the pairs are even.
    this.final = seeds.slice(0, size / 2).map((p, i) => ({ a: p.id, b: seeds[size - 1 - i].id, total: 0, last: null }));
    this.enter('finalIntro');
  }

  finalPairOf(id: string) {
    const i = this.final.findIndex((f) => f.a === id || f.b === id);
    return i < 0 ? null : i;
  }

  private scoreFinalQuestion() {
    const q = this.question!;
    this.fillBotAnswers(q, this.final.flatMap((f) => [f.a, f.b]));
    for (const f of this.final) {
      const [x, y] = scorePair(q, this.players.get(f.a)?.answers.get(q.id), this.players.get(f.b)?.answers.get(q.id));
      f.last = Math.max(x, y);
      f.total += f.last;
    }
    this.enter('finalReveal');
  }

  private finish() {
    if (this.final.length) {
      const seedScore = (f: FinalPair) => (this.players.get(f.a)?.score ?? 0) + (this.players.get(f.b)?.score ?? 0);
      const best = [...this.final].sort((m, n) => n.total - m.total || seedScore(n) - seedScore(m))[0];
      this.champions = [best.a, best.b];
    } else {
      const top = this.ranking();
      this.champions = top.filter((p) => p.score === top[0]?.score).map((p) => p.id).slice(0, 2);
    }
    this.enter('results');
  }

  // ---------- what players do ----------

  answer(id: string, questionId: string, value: Answer) {
    const q = this.question;
    const p = this.players.get(id);
    if (!p || !q || q.id !== questionId) return; // a late tap for the last question, safe to ignore
    // In the final everyone may play along. Only the finalists score, but it all counts towards your twin.
    if (this.phase === 'question' ? !this.partners.has(id) : this.phase !== 'finalQuestion' || !p.playing) return;
    if (value !== 'skip') {
      const max = q.kind === 'choice' ? q.options.length - 1 : 100;
      if (!Number.isInteger(value) || value < 0 || value > max) return;
    }
    if (p.answers.has(q.id)) return;
    p.answers.set(q.id, value);
    this.progress();
  }

  guess(id: string, partnerId: string) {
    if (this.phase !== 'guess' || this.guesses.has(id) || !this.guessOptions.get(id)?.includes(partnerId)) return;
    this.guesses.set(id, partnerId);
    this.progress();
  }

  back(id: string, pair: number) {
    if (this.phase !== 'finalIntro' || this.finalPairOf(id) !== null || !this.final[pair]) return;
    if (!this.players.get(id)?.playing) return;
    this.backs.set(id, pair);
    this.touch();
    this.markReady(id);
  }

  markReady(id: string) {
    if (!this.readers().includes(id)) return;
    this.ready.add(id);
    this.progress();
  }

  /** People looking at a screen that only needs reading. */
  private readers() {
    if (this.phase === 'reveal') return [...this.partners.keys()];
    if (this.phase === 'finalIntro' || this.phase === 'finalReveal') return this.contestants().map((p) => p.id);
    return [];
  }

  /** Who we're waiting for right now, and how many of them are done. */
  waiting() {
    const online = (ids: Iterable<string>) => [...ids].filter((id) => { const p = this.players.get(id); return p && !p.bot && p.connected; });
    if (this.phase === 'question' || this.phase === 'finalQuestion') {
      const ids = online(this.phase === 'question' ? this.partners.keys() : this.contestants().map((p) => p.id));
      return { expected: ids.length, answered: ids.filter((id) => this.players.get(id)!.answers.has(this.question!.id)).length };
    }
    if (this.phase === 'guess') {
      const ids = online(this.guessOptions.keys());
      return { expected: ids.length, answered: ids.filter((id) => this.guesses.has(id)).length };
    }
    const ids = online(this.readers());
    return { expected: ids.length, answered: ids.filter((id) => this.ready.has(id)).length };
  }

  private progress() {
    this.lastActive = this.now();
    this.dirty ??= 'progress';
    const { expected, answered } = this.waiting();
    // Everyone's in, so don't make them watch the clock. Leave a beat for the last tap to register.
    if (expected > 0 && answered >= expected) this.deadline = Math.min(this.deadline, this.now() + 700 * this.speed);
  }

  touch() {
    this.lastActive = this.now();
    this.dirty = 'all';
  }
}
