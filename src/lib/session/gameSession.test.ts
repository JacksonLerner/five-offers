import { describe, expect, it } from "vitest";
import { acceptDeal, getResults, startGame, submitMessage, walkAwayFromGame } from "./gameSession";

// Fixed instant so every test hits the same daily challenge regardless of
// when the suite actually runs. 12:00 UTC is safely within the same
// America/New_York calendar day.
const TEST_DATE = new Date("2026-08-04T12:00:00Z");

describe("game session flow", () => {
  it("starts a fresh game without exposing the floor price, persona, or tactic weights", () => {
    const result = startGame(null, TEST_DATE);
    expect(result.ok).toBe(true);
    expect(result.gameState.status).toBe("active");
    expect(result.gameState.messagesUsed).toBe(0);
    expect(result.gameState.messagesRemaining).toBe(5);
    expect(result.challenge).not.toHaveProperty("floorPrice");
    expect(result.challenge).not.toHaveProperty("shopkeeperPersona");
    expect(result.challenge).not.toHaveProperty("tacticWeights");
  });

  it("resumes an in-progress session from its cookie instead of resetting it", async () => {
    const started = startGame(null, TEST_DATE);
    const afterMessage = await submitMessage(started.cookieValue, "Would you take a lower price?", 1, TEST_DATE);
    expect(afterMessage.ok).toBe(true);
    if (!afterMessage.ok) return;

    const resumed = startGame(afterMessage.cookieValue, TEST_DATE);
    expect(resumed.gameState.messagesUsed).toBe(1);
    expect(resumed.gameState.turns).toHaveLength(1);
  });

  it("advances messagesUsed and returns a shopkeeper reply on a valid turn", async () => {
    const started = startGame(null, TEST_DATE);
    const result = await submitMessage(
      started.cookieValue,
      "I noticed a small scratch, would you take a lower price for it?",
      1,
      TEST_DATE
    );
    expect(result.ok).toBe(true);
    if (!result.ok) return;
    expect(result.gameState.messagesUsed).toBe(1);
    expect(result.gameState.turns[0].shopkeeperDialogue.length).toBeGreaterThan(0);
  });

  it("rejects an empty message", async () => {
    const started = startGame(null, TEST_DATE);
    const result = await submitMessage(started.cookieValue, "   ", 1, TEST_DATE);
    expect(result.ok).toBe(false);
  });

  it("rejects a message over the 300 character limit", async () => {
    const started = startGame(null, TEST_DATE);
    const result = await submitMessage(started.cookieValue, "a".repeat(301), 1, TEST_DATE);
    expect(result.ok).toBe(false);
  });

  it("rejects a message with no active game for that cookie", async () => {
    const result = await submitMessage(null, "hello", 1, TEST_DATE);
    expect(result.ok).toBe(false);
  });

  it("ends the game after 5 messages and rejects a 6th", async () => {
    let cookie: string | null = startGame(null, TEST_DATE).cookieValue;
    for (let i = 1; i <= 5; i++) {
      const result = await submitMessage(cookie, `Offer number ${i}, please consider it`, i, TEST_DATE);
      expect(result.ok).toBe(true);
      if (!result.ok) return;
      cookie = result.cookieValue;
      if (i < 5) expect(result.gameState.status).toBe("active");
    }

    const finalState = startGame(cookie, TEST_DATE).gameState;
    expect(finalState.status).not.toBe("active");
    expect(finalState.messagesUsed).toBe(5);

    const sixth = await submitMessage(cookie, "One more try", 6, TEST_DATE);
    expect(sixth.ok).toBe(false);
  });

  it("lets the player accept the current standing price without spending an extra message", async () => {
    const started = startGame(null, TEST_DATE);
    const afterMessage = await submitMessage(started.cookieValue, "Would you take a lower price, please?", 1, TEST_DATE);
    expect(afterMessage.ok).toBe(true);
    if (!afterMessage.ok) return;
    const messagesUsedBeforeAccept = afterMessage.gameState.messagesUsed;

    const accepted = acceptDeal(afterMessage.cookieValue, TEST_DATE);
    expect(accepted.ok).toBe(true);
    if (!accepted.ok) return;
    expect(accepted.gameState.status).toBe("deal");
    expect(accepted.gameState.messagesUsed).toBe(messagesUsedBeforeAccept);
  });

  it("rejects accepting before any offer has been made", () => {
    const started = startGame(null, TEST_DATE);
    const result = acceptDeal(started.cookieValue, TEST_DATE);
    expect(result.ok).toBe(false);
  });

  it("lets the player walk away, ending the game with no deal", async () => {
    const started = startGame(null, TEST_DATE);
    const afterMessage = await submitMessage(started.cookieValue, "Would you take a lower price, please?", 1, TEST_DATE);
    expect(afterMessage.ok).toBe(true);
    if (!afterMessage.ok) return;

    const walked = walkAwayFromGame(afterMessage.cookieValue, TEST_DATE);
    expect(walked.ok).toBe(true);
    if (!walked.ok) return;
    expect(walked.gameState.status).toBe("walked_away");
  });

  it("rejects further actions once a game has ended", async () => {
    const started = startGame(null, TEST_DATE);
    const walked = walkAwayFromGame(started.cookieValue, TEST_DATE);
    expect(walked.ok).toBe(true);
    if (!walked.ok) return;

    const anotherMessage = await submitMessage(walked.cookieValue, "One more try", undefined, TEST_DATE);
    expect(anotherMessage.ok).toBe(false);
    expect(acceptDeal(walked.cookieValue, TEST_DATE).ok).toBe(false);
  });

  it("treats a retried request for an already-processed turn as a no-op instead of double-processing it", async () => {
    const started = startGame(null, TEST_DATE);
    const first = await submitMessage(started.cookieValue, "Would you take a lower price, please?", 1, TEST_DATE);
    expect(first.ok).toBe(true);
    if (!first.ok) return;

    // Client already has the post-turn cookie (messagesUsed = 1) but
    // fires the turn-1 request again — e.g. a duplicate submit before the
    // UI disabled the button.
    const retried = await submitMessage(first.cookieValue, "A completely different message", 1, TEST_DATE);
    expect(retried.ok).toBe(true);
    if (!retried.ok) return;
    expect(retried.gameState.messagesUsed).toBe(first.gameState.messagesUsed);
    expect(retried.gameState.turns).toEqual(first.gameState.turns);
  });

  it("rejects an out-of-order turn number", async () => {
    const started = startGame(null, TEST_DATE);
    const result = await submitMessage(started.cookieValue, "hello", 3, TEST_DATE);
    expect(result.ok).toBe(false);
  });

  it("hides the floor price before the game ends and reveals it after", async () => {
    const started = startGame(null, TEST_DATE);
    expect(started.challenge).not.toHaveProperty("floorPrice");

    const walked = walkAwayFromGame(started.cookieValue, TEST_DATE);
    expect(walked.ok).toBe(true);
    if (!walked.ok) return;

    const results = getResults(walked.cookieValue, TEST_DATE);
    expect(results.ok).toBe(true);
    if (!results.ok) return;
    expect(typeof results.results.floorPrice).toBe("number");
  });

  it("refuses to return results before the game has ended", () => {
    const started = startGame(null, TEST_DATE);
    const results = getResults(started.cookieValue, TEST_DATE);
    expect(results.ok).toBe(false);
  });

  it("never lets the price drop below the floor across a full 5-message negotiation", async () => {
    let cookie: string | null = startGame(null, TEST_DATE).cookieValue;
    for (let i = 1; i <= 5; i++) {
      const result = await submitMessage(
        cookie,
        "I know this model well, there's some wear on it, would you take a lower price? I can pick it up today.",
        i,
        TEST_DATE
      );
      if (!result.ok) break;
      cookie = result.cookieValue;
      expect(result.gameState.currentPrice).toBeGreaterThan(0);
      if (result.gameState.status !== "active") break;
    }

    const results = getResults(cookie, TEST_DATE);
    expect(results.ok).toBe(true);
    if (!results.ok) return;
    if (results.results.finalPrice !== null) {
      expect(results.results.finalPrice).toBeGreaterThanOrEqual(results.results.floorPrice);
    }
  });
});
