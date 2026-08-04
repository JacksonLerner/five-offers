import { cookies } from "next/headers";
import { NextResponse } from "next/server";
import { getChallengeForDate } from "@/lib/data/challenges";
import { gameCookieName, gameCookieOptions } from "@/lib/session/cookie";
import { acceptDeal } from "@/lib/session/gameSession";
import { rateLimitOrNull } from "@/lib/session/requestGuard";

export async function POST() {
  const rateLimitError = await rateLimitOrNull("accept");
  if (rateLimitError) {
    return NextResponse.json({ error: rateLimitError }, { status: 429 });
  }

  const challenge = getChallengeForDate();
  const cookieStore = await cookies();
  const existingRaw = cookieStore.get(gameCookieName(challenge.playDate))?.value ?? null;

  const result = acceptDeal(existingRaw);

  if (!result.ok) {
    return NextResponse.json({ error: result.error }, { status: 400 });
  }

  cookieStore.set({
    name: gameCookieName(challenge.playDate),
    value: result.cookieValue,
    ...gameCookieOptions(),
  });

  return NextResponse.json({ gameState: result.gameState });
}
