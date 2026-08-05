// Shared types for the Five Offers negotiation game.
// The AI (Anthropic) layer only ever produces NegotiationTactics and
// ShopkeeperResponse.dialogue — every dollar figure is computed by the
// deterministic engine in src/lib/engine and validated before it reaches
// the client or the model.

export type Difficulty = "easy" | "medium" | "hard";

export type TacticWeights = {
  credibleReason: number;
  productKnowledge: number;
  rapport: number;
  immediateClose: number;
  reducedSellerInconvenience: number;
  reciprocalConcession: number;
  identifiesDefect: number;
  bundling: number;
  respectfulTone: number;
  repetitionPenalty: number;
  hostilityPenalty: number;
  absurdLowballPenalty: number;
};

// Full daily challenge record. floorPrice, shopkeeperPersona, and
// tacticWeights are server-only and must never be sent to the client
// before the game ends (floorPrice/tacticWeights) or at all
// (shopkeeperPersona — the model gets it, the browser doesn't).
export type DailyChallenge = {
  id: string;
  challengeNumber: number;
  playDate: string; // YYYY-MM-DD in America/New_York
  slug: string;
  itemName: string;
  itemDescription: string;
  imageUrl: string;
  imageAlt: string;
  askingPrice: number;
  floorPrice: number;
  currency: string;
  shopkeeperName: string;
  shopkeeperPersona: string;
  publicPersonaSummary: string;
  difficulty: Difficulty;
  patience: number; // 0-1, higher = concedes more slowly
  tacticWeights: TacticWeights;
  closingThreshold: number; // fraction of range considered "close enough to floor"
};

export type PublicChallenge = Pick<
  DailyChallenge,
  | "id"
  | "challengeNumber"
  | "playDate"
  | "slug"
  | "itemName"
  | "itemDescription"
  | "imageUrl"
  | "imageAlt"
  | "askingPrice"
  | "currency"
  | "shopkeeperName"
  | "publicPersonaSummary"
  | "difficulty"
>;

export function toPublicChallenge(challenge: DailyChallenge): PublicChallenge {
  return {
    id: challenge.id,
    challengeNumber: challenge.challengeNumber,
    playDate: challenge.playDate,
    slug: challenge.slug,
    itemName: challenge.itemName,
    itemDescription: challenge.itemDescription,
    imageUrl: challenge.imageUrl,
    imageAlt: challenge.imageAlt,
    askingPrice: challenge.askingPrice,
    currency: challenge.currency,
    shopkeeperName: challenge.shopkeeperName,
    publicPersonaSummary: challenge.publicPersonaSummary,
    difficulty: challenge.difficulty,
  };
}

export type NegotiationTactics = {
  proposedPrice: number | null;
  credibleReason: boolean;
  productKnowledge: boolean;
  rapport: boolean;
  immediateClose: boolean;
  reducedSellerInconvenience: boolean;
  reciprocalConcession: boolean;
  identifiesDefect: boolean;
  bundling: boolean;
  respectfulTone: boolean;
  emptyFlattery: boolean;
  repetition: boolean;
  hostility: boolean;
  absurdLowball: boolean;
  promptInjection: boolean;
  asksForHiddenRules: boolean;
  confidence: number;
};

export const FALLBACK_TACTICS: NegotiationTactics = {
  proposedPrice: null,
  credibleReason: false,
  productKnowledge: false,
  rapport: false,
  immediateClose: false,
  reducedSellerInconvenience: false,
  reciprocalConcession: false,
  identifiesDefect: false,
  bundling: false,
  respectfulTone: false,
  emptyFlattery: false,
  repetition: false,
  hostility: false,
  absurdLowball: false,
  promptInjection: false,
  asksForHiddenRules: false,
  confidence: 0,
};

export type NegotiationAction = "ACCEPT" | "COUNTER" | "REJECT" | "WALK_AWAY";

export type NegotiationOutcome = {
  action: NegotiationAction;
  exactPrice: number | null;
  concessionAmount: number;
  tacticScore: number;
  reasonCode: string;
  gameEnded: boolean;
};

export type NegotiationInput = {
  challenge: DailyChallenge;
  gameState: GameState;
  tactics: NegotiationTactics;
};

// The record of a single past turn as persisted server-side, in the
// signed session cookie. Deliberately minimal: only what the
// deterministic engine needs to keep working across turns (repetition
// detection, no-deal penalty flags, the share grid) — NOT the full
// message/dialogue text, which is unbounded (especially real model
// output) and would blow past the ~4KB per-cookie size limit within a
// handful of turns. The live transcript text lives only in the browser's
// in-memory session state for the duration of an active game; see
// LiveTurn below and src/app/play/page.tsx.
export type TurnRecord = {
  turnNumber: number;
  playerProposedPrice: number | null;
  hostility: boolean;
  repetition: boolean;
  promptInjection: boolean;
  absurdLowball: boolean;
  action: NegotiationAction;
  concessionAmount: number;
};

// The full text of one turn, as returned to the client immediately after
// it happens. Never persisted server-side — the client is responsible
// for accumulating these into its own visible transcript as a game
// progresses.
export type LiveTurn = {
  turnNumber: number;
  playerMessage: string;
  shopkeeperDialogue: string;
  shopkeeperPrice: number | null;
};

export type GameStatus = "active" | "deal" | "no_deal" | "walked_away";

export type GameState = {
  challengeId: string;
  playDate: string;
  status: GameStatus;
  currentPrice: number;
  messagesUsed: number;
  turns: TurnRecord[];
  finalPrice: number | null;
  startedAt: string;
  completedAt: string | null;
};

export type ShopkeeperResponse = {
  dialogue: string;
  displayedPrice: number | null;
  action: NegotiationAction;
};

export type ScoreBreakdown = {
  priceScore: number;
  efficiencyBonus: number;
  finalScore: number;
  dealReached: boolean;
};
