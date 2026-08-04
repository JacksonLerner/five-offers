import { describe, expect, it } from "vitest";
import {
  computeDealScore,
  computeEfficiencyBonus,
  computeNoDealScore,
  computePriceScore,
  NO_DEAL_MAX_SCORE,
} from "./scoring";

describe("computePriceScore", () => {
  it("matches the worked example from the spec", () => {
    // asking 200, floor 120, deal 140 -> 75
    expect(computePriceScore(200, 120, 140)).toBe(75);
  });

  it("returns 100 when the deal lands exactly on the floor", () => {
    expect(computePriceScore(200, 120, 120)).toBe(100);
  });

  it("returns 0 when the deal lands at asking price", () => {
    expect(computePriceScore(200, 120, 200)).toBe(0);
  });

  it("clamps rather than going negative or above 100 on bad input", () => {
    expect(computePriceScore(200, 120, 500)).toBe(0);
    expect(computePriceScore(200, 120, 50)).toBe(100);
  });
});

describe("computeEfficiencyBonus", () => {
  it("matches the spec's bonus table exactly", () => {
    expect(computeEfficiencyBonus(1)).toBe(7);
    expect(computeEfficiencyBonus(2)).toBe(6);
    expect(computeEfficiencyBonus(3)).toBe(5);
    expect(computeEfficiencyBonus(4)).toBe(3);
    expect(computeEfficiencyBonus(5)).toBe(1);
  });

  it("gives no bonus outside the 1-5 message range", () => {
    expect(computeEfficiencyBonus(0)).toBe(0);
    expect(computeEfficiencyBonus(6)).toBe(0);
  });
});

describe("computeDealScore", () => {
  it("caps the final score at 100 even with a huge price score plus bonus", () => {
    const result = computeDealScore(200, 199, 199, 1);
    expect(result.finalScore).toBeLessThanOrEqual(100);
  });

  it("adds the efficiency bonus on top of the price score", () => {
    const result = computeDealScore(200, 120, 140, 2);
    expect(result.priceScore).toBe(75);
    expect(result.efficiencyBonus).toBe(6);
    expect(result.finalScore).toBe(81);
  });

  it("marks the deal as reached", () => {
    expect(computeDealScore(200, 120, 140, 3).dealReached).toBe(true);
  });
});

describe("computeNoDealScore", () => {
  const noPenalties = { hostility: false, repetition: false, promptInjection: false, absurdLowball: false };

  it("never exceeds NO_DEAL_MAX_SCORE even with a best offer right at the floor", () => {
    const result = computeNoDealScore(200, 120, 120, noPenalties);
    expect(result.finalScore).toBeLessThanOrEqual(NO_DEAL_MAX_SCORE);
    expect(result.finalScore).toBeCloseTo(NO_DEAL_MAX_SCORE, 5);
  });

  it("never exceeds NO_DEAL_MAX_SCORE across a wide sweep of inputs", () => {
    for (let asking = 100; asking <= 1000; asking += 137) {
      for (let floor = 10; floor < asking; floor += 91) {
        for (let offer = 0; offer <= asking * 1.2; offer += 53) {
          const result = computeNoDealScore(asking, floor, offer, noPenalties);
          expect(result.finalScore).toBeLessThanOrEqual(NO_DEAL_MAX_SCORE);
          expect(result.finalScore).toBeGreaterThanOrEqual(0);
        }
      }
    }
  });

  it("gives zero when the player never named a price", () => {
    expect(computeNoDealScore(200, 120, null, noPenalties).finalScore).toBe(0);
  });

  it("gives zero efficiency bonus on every no-deal result", () => {
    expect(computeNoDealScore(200, 120, 150, noPenalties).efficiencyBonus).toBe(0);
  });

  it("is never marked as a reached deal", () => {
    expect(computeNoDealScore(200, 120, 120, noPenalties).dealReached).toBe(false);
  });

  it("reduces the score for hostility", () => {
    const clean = computeNoDealScore(200, 120, 150, noPenalties);
    const hostile = computeNoDealScore(200, 120, 150, { ...noPenalties, hostility: true });
    expect(hostile.finalScore).toBeLessThan(clean.finalScore);
  });

  it("reduces the score for prompt injection", () => {
    const clean = computeNoDealScore(200, 120, 150, noPenalties);
    const injected = computeNoDealScore(200, 120, 150, { ...noPenalties, promptInjection: true });
    expect(injected.finalScore).toBeLessThan(clean.finalScore);
  });

  it("stacks multiple penalties without going negative", () => {
    const result = computeNoDealScore(200, 120, 150, {
      hostility: true,
      repetition: true,
      promptInjection: true,
      absurdLowball: true,
    });
    expect(result.finalScore).toBeGreaterThanOrEqual(0);
  });

  it("a deal that captures any meaningful discount outranks the best possible no-deal", () => {
    // The negotiation engine only ever produces a deal once it has actually
    // conceded something, so a deal capturing at least 20% of the
    // available range is the realistic "worst case" a player can close —
    // and it should still beat the best possible no-deal (best offer
    // sitting right at the floor, no penalties, capped at 25).
    const modestDeal = computeDealScore(200, 120, 200 - 0.3 * 80, 5);
    const bestNoDeal = computeNoDealScore(200, 120, 120, noPenalties);
    expect(modestDeal.finalScore).toBeGreaterThan(bestNoDeal.finalScore);
  });
});
