import { describe, expect, it } from "vitest";
import { EMPTY_STREAK, updateStreak } from "./streak";

describe("updateStreak", () => {
  it("starts a streak at 1 on first play", () => {
    const result = updateStreak(EMPTY_STREAK, "2026-08-04");
    expect(result.currentStreak).toBe(1);
    expect(result.bestStreak).toBe(1);
  });

  it("increments on consecutive days", () => {
    let state = updateStreak(EMPTY_STREAK, "2026-08-04");
    state = updateStreak(state, "2026-08-05");
    expect(state.currentStreak).toBe(2);
    state = updateStreak(state, "2026-08-06");
    expect(state.currentStreak).toBe(3);
    expect(state.bestStreak).toBe(3);
  });

  it("resets to 1 after a gap day", () => {
    let state = updateStreak(EMPTY_STREAK, "2026-08-04");
    state = updateStreak(state, "2026-08-06");
    expect(state.currentStreak).toBe(1);
  });

  it("keeps the best streak recorded even after a reset", () => {
    let state = updateStreak(EMPTY_STREAK, "2026-08-01");
    state = updateStreak(state, "2026-08-02");
    state = updateStreak(state, "2026-08-03");
    state = updateStreak(state, "2026-08-10");
    expect(state.currentStreak).toBe(1);
    expect(state.bestStreak).toBe(3);
  });

  it("is idempotent when the same date is played twice", () => {
    const state = updateStreak(EMPTY_STREAK, "2026-08-04");
    const again = updateStreak(state, "2026-08-04");
    expect(again).toEqual(state);
  });
});
