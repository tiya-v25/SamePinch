import { randomBytes, randomInt, randomUUID } from 'node:crypto';
import { existsSync, readFileSync } from 'node:fs';
import { createServer } from 'node:http';
import path from 'node:path';
import express from 'express';
import { Server, type Socket } from 'socket.io';
import { CHEERS, FACES, type Ack, type Answer, type Wrapped } from '../shared/types.ts';
import { cleanText } from './clean.ts';
import { Room, type Player } from './room.ts';
import { buildWrapped, publicView, snapshotFor } from './view.ts';

const PORT = Number(process.env.PORT ?? 3000);
const SPEED = Number(process.env.GAME_SPEED ?? 1); // 0.1 = ten times faster, handy for testing
const MAX_ROOMS = 500;
const EMPTY_ROOM_TTL = 10 * 60_000;
const IDLE_ROOM_TTL = 2 * 60 * 60_000;

const app = express();
const http = createServer(app);
const io = new Server(http, {
  maxHttpBufferSize: 10_000,
  pingInterval: 10_000,
  pingTimeout: 8_000,
});

const rooms = new Map<string, Room>();
const wrappedCache = new Map<string, Map<string, Wrapped>>();

app.get('/healthz', (_req, res) => { res.json({ ok: true, rooms: rooms.size }); });
const client = path.resolve('dist/client');
if (existsSync(client)) { // in development Vite serves the pages instead
  app.use('/assets', express.static(path.join(client, 'assets'), { immutable: true, maxAge: '1y' }));
  app.use(express.static(client, { index: false }));
  // Every other address, like /r/ABCD, gets the page. Chat apps want full links for the preview picture, so fill those in.
  const page = readFileSync(path.join(client, 'index.html'), 'utf8');
  app.set('trust proxy', true);
  app.use((req, res) => {
    const code = req.path.match(/^\/r\/([a-z]{4})$/i)?.[1]?.toUpperCase();
    const host = (req.get('host') ?? '').replace(/[^\w.:-]/g, '');
    res.type('html').send(page.replaceAll('%SITE%', `${req.protocol}://${host}`).replaceAll('%TITLE%', code ? `Join game ${code} on Same Pinch!` : 'Same Pinch!'));
  });
}

// ---------- rooms ----------

const LETTERS = 'ABCDEFGHJKMNPQRSTUVWXYZ'; // no I, L or O, they're easy to misread

function createRoom(): Room {
  if (rooms.size >= MAX_ROOMS) throw new Error('Too many games are running. Try again in a few minutes.');
  let code = '';
  do code = Array.from({ length: 4 }, () => LETTERS[randomInt(LETTERS.length)]).join('');
  while (rooms.has(code));
  const room = new Room(code, Date.now, Math.random, SPEED);
  rooms.set(code, room);
  return room;
}

function findRoom(code: unknown): Room {
  const room = typeof code === 'string' ? rooms.get(code.trim().toUpperCase()) : undefined;
  if (!room) throw new Error('No game found with that code. Check it and try again.');
  return room;
}

// ---------- sending ----------

interface Seat { code?: string; playerId?: string }
const seat = (s: Socket) => s.data as Seat;

function wrappedFor(room: Room) {
  if (room.phase !== 'results') { wrappedCache.delete(room.code); return null; }
  if (!wrappedCache.has(room.code)) wrappedCache.set(room.code, buildWrapped(room, publicView(room, Date.now()).ranks));
  return wrappedCache.get(room.code)!;
}

/** The public half is built once. Only the small "me" half differs per phone. */
async function broadcast(room: Room) {
  const parts = publicView(room, Date.now());
  const wrapped = wrappedFor(room);
  for (const id of io.sockets.adapter.rooms.get(room.code) ?? []) {
    const socket = io.sockets.sockets.get(id);
    if (!socket) continue;
    const player = room.players.get(seat(socket).playerId ?? '');
    socket.emit('state', snapshotFor(room, parts, player, wrapped));
  }
}

function sendTo(socket: Socket, room: Room) {
  const player = room.players.get(seat(socket).playerId ?? '');
  socket.emit('state', snapshotFor(room, publicView(room, Date.now()), player, wrappedFor(room)));
}

