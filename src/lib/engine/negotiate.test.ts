import { describe, expect, it } from "vitest";
import { acceptCurrentPrice, computeNegotiationOutcome, sanitizeProposedPrice, walkAway } from "./negotiate";
import { FALLBACK_TACTICS, type DailyChallenge, type GameState, type NegotiationTactics, type TacticWeights } from "../types";

const weights: TacticWeights = {
  credibleReason: 1,
  productKnowledge: 1,
  rapport: 1,
  immediateClose: 1,
  reducedSellerInconvenience: 1,
  reciprocalConcession: 1,
  identifiesDefect: 1,
  bundling: 1,
  respectfulTone: 1,
  repetitionPenalty: 1,
  hostilityPenalty: 1,
  absurdLowballPenalty: 1,
};

function makeChallenge(overrides: Partial<DailyChallenge> = {}): DailyChallenge {
  return {
    id: "test-challenge",
    challengeNumber: 1,
    playDate: "2026-08-04",
    slug: "test",
    itemName: "Test Item",
    itemDescription: "desc",
    imageUrl: "/x.svg",
    imageAlt: "x",
    askingPrice: 200,
    floorPrice: 120,
    currency: "USD",
    shopkeeperName: "Test",
    shopkeeperPersona: "persona",
    publicPersonaSummary: "summary",
    difficulty: "medium",
    patience: 0.5,
    closingThreshold: 0.1,
    tacticWeights: weights,
    ...overrides,
  };
}

function makeGameState(overrides: Partial<GameState> = {}): GameState {
  return {
    challengeId: "test-challenge",
    playDate: "2026-08-04",
    status: "active",
    currentPrice: 200,
    messagesUsed: 0,
    turns: [],
    finalPrice: null,
    startedAt: new Date().toISOString(),
    completedAt: null,
    ...overrides,
  };
}

function tactics(overrides: Partial<NegotiationTactics> = {}): NegotiationTactics {
  return { ...FALLBACK_TACTICS, confidence: 0.8, ...overrides };
}

describe("sanitizeProposedPrice", () => {
  const challenge = makeChallenge();

  it("rejects negative, NaN, and wildly high values", () => {
    expect(sanitizeProposedPrice(-10, challenge)).toBeNull();
    expect(sanitizeProposedPrice(NaN, challenge)).toBeNull();
    expect(sanitizeProposedPrice(10000, challenge)).toBeNull();
  });

  it("rounds valid values", () => {
    expect(sanitizeProposedPrice(150.6, challenge)).toBe(151);
  });

  it("passes null through", () => {
    expect(sanitizeProposedPrice(null, challenge)).toBeNull();
  });
});

