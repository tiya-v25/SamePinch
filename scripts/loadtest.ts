// Plays a full game with many fake phones: npm run loadtest -- 200 http://localhost:3000
import { io, type Socket } from 'socket.io-client';
import type { Snapshot } from '../shared/types.ts';

const count = Number(process.argv[2] ?? 200);
const url = process.argv[3] ?? 'http://localhost:3000';
const watch = process.argv[4] === 'watch'; // prints a big screen link and waits 15 seconds
const names = ['Aarav', 'Diya', 'Kabir', 'Meera', 'Rohan', 'Sana', 'Vikram', 'Isha', 'Arjun', 'Neha', 'Dev', 'Tara', 'Farhan', 'Pooja', 'Imran', 'Anaya', 'Joel', 'Ritu', 'Sameer', 'Lakshmi', 'Nikhil', 'Zoya', 'Harsh', 'Priya'];
const teams = ['Design', 'Sales', 'Support', 'Finance', 'Engineering'];
const pick = (n: number) => Math.floor(Math.random() * n);
const delays: number[] = [];
let bytes = 0;

function phone(i: number): Promise<{ socket: Socket; last: () => Snapshot | null }> {
  return new Promise((resolve, reject) => {
    const socket = io(url, { transports: ['websocket'], forceNew: true });
    let last: Snapshot | null = null;
    let done = '';
    socket.on('connect', () => resolve({ socket, last: () => last }));
    socket.on('connect_error', reject);
    socket.on('state', (s: Snapshot) => {
      last = s;
      if (i === 0) bytes += JSON.stringify(s).length;
      const key = `${s.pub.phase}-${s.pub.round}-${s.pub.step}`;
      if (key === done) return;
      done = key;
      const send = (event: string, body: object) => setTimeout(async () => {
        const t = performance.now();
        await socket.emitWithAck(event, body);
        delays.push(performance.now() - t);
      }, (watch ? 3000 : 200) + pick(watch ? 6000 : 1500));
      const { question } = s.pub;
      if (question && s.me && (s.pub.phase === 'question' ? s.me.inRound : s.pub.phase === 'finalQuestion')) {
        send('answer', { questionId: question.id, value: question.kind === 'scale' ? pick(101) : pick(question.options.length) });
      }
      if (s.pub.phase === 'guess' && s.me?.guessOptions.length) send('guess', { id: s.me.guessOptions[pick(s.me.guessOptions.length)].id });
      if (s.pub.phase === 'reveal' || s.pub.phase === 'finalReveal') send('ready', {});
      if (s.pub.phase === 'finalIntro' && s.me?.finalPair !== null) send('ready', {});
      if (s.pub.phase === 'finalIntro' && s.me?.finalPair === null) send('back', { pair: pick(s.pub.final.length) });
    });
  });
}

const phones = await Promise.all(Array.from({ length: count }, (_, i) => phone(i)));
const created = await phones[0].socket.emitWithAck('create', { name: 'Riya', team: 'HR', face: 12 });
const joined = await Promise.all(phones.slice(1).map((p, i) => p.socket.emitWithAck('join', { code: created.code, name: names[i % 24], team: teams[i % teams.length], face: pick(392) })));
console.log(`${joined.filter((j) => j.ok).length + 1} players in room ${created.code}`);

if (watch) { console.log(`Big screen: ${url}/screen/${created.code}`); await new Promise((r) => setTimeout(r, 15_000)); }

const started = performance.now();
const reply = await phones[0].socket.emitWithAck('start', { rounds: 3 });
if (!reply.ok) throw new Error(reply.error);
while (phones[0].last()?.pub.phase !== 'results') await new Promise((r) => setTimeout(r, 200));
await new Promise((r) => setTimeout(r, 1000));

delays.sort((a, b) => a - b);
const at = (p: number) => delays[Math.floor(delays.length * p)].toFixed(1);
console.log(`Game finished in ${Math.round((performance.now() - started) / 1000)}s`);
console.log(`Taps answered: ${delays.length}, median ${at(0.5)}ms, 99% under ${at(0.99)}ms`);
console.log(`Data per phone: ${Math.round(bytes / 1024)} KB for the whole game`);
console.log(`Phones that reached the results: ${phones.filter((p) => p.last()?.pub.phase === 'results' && p.last()?.me?.wrapped).length}/${count}`);
process.exit(0);
