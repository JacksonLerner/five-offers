import type { GameState } from "../types";
import { sign, verify } from "./serialize";

// Keyed by play date so a new day always starts a fresh cookie rather than
// resuming a stale one, and so the browser can hold at most one game per
// day without any server-side bookkeeping.
export const GAME_COOKIE_MAX_AGE_SECONDS = 60 * 60 * 24 * 2;

export function gameCookieName(playDate: string): string {
  return `five_offers_game_${playDate}`;
}

export function encodeGameState(state: GameState): string {
  return sign(state);
}

export function decodeGameState(raw: string | null | undefined): GameState | null {
  if (!raw) return null;
  return verify<GameState>(raw);
}

export function gameCookieOptions() {
  return {
    httpOnly: true as const,
    secure: process.env.NODE_ENV === "production",
    sameSite: "lax" as const,
    path: "/",
    maxAge: GAME_COOKIE_MAX_AGE_SECONDS,
  };
}
