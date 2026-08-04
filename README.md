# Five Offers

A daily negotiation game. One item, one shopkeeper, five messages. Everyone gets the same
challenge — how much of the available discount can you capture before your offers run out?

Talk the price down, then share a spoiler-free result grid, Wordle-style.

## How it's built, in one paragraph

The AI (Claude Haiku) never decides a price. A deterministic TypeScript engine
(`src/lib/engine`) owns every dollar figure and every score, based on the daily challenge
config, the current game state, and a structured classification of the player's negotiation
tactics. The model's only two jobs are (1) classifying which tactics a message uses, and (2)
writing the shopkeeper's in-character line for a price the server already decided — and the
server overwrites the model's stated price/action if it ever disagrees with its own
calculation. See [`docs/ARCHITECTURE.md`](docs/ARCHITECTURE.md) for the full reasoning.

## Stack

Next.js (App Router) + TypeScript + Tailwind CSS, deployed as a single app (no separate
backend). Game state lives in a signed cookie rather than a database for this version — see
["What's not built yet"](docs/ARCHITECTURE.md#whats-not-built-yet-and-why) for the plan to add
accounts, an admin panel, and daily percentiles behind Supabase later.

## Local development

Requires Node.js 20+.

```bash
npm install
npm run dev
```

Open [http://localhost:3000](http://localhost:3000). The app works immediately with **no
environment variables set** — without `ANTHROPIC_API_KEY`, it automatically uses a
deterministic, keyword-based mock shopkeeper instead of calling the real API, so you can play
the whole game and run the whole test suite offline and for free.

### Adding a real Anthropic API key

1. Copy `.env.example` to `.env.local`.
2. Get a key at [console.anthropic.com/settings/keys](https://console.anthropic.com/settings/keys).
3. Set `ANTHROPIC_API_KEY=sk-ant-...` in `.env.local`.
4. Restart `npm run dev`. The shopkeeper now speaks with the real model (`claude-haiku-4-5`).

You do not need `SESSION_SECRET` for local development — a fixed insecure fallback is used
automatically outside of production.

## Testing

```bash
npm test        # unit + integration tests (Vitest), 95 tests, no network calls
npm run lint     # ESLint
npx tsc --noEmit # type-check
```

The Anthropic SDK is mocked in tests (`src/lib/ai/anthropicProvider.test.ts`), and the
session/game-flow tests (`src/lib/session/gameSession.test.ts`) exercise the real engine end
to end using the same mock provider dev uses — starting a game, submitting turns, hitting the
5-message limit, accepting, walking away, resuming a session, idempotent retries, and floor
price visibility before/after the game ends.

## Deploying to Vercel

1. Push this repo to GitHub and import it in [Vercel](https://vercel.com/new).
2. Set environment variables in the Vercel project settings:
   - `ANTHROPIC_API_KEY` — required for real shopkeeper dialogue in production (without it,
     production would silently run on the mock provider, which you don't want for real users).
   - `SESSION_SECRET` — **required**; the app throws on boot in production without it. Generate
     one with `openssl rand -hex 32`.
3. Deploy. No database or other services are required for this version.

## Project structure

```
src/
  app/
    page.tsx                 landing page (today's item)
    play/page.tsx             the negotiation screen
    results/page.tsx          results (server component, reads the game cookie)
    how-to-play/, privacy/, terms/
    api/game/{start,message,accept,walk-away,results}/route.ts
  components/
    ResultsView.tsx           client component: streak, score, share
  lib/
    types.ts                  shared types (DailyChallenge, GameState, ...)
    data/challenges.ts        7 seeded daily challenges + date-based selection
    engine/                   deterministic pricing, scoring, share-grid — the fairness core
    ai/                       Claude integration (classifier + dialogue) + mock provider
    session/                  signed-cookie game state, the orchestrator, rate limiting
    streak.ts                 pure streak math (localStorage-backed on the client)
```

## Known limitations (by design, for this version)

- **No accounts, no database.** Game state lives in a signed cookie; streaks live in
  localStorage. Clearing cookies/storage lets someone replay a day — there's no server-side
  "one official attempt per day" enforcement yet. See
  [`docs/ARCHITECTURE.md`](docs/ARCHITECTURE.md) for the plan to close this with Supabase.
- **No admin panel.** Challenges are edited by editing `src/lib/data/challenges.ts` directly.
- **No daily percentiles or leaderboard.** There's nowhere to aggregate other players' scores
  without a database.
- **Rate limiting is in-memory per server instance** — a reasonable spam deterrent, not a hard
  guarantee at scale.
