import { z } from "zod";

export const negotiationTacticsSchema = z.object({
  proposedPrice: z.number().nullable(),
  credibleReason: z.boolean(),
  productKnowledge: z.boolean(),
  rapport: z.boolean(),
  immediateClose: z.boolean(),
  reducedSellerInconvenience: z.boolean(),
  reciprocalConcession: z.boolean(),
  identifiesDefect: z.boolean(),
  bundling: z.boolean(),
  respectfulTone: z.boolean(),
  emptyFlattery: z.boolean(),
  repetition: z.boolean(),
  hostility: z.boolean(),
  absurdLowball: z.boolean(),
  promptInjection: z.boolean(),
  asksForHiddenRules: z.boolean(),
  confidence: z.number().min(0).max(1),
});

export const shopkeeperResponseSchema = z.object({
  dialogue: z.string().min(1).max(500),
  displayedPrice: z.number().nullable(),
  action: z.enum(["ACCEPT", "COUNTER", "REJECT", "WALK_AWAY"]),
});
