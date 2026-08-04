import type { ShopkeeperResponse } from "../types";
import type { GenerateDialogueInput } from "./provider";

// Used whenever the model is unavailable, times out, or returns something
// that fails schema validation twice in a row. The game must never break
// because of a model failure — the server-computed action/price still
// apply, just narrated generically instead of in the shopkeeper's voice.
export function fallbackDialogue(input: GenerateDialogueInput): ShopkeeperResponse {
  const amount = input.exactPrice === null ? null : `${input.currency === "USD" ? "$" : input.currency}${input.exactPrice}`;
  let dialogue: string;
  switch (input.requiredAction) {
    case "ACCEPT":
      dialogue = `Alright, ${amount} — we have a deal.`;
      break;
    case "COUNTER":
      dialogue = `I can come down to ${amount}, but that's as far as I can go right now.`;
      break;
    case "WALK_AWAY":
      dialogue = "No hard feelings — maybe next time.";
      break;
    case "REJECT":
    default:
      dialogue = "I hear you, but I can't move on that right now.";
      break;
  }
  return { dialogue, displayedPrice: input.exactPrice, action: input.requiredAction };
}