// One loop drives every room: move the clock, then send at most one update per room.
// 200 people joining at once becomes a few broadcasts, not 200.
const cheers = new Map<string, number[]>(); // room code -> how many of each since the last send
let beat = 0;
setInterval(() => {
  const now = Date.now();
  if (++beat % 3 === 0) {
    for (const [code, counts] of cheers) io.to(code).emit('cheers', counts);
    cheers.clear();
  }
  for (const room of rooms.values()) {
    room.tick();
    if (room.dirty === 'all') void broadcast(room);
    else if (room.dirty === 'progress') io.to(room.code).emit('progress', room.waiting());
    room.dirty = null;

    const watchers = io.sockets.adapter.rooms.get(room.code)?.size ?? 0;
    if (now - room.lastActive > (watchers ? IDLE_ROOM_TTL : EMPTY_ROOM_TTL)) {
      io.to(room.code).emit('closed', 'This game has ended. Start a new one any time.');
      rooms.delete(room.code);
      wrappedCache.delete(room.code);
    }
  }
}, 100);

// ---------- input ----------

const faceNumber = (value: unknown) => Math.abs(Math.trunc(Number(value))) % FACES || 0;

function sit(socket: Socket, room: Room, player: Player) {
  // Same seat opened twice (a duplicated tab): the newest one wins.
  for (const id of io.sockets.adapter.rooms.get(room.code) ?? []) {
    const other = io.sockets.sockets.get(id);
    if (other && other !== socket && seat(other).playerId === player.id) {
      other.data = {};
      void other.leave(room.code);
      other.emit('closed', 'You opened this game in another tab, so this one is paused.');
    }
  }
  void socket.join(room.code);
  socket.data = { code: room.code, playerId: player.id } satisfies Seat;
  room.setConnected(player.id, true);
}

function newPlayer(room: Room, body: Record<string, unknown>, playing = true) {
  return room.addPlayer({
    id: randomUUID().slice(0, 8),
    token: randomBytes(16).toString('hex'),
    name: cleanText(body.name, 16, 'name'),
    team: playing ? cleanText(body.team, 22, 'department') : '',
    face: faceNumber(body.face),
    playing,
  });
}

