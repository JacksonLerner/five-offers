import { anthropicProvider } from "./anthropicProvider";
import { mockProvider } from "./mockProvider";
import type { AiProvider } from "./provider";

// Picked per-call rather than cached at module load so tests can flip
// process.env.ANTHROPIC_API_KEY between cases without reloading modules.
export function getAiProvider(): AiProvider {
  return process.env.ANTHROPIC_API_KEY ? anthropicProvider : mockProvider;
}

export type { AiProvider, ClassifyTacticsInput, GenerateDialogueInput } from "./provider";
export { negotiationTacticsSchema, shopkeeperResponseSchema } from "./schemas";
