// Everything that crosses the wire between server and browser is typed here.

export const FACES = 8 * 7 * 7; // eyes, mouths and extras
export const PLANT_FACE = 999;
export const CHEERS = ['👏', '😂', '🔥', '😱'];

export type Topic = 'chat' | 'meetings' | 'pantry' | 'desk' | 'people' | 'commute' | 'homeward' | 'wfh' | 'whatif' | 'pick' | 'own';
export type Question =
  | { id: string; kind: 'choice'; topic: Topic; prompt: string; options: string[]; short: string }
  | { id: string; kind: 'scale'; topic: Topic; prompt: string; low: string; high: string; short: string };

/** An option index, a 0-100 slider value, or a deliberate skip. */
export type Answer = number | 'skip';

export type Phase =
  | 'lobby'
  | 'pairing' // "you have a new mystery partner"
  | 'question'
  | 'guess' // you see your partner's answers and guess who they are
  | 'reveal'
  | 'finalIntro' // pairs announced, everyone else backs a pair
  | 'finalQuestion'
  | 'finalReveal'
  | 'results';

export interface PersonView { id: string; name: string; team: string; face: number; bot: boolean; connected: boolean }
export interface RankRow { id: string; name: string; team: string; face: number; score: number; rank: number }
export interface TeamRow { team: string; average: number; members: number }
export interface RoomSplit { question: Question; split: number[] }
export interface FinalPairView { a: PersonView; b: PersonView; total: number; last: number | null; backers: number; answers: [Answer | null, Answer | null] | null }

/** What anyone in the room, including the big screen, is allowed to see. */
export interface PublicView {
  code: string;
  phase: Phase;
  hostName: string;
  round: number; // 1-based
  rounds: number;
  step: number; // question number inside the round or final, 1-based
  steps: number;
  msLeft: number;
  msTotal: number;
  count: number;
  people: PersonView[]; // lobby only
  ownQuestions: string[]; // the host's, lobby only
  question: Question | null;
  answered: number;
  expected: number;
  /** How the room as a whole answered: % per option, or the average for a slider. Never per person. */
  splits: RoomSplit[];
  top: RankRow[];
  teams: TeamRow[];
  pinches: number;
  crossTeamPinches: number;
  finalSize: number;
  final: FinalPairView[];
  champions: PersonView[];
}

export interface Comparison { question: Question; mine: Answer | null; theirs: Answer | null; points: number }

export interface Wrapped {
  rank: number;
  outOf: number;
  score: number;
  guessesRight: number;
  rounds: number;
  pinches: number;
  vibe: { title: string; line: string };
  twin: { name: string; team: string; face: number; match: number; agreements: string[] } | null;
  champion: boolean;
  backedWinner: boolean;
}

/** What only this one player is allowed to see. */
export interface MeView {
  id: string;
  name: string;
  team: string;
  face: number;
  isHost: boolean;
  playing: boolean;
  /** False when you joined mid-round and start from the next one. */
  inRound: boolean;
  score: number;
  rank: number;
  answer: Answer | null;
  comparisons: Comparison[]; // filled from the guess phase on, still without a name
  guessOptions: PersonView[];
  guess: string | null;
  partner: PersonView | null; // null until the reveal
  roundPoints: number;
  match: number; // 0-100
  guessedRight: boolean;
  finalPair: number | null;
  backed: number | null;
  ready: boolean;
  wrapped: Wrapped | null;
}

export interface Snapshot { pub: PublicView; me: MeView | null }
export type Ack<T = object> = ({ ok: true } & T) | { ok: false; error: string };
