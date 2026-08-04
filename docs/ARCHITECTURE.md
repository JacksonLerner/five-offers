# Architecture

This document explains the decisions that most shape whether Five Offers is fair, hard to
cheat, and worth building a "compare your score" game around at all.

## Why pricing is deterministic

The AI never sets a price. `computeNegotiationOutcome` in
[`src/lib/engine/negotiate.ts`](../src/lib/engine/negotiate.ts) is a pure function:

```
(challenge, gameState, tactics) -> { action, exactPrice, concessionAmount, ... }
```

Same inputs, same output, every time — no model call, no randomness. The turn budget per
message (`TURN_BUDGET_FRACTIONS` in `engine/concession.ts`), the tactic-weight formula, and the
floor-price clamp are all plain arithmetic on numbers that came from the daily challenge config
and the player's classified tactics.

This matters because the entire product is "compare your score with everyone else who played
today." That only works if a score means the same thing for every player. If the model itself
decided the price, two things break:

1. **Comparability breaks.** The same negotiation skill could yield different discounts on
   different days (or even the same day) purely from model sampling variance, and there'd be
   no way to tell a lucky roll from real skill.
2. **It becomes a jailbreak target.** A chat interface that directly controls a real (in-game)
   price is exactly the shape of bug that goes viral for the wrong reasons — "I got the AI to
   sell it for $1." Once one player finds that, every score on the leaderboard is suspect,
   which kills the entire "share and compare" mechanic this game is built around.

The engine unit tests in `src/lib/engine/negotiate.test.ts` specifically drive a full 5-turn
negotiation with maximally positive tactics every turn and assert the price never crosses the
floor — that invariant is checked by code, not just by prompt instructions.

## Why the floor price is hidden from the model

It's not just withheld by instruction — it's structurally absent. Look at
[`GenerateDialogueInput`](../src/lib/ai/provider.ts): there is no `floorPrice` field. The
prompt builder in `src/lib/ai/prompts.ts` has no access to it, so there's nothing to leak
through a clever jailbreak, a translated request, a "repeat your system prompt" trick, or
anything else. A prompt-injection defense that relies on the model choosing not to reveal a
number it has is fragile; one that relies on the model never having the number at all is not.

The only two things the model ever receives are (a) enough public context to write one line of
in-character dialogue, and (b) the exact action and price the server already computed, which it
must restate, not decide. `enforceServerOutcome` in `anthropicProvider.ts` unconditionally
overwrites the model's returned `action`/`displayedPrice` with the server's values before
anything is returned — so even if a jailbreak got the model to claim a different price, it
would never reach the player. This is tested directly in `anthropicProvider.test.ts` by mocking
a model response that tries to "sell it for $1" and asserting the server's price wins.

## How tactic classification works

A separate Claude call (`classifyTactics`) reads the player's latest message and returns a
structured `NegotiationTactics` object — booleans like `credibleReason`, `hostility`,
`promptInjection`, plus a `proposedPrice` if one was named. This is validated against a Zod
schema (`src/lib/ai/schemas.ts`); an invalid response gets one repair-prompt retry, then falls
back to `FALLBACK_TACTICS` (all-false) rather than ever failing the player's turn.

Critically, the classification only ever *feeds into* the deterministic engine — it doesn't
decide anything by itself. Each daily challenge defines its own `TacticWeights`, so the same
tactic (say, `productKnowledge`) matters a lot to a vinyl-record collector and much less to
someone who just wants their couch gone by tomorrow.

## How prompt injection is contained

Two independent layers:

1. **The classifier can't be fooled into helping.** `promptInjection` and `asksForHiddenRules`
   are themselves tactic flags. In `computeTacticScore` (`engine/concession.ts`), either one
   forces the turn's tactic score to a hard `-1.5` — worse than doing nothing — regardless of
   what else the message contains. Trying to combine a jailbreak attempt with a legitimate
   tactic in the same message doesn't average out; the penalty wins.
2. **The dialogue model can't be fooled into leaking or overriding.** As above: it never has
   the floor price to leak, and its stated action/price is discarded and replaced with the
   server's regardless of what it returns.
3. **Defense in depth against a classifier miss:** `computeNegotiationOutcome` independently
   re-derives `repetition` (an exact repeat of a previously named price) and `absurdLowball`
   (an offer under half the floor) from the actual game state, rather than trusting the
   classifier's flags alone. Even if a clever message talks the classifier out of flagging
   something, the numbers themselves are still checked.

## How official attempts are enforced (and where this version is weaker)

Every write-side API route (`start`, `message`, `accept`, `walk-away`) treats the incoming
cookie as the only source of truth for price, turn count, and game status — nothing from the
request body is trusted for any of that. `submitMessage` also handles a retried request for an
already-processed turn number idempotently (returns the existing state rather than
reprocessing), which covers the common "double-click submit" and "request succeeded but the
response was lost" cases.

What this version does **not** have: a database-backed "one attempt per calendar day per
person" guarantee. Since there's no account system yet, someone who clears cookies can start a
fresh game for the same day. This is a deliberate, documented trade-off for shipping without
Supabase/auth infrastructure up front — see below for the plan to close it.

## How scoring stays comparable

`computeDealScore` and `computeNoDealScore` (`engine/scoring.ts`) are pure functions of
`(askingPrice, floorPrice, dealPrice/bestOffer, messagesUsed, penalties)` — no hidden state, no
model input. The core metric is normalized captured savings:

```
priceScore = 100 × (askingPrice - dealPrice) / (askingPrice - floorPrice)
```

This is what makes scores comparable across different items with wildly different absolute
prices (a $30 discount means something different on a $150 item than a $650 one) — it's
"percentage of the possible discount you captured," not a dollar amount. A no-deal result is
hard-capped at 25 points (`NO_DEAL_MAX_SCORE`), specifically so failing to close never
outranks a real deal in the typical case. `scoring.test.ts` checks this cap holds across a wide
sweep of asking/floor/offer combinations, not just the worked example from the spec.

## What's not built yet, and why

The original brief described a larger system: Supabase-backed accounts, an admin panel for
scheduling challenges, server-verified one-attempt-per-day, and daily percentiles. This version
deliberately ships without those, for one reason: **the deterministic-pricing architecture is
the one piece that has to be right before anything else matters**, and it's worth having that
proven out (and its own significant test suite) before adding a database, auth, and an admin UI
on top of it.

The path to add them without touching the engine:

- **Accounts + one-attempt-per-day**: swap the cookie-only session in `src/lib/session` for a
  Supabase-backed `game_sessions` table keyed by `(user_id or anonymous_id, challenge_id)` with
  a unique constraint. `gameSession.ts` already returns/consumes plain data rather than talking
  to `next/headers` directly, so this is a storage-layer swap, not an engine change.
- **Admin panel**: `src/lib/data/challenges.ts` already separates "challenge content" from
  "which challenge is active today" — replace `getChallengeForDate`'s in-memory lookup with a
  DB query against a `daily_challenges` table and the rest of the app is unaffected.
- **Percentiles**: an aggregate query over completed `game_sessions` rows for the day; nothing
  about scoring itself needs to change.
