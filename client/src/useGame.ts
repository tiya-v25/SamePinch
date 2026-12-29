import { useCallback, useEffect, useRef, useState } from 'react';
import { io, type Socket } from 'socket.io-client';
import type { Ack, Snapshot } from '../../shared/types.ts';

// The seat token lives in sessionStorage, so two tabs are two players and a refresh keeps your seat.
// A copy in localStorage lets you back in after closing the tab ("Rejoin as Riya").
const key = (code: string) => `same-pinch:${code}`;
const store = {
  get: (area: 'sessionStorage' | 'localStorage', k: string) => { try { return window[area].getItem(k); } catch { return null; } },
  set: (area: 'sessionStorage' | 'localStorage', k: string, v: string) => { try { window[area].setItem(k, v); } catch { /* private mode */ } },
  drop: (area: 'sessionStorage' | 'localStorage', k: string) => { try { window[area].removeItem(k); } catch { /* private mode */ } },
};
export const remember = store;
export const savedSeat = (code: string) => store.get('localStorage', key(code));

/** The server sends whole snapshots, so the client only draws what it's told. Reconnecting is just "send me the latest". */
export function useGame(watchCode: string | null) {
  const socketRef = useRef<Socket | null>(null);
  const codeRef = useRef<string | null>(null);
  const [snap, setSnap] = useState<(Snapshot & { at: number }) | null>(null);
  const [online, setOnline] = useState(true);
  const [closed, setClosed] = useState<string | null>(null);
  const [ready, setReady] = useState(false);

  const call = useCallback(async <T = object>(event: string, body: object = {}): Promise<Ack<T>> => {
    try {
      const reply: Ack<T> = await socketRef.current!.timeout(6000).emitWithAck(event, body);
      return reply;
    } catch {
      return { ok: false, error: 'No connection. Check your internet and try again.' };
    }
  }, []);

  const enter = useCallback(async (event: 'create' | 'join' | 'demo' | 'resume', body: object) => {
    const reply = await call<{ code: string; token: string }>(event, body);
    if (reply.ok) {
      codeRef.current = reply.code;
      store.set('sessionStorage', key(reply.code), reply.token);
      store.set('localStorage', key(reply.code), reply.token);
      setClosed(null);
      if (location.pathname !== `/r/${reply.code}`) history.pushState(null, '', `/r/${reply.code}`);
    }
    return reply;
  }, [call]);

  useEffect(() => {
    const socket = io({ reconnectionDelay: 400, reconnectionDelayMax: 3000 });
    socketRef.current = socket;

    socket.on('connect', async () => {
      setOnline(true);
      const code = codeRef.current ?? location.pathname.match(/^\/r\/([a-z]{4})$/i)?.[1]?.toUpperCase() ?? null;
      const token = code && store.get('sessionStorage', key(code));
      if (watchCode) {
        const reply = await call('watch', { code: watchCode });
        if (!reply.ok) setClosed(reply.error);
      } else if (code && token) {
        const reply = await enter('resume', { code, token });
        if (!reply.ok) { store.drop('sessionStorage', key(code)); setSnap(null); }
      }
      setReady(true);
    });
    socket.on('disconnect', () => setOnline(false));
    socket.on('connect_error', () => setOnline(false));
    socket.on('state', (s: Snapshot) => setSnap({ ...s, at: performance.now() }));
    socket.on('progress', (p: { answered: number; expected: number }) => setSnap((s) => s && { ...s, pub: { ...s.pub, ...p } }));
    socket.on('closed', (message: string) => { codeRef.current = null; setSnap(null); setClosed(message); });

    // Phones freeze background tabs. Reconnect the moment someone comes back.
    const wake = () => { if (document.visibilityState === 'visible' && !socket.connected) socket.connect(); };
    document.addEventListener('visibilitychange', wake);
    return () => { document.removeEventListener('visibilitychange', wake); socket.disconnect(); };
  }, [call, enter, watchCode]);

  /** Emojis come as counts, a few times a second. They're not state, so they skip the snapshot. */
  const onCheers = useCallback((handler: (counts: number[]) => void) => {
    const socket = socketRef.current;
    socket?.on('cheers', handler);
    return () => { socket?.off('cheers', handler); };
  }, []);

  const leave = useCallback(async () => {
    const code = codeRef.current;
    await call('leave');
    if (code) store.drop('sessionStorage', key(code));
    codeRef.current = null;
    setSnap(null);
    history.pushState(null, '', '/');
  }, [call]);

  return { snap, online, closed, ready, call, enter, leave, onCheers };
}
export type Game = ReturnType<typeof useGame>;
