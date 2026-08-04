import type { NegotiationAction, NegotiationTactics, ShopkeeperResponse } from "../types";

export type ClassifyTacticsInput = {
  playerMessage: string;
  messagesRemaining: number;
  priorPlayerMessages: string[];
};

// Everything the dialogue generator is allowed to see. Notably absent:
// floorPrice, tacticWeights, score, and any other player's data — the
// model gets only what it needs to narrate this one turn in character.
export type GenerateDialogueInput = {
  itemName: string;
  itemDescription: string;
  shopkeeperName: string;
  shopkeeperPersona: string;
  publicCurrentPrice: number;
  currency: string;
  playerMessage: string;
  requiredAction: NegotiationAction;
  exactPrice: number | null;
  messagesRemaining: number;
  reasonCode: string;
};

export interface AiProvider {
  classifyTactics(input: ClassifyTacticsInput): Promise<NegotiationTactics>;
  generateDialogue(input: GenerateDialogueInput): Promise<ShopkeeperResponse>;
}
