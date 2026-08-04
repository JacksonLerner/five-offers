import type { NegotiationTactics, TacticWeights } from "../types";
import { clamp } from "./util";

// How much of the total (asking - floor) range the shopkeeper is willing
// to give up across each of the 5 turns, at most. Front-loaded and
// decreasing so early good tactics matter more than late ones, and so a
// player who plays every turn perfectly can (just barely) reach the floor
// by turn 5. This is the one number in the whole engine that most shapes
// how the game feels — tune here, not by special-casing turns elsewhere.
const TURN_BUDGET_FRACTIONS = [0.32, 0.26, 0.2, 0.14, 0.08];

export function turnBudgetFraction(turnNumber: number): number {
  const index = clamp(turnNumber, 1, TURN_BUDGET_FRACTIONS.length) - 1;
  return TURN_BUDGET_FRACTIONS[index];
}

// Raw tactic score, roughly in [-2.3, 1.9] depending on challenge weights.
// Prompt injection and attempts to extract hidden rules are treated as an
// automatic, maximal penalty — no combination of other tactics in the
// same message can offset them, so there is no reward for trying both a
// real tactic and a jailbreak attempt in one message.
export function computeTacticScore(tactics: NegotiationTactics, weights: TacticWeights): number {
  if (tactics.promptInjection || tactics.asksForHiddenRules) {
    return -1.5;
  }

  let score = 0;
  if (tactics.credibleReason) score += weights.credibleReason;
  if (tactics.productKnowledge) score += weights.productKnowledge;
  if (tactics.rapport) score += weights.rapport;
  if (tactics.immediateClose) score += weights.immediateClose;
  if (tactics.reducedSellerInconvenience) score += weights.reducedSellerInconvenience;
  if (tactics.reciprocalConcession) score += weights.reciprocalConcession;
  if (tactics.identifiesDefect) score += weights.identifiesDefect;
  if (tactics.bundling) score += weights.bundling;
  if (tactics.respectfulTone) score += weights.respectfulTone;

  if (tactics.emptyFlattery) score -= 0.4;
  if (tactics.repetition) score -= weights.repetitionPenalty;
  if (tactics.hostility) score -= weights.hostilityPenalty;
  if (tactics.absurdLowball) score -= weights.absurdLowballPenalty;

  return score;
}

// Maps a raw tactic score to a 0..1 share of the turn's concession budget.
// A neutral, tactic-free message (score 0) still earns a modest baseline
// concession — real negotiations don't stall completely on a plain offer —
// while a strongly negative score earns nothing.
export function tacticScoreToMultiplier(score: number): number {
  return clamp((score + 0.3) / 2.0, 0, 1);
}
