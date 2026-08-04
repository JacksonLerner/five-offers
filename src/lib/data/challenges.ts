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
    slug: "mascot-cutout",
    itemName: "\"Chip\" the Fried Chicken Mascot Cutout",
    itemDescription:
      "A life-size cardboard cutout of Chip, the grinning mascot from a fried chicken chain that may or may not know it's missing this. One crease near the beak from transport — don't ask.",
    imageUrl: "/items/mascot-cutout.svg",
    imageAlt: "A cardboard cutout of a grinning cartoon chicken mascot",
    askingPrice: 40,
    floorPrice: 15,
    currency: "USD",
    shopkeeperName: "Miles",
    shopkeeperPersona:
      "Miles is a college sophomore selling a life-size cardboard cutout of Chip the Chicken that appeared in his dorm room one night after a group of friends went out for dinner. He's cagey and evasive about how exactly it ended up there, gets defensive if pressed too hard on the subject, but loosens up and gets genuinely enthusiastic with buyers who play along with the bit rather than judge him for it. He wants it gone before his RA notices.",
    publicPersonaSummary:
      "Miles — a college student selling a mascot cutout of mysterious origin. Loosens up if you play along.",
    difficulty: "easy",
    patience: 0.3,
    closingThreshold: 0.12,
    tacticWeights: {
      credibleReason: 0.6,
      productKnowledge: 0.2,
      rapport: 1.3,
      immediateClose: 1.0,
      reducedSellerInconvenience: 0.8,
      reciprocalConcession: 0.6,
      identifiesDefect: 0.5,
      bundling: 0.2,
      respectfulTone: 0.5,
      repetitionPenalty: 0.6,
      hostilityPenalty: 1.0,
      absurdLowballPenalty: 0.7,
    },
  },
  {
    slug: "ventriloquist-dummy",
    itemName: "Vintage Ventriloquist Dummy",
    itemDescription:
      "A wooden ventriloquist dummy in a small suit, glass-like eyes that seem to track you around the room. Joints still move smoothly. Provenance unclear, and the estate isn't offering details.",
    imageUrl: "/items/ventriloquist-dummy.svg",
    imageAlt: "A wooden ventriloquist dummy in a small suit and bow tie",
    askingPrice: 85,
    floorPrice: 40,
    currency: "USD",
    shopkeeperName: "Renata",
    shopkeeperPersona:
      "Renata runs estate sales for a living and has seen a lot of strange inventory, but even she seems a little unsettled by this one — she changes the subject fast whenever anyone asks where it came from or why the previous owner got rid of it. She's businesslike and no-nonsense otherwise, responds well to buyers who are quick and decisive, and finds it tedious when people linger or ask the same question twice, especially about the dummy's 'history.'",
    publicPersonaSummary:
      "Renata — an estate sale runner who gets cagey about this one's history. Wants quick, decisive buyers.",
    difficulty: "medium",
    patience: 0.4,
    closingThreshold: 0.1,
    tacticWeights: {
      credibleReason: 0.7,
      productKnowledge: 0.5,
      rapport: 0.4,
      immediateClose: 1.2,
      reducedSellerInconvenience: 0.6,
      reciprocalConcession: 0.8,
      identifiesDefect: 0.6,
      bundling: 0.2,
      respectfulTone: 0.6,
      repetitionPenalty: 1.2,
      hostilityPenalty: 1.1,
      absurdLowballPenalty: 0.8,
    },
  },
  {
    slug: "exercise-bike",
    itemName: "Barely-Used Exercise Bike",
    itemDescription:
      "A stationary exercise bike, purchased January 1st with the best of intentions. Odometer reads 4.2 miles total. Still has the tags on the seat cushion.",
    imageUrl: "/items/exercise-bike.jpg",
    imageAlt: "A stationary exercise bike shown against a plain background",
    askingPrice: 180,
    floorPrice: 95,
    currency: "USD",
    shopkeeperName: "Foster",
    shopkeeperPersona:
      "Foster bought this bike as a New Year's resolution and rode it exactly twice before admitting defeat. He's self-deprecating and funny about the whole thing, not precious about the item at all, and just wants it out of his living room so he can stop being reminded of his own optimism. He responds well to humor and buyers who don't take the negotiation too seriously, and gets a little short with people who lowball aggressively like it personally offends him.",
    publicPersonaSummary:
      "Foster — gave up on his New Year's resolution by January 3rd. Responds well to humor, not big lowballs.",
    difficulty: "easy",
    patience: 0.35,
    closingThreshold: 0.1,
    tacticWeights: {
      credibleReason: 0.6,
      productKnowledge: 0.4,
      rapport: 1.1,
      immediateClose: 0.9,
      reducedSellerInconvenience: 0.9,
      reciprocalConcession: 0.7,
      identifiesDefect: 0.3,
      bundling: 0.2,
      respectfulTone: 0.6,
      repetitionPenalty: 0.6,
      hostilityPenalty: 1.0,
      absurdLowballPenalty: 0.9,
    },
  },
  {
    slug: "neon-sign",
    itemName: "Neon \"OPEN\" Sign",
    itemDescription:
      "A working neon OPEN sign salvaged from a diner that closed after 40 years. One flicker in the 'P' gives it character. Still glows exactly like it did on opening night.",
    imageUrl: "/items/neon-sign.jpg",
    imageAlt: "A glowing neon sign against a dark tiled wall",
    askingPrice: 150,
    floorPrice: 90,
    currency: "USD",
    shopkeeperName: "Duke",
    shopkeeperPersona:
      "Duke ran the diner this sign hung in for four decades before finally closing up shop, and it's one of the last pieces of it he has left. He's sentimental about it and softens noticeably for buyers who seem to genuinely appreciate what it represents rather than just wanting cheap decor, but gets cold and firm with people who treat it like a throwaway item off a resale app.",
    publicPersonaSummary:
      "Duke — ran the diner this sign hung in for 40 years. Softens for genuine appreciation, firm with lowballers.",
    difficulty: "medium",
    patience: 0.6,
    closingThreshold: 0.08,
    tacticWeights: {
      credibleReason: 0.7,
      productKnowledge: 0.5,
      rapport: 1.4,
      immediateClose: 0.4,
      reducedSellerInconvenience: 0.3,
      reciprocalConcession: 0.7,
      identifiesDefect: 0.4,
      bundling: 0.2,
      respectfulTone: 0.9,
      repetitionPenalty: 0.6,
      hostilityPenalty: 1.4,
      absurdLowballPenalty: 1.0,
    },
  },
  {
    slug: "pool-flamingo",
    itemName: "Giant Inflatable Pool Flamingo",
    itemDescription:
      "An oversized inflatable flamingo pool float, structurally sound except for one permanently deflated leg that gives it a rakish tilt. Holds air everywhere else just fine.",
    imageUrl: "/items/pool-flamingo.jpg",
    imageAlt: "A large pink inflatable flamingo floating on water",
    askingPrice: 45,
    floorPrice: 18,
    currency: "USD",
    shopkeeperName: "Sandy",
    shopkeeperPersona:
      "Sandy manages a motel whose pool is closing for good after this season, and she's clearing out everything that was ever thrown in it. She's tired, practical, and wants this done fast — she responds well to buyers who can commit quickly and has no patience for drawn-out haggling over what is, by her own admission, 'a pool toy with a limp.'",
    publicPersonaSummary:
      "Sandy — the motel pool is closing for good. Wants a fast, easy close, no patience for drawn-out haggling.",
    difficulty: "easy",
    patience: 0.2,
    closingThreshold: 0.15,
    tacticWeights: {
      credibleReason: 0.5,
      productKnowledge: 0.2,
      rapport: 0.5,
      immediateClose: 1.4,
      reducedSellerInconvenience: 1.2,
      reciprocalConcession: 0.6,
      identifiesDefect: 0.3,
      bundling: 0.2,
      respectfulTone: 0.5,
      repetitionPenalty: 0.5,
      hostilityPenalty: 0.9,
      absurdLowballPenalty: 0.6,
    },
  },
  {
    slug: "bowling-trophy",
    itemName: "\"2nd Place\" Bowling Trophy",
    itemDescription:
      "A gold-tone bowling trophy engraved \"2ND PLACE — THURSDAY NIGHT LEAGUE — 1994.\" The league is long gone. So, allegedly, is the marriage.",
    imageUrl: "/items/bowling-trophy.jpg",
    imageAlt: "A gold trophy photographed in close-up",
    askingPrice: 30,
    floorPrice: 10,
    currency: "USD",
    shopkeeperName: "Gary",
    shopkeeperPersona:
      "Gary is clearing out his late father-in-law's garage as part of a divorce settlement and treats the whole process with dry, deadpan humor rather than sentimentality. He's businesslike and wants things moved efficiently, responds well to buyers who match his dry humor or make a firm, quick offer, and gets impatient with anyone who drags the negotiation out or repeats the same offer hoping he'll cave.",
    publicPersonaSummary:
      "Gary — clearing out a garage as part of a divorce settlement, dry sense of humor about it. Wants efficient, firm offers.",
    difficulty: "medium",
    patience: 0.35,
    closingThreshold: 0.12,
    tacticWeights: {
      credibleReason: 0.5,
      productKnowledge: 0.3,
      rapport: 0.9,
      immediateClose: 1.1,
      reducedSellerInconvenience: 0.7,
      reciprocalConcession: 0.8,
      identifiesDefect: 0.4,
      bundling: 0.2,
      respectfulTone: 0.6,
      repetitionPenalty: 1.3,
      hostilityPenalty: 1.0,
      absurdLowballPenalty: 0.7,
    },
  },
  {
    slug: "jackalope",
    itemName: "Mounted Jackalope",
    itemDescription:
      "A classic taxidermy jackalope mount — rabbit body, genuine antelope-style antlers, mounted on a wood plaque with a small brass plate reading 'CAUGHT, NOT MADE.' A roadside legend in physical form.",
    imageUrl: "/items/jackalope.svg",
    imageAlt: "A mounted jackalope, a rabbit with antelope antlers, on a wooden plaque",
    askingPrice: 220,
    floorPrice: 130,
    currency: "USD",
    shopkeeperName: "Odalys",
    shopkeeperPersona:
      "Odalys ran a roadside gift shop and 'museum' for thirty years and is finally retiring, closing out the last of her inventory. She's a natural showman who loves playing up the jackalope's mythology and gets genuinely delighted by buyers who play along with the bit, but is openly dismissive of anyone who treats it as just a taxidermy prop or lowballs without any enthusiasm for the legend.",
    publicPersonaSummary:
      "Odalys — ran a roadside gift shop for 30 years, retiring now. A showman who loves buyers who play along with the legend.",
    difficulty: "hard",
    patience: 0.65,
    closingThreshold: 0.07,
    tacticWeights: {
      credibleReason: 0.6,
      productKnowledge: 0.8,
      rapport: 1.5,
      immediateClose: 0.4,
      reducedSellerInconvenience: 0.3,
      reciprocalConcession: 0.6,
      identifiesDefect: 0.5,
      bundling: 0.3,
      respectfulTone: 0.6,
      repetitionPenalty: 0.7,
      hostilityPenalty: 1.2,
      absurdLowballPenalty: 1.0,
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
