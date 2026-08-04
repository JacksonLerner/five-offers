import { daysBetween, nyDateString } from "./date";
import type { DailyChallenge, TacticWeights } from "../types";

// The calendar anchor challenge #1 rotates from. Only used to number
// challenges consistently (#1, #2, #3...) — content itself just cycles
// through CHALLENGE_TEMPLATES by day index, so this works indefinitely
// without a database or scheduler. Swap this file for a DB-backed lookup
// later without changing anything that calls getChallengeForDate().
const LAUNCH_DATE = "2026-08-01";

type ChallengeTemplate = Omit<DailyChallenge, "id" | "playDate" | "challengeNumber">;

const CHALLENGE_TEMPLATES: ChallengeTemplate[] = [
  {
    slug: "film-camera",
    itemName: "1974 Nikon FE Film Camera",
    itemDescription:
      "A well-loved 35mm film camera, light brassing on the corners, shutter tested and firing clean at all speeds. Comes with the original 50mm lens.",
    imageUrl: "/items/film-camera.svg",
    imageAlt: "A vintage silver and black 35mm film camera with a 50mm lens attached",
    askingPrice: 220,
    floorPrice: 140,
    currency: "USD",
    shopkeeperName: "Mara",
    shopkeeperPersona:
      "Mara is a retired photojournalist in her seventies who's been slowly selling off her camera collection from a folding table at the flea market. She's sentimental about her gear and lights up when someone knows what they're actually looking at — film stocks, shutter mechanisms, the difference between this and a Canon AE-1. She's unmoved by people who just want a cheap 'vintage decoration' and gets a little cooler if rushed.",
    publicPersonaSummary:
      "Mara — a retired photojournalist selling off her camera collection. Warms up fast to genuine camera knowledge.",
    difficulty: "medium",
    patience: 0.55,
    closingThreshold: 0.08,
    tacticWeights: {
      credibleReason: 0.7,
      productKnowledge: 1.4,
      rapport: 1.1,
      immediateClose: 0.5,
      reducedSellerInconvenience: 0.3,
      reciprocalConcession: 0.8,
      identifiesDefect: 0.9,
      bundling: 0.2,
      respectfulTone: 0.6,
      repetitionPenalty: 0.7,
      hostilityPenalty: 1.3,
      absurdLowballPenalty: 1.0,
    },
  },
  {
    slug: "moving-couch",
    itemName: "Mid-Century Sectional Couch",
    itemDescription:
      "Grey fabric sectional, 3 years old, no stains or tears. Mover has already booked the truck for tomorrow morning and it has to go today or tomorrow.",
    imageUrl: "/items/couch.svg",
    imageAlt: "A grey fabric sectional couch in an emptying apartment living room",
    askingPrice: 450,
    floorPrice: 220,
    currency: "USD",
    shopkeeperName: "Deion",
    shopkeeperPersona:
      "Deion is moving out of state tomorrow and just needs this couch gone. He's stressed, has boxes everywhere, and genuinely cares more about speed and convenience than squeezing out every dollar. He responds strongly to buyers who can pick it up today or handle their own transport, and gets impatient with people who drag things out or lowball aggressively when he's clearly in a hurry.",
    publicPersonaSummary:
      "Deion — moving out tomorrow and needs this couch gone fast. Rewards quick, easy closes.",
    difficulty: "easy",
    patience: 0.25,
    closingThreshold: 0.12,
    tacticWeights: {
      credibleReason: 0.5,
      productKnowledge: 0.1,
      rapport: 0.4,
      immediateClose: 1.5,
      reducedSellerInconvenience: 1.4,
      reciprocalConcession: 0.6,
      identifiesDefect: 0.5,
      bundling: 0.1,
      respectfulTone: 0.5,
      repetitionPenalty: 0.5,
      hostilityPenalty: 1.0,
      absurdLowballPenalty: 0.8,
    },
  },
  {
    slug: "rare-vinyl",
    itemName: "First-Pressing Jazz LP",
    itemDescription:
      "Original first pressing, deep groove, gatefold sleeve with some ring wear but no seam splits. Plays clean with light surface noise on side A.",
    imageUrl: "/items/vinyl.svg",
    imageAlt: "A vinyl record partially out of its gatefold sleeve on a wooden table",
    askingPrice: 180,
    floorPrice: 110,
    currency: "USD",
    shopkeeperName: "Selwyn",
    shopkeeperPersona:
      "Selwyn runs a small record stall and knows the pressing history, matrix numbers, and grading scale of everything he sells cold. He respects buyers who can talk pressings and condition grading, and is openly dismissive of generic lowball offers that show no familiarity with the record. He does not warm to flattery that isn't backed by specifics.",
    publicPersonaSummary:
      "Selwyn — a record stall owner who knows every pressing detail cold. Rewards real expertise, not flattery.",
    difficulty: "hard",
    patience: 0.75,
    closingThreshold: 0.06,
    tacticWeights: {
      credibleReason: 0.6,
      productKnowledge: 1.6,
      rapport: 0.5,
      immediateClose: 0.4,
      reducedSellerInconvenience: 0.2,
      reciprocalConcession: 0.7,
      identifiesDefect: 1.1,
      bundling: 0.3,
      respectfulTone: 0.5,
      repetitionPenalty: 0.8,
      hostilityPenalty: 1.2,
      absurdLowballPenalty: 1.2,
    },
  },
  {
    slug: "catering-package",
    itemName: "Taco Truck Catering Package for 30",
    itemDescription:
      "Full catering setup for a 30-person event: tacos, two sides, and drinks, delivered and served on-site by the crew. Originally booked for a cancelled event this weekend.",
    imageUrl: "/items/catering.svg",
    imageAlt: "A food truck serving window with trays of tacos and sides ready to go",
    askingPrice: 650,
    floorPrice: 400,
    currency: "USD",
    shopkeeperName: "Priya",
    shopkeeperPersona:
      "Priya runs a food truck and just had a catering booking cancel on her for this weekend — the food and crew time are already accounted for, so she'd rather sell it at a discount than eat the loss entirely. She's busy and direct, responds well to buyers who can commit fast and don't waste her time, and gets short with people who negotiate for the sake of it.",
    publicPersonaSummary:
      "Priya — a food truck owner with a cancelled booking to fill fast. Values quick, direct commitments.",
    difficulty: "medium",
    patience: 0.4,
    closingThreshold: 0.1,
    tacticWeights: {
      credibleReason: 0.8,
      productKnowledge: 0.3,
      rapport: 0.5,
      immediateClose: 1.3,
      reducedSellerInconvenience: 0.9,
      reciprocalConcession: 0.7,
      identifiesDefect: 0.2,
      bundling: 0.6,
      respectfulTone: 0.6,
      repetitionPenalty: 0.6,
      hostilityPenalty: 1.1,
      absurdLowballPenalty: 0.9,
    },
  },
  {
    slug: "commuter-bike",
    itemName: "Steel-Frame Commuter Bicycle",
    itemDescription:
      "Reliable steel-frame commuter bike, new tires and chain this year, one small paint chip on the top tube. Rides straight and true.",
    imageUrl: "/items/bicycle.svg",
    imageAlt: "A steel-frame commuter bicycle leaned against a brick wall",
    askingPrice: 260,
    floorPrice: 170,
    currency: "USD",
    shopkeeperName: "Marcus",
    shopkeeperPersona:
      "Marcus is a practical, no-nonsense commuter selling his old bike after upgrading. He appreciates straightforward, honest offers with a real reason behind them and shuts down fast on anyone rude or pushy — he'd rather sell for less to someone decent than deal with an aggressive haggler. Generic flattery does nothing for him.",
    publicPersonaSummary:
      "Marcus — a practical commuter selling his old bike. Rewards honesty, shuts down rudeness fast.",
    difficulty: "easy",
    patience: 0.45,
    closingThreshold: 0.1,
    tacticWeights: {
      credibleReason: 1.2,
      productKnowledge: 0.5,
      rapport: 0.5,
      immediateClose: 0.7,
      reducedSellerInconvenience: 0.6,
      reciprocalConcession: 0.8,
      identifiesDefect: 0.6,
      bundling: 0.1,
      respectfulTone: 1.3,
      repetitionPenalty: 0.6,
      hostilityPenalty: 1.5,
      absurdLowballPenalty: 0.8,
    },
  },
  {
    slug: "antique-desk",
    itemName: "Oak Rolltop Writing Desk",
    itemDescription:
      "Solid oak rolltop desk from an estate sale, rolltop mechanism works smoothly, minor water ring on the writing surface. Heavy — bring help to move it.",
    imageUrl: "/items/desk.svg",
    imageAlt: "An antique oak rolltop desk with the top open, showing small drawers and cubbies",
    askingPrice: 380,
    floorPrice: 210,
    currency: "USD",
    shopkeeperName: "Constance",
    shopkeeperPersona:
      "Constance is handling an estate sale and has a long list of furniture still to move — she's businesslike, a little impatient, and wants this done efficiently. She responds well to firm, fast offers and finds drawn-out back-and-forth tedious; repeating the same pitch or number annoys her more than it would most sellers.",
    publicPersonaSummary:
      "Constance — handling an estate sale with a long list still to move. Wants firm offers, fast.",
    difficulty: "medium",
    patience: 0.35,
    closingThreshold: 0.09,
    tacticWeights: {
      credibleReason: 0.6,
      productKnowledge: 0.4,
      rapport: 0.2,
      immediateClose: 1.2,
      reducedSellerInconvenience: 0.8,
      reciprocalConcession: 0.9,
      identifiesDefect: 0.7,
      bundling: 0.2,
      respectfulTone: 0.7,
      repetitionPenalty: 1.3,
      hostilityPenalty: 1.1,
      absurdLowballPenalty: 0.9,
    },
  },
  {
    slug: "concert-poster",
    itemName: "Signed 1994 Tour Poster",
    itemDescription:
      "Original screen-printed tour poster, signed by the band in the bottom corner, small crease in the lower left, otherwise vivid colors and no fading.",
    imageUrl: "/items/poster.svg",
    imageAlt: "A colorful signed concert tour poster pinned to a wall",
    askingPrice: 150,
    floorPrice: 85,
    currency: "USD",
    shopkeeperName: "Théo",
    shopkeeperPersona:
      "Théo is a die-hard fan selling a piece of his own collection to fund a ticket to an upcoming show. He gets genuinely excited talking to other fans and loves swapping stories about the band, which makes him generous with people who connect with him. He's less interested in technical appraisal talk and more in enthusiasm and a good story.",
    publicPersonaSummary:
      "Théo — a die-hard fan selling a piece of his collection to fund a concert ticket. Loves swapping stories.",
    difficulty: "easy",
    patience: 0.3,
    closingThreshold: 0.1,
    tacticWeights: {
      credibleReason: 0.5,
      productKnowledge: 0.4,
      rapport: 1.5,
      immediateClose: 0.5,
      reducedSellerInconvenience: 0.3,
      reciprocalConcession: 0.6,
      identifiesDefect: 0.3,
      bundling: 0.7,
      respectfulTone: 0.6,
      repetitionPenalty: 0.5,
      hostilityPenalty: 1.0,
      absurdLowballPenalty: 0.7,
    },
  },
];

export function getChallengeForDate(date: Date = new Date()): DailyChallenge {
  const playDate = nyDateString(date);
  const dayIndex = daysBetween(LAUNCH_DATE, playDate);
  const len = CHALLENGE_TEMPLATES.length;
  const templateIndex = ((dayIndex % len) + len) % len;
  const template = CHALLENGE_TEMPLATES[templateIndex];

  return {
    ...template,
    id: `${playDate}-${template.slug}`,
    playDate,
    challengeNumber: dayIndex + 1,
  };
}

export function getChallengeById(id: string): DailyChallenge | null {
  const template = CHALLENGE_TEMPLATES.find((t) => id.endsWith(t.slug));
  if (!template) return null;
  const playDate = id.slice(0, id.length - template.slug.length - 1);
  const dayIndex = daysBetween(LAUNCH_DATE, playDate);
  return { ...template, id, playDate, challengeNumber: dayIndex + 1 };
}

export const _internal = { CHALLENGE_TEMPLATES, LAUNCH_DATE };
export type { TacticWeights };
