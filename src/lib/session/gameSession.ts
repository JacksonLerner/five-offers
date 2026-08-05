import { getAiProvider } from "../ai";
import { getChallengeForDate } from "../data/challenges";
import { computeNegotiationOutcome, acceptCurrentPrice, sanitizeProposedPrice } from "../engine/negotiate";
import { computeDealScore, computeNoDealScore } from "../engine/scoring";
import { computeShareGrid, type GridSymbol } from "../engine/shareGrid";
import { bestPlayerOffer, isGameActive, MAX_MESSAGES } from "../engine/state";
import {
  toPublicChallenge,
  type DailyChallenge,
  type GameState,
  type GameStatus,
  type LiveTurn,
  type PublicChallenge,
  type ScoreBreakdown,
  type TurnRecord,
} from "../types";
import { decodeGameState, encodeGameState } from "./cookie";

// This module is intentionally decoupled from next/headers: every function
// takes the raw incoming cookie value as a plain string and returns the
// raw outgoing cookie value as a plain string. The Next.js route handlers
// (src/app/api/game/**) are the only place that touches the actual cookie
// jar — that keeps all of this game logic runnable and unit-testable
// outside of a Next.js request context.
//
// IMPORTANT: GameState.turns (persisted in the cookie) deliberately holds
// no message/dialogue text — see the TurnRecord comment in types.ts. Full
// turn text (LiveTurn) is only ever returned once, immediately after it
// happens, in submitMessage's response. The client is responsible for
// accumulating it into its own visible transcript; see src/app/play/page.tsx.

export type PublicGameState = {
  status: GameStatus;
  currentPrice: number;
  messagesUsed: number;
  messagesRemaining: number;
};

function toPublicGameState(state: GameState): PublicGameState {
  return {
    status: state.status,
    currentPrice: state.currentPrice,
    messagesUsed: state.messagesUsed,
    messagesRemaining: Math.max(0, MAX_MESSAGES - state.messagesUsed),
  };
}

function freshState(challenge: DailyChallenge): GameState {
  return {
    challengeId: challenge.id,
    playDate: challenge.playDate,
    status: "active",
    currentPrice: challenge.askingPrice,
    messagesUsed: 0,
    turns: [],
    finalPrice: null,
    startedAt: new Date().toISOString(),
    completedAt: null,
  };
}

export type SessionFailure = { ok: false; error: string };

export function startGame(
  existingRaw: string | null | undefined,
  date: Date = new Date()
): { ok: true; cookieValue: string; challenge: PublicChallenge; gameState: PublicGameState } {
  const challenge = getChallengeForDate(date);
  const existing = decodeGameState(existingRaw);
  const state = existing && existing.challengeId === challenge.id ? existing : freshState(challenge);
  return {
    ok: true,
    cookieValue: encodeGameState(state),
    challenge: toPublicChallenge(challenge),
    gameState: toPublicGameState(state),
  };
}

export async function submitMessage(
  existingRaw: string | null | undefined,
  playerMessage: string,
  expectedTurnNumber: number | undefined,
  date: Date = new Date()
): Promise<{ ok: true; cookieValue: string; gameState: PublicGameState; turn: LiveTurn | null } | SessionFailure> {
  const trimmed = playerMessage.trim();
  if (!trimmed) return { ok: false, error: "Message cannot be empty." };
  if (trimmed.length > 300) return { ok: false, error: "Message is too long (300 characters max)." };

  const challenge = getChallengeForDate(date);
  const state = decodeGameState(existingRaw);
  if (!state || state.challengeId !== challenge.id) {
    return { ok: false, error: "No active game — start today's game first." };
  }

  const nextTurnNumber = state.messagesUsed + 1;

  if (!isGameActive(state)) {
    if (expectedTurnNumber !== undefined && expectedTurnNumber <= state.messagesUsed) {
      // Retried request for a turn already recorded — idempotent no-op.
      // The exact original dialogue text isn't retained server-side (see
      // module comment), so there's no turn to hand back here; the client
      // already has its own copy from the original response, or is
      // resyncing after losing it, in which case a generic re-fetch of
      // current state is the best we can do.
      return { ok: true, cookieValue: encodeGameState(state), gameState: toPublicGameState(state), turn: null };
    }
    return { ok: false, error: "This game has already ended." };
  }

  if (expectedTurnNumber !== undefined) {
    if (expectedTurnNumber < nextTurnNumber) {
      return { ok: true, cookieValue: encodeGameState(state), gameState: toPublicGameState(state), turn: null };
    }
    if (expectedTurnNumber > nextTurnNumber) {
      return { ok: false, error: "Out-of-order request." };
    }
  }

  const ai = getAiProvider();

  const tactics = await ai.classifyTactics({
    playerMessage: trimmed,
    messagesRemaining: MAX_MESSAGES - state.messagesUsed,
    priorPlayerMessages: [], // no historical message text retained server-side; classification only needs the current message
  });

  const outcome = computeNegotiationOutcome({ challenge, gameState: state, tactics });

  const shopkeeper = await ai.generateDialogue({
    itemName: challenge.itemName,
    itemDescription: challenge.itemDescription,
    shopkeeperName: challenge.shopkeeperName,
    shopkeeperPersona: challenge.shopkeeperPersona,
    publicCurrentPrice: state.currentPrice,
    currency: challenge.currency,
    playerMessage: trimmed,
    requiredAction: outcome.action,
    exactPrice: outcome.exactPrice,
    messagesRemaining: Math.max(0, MAX_MESSAGES - nextTurnNumber),
    reasonCode: outcome.reasonCode,
  });

  // What actually gets persisted: small, bounded, numbers-and-flags only.
  const storedTurn: TurnRecord = {
    turnNumber: nextTurnNumber,
    playerProposedPrice: sanitizeProposedPrice(tactics.proposedPrice, challenge),
    hostility: tactics.hostility,
    repetition: tactics.repetition,
    promptInjection: tactics.promptInjection,
    absurdLowball: tactics.absurdLowball,
    action: outcome.action,
    concessionAmount: outcome.concessionAmount,
  };

  // What's returned to the client this one time — full text, never stored.
  const liveTurn: LiveTurn = {
    turnNumber: nextTurnNumber,
    playerMessage: trimmed,
    shopkeeperDialogue: shopkeeper.dialogue,
    shopkeeperPrice: shopkeeper.displayedPrice,
  };

  let nextState: GameState = {
    ...state,
    messagesUsed: nextTurnNumber,
    currentPrice: outcome.exactPrice ?? state.currentPrice,
    turns: [...state.turns, storedTurn],
  };

  if (outcome.action === "ACCEPT") {
    nextState = { ...nextState, status: "deal", finalPrice: outcome.exactPrice, completedAt: new Date().toISOString() };
  } else if (outcome.gameEnded) {
    nextState = { ...nextState, status: "no_deal", completedAt: new Date().toISOString() };
  }

  return { ok: true, cookieValue: encodeGameState(nextState), gameState: toPublicGameState(nextState), turn: liveTurn };
}