io.on('connection', (socket) => {
  let recent: number[] = [];

  /** Registers a handler that checks the rate limit and turns thrown errors into a friendly reply. */
  const on = <T extends object>(event: string, handler: (body: Record<string, unknown>) => T | void) => {
    socket.on(event, (body: unknown, reply?: unknown) => {
      const send = typeof reply === 'function' ? (reply as (r: Ack<T>) => void) : () => {};
      try {
        const now = Date.now();
        recent = recent.filter((t) => now - t < 5_000);
        if (recent.push(now) > 40) throw new Error('Slow down a little and try again.');
        const result = handler(body && typeof body === 'object' ? (body as Record<string, unknown>) : {});
        send({ ok: true, ...(result as T) });
      } catch (e) {
        send({ ok: false, error: e instanceof Error ? e.message : 'Something went wrong. Try again.' });
      }
    });
  };

  const myRoom = () => findRoom(seat(socket).code);
  const me = () => {
    const room = myRoom();
    const player = room.players.get(seat(socket).playerId ?? '');
    if (!player) throw new Error('You’re not in this game any more. Join again with the code.');
    return { room, player };
  };
  const hostRoom = () => {
    const { room, player } = me();
    if (room.hostId !== player.id) throw new Error('Only the host can do that.');
    return room;
  };

  on('create', (body) => {
    const playing = body.playing !== false;
    if (playing) { cleanText(body.name, 16, 'name'); cleanText(body.team, 22, 'department'); }
    const room = createRoom();
    const player = newPlayer(room, playing ? body : { name: 'Host' }, playing);
    sit(socket, room, player);
    return { code: room.code, token: player.token };
  });

  on('demo', (body) => {
    cleanText(body.name, 16, 'name');
    const room = createRoom();
    const player = newPlayer(room, { name: body.name, team: 'New joiners', face: body.face });
    room.addBots(7);
    sit(socket, room, player);
    room.start(3);
    return { code: room.code, token: player.token };
  });

  on('peek', (body) => {
    const room = findRoom(body.code);
    const mine = [...room.players.values()].find((p) => p.token && p.token === body.token);
    return { code: room.code, phase: room.phase, count: room.contestants().length, rejoinAs: mine && !mine.connected ? mine.name : null };
  });

  on('join', (body) => {
    const room = findRoom(body.code);
    const player = newPlayer(room, body);
    sit(socket, room, player);
    return { code: room.code, token: player.token };
  });

  on('resume', (body) => {
    const room = findRoom(body.code);
    const player = [...room.players.values()].find((p) => p.token && p.token === body.token);
    if (!player) throw new Error('That seat is gone. Join again with your name.');
    sit(socket, room, player);
    sendTo(socket, room);
    return { code: room.code, token: player.token };
  });

  on('watch', (body) => {
    const room = findRoom(body.code);
    socket.data = { code: room.code };
    void socket.join(room.code);
    sendTo(socket, room);
    return { code: room.code };
  });

  on('start', (body) => { hostRoom().start(body.rounds === 3 ? 3 : 5); });
  on('bots', (body) => {
    const room = hostRoom();
    if (room.phase !== 'lobby' && room.phase !== 'results') return;
    if (body.add) room.addBots(3);
    else room.removeBots();
  });
  on('next', () => { const room = hostRoom(); if (room.phase !== 'lobby' && room.phase !== 'results') room.advance(); });
  on('lobby', () => hostRoom().backToLobby());
  on('ownQuestion', (body) => {
    const room = hostRoom();
    if (room.phase !== 'lobby') return;
    if (typeof body.drop === 'number') { room.ownQuestions.splice(body.drop, 1); room.touch(); return; }
    const options = (Array.isArray(body.options) ? body.options : []).filter((o) => String(o).trim()).slice(0, 4).map((o) => cleanText(o, 28, 'answer'));
    if (options.length < 2) throw new Error('Add at least two answers to choose from.');
    room.addOwnQuestion(cleanText(body.prompt, 90, 'question'), options);
  });
  on('face', (body) => { const { room, player } = me(); if (room.phase === 'lobby') { player.face = faceNumber(body.face); room.touch(); } });
  on('cheer', (body) => {
    const { room } = me();
    const n = Number(body.i);
    if (!room.phase.startsWith('final') || !CHEERS[n]) return;
    const counts = cheers.get(room.code) ?? CHEERS.map(() => 0);
    counts[n]++;
    cheers.set(room.code, counts);
  });
  on('kick', (body) => {
    const room = hostRoom();
    const id = String(body.id);
    if (id === room.hostId || room.phase !== 'lobby') return;
    for (const sid of io.sockets.adapter.rooms.get(room.code) ?? []) {
      const other = io.sockets.sockets.get(sid);
      if (other && seat(other).playerId === id) {
        other.data = {};
        void other.leave(room.code);
        other.emit('closed', 'The host removed you from this game.');
      }
    }
    room.remove(id);
  });

  on('answer', (body) => {
    const { room, player } = me();
    const value = body.value === 'skip' ? 'skip' : Number(body.value);
    room.answer(player.id, String(body.questionId), value as Answer);
    sendTo(socket, room); // your own phone updates now, everyone else only sees the count move
  });
  on('guess', (body) => { const { room, player } = me(); room.guess(player.id, String(body.id)); sendTo(socket, room); });
  on('back', (body) => { const { room, player } = me(); room.back(player.id, Number(body.pair)); });
  on('ready', () => { const { room, player } = me(); room.markReady(player.id); sendTo(socket, room); });

  on('leave', () => {
    const { room, player } = me();
    socket.data = {};
    void socket.leave(room.code);
    if (room.phase === 'lobby') room.remove(player.id);
    else room.setConnected(player.id, false);
  });

  socket.on('disconnect', () => {
    const { code, playerId } = seat(socket);
    if (code && playerId) rooms.get(code)?.setConnected(playerId, false);
  });
});

http.listen(PORT, () => console.log(`Same Pinch is running on http://localhost:${PORT}`));
