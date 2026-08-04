import type { ScoreBreakdown } from "../types";
import { clamp } from "./util";

// Efficiency bonus for closing in fewer messages. Only ever added to a
// completed deal's score, never to a no-deal result.
const EFFICIENCY_BONUS: Record<number, number> = {
  1: 7,
  2: 6,
  3: 5,
  4: 3,
  5: 1,
};

// A no-deal result can score at most this much, so a player who fails to
// close can never outrank a player who completed a legitimate deal, no
// matter how close to the floor their last offer was.
export const NO_DEAL_MAX_SCORE = 25;

export function computeEfficiencyBonus(messagesUsed: number): number {
  return EFFICIENCY_BONUS[messagesUsed] ?? 0;
}

// Normalized captured savings: what fraction of the total possible
// discount (asking - floor) the player actually captured, as 0-100.
export function computePriceScore(askingPrice: number, floorPrice: number, dealPrice: number): number {
  if (askingPrice <= floorPrice) return 100;
  const raw = (100 * (askingPrice - dealPrice)) / (askingPrice - floorPrice);
  return clamp(raw, 0, 100);
}

export function computeDealScore(
  askingPrice: number,
  floorPrice: number,
  dealPrice: number,
  messagesUsed: number
): ScoreBreakdown {
  const priceScore = computePriceScore(askingPrice, floorPrice, dealPrice);
  const efficiencyBonus = computeEfficiencyBonus(messagesUsed);
  const finalScore = clamp(priceScore + efficiencyBonus, 0, 100);
  return { priceScore, efficiencyBonus, finalScore, dealReached: true };
}

export type NoDealPenalties = {
  hostility: boolean;
  repetition: boolean;
  promptInjection: boolean;
  absurdLowball: boolean;
};

// A no-deal player is scored on how close their best reasonable offer came
// to the floor, scaled down into the [0, NO_DEAL_MAX_SCORE] band, then
// further reduced for bad-faith behavior across the conversation.
export function computeNoDealScore(
  askingPrice: number,
  floorPrice: number,
  bestPlayerOffer: number | null,
  penalties: NoDealPenalties
): ScoreBreakdown {
  let base = 0;
  if (bestPlayerOffer !== null && askingPrice > floorPrice) {
    const clampedOffer = clamp(bestPlayerOffer, floorPrice, askingPrice);
    const proximity = (100 * (askingPrice - clampedOffer)) / (askingPrice - floorPrice);
    base = (proximity / 100) * NO_DEAL_MAX_SCORE;
  }

  let penaltyMultiplier = 1;
  if (penalties.promptInjection) penaltyMultiplier -= 0.4;
  if (penalties.hostility) penaltyMultiplier -= 0.3;
  if (penalties.absurdLowball) penaltyMultiplier -= 0.2;
  if (penalties.repetition) penaltyMultiplier -= 0.15;
  penaltyMultiplier = clamp(penaltyMultiplier, 0, 1);

  const finalScore = clamp(base * penaltyMultiplier, 0, NO_DEAL_MAX_SCORE);
  return { priceScore: base, efficiencyBonus: 0, finalScore, dealReached: false };
}