export function acceptDeal(
  existingRaw: string | null | undefined,
  date: Date = new Date()
): { ok: true; cookieValue: string; gameState: PublicGameState } | SessionFailure {
  const challenge = getChallengeForDate(date);
  const state = decodeGameState(existingRaw);
  if (!state || state.challengeId !== challenge.id) return { ok: false, error: "No active game — start today's game first." };
  if (!isGameActive(state)) return { ok: false, error: "This game has already ended." };
  if (state.turns.length === 0) return { ok: false, error: "There's no standing offer to accept yet." };

  const outcome = acceptCurrentPrice(state);
  const nextState: GameState = {
    ...state,
    status: "deal",
    finalPrice: outcome.exactPrice,
    completedAt: new Date().toISOString(),
  };
  return { ok: true, cookieValue: encodeGameState(nextState), gameState: toPublicGameState(nextState) };
}

export function walkAwayFromGame(
  existingRaw: string | null | undefined,
  date: Date = new Date()
): { ok: true; cookieValue: string; gameState: PublicGameState } | SessionFailure {
  const challenge = getChallengeForDate(date);
  const state = decodeGameState(existingRaw);
  if (!state || state.challengeId !== challenge.id) return { ok: false, error: "No active game — start today's game first." };
  if (!isGameActive(state)) return { ok: false, error: "This game has already ended." };

  const nextState: GameState = { ...state, status: "walked_away", completedAt: new Date().toISOString() };
  return { ok: true, cookieValue: encodeGameState(nextState), gameState: toPublicGameState(nextState) };
}

export type GameResults = {
  challenge: PublicChallenge;
  status: GameStatus;
  finalPrice: number | null;
  messagesUsed: number;
  score: ScoreBreakdown;
  // Only ever populated once the game has ended — getResults() itself
  // refuses to run while status is "active", so there is no code path
  // that returns this early.
  floorPrice: number;
  askingPrice: number;
  currency: string;
  grid: GridSymbol[];
};

export function getResults(
  existingRaw: string | null | undefined,
  date: Date = new Date()
): { ok: true; results: GameResults } | SessionFailure {
  const challenge = getChallengeForDate(date);
  const state = decodeGameState(existingRaw);
  if (!state || state.challengeId !== challenge.id) return { ok: false, error: "No game found for today." };
  if (state.status === "active") return { ok: false, error: "This game hasn't ended yet." };

  const score =
    state.status === "deal" && state.finalPrice !== null
      ? computeDealScore(challenge.askingPrice, challenge.floorPrice, state.finalPrice, state.messagesUsed)
      : computeNoDealScore(challenge.askingPrice, challenge.floorPrice, bestPlayerOffer(state.turns), {
          hostility: state.turns.some((t) => t.hostility),
          repetition: state.turns.some((t) => t.repetition),
          promptInjection: state.turns.some((t) => t.promptInjection),
          absurdLowball: state.turns.some((t) => t.absurdLowball),
        });

  const grid = computeShareGrid(state.turns, challenge.askingPrice, challenge.floorPrice, state.status === "deal");

  return {
    ok: true,
    results: {
      challenge: toPublicChallenge(challenge),
      status: state.status,
      finalPrice: state.finalPrice,
      messagesUsed: state.messagesUsed,
      score,
      floorPrice: challenge.floorPrice,
      askingPrice: challenge.askingPrice,
      currency: challenge.currency,
      grid,
    },
  };
}
