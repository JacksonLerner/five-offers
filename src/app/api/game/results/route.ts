import { cookies } from "next/headers";
import { NextResponse } from "next/server";
import { getChallengeForDate } from "@/lib/data/challenges";
import { gameCookieName } from "@/lib/session/cookie";
import { getResults } from "@/lib/session/gameSession";
import { rateLimitOrNull } from "@/lib/session/requestGuard";

export async function GET() {
  const rateLimitError = await rateLimitOrNull("results");
  if (rateLimitError) {
    return NextResponse.json({ error: rateLimitError }, { status: 429 });
  }

  const challenge = getChallengeForDate();
  const cookieStore = await cookies();
  const existingRaw = cookieStore.get(gameCookieName(challenge.playDate))?.value ?? null;

  const result = getResults(existingRaw);

  if (!result.ok) {
    return NextResponse.json({ error: result.error }, { status: 400 });
  }

  return NextResponse.json(result.results);
}
