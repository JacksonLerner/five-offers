import { cookies } from "next/headers";
import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { getChallengeForDate } from "@/lib/data/challenges";
import { gameCookieName, gameCookieOptions } from "@/lib/session/cookie";
import { submitMessage } from "@/lib/session/gameSession";
import { rateLimitOrNull } from "@/lib/session/requestGuard";

const bodySchema = z.object({
  message: z.string().min(1).max(300),
  // The turn number the client believes it's submitting, so a retried
  // request for a turn already recorded can be answered idempotently
  // instead of processed twice. See submitMessage() in gameSession.ts.
  expectedTurnNumber: z.number().int().min(1).max(5).optional(),
});

export async function POST(req: NextRequest) {
  const rateLimitError = await rateLimitOrNull("message");
  if (rateLimitError) {
    return NextResponse.json({ error: rateLimitError }, { status: 429 });
  }

  let body: unknown;
  try {
    body = await req.json();
  } catch {
    return NextResponse.json({ error: "Invalid request body." }, { status: 400 });
  }

  const parsed = bodySchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json({ error: "Invalid message." }, { status: 400 });
  }

  const challenge = getChallengeForDate();
  const cookieStore = await cookies();
  const existingRaw = cookieStore.get(gameCookieName(challenge.playDate))?.value ?? null;

  const result = await submitMessage(existingRaw, parsed.data.message, parsed.data.expectedTurnNumber);

  if (!result.ok) {
    return NextResponse.json({ error: result.error }, { status: 400 });
  }

  cookieStore.set({
    name: gameCookieName(challenge.playDate),
    value: result.cookieValue,
    ...gameCookieOptions(),
  });

  return NextResponse.json({ gameState: result.gameState, turn: result.turn });
}
