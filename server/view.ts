import type { Comparison, FinalPairView, MeView, PersonView, PublicView, RoomSplit, Snapshot, TeamRow, Wrapped } from '../shared/types.ts';
import { Room, type Player } from './room.ts';
import { agreements, scorePair, similarity } from './scoring.ts';

// Turns a room into what each person may see. Secrets (who your partner is) are left out
// here on the server, so opening devtools in the browser doesn't help anyone cheat.

const MIN_FOR_SPLIT = 4; // below this a "room split" would give away single answers

const person = (p: Player): PersonView => ({ id: p.id, name: p.name, team: p.team, face: p.face, bot: p.bot, connected: p.connected });
const gone: PersonView = { id: '', name: 'Someone who left', team: '', face: 0, bot: false, connected: false };

export interface PublicParts { pub: PublicView; ranks: Map<string, number> }

export function publicView(room: Room, now: number): PublicParts {
  const people = room.contestants();
  const ranking = room.ranking();
  const ranks = new Map<string, number>();
  ranking.forEach((p, i) => {
    const prev = ranking[i - 1];
    ranks.set(p.id, prev && prev.score === p.score ? ranks.get(prev.id)! : i + 1);
  });
  const find = (id: string) => { const p = room.players.get(id); return p ? person(p) : gone; };
  const finalAnswer = (id: string) => room.players.get(id)?.answers.get(room.question!.id) ?? null;
  const final: FinalPairView[] = room.final.map((f, i) => ({
    answers: room.phase === 'finalReveal' ? [finalAnswer(f.a), finalAnswer(f.b)] : null,
    a: find(f.a), b: find(f.b), total: f.total, last: f.last,
    backers: [...room.backs.values()].filter((v) => v === i).length,
  }));
  const showScores = room.phase === 'reveal' || room.phase === 'results' || room.phase === 'finalIntro';
  const inFinal = room.phase.startsWith('final');

  return {
    ranks,
    pub: {
      code: room.code,
      phase: room.phase,
      hostName: room.players.get(room.hostId)?.playing ? room.players.get(room.hostId)!.name : 'the host',
      round: room.round + 1,
      rounds: room.rounds,
      step: room.step + 1,
      steps: inFinal ? room.finalQuestions.length : 2,
      msLeft: Math.max(0, room.deadline - now),
      msTotal: room.duration,
      count: people.length,
      people: room.phase === 'lobby' ? people.map(person) : [],
      ownQuestions: room.phase === 'lobby' ? room.ownQuestions.map((q) => q.prompt) : [],
      question: room.question,
      ...room.waiting(),
      splits: roomSplits(room),
      top: showScores ? ranking.slice(0, 10).map((p) => ({ id: p.id, name: p.name, team: p.team, face: p.face, score: p.score, rank: ranks.get(p.id)! })) : [],
      teams: showScores ? teamTable(people) : [],
      pinches: room.pinches,
      crossTeamPinches: room.crossTeamPinches,
      finalSize: room.final.length ? room.final.length * 2 : Room.finalSize(people.length),
      final,
      champions: room.phase === 'results' ? room.champions.map(find) : [],
    },
  };
}

/** Teams rank by average, so a team of 3 can beat a team of 30. Teams of one are left out. */
function teamTable(people: Player[]): TeamRow[] {
  const groups = new Map<string, Player[]>();
  for (const p of people) {
    if (p.bot || !p.team || !p.roundsPlayed) continue;
    const key = p.team.toLowerCase();
    groups.set(key, [...(groups.get(key) ?? []), p]);
  }
  const rows = [...groups.values()]
    .filter((g) => g.length >= 2)
    .map((g) => ({ team: g[0].team, members: g.length, average: Math.round(g.reduce((s, p) => s + p.score, 0) / g.length) }))
    .sort((a, b) => b.average - a.average);
  return rows.length >= 2 ? rows : [];
}

/** How the whole room answered the round's questions. Shown on the big screen after a reveal. */
function roomSplits(room: Room): RoomSplit[] {
  if (room.phase !== 'reveal') return [];
  return room.roundQuestions().flatMap((q) => {
    const values = [...room.partners.keys()].map((id) => room.players.get(id)?.answers.get(q.id)).filter((v): v is number => typeof v === 'number');
    if (values.length < MIN_FOR_SPLIT) return [];
    const split = q.kind === 'scale'
      ? [Math.round(values.reduce((a, b) => a + b, 0) / values.length)]
      : q.options.map((_, i) => Math.round((100 * values.filter((v) => v === i).length) / values.length));
    return [{ question: q, split }];
  });
}

