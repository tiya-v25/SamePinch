import { shuffle, type Rng } from './random.ts';

export interface Pairable { id: string; team: string; met: Map<string, number> }

/**
 * Lower is better. Meeting the same person twice is the worst outcome,
 * then staying inside your own department.
 */
const cost = (a: Pairable, b: Pairable) =>
  (a.met.get(b.id) ?? 0) * 100 + (a.team.toLowerCase() === b.team.toLowerCase() ? 1 : 0);

/**
 * Pair everyone up. Start from a random order, then keep swapping partners
 * between two pairs whenever that lowers the total cost, until nothing improves.
 * Expects an even number of people (the room adds the Office Plant if it's odd).
 */
export function makePairs<T extends Pairable>(people: T[], rng: Rng): [T, T][] {
  const order = shuffle(people, rng);
  const pairs: [T, T][] = [];
  for (let i = 0; i + 1 < order.length; i += 2) pairs.push([order[i], order[i + 1]]);

  let improved = true;
  for (let pass = 0; improved && pass < 20; pass++) {
    improved = false;
    for (let i = 0; i < pairs.length; i++) {
      for (let j = i + 1; j < pairs.length; j++) {
        const [a, b] = pairs[i];
        const [c, d] = pairs[j];
        const now = cost(a, b) + cost(c, d);
        if (now === 0) continue;
        const swap1 = cost(a, c) + cost(b, d);
        const swap2 = cost(a, d) + cost(b, c);
        if (Math.min(swap1, swap2) >= now) continue;
        [pairs[i], pairs[j]] = swap1 <= swap2 ? [[a, c], [b, d]] : [[a, d], [b, c]];
        improved = true;
      }
    }
  }
  return pairs;
}
