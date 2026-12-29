# Same Pinch!

A five-minute office game about finding the colleague who thinks like you.

**Play it:** https://same-pinch-remd.onrender.com (free server, so the first load can take a minute)

![Home, How to play, question, guess and reveal screens](docs/phones.png)

On your own? Tap **Play with bots**. Or open the link in two tabs: each tab is its own player.

## How it plays

1. Everyone joins from their phone with a QR code or a 4-letter code. No app, no login.
2. Each round you get a **secret partner**, and you both answer the same two questions.
3. The closer your answers, the more you both score. The same answer is a **same pinch**.
4. You see how your partner answered and guess who they are, for 100 more points.
5. After 3 or 5 rounds the top players meet in a final, and everyone finds out who their **office twin** is.

![A 28-person game on the big screen](docs/bigscreen.png)

## Choices I made

- **Why this idea.** Most office games reward whoever is fastest or loudest. I wanted a shy new joiner to be able to win, and to leave with someone to talk to at lunch.
- **One room, not brackets.** In a knockout, half the office is just watching after five minutes. Here everyone plays every round. Then the top 8 (or top 4 in groups of 6 to 11) play the final in pairs, while the rest back a pair, cheer and play along.
- **Partners from other teams.** The pairing avoids repeats first, then avoids putting two people from the same department together.
- **You learn by doing.** How to play has you answer a question and guess a partner. It opens the first time you play, and you can skip it.
- **132 questions, drawn like a deck.** A room gets at least six full games before a repeat. The host can add five of their own.
- **Nobody sits out or gets rushed.** With an odd number, the Office Plant fills in with the room's most popular answer. Screens stay up for 15 to 25 seconds and end early once everyone is ready.
- **No free points.** You can't lock in the slider until you've moved it, or two people who both left it at 50 would match perfectly.
- **Safe for work.** Nothing on looks, dating, pay, religion or politics. Any question can be skipped, and rude names are refused.
- **The look is a chart.** You are yellow, your partner is pink, and the overlap is how alike you are.

## How it's built

React, TypeScript, Node, Express and Socket.IO, running as one service.

- **The server decides everything.** Phones send taps and get back a snapshot to draw, so a refresh or a locked phone keeps your seat.
- **Secrets stay on the server.** Your partner's name isn't sent to your phone until the reveal.
- **The rules don't know about the network.** Time only moves when `tick()` is called, so tests play whole games in milliseconds.
- **Updates are batched**, at most one per room every 100 ms.

In a load test with 200 simulated phones in one room, all 200 finished. 99% of taps were confirmed in under 10 ms, not counting real network delay.

## What I left out

- **Games live in memory**, so a restart ends them and it runs on one server. Next I'd move rooms to Redis.
- **No accounts or history**, so no season leaderboard yet.
- **Guessing is hard if you know nobody.** For big offices I'd add a small clue.

## Run it

```bash
npm install
npm run dev                  # http://localhost:5173, and your wifi address for phones
npm test
npm run build && npm start   # http://localhost:3000
```

| Where | What |
|---|---|
| `server/room.ts` | The rules and the flow of a game |
| `server/pairing.ts`, `scoring.ts`, `questions.ts` | Who meets who, points, questions |
| `server/view.ts` | What each phone is allowed to see |
| `server/index.ts` | Sockets, seats and rate limits |
| `client/src/screens` | One file per screen |

The blocked word list is based on [naughty-words](https://www.npmjs.com/package/naughty-words) (CC BY 4.0). Fonts are by Ek Type (Open Font License).

© 2026 Tiya Verma. Shared for hiring evaluation only.
