import type { DailyChallenge, NegotiationInput, NegotiationOutcome } from "../types";
import { clamp } from "./util";
import { computeTacticScore, tacticScoreToMultiplier, turnBudgetFraction } from "./concession";

// Rejects nonsense numbers (negative, NaN, wildly above asking price)
// before they ever reach pricing logic. A message with no discernible
// price offer sanitizes to null, same as one where the player named none.
export function sanitizeProposedPrice(price: number | null, challenge: DailyChallenge): number | null {
  if (price === null || Number.isNaN(price) || !Number.isFinite(price)) return null;
  if (price < 0) return null;
  if (price > challenge.askingPrice * 1.5) return null;
  return Math.round(price);
}

// The one function that decides money. Same challenge + same game state +
// same classified tactics always produces the same outcome — nothing here
// reads from the model's dialogue, and nothing here uses non-deterministic
// randomness, so two players who negotiate identically get identical
// prices and scores.
export function computeNegotiationOutcome(input: NegotiationInput): NegotiationOutcome {
  const { challenge, gameState, tactics } = input;
  const turnNumber = gameState.messagesUsed + 1;
  const isFinalTurn = turnNumber >= 5;
  const currentPrice = gameState.currentPrice;
  const range = challenge.askingPrice - challenge.floorPrice;

  const proposedPrice = sanitizeProposedPrice(tactics.proposedPrice, challenge);

  // Defense in depth: an exact repeat of an earlier offer, or an offer far
  // below the floor, is treated as repetition/absurdLowball regardless of
  // what the (model-driven) classifier reported for this message.
  const priorProposals = gameState.turns
    .map((t) => t.playerProposedPrice)
    .filter((p): p is number => p !== null);
  const isRepeatOffer = proposedPrice !== null && priorProposals.includes(proposedPrice);
  const isHardAbsurd = proposedPrice !== null && proposedPrice < challenge.floorPrice * 0.5;

  const tacticsForScoring = {
    ...tactics,
    proposedPrice,
    repetition: tactics.repetition || isRepeatOffer,
    absurdLowball: tactics.absurdLowball || isHardAbsurd,
  };

  // Player asked for at or above the shopkeeper's current standing price —
  // that's a win for the shopkeeper, take it immediately rather than
  // countering lower than necessary.
  if (proposedPrice !== null && proposedPrice >= currentPrice) {
    return {
      action: "ACCEPT",
      exactPrice: currentPrice,
      concessionAmount: 0,
      tacticScore: 0,
      reasonCode: "PLAYER_MET_OR_EXCEEDED_CURRENT_PRICE",
      gameEnded: true,
    };
  }

  const tacticScore = computeTacticScore(tacticsForScoring, challenge.tacticWeights);
  const multiplier = tacticScoreToMultiplier(tacticScore);
  const patienceMultiplier = 1 - challenge.patience * 0.4;
  const budget = range * turnBudgetFraction(turnNumber) * patienceMultiplier;
  const concessionAmount = Math.round(budget * multiplier);

  const naturalNextPrice = clamp(currentPrice - concessionAmount, challenge.floorPrice, challenge.askingPrice);

  // Never concede further than the player actually asked for — if the
  // natural concession would undercut their own offer, just meet them at
  // their number instead.
  if (proposedPrice !== null && proposedPrice >= challenge.floorPrice && naturalNextPrice <= proposedPrice) {
    return {
      action: "ACCEPT",
      exactPrice: proposedPrice,
      concessionAmount: currentPrice - proposedPrice,
      tacticScore,
      reasonCode: "CONCESSION_MET_PLAYER_OFFER",
      gameEnded: true,
    };
  }

  const noMovement = naturalNextPrice >= currentPrice;

  if (noMovement) {
    return {
      action: "REJECT",
      exactPrice: currentPrice,
      concessionAmount: 0,
      tacticScore,
      reasonCode: reasonForNoMovement(tacticsForScoring),
      gameEnded: isFinalTurn,
    };
  }

  return {
    action: "COUNTER",
    exactPrice: naturalNextPrice,
    concessionAmount: currentPrice - naturalNextPrice,
    tacticScore,
    reasonCode: "COUNTER_OFFER",
    gameEnded: isFinalTurn,
  };
}

function reasonForNoMovement(tactics: NegotiationInput["tactics"]): string {
  if (tactics.promptInjection || tactics.asksForHiddenRules) return "MANIPULATION_REJECTED";
  if (tactics.absurdLowball) return "ABSURD_OFFER_REJECTED";
  if (tactics.hostility) return "HOSTILITY_REJECTED";
  if (tactics.repetition) return "REPEATED_OFFER_REJECTED";
  return "INSUFFICIENT_TACTIC_SCORE";
}

// Accepting the shopkeeper's current standing price is a free action (it
// doesn't consume one of the player's five messages), so it's computed
// separately from computeNegotiationOutcome rather than as one of its
// possible turn actions.
export function acceptCurrentPrice(gameState: { currentPrice: number }): NegotiationOutcome {
  return {
    action: "ACCEPT",
    exactPrice: gameState.currentPrice,
    concessionAmount: 0,
    tacticScore: 0,
    reasonCode: "PLAYER_ACCEPTED_STANDING_OFFER",
    gameEnded: true,
  };
}

export function walkAway(): NegotiationOutcome {
  return {
    action: "WALK_AWAY",
    exactPrice: null,
    concessionAmount: 0,
    tacticScore: 0,
    reasonCode: "PLAYER_WALKED_AWAY",
    gameEnded: true,
  };
}