export function meView(room: Room, p: Player, ranks: Map<string, number>, wrapped: Map<string, Wrapped> | null): MeView {
  const partnerId = room.partners.get(p.id);
  const partner = partnerId ? room.players.get(partnerId) : undefined;
  const inRound = room.partners.has(p.id);
  const result = room.results.get(p.id);
  const afterAnswers = room.phase === 'guess' || room.phase === 'reveal';

  const comparisons: Comparison[] = afterAnswers && inRound
    ? room.roundQuestions().map((q) => {
        const mine = p.answers.get(q.id);
        const theirs = partner?.answers.get(q.id);
        return { question: q, mine: mine ?? null, theirs: theirs ?? null, points: scorePair(q, mine, theirs)[0] };
      })
    : [];
  const pairIndex = room.finalPairOf(p.id);

  return {
    id: p.id,
    name: p.name,
    team: p.team,
    face: p.face,
    isHost: room.hostId === p.id,
    playing: p.playing,
    inRound,
    score: p.score,
    rank: ranks.get(p.id) ?? 0,
    answer: room.question ? p.answers.get(room.question.id) ?? null : null,
    comparisons,
    guessOptions: room.phase === 'guess' ? (room.guessOptions.get(p.id) ?? []).map((id) => room.players.get(id)).filter((o): o is Player => !!o).map(person) : [],
    guess: room.guesses.get(p.id) ?? null,
    partner: room.phase === 'reveal' && inRound ? (partner ? person(partner) : gone) : null,
    roundPoints: result?.points ?? 0,
    match: result?.match ?? 0,
    guessedRight: result?.guessedRight ?? false,
    finalPair: pairIndex,
    backed: room.backs.get(p.id) ?? null,
    ready: room.ready.has(p.id),
    wrapped: wrapped?.get(p.id) ?? null,
  };
}

export function snapshotFor(room: Room, parts: PublicParts, p: Player | undefined, wrapped: Map<string, Wrapped> | null): Snapshot {
  return { pub: parts.pub, me: p ? meView(room, p, parts.ranks, wrapped) : null };
}

// ---------- the "wrapped" card ----------

const VIBES = {
  reader: { title: 'Mind reader', line: 'You know who’s who just from how they answer.' },
  glue: { title: 'Office glue', line: 'Your answers match this room better than most.' },
  rare: { title: 'One of one', line: 'Not many people here answer like you. Keep it up.' },
  pincher: { title: 'Serial pincher', line: 'You kept landing on the same answer as strangers.' },
  bold: { title: 'No middle ground', line: 'Your slider only knows two places: zero and hundred.' },
  calm: { title: 'The diplomat', line: 'Your slider lives in the middle. HR loves you.' },
} as const;

/** Works out everyone's twin and vibe once, when the game ends. */
export function buildWrapped(room: Room, ranks: Map<string, number>): Map<string, Wrapped> {
  const people = room.contestants().filter((p) => p.roundsPlayed > 0);
  const humans = people.filter((p) => !p.bot);
  const questions = room.final.length ? [...room.main, ...room.finalQuestions] : room.main;
  const allAnswers = people.map((p) => p.answers);
  const traits = new Map<string, Record<keyof typeof VIBES, number>>();
  const twins = new Map<string, { id: string; match: number }>();

  for (const p of people) {
    let sum = 0;
    let best: { id: string; match: number } | null = null;
    const pool = humans.length > 1 && !p.bot ? humans : people;
    for (const o of people) {
      if (o === p) continue;
      const { match, shared } = similarity(questions, p.answers, o.answers);
      sum += match;
      if (pool.includes(o) && shared >= Math.min(3, questions.length) && (!best || match > best.match)) best = { id: o.id, match };
    }
    if (best) twins.set(p.id, best);
    const average = sum / Math.max(1, people.length - 1);
    const sliders = questions.filter((q) => q.kind === 'scale').map((q) => p.answers.get(q.id)).filter((v): v is number => typeof v === 'number');
    const edge = sliders.length ? sliders.reduce((s, v) => s + Math.abs(v - 50), 0) / sliders.length : 25;
    traits.set(p.id, { reader: p.guessesRight, glue: average, rare: -average, pincher: p.pinches, bold: edge, calm: -edge });
  }

  const vibeOf = (p: Player) => {
    const mine = traits.get(p.id)!;
    let best: keyof typeof VIBES = 'glue';
    let bestShare = -1;
    for (const key of Object.keys(VIBES) as (keyof typeof VIBES)[]) {
      if (key === 'reader' && p.guessesRight < 2) continue;
      if (key === 'pincher' && p.pinches < 2) continue;
      if (key === 'bold' && mine.bold < 33) continue;
      if (key === 'calm' && mine.calm < -20) continue;
      const share = people.filter((o) => traits.get(o.id)![key] < mine[key]).length / people.length;
      if (share > bestShare) { bestShare = share; best = key; }
    }
    return VIBES[best];
  };

  const winner = room.final.findIndex((f) => f.a === room.champions[0]);
  return new Map(humans.map((p) => {
    const twin = twins.get(p.id);
    const other = twin && room.players.get(twin.id);
    return [p.id, {
      rank: ranks.get(p.id) ?? 0,
      outOf: people.length,
      score: p.score,
      guessesRight: p.guessesRight,
      rounds: p.roundsPlayed,
      pinches: p.pinches,
      vibe: vibeOf(p),
      twin: twin && other ? { name: other.name, team: other.team, face: other.face, match: twin.match, agreements: agreements(questions, p.answers, other.answers, allAnswers) } : null,
      champion: room.champions.includes(p.id),
      backedWinner: winner >= 0 && room.backs.get(p.id) === winner,
    }];
  }));
}
