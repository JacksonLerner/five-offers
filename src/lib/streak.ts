import { daysBetween } from "./data/date";

export type StreakState = {
  currentStreak: number;
  bestStreak: number;
  lastPlayedDate: string | null;
};

export const EMPTY_STREAK: StreakState = {
  currentStreak: 0,
  bestStreak: 0,
  lastPlayedDate: null,
};

// Pure so it's easy to unit test — the caller is responsible for reading
// and writing this to localStorage.
export function updateStreak(prev: StreakState, playedDate: string): StreakState {
  if (prev.lastPlayedDate === playedDate) {
    return prev;
  }
  const gap = prev.lastPlayedDate ? daysBetween(prev.lastPlayedDate, playedDate) : null;
  const currentStreak = gap === 1 ? prev.currentStreak + 1 : 1;
  const bestStreak = Math.max(prev.bestStreak, currentStreak);
  return { currentStreak, bestStreak, lastPlayedDate: playedDate };
}
