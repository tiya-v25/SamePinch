import { createHash } from 'node:crypto';
import { readFileSync } from 'node:fs';
import path from 'node:path';

// Hashes, so the repo stays clean. A star means "not even inside a longer word". The rest also turn
// up in innocent words and real names (Harshit, Poonam), so only the word itself is refused.
const rude = new Map(readFileSync(path.resolve('data', 'blocked.txt')).toString().split(/\r?\n/).map((l) => [l.slice(0, 8), l.endsWith('*')]));
const FINE = new Set(['spices', 'chutes', 'assess']);
const hash = (w: string) => createHash('sha1').update(w).digest('hex').slice(0, 8);
const LEET: Record<string, string> = { 0: 'o', 1: 'i', 3: 'e', 4: 'a', 5: 's', 7: 't', '@': 'a', $: 's' };
const fold = (text: string) => text.toLowerCase().normalize('NFKD').replace(/[\u0300-\u036f]/g, '').replace(/[^\p{L}\p{M}\p{N}]/gu, '');

/** Rude words in English and Hindi. */
export function isRude(text: string) {
  return text.split(/[\s-]+/).map((w) => fold(/\p{L}/u.test(w) ? w.toLowerCase().replace(/[013457@$]/g, (c) => LEET[c]) : w)).some((w) => {
    if (rude.has(hash(w))) return true;
    if (FINE.has(w)) return false;
    if ([/s$/, /es$/].some((end) => end.test(w) && rude.has(hash(w.replace(end, ''))))) return true;
    for (let i = 0; i < w.length; i++) for (let j = i + 4; j <= w.length; j++) if (rude.get(hash(w.slice(i, j)))) return true;
    return false;
  });
}

export function cleanText(value: unknown, max: number, label: string): string {
  const text = typeof value === 'string' ? value.normalize('NFC').replace(/[\p{C}<>]/gu, '').replace(/\s+/g, ' ').trim().slice(0, max) : '';
  if (!text) throw new Error(`Enter your ${label}.`);
  if (isRude(text)) throw new Error(label === 'message' ? 'Keep it office friendly.' : `That ${label} can’t go up on the big screen. Try a shorter one or a nickname.`);
  return text;
}
