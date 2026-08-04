import { afterEach, describe, expect, it } from "vitest";
import { getAiProvider } from "./index";
import { mockProvider } from "./mockProvider";

describe("getAiProvider", () => {
  const original = process.env.ANTHROPIC_API_KEY;

  afterEach(() => {
    if (original === undefined) delete process.env.ANTHROPIC_API_KEY;
    else process.env.ANTHROPIC_API_KEY = original;
  });

  it("falls back to the mock provider when no API key is set", () => {
    delete process.env.ANTHROPIC_API_KEY;
    expect(getAiProvider()).toBe(mockProvider);
  });

  it("selects the real provider when an API key is present", () => {
    process.env.ANTHROPIC_API_KEY = "test-key";
    expect(getAiProvider()).not.toBe(mockProvider);
  });
});
