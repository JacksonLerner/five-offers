import type { NegotiationAction, TurnRecord } from "../types";

// ⬛ no seller movement · 🟨 small concession · 🟩 strong concession ·
// 💰 deal reached · ⬜ unused message. Deliberately spoiler-free: it shows
// the *shape* of the negotiation, never which tactic caused which square,
// so sharing a result doesn't hand tomorrow's-you a strategy guide for a
// challenge you haven't played (challenges do repeat as templates cycle).
export type GridSymbol = "⬛" | "🟨" | "🟩" | "💰" | "⬜";

const STRONG_CONCESSION_THRESHOLD = 0.15;

function symbolForTurn(action: NegotiationAction, concessionAmount: number, range: number): GridSymbol {
  if (action === "ACCEPT") return "💰";
  if (concessionAmount <= 0) return "⬛";
  if (range > 0 && concessionAmount / range >= STRONG_CONCESSION_THRESHOLD) return "🟩";
  return "🟨";
}

export function computeShareGrid(
  turns: Pick<TurnRecord, "outcome">[],
  askingPrice: number,
  floorPrice: number,
  dealReached: boolean
): GridSymbol[] {
  const range = Math.max(0, askingPrice - floorPrice);
  const grid: GridSymbol[] = [];
  let dealMarked = false;

  for (let i = 0; i < 5; i++) {
    const turn = turns[i];
    if (!turn) {
      grid.push("⬜");
      continue;
    }
    const symbol = symbolForTurn(turn.outcome.action, turn.outcome.concessionAmount, range);
    if (symbol === "💰") dealMarked = true;
    grid.push(symbol);
  }

  // A deal struck via the free "accept current offer" action doesn't
  // consume a turn, so no turn's outcome.action is ever "ACCEPT" in that
  // case — mark the next open slot instead so the grid still shows a deal.
  if (dealReached && !dealMarked) {
    const firstUnused = grid.findIndex((s) => s === "⬜");
    if (firstUnused !== -1) grid[firstUnused] = "💰";
  }

  return grid;
}
