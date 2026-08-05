import { describe, expect, it } from "vitest";
import { computeShareGrid } from "./shareGrid";
import type { NegotiationAction } from "../types";

function turn(overrides: { action?: NegotiationAction; concessionAmount?: number } = {}) {
  return { action: "COUNTER" as NegotiationAction, concessionAmount: 0, ...overrides };
}

describe("computeShareGrid", () => {
  it("fills unused slots with ⬜ when the game ends early", () => {
    const grid = computeShareGrid([turn({ action: "ACCEPT", concessionAmount: 40 })], 200, 120, true);
    expect(grid).toEqual(["💰", "⬜", "⬜", "⬜", "⬜"]);
  });

  it("marks no movement as ⬛", () => {
    const grid = computeShareGrid([turn({ concessionAmount: 0 })], 200, 120, false);
    expect(grid[0]).toBe("⬛");
  });

  it("marks a small concession as 🟨 and a strong one as 🟩", () => {
    // range = 80, threshold 15% = 12
    const small = computeShareGrid([turn({ concessionAmount: 5 })], 200, 120, false);
    const strong = computeShareGrid([turn({ concessionAmount: 20 })], 200, 120, false);
    expect(small[0]).toBe("🟨");
    expect(strong[0]).toBe("🟩");
  });

  it("marks a deal reached mid-negotiation with 💰 on its own turn", () => {
    const grid = computeShareGrid(
      [turn({ action: "COUNTER", concessionAmount: 20 }), turn({ action: "ACCEPT", concessionAmount: 10 })],
      200,
      120,
      true
    );
    expect(grid).toEqual(["🟩", "💰", "⬜", "⬜", "⬜"]);
  });

  it("marks a deal reached via the free accept-offer action in the next open slot", () => {
    // Two counters used, then the player accepted the standing offer for
    // free (no turn recorded for it) — the grid should still show a deal.
    const grid = computeShareGrid(
      [turn({ action: "COUNTER", concessionAmount: 20 }), turn({ action: "COUNTER", concessionAmount: 5 })],
      200,
      120,
      true
    );
    expect(grid).toEqual(["🟩", "🟨", "💰", "⬜", "⬜"]);
  });

  it("shows all 5 slots used with no deal on a full no-deal negotiation", () => {
    const grid = computeShareGrid(
      [
        turn({ concessionAmount: 20 }),
        turn({ concessionAmount: 0 }),
        turn({ concessionAmount: 5 }),
        turn({ concessionAmount: 0 }),
        turn({ concessionAmount: 0 }),
      ],
      200,
      120,
      false
    );
    expect(grid).toHaveLength(5);
    expect(grid.filter((s) => s === "⬜")).toHaveLength(0);
    expect(grid).not.toContain("💰");
  });
});
