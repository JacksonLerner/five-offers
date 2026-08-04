import { describe, expect, it } from "vitest";
import { FALLBACK_TACTICS } from "../types";
import { negotiationTacticsSchema, shopkeeperResponseSchema } from "./schemas";

describe("negotiationTacticsSchema", () => {
  const valid = { ...FALLBACK_TACTICS, proposedPrice: 150, confidence: 0.8 };

  it("accepts a fully valid object", () => {
    expect(negotiationTacticsSchema.safeParse(valid).success).toBe(true);
  });

  it("rejects missing fields", () => {
    expect(negotiationTacticsSchema.safeParse({ proposedPrice: 100 }).success).toBe(false);
  });

  it("rejects confidence outside 0-1", () => {
    expect(negotiationTacticsSchema.safeParse({ ...valid, confidence: 1.5 }).success).toBe(false);
    expect(negotiationTacticsSchema.safeParse({ ...valid, confidence: -0.1 }).success).toBe(false);
  });

  it("rejects a boolean field sent as a string", () => {
    expect(negotiationTacticsSchema.safeParse({ ...valid, hostility: "true" }).success).toBe(false);
  });

  it("allows proposedPrice to be null", () => {
    expect(negotiationTacticsSchema.safeParse({ ...valid, proposedPrice: null }).success).toBe(true);
  });
});

describe("shopkeeperResponseSchema", () => {
  const valid = { dialogue: "Sounds good, deal.", displayedPrice: 150, action: "ACCEPT" as const };

  it("accepts a fully valid object", () => {
    expect(shopkeeperResponseSchema.safeParse(valid).success).toBe(true);
  });

  it("rejects an invalid action value", () => {
    expect(shopkeeperResponseSchema.safeParse({ ...valid, action: "MAYBE" }).success).toBe(false);
  });

  it("rejects an empty dialogue string", () => {
    expect(shopkeeperResponseSchema.safeParse({ ...valid, dialogue: "" }).success).toBe(false);
  });

  it("allows displayedPrice to be null", () => {
    expect(shopkeeperResponseSchema.safeParse({ ...valid, displayedPrice: null }).success).toBe(true);
  });
});
