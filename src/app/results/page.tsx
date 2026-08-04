import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import ResultsView from "@/components/ResultsView";
import { getChallengeForDate } from "@/lib/data/challenges";
import { gameCookieName } from "@/lib/session/cookie";
import { getResults } from "@/lib/session/gameSession";

export default async function ResultsPage() {
  const challenge = getChallengeForDate();
  const cookieStore = await cookies();
  const raw = cookieStore.get(gameCookieName(challenge.playDate))?.value ?? null;
  const result = getResults(raw);

  if (!result.ok) {
    redirect("/play");
  }

  return <ResultsView results={result.results} />;
}
