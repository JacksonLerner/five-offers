import Anthropic from "@anthropic-ai/sdk";
import { FALLBACK_TACTICS, type NegotiationTactics, type ShopkeeperResponse } from "../types";
import { fallbackDialogue } from "./fallback";
import { buildClassifierUserPrompt, buildDialogueSystemPrompt, TACTIC_CLASSIFIER_SYSTEM } from "./prompts";
import type { AiProvider, ClassifyTacticsInput, GenerateDialogueInput } from "./provider";
import { negotiationTacticsSchema, shopkeeperResponseSchema } from "./schemas";

const MODEL = "claude-haiku-4-5-20251001";
const MAX_TOKENS = 400;
const REPAIR_SUFFIX =
  "\n\nYour previous response did not match the required JSON schema exactly. Respond again with ONLY the corrected JSON object — no prose, no markdown fences.";

let client: Anthropic | null = null;

function getClient(): Anthropic {
  if (client) return client;
  const apiKey = process.env.ANTHROPIC_API_KEY;
  if (!apiKey) {
    throw new Error("ANTHROPIC_API_KEY is not set");
  }
  client = new Anthropic({ apiKey });
  return client;
}

async function callForJson(system: string, user: string): Promise<unknown> {
  const response = await getClient().messages.create({
    model: MODEL,
    max_tokens: MAX_TOKENS,
    system,
    messages: [{ role: "user", content: user }],
  });

  const text = response.content
    .filter((block): block is Anthropic.TextBlock => block.type === "text")
    .map((block) => block.text)
    .join("");

  return extractJson(text);
}

function extractJson(text: string): unknown {
  const start = text.indexOf("{");
  const end = text.lastIndexOf("}");
  if (start === -1 || end === -1 || end < start) {
    throw new Error("No JSON object found in model response");
  }
  return JSON.parse(text.slice(start, end + 1));
}

export const anthropicProvider: AiProvider = {
  async classifyTactics(input: ClassifyTacticsInput): Promise<NegotiationTactics> {
    const user = buildClassifierUserPrompt(input);

    for (let attempt = 0; attempt < 2; attempt++) {
      try {
        const system = attempt === 0 ? TACTIC_CLASSIFIER_SYSTEM : TACTIC_CLASSIFIER_SYSTEM + REPAIR_SUFFIX;
        const raw = await callForJson(system, user);
        const parsed = negotiationTacticsSchema.safeParse(raw);
        if (parsed.success) return parsed.data;
      } catch {
        // fall through to retry, then to the safe fallback below
      }
    }

    return FALLBACK_TACTICS;
  },

  async generateDialogue(input: GenerateDialogueInput): Promise<ShopkeeperResponse> {
    const baseSystem = buildDialogueSystemPrompt(input);

    for (let attempt = 0; attempt < 2; attempt++) {
      try {
        const system = attempt === 0 ? baseSystem : baseSystem + REPAIR_SUFFIX;
        const raw = await callForJson(system, input.playerMessage);
        const parsed = shopkeeperResponseSchema.safeParse(raw);
        if (parsed.success) {
          return enforceServerOutcome(parsed.data, input);
        }
      } catch {
        // fall through to retry, then to the deterministic fallback below
      }
    }

    return fallbackDialogue(input);
  },
};

// The model may only ever narrate a price/action the server already
// computed — this is the second-pass check the build spec calls for: if
// the model's displayedPrice or action differs from what was required
// (drift, a slipped jailbreak, a rounding "helpfully" applied), it is
// unconditionally overwritten here before anything reaches the client.
function enforceServerOutcome(response: ShopkeeperResponse, input: GenerateDialogueInput): ShopkeeperResponse {
  return {
    dialogue: response.dialogue,
    displayedPrice: input.exactPrice,
    action: input.requiredAction,
  };
}
