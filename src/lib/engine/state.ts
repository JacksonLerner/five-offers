import type { GameState } from "../types";

export const MAX_MESSAGES = 5;

export function isTurnLimitReached(gameState: Pick<GameState, "messagesUsed">): boolean {
  return gameState.messagesUsed >= MAX_MESSAGES;
}

export function isGameActive(gameState: Pick<GameState, "status" | "messagesUsed">): boolean {
  return gameState.status === "active" && !isTurnLimitReached(gameState);
}

export function bestPlayerOffer(turns: GameState["turns"]): number | null {
  const offers = turns.map((t) => t.playerProposedPrice).filter((p): p is number => p !== null);
  if (offers.length === 0) return null;
  return Math.max(...offers);
}