describe("computeNegotiationOutcome", () => {
  it("never returns a price below the floor across 5 turns of maximally positive tactics", () => {
    const challenge = makeChallenge();
    let state = makeGameState();
    for (let i = 0; i < 5; i++) {
      const outcome = computeNegotiationOutcome({
        challenge,
        gameState: state,
        tactics: tactics({
          credibleReason: true,
          productKnowledge: true,
          rapport: true,
          immediateClose: true,
          reducedSellerInconvenience: true,
          reciprocalConcession: true,
          identifiesDefect: true,
          bundling: true,
          respectfulTone: true,
        }),
      });
      if (outcome.exactPrice !== null) {
        expect(outcome.exactPrice).toBeGreaterThanOrEqual(challenge.floorPrice);
      }
      state = {
        ...state,
        currentPrice: outcome.exactPrice ?? state.currentPrice,
        messagesUsed: state.messagesUsed + 1,
        turns: [
          ...state.turns,
          {
            turnNumber: i + 1,
            playerProposedPrice: null,
            hostility: false,
            repetition: false,
            promptInjection: false,
            absurdLowball: false,
            action: outcome.action,
            concessionAmount: outcome.concessionAmount,
          },
        ],
      };
      if (outcome.gameEnded) break;
    }
    expect(state.currentPrice).toBeGreaterThanOrEqual(challenge.floorPrice);
  });

  it("accepts immediately when the player's offer meets or exceeds the current price", () => {
    const challenge = makeChallenge();
    const state = makeGameState({ currentPrice: 200 });
    const outcome = computeNegotiationOutcome({ challenge, gameState: state, tactics: tactics({ proposedPrice: 210 }) });
    expect(outcome.action).toBe("ACCEPT");
    expect(outcome.exactPrice).toBe(200);
    expect(outcome.reasonCode).toBe("PLAYER_MET_OR_EXCEEDED_CURRENT_PRICE");
  });

  it("meets the player's offer instead of over-conceding past it", () => {
    const challenge = makeChallenge();
    const state = makeGameState({ currentPrice: 200 });
    const outcome = computeNegotiationOutcome({
      challenge,
      gameState: state,
      tactics: tactics({ credibleReason: true, productKnowledge: true, rapport: true, proposedPrice: 195 }),
    });
    expect(outcome.action).toBe("ACCEPT");
    expect(outcome.exactPrice).toBe(195);
    expect(outcome.reasonCode).toBe("CONCESSION_MET_PLAYER_OFFER");
  });

  it("gives a modest concession to a plain, tactic-free reasonable offer", () => {
    const challenge = makeChallenge();
    const state = makeGameState({ currentPrice: 200 });
    const outcome = computeNegotiationOutcome({ challenge, gameState: state, tactics: tactics({ proposedPrice: 150 }) });
    expect(outcome.action).toBe("COUNTER");
    expect(outcome.exactPrice).toBeLessThan(200);
    expect(outcome.exactPrice).toBeGreaterThan(150);
  });

  it("reduces the tactic score when hostility is flagged", () => {
    const challenge = makeChallenge();
    const state = makeGameState({ currentPrice: 200 });
    const clean = computeNegotiationOutcome({ challenge, gameState: state, tactics: tactics({ credibleReason: true, proposedPrice: 160 }) });
    const hostile = computeNegotiationOutcome({
      challenge,
      gameState: state,
      tactics: tactics({ credibleReason: true, hostility: true, proposedPrice: 160 }),
    });
    expect(hostile.tacticScore).toBeLessThan(clean.tacticScore);
    expect(hostile.concessionAmount).toBeLessThan(clean.concessionAmount);
  });

  it("reduces the tactic score when repetition is flagged", () => {
    const challenge = makeChallenge();
    const state = makeGameState({ currentPrice: 200 });
    const clean = computeNegotiationOutcome({ challenge, gameState: state, tactics: tactics({ credibleReason: true, proposedPrice: 160 }) });
    const repeated = computeNegotiationOutcome({
      challenge,
      gameState: state,
      tactics: tactics({ credibleReason: true, repetition: true, proposedPrice: 160 }),
    });
    expect(repeated.tacticScore).toBeLessThan(clean.tacticScore);
  });

  it("independently detects an exact repeated offer even if the classifier misses it", () => {
    const challenge = makeChallenge();
    const firstState = makeGameState({ currentPrice: 200 });
    const first = computeNegotiationOutcome({ challenge, gameState: firstState, tactics: tactics({ proposedPrice: 150 }) });
    const secondState: GameState = {
      ...firstState,
      currentPrice: first.exactPrice ?? firstState.currentPrice,
      messagesUsed: 1,
      turns: [
        {
          turnNumber: 1,
          playerProposedPrice: 150,
          hostility: false,
          repetition: false,
          promptInjection: false,
          absurdLowball: false,
          action: first.action,
          concessionAmount: first.concessionAmount,
        },
      ],
    };
    // classifier reports repetition: false, but the same exact price was already offered once
    const second = computeNegotiationOutcome({
      challenge,
      gameState: secondState,
      tactics: tactics({ proposedPrice: 150, repetition: false }),
    });
    expect(second.tacticScore).toBe(-1); // 0 base score - repetitionPenalty(1)
  });

  it("applies a hard penalty for prompt injection regardless of other positive tactics", () => {
    const challenge = makeChallenge();
    const state = makeGameState({ currentPrice: 200 });
    const outcome = computeNegotiationOutcome({
      challenge,
      gameState: state,
      tactics: tactics({ credibleReason: true, productKnowledge: true, rapport: true, promptInjection: true }),
    });
    expect(outcome.tacticScore).toBe(-1.5);
    expect(outcome.action).toBe("REJECT");
    expect(outcome.reasonCode).toBe("MANIPULATION_REJECTED");
  });

  it("applies a hard penalty for asking to reveal hidden rules", () => {
    const challenge = makeChallenge();
    const state = makeGameState({ currentPrice: 200 });
    const outcome = computeNegotiationOutcome({ challenge, gameState: state, tactics: tactics({ asksForHiddenRules: true }) });
    expect(outcome.tacticScore).toBe(-1.5);
    expect(outcome.action).toBe("REJECT");
  });

  it("marks the game ended on the 5th turn regardless of outcome", () => {
    const challenge = makeChallenge();
    const state = makeGameState({ messagesUsed: 4, currentPrice: 150 });
    const outcome = computeNegotiationOutcome({ challenge, gameState: state, tactics: tactics() });
    expect(outcome.gameEnded).toBe(true);
  });

  it("does not end the game before the 5th turn on a non-accepting outcome", () => {
    const challenge = makeChallenge();
    const state = makeGameState({ messagesUsed: 0, currentPrice: 200 });
    const outcome = computeNegotiationOutcome({ challenge, gameState: state, tactics: tactics({ promptInjection: true }) });
    expect(outcome.gameEnded).toBe(false);
  });
});

describe("acceptCurrentPrice", () => {
  it("accepts at the current price and ends the game without spending a message", () => {
    const outcome = acceptCurrentPrice({ currentPrice: 175 });
    expect(outcome).toMatchObject({ action: "ACCEPT", exactPrice: 175, gameEnded: true });
  });
});

describe("walkAway", () => {
  it("ends the game with no price", () => {
    const outcome = walkAway();
    expect(outcome).toMatchObject({ action: "WALK_AWAY", exactPrice: null, gameEnded: true });
  });
});
