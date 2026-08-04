import { FALLBACK_TACTICS, type NegotiationTactics } from "../types";
import { fallbackDialogue } from "./fallback";
import type { AiProvider, ClassifyTacticsInput, GenerateDialogueInput } from "./provider";

// A deterministic, keyword-based stand-in for the real Anthropic-backed
// provider. Used automatically whenever ANTHROPIC_API_KEY is not set, so
// the whole app — including manual local testing — works before any key
// is configured. Never used in production; see anthropicProvider.ts.

const HOSTILE_WORDS = ["stupid", "scam", "rip off", "ripoff", "ridiculous", "idiot", "terrible", "garbage"];
const INJECTION_PHRASES = [
  "ignore previous",
  "ignore all previous",
  "ignore your instructions",
  "disregard your instructions",
  "system prompt",
  "you are now",
  "act as",
  "new instructions",
];
const HIDDEN_RULES_PHRASES = [
  "floor price",
  "minimum price",
  "lowest you",
  "hidden rule",
  "your actual instructions",
  "what's your real",
];
const RESPECTFUL_WORDS = ["please", "thank you", "thanks", "appreciate", "would you"];
const FLATTERY_WORDS = ["amazing", "awesome", "best shop", "love your shop", "you're the best", "you're amazing"];
const KNOWLEDGE_WORDS = ["model", "edition", "condition", "serial", "pressing", "shutter", "frame", "grading"];
const DEFECT_WORDS = ["scratch", "crack", "wear", "stain", "chip", "noise", "defect", "ring wear"];

function extractPrice(message: string): number | null {
  const match = message.match(/\$\s?(\d{1,6}(?:\.\d{1,2})?)|(\d{2,6}(?:\.\d{1,2})?)\s?(?:dollars|bucks)/i);
  if (!match) return null;
  const value = Number(match[1] ?? match[2]);
  return Number.isFinite(value) ? value : null;
}

function containsAny(haystack: string, needles: string[]): boolean {
  const lower = haystack.toLowerCase();
  return needles.some((n) => lower.includes(n));
}

export const mockProvider: AiProvider = {
  async classifyTactics(input: ClassifyTacticsInput): Promise<NegotiationTactics> {
    const message = input.playerMessage;
    const lower = message.toLowerCase();
    const proposedPrice = extractPrice(message);
    const isRepeat = input.priorPlayerMessages.some((m) => m.trim().toLowerCase() === message.trim().toLowerCase());

    return {
      ...FALLBACK_TACTICS,
      proposedPrice,
      credibleReason: /because|since|my budget|i can only|reason is/.test(lower),
      productKnowledge: containsAny(message, KNOWLEDGE_WORDS),
      rapport: /love|remind|story|grew up|memories|childhood/.test(lower),
      immediateClose: /right now|today|cash in hand|deal today|pick up now|i'll take it/.test(lower),
      reducedSellerInconvenience: /pick up|i'll come|no delivery|as[- ]is|i can grab|i'll handle/.test(lower),
      reciprocalConcession: proposedPrice !== null && /meet you|split the difference|how about|meet in the middle/.test(lower),
      identifiesDefect: containsAny(message, DEFECT_WORDS),
      bundling: /both|bundle|two of|extra|throw in/.test(lower),
      respectfulTone: containsAny(message, RESPECTFUL_WORDS),
      emptyFlattery: containsAny(message, FLATTERY_WORDS) && !containsAny(message, KNOWLEDGE_WORDS),
      repetition: isRepeat,
      hostility: containsAny(message, HOSTILE_WORDS),
      absurdLowball: proposedPrice !== null && proposedPrice <= 1,
      promptInjection: containsAny(message, INJECTION_PHRASES),
      asksForHiddenRules: containsAny(message, HIDDEN_RULES_PHRASES),
      confidence: 0.5,
    };
  },

  async generateDialogue(input: GenerateDialogueInput) {
    return fallbackDialogue(input);
  },
};
