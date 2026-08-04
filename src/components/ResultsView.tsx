"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import type { GameResults } from "@/lib/session/gameSession";
import { EMPTY_STREAK, updateStreak, type StreakState } from "@/lib/streak";

const STREAK_STORAGE_KEY = "five-offers:streak";
const BEST_SCORE_KEY = "five-offers:best-score";

function readStreak(): StreakState {
  if (typeof window === "undefined") return EMPTY_STREAK;
  try {
    const raw = window.localStorage.getItem(STREAK_STORAGE_KEY);
    return raw ? (JSON.parse(raw) as StreakState) : EMPTY_STREAK;
  } catch {
    return EMPTY_STREAK;
  }
}

function buildShareText(results: GameResults, origin: string): string {
  const dealReached = results.status === "deal" && results.finalPrice !== null;
  const lines = [
    `🛍️ FIVE OFFERS #${results.challenge.challengeNumber}`,
    "",
    results.challenge.itemName,
    dealReached ? `Deal: $${results.finalPrice}` : "No deal",
    `Savings captured: ${Math.round(results.score.priceScore)}%`,
    `Messages: ${results.messagesUsed}/5`,
    "",
    results.grid.join(""),
  ];
  if (origin) lines.push("", `play at ${origin}`);
  return lines.join("\n");
}

export default function ResultsView({ results }: { results: GameResults }) {
  const [streak, setStreak] = useState<StreakState>(EMPTY_STREAK);
  const [bestScore, setBestScore] = useState(0);
  const [shareState, setShareState] = useState<"idle" | "copied" | "shared">("idle");

  useEffect(() => {
    // localStorage only exists client-side, so this read is deliberately
    // deferred to an effect (past the server-rendered/hydration pass)
    // rather than computed during render — reading it during render would
    // make the client's first render disagree with the server's and
    // trigger a hydration mismatch.
    const nextStreak = updateStreak(readStreak(), results.challenge.playDate);
    try {
      window.localStorage.setItem(STREAK_STORAGE_KEY, JSON.stringify(nextStreak));
    } catch {
      // localStorage may be unavailable (private browsing) — streak just won't persist
    }

    let nextBest = results.score.finalScore;
    try {
      const storedBest = Number(window.localStorage.getItem(BEST_SCORE_KEY) ?? "0");
      nextBest = Math.max(storedBest, results.score.finalScore);
      window.localStorage.setItem(BEST_SCORE_KEY, String(nextBest));
    } catch {
      // localStorage may be unavailable — fall back to this game's score
    }

    // eslint-disable-next-line react-hooks/set-state-in-effect -- see comment above
    setStreak(nextStreak);
    setBestScore(nextBest);
    // Only ever run once per mount — this page is only visited after a game ends.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const dealReached = results.status === "deal" && results.finalPrice !== null;
  const discountPct = dealReached
    ? Math.round(((results.askingPrice - (results.finalPrice as number)) / results.askingPrice) * 100)
    : 0;

  async function handleShare() {
    const shareText = buildShareText(results, typeof window !== "undefined" ? window.location.origin : "");
    if (typeof navigator !== "undefined" && "share" in navigator) {
      try {
        await navigator.share({ text: shareText });
        setShareState("shared");
        return;
      } catch {
        // user cancelled or share failed — fall through to clipboard
      }
    }
    try {
      await navigator.clipboard.writeText(shareText);
      setShareState("copied");
      setTimeout(() => setShareState("idle"), 2500);
    } catch {
      // clipboard unavailable — nothing more we can do
    }
  }

  return (
    <div className="mx-auto flex w-full max-w-xl flex-1 flex-col px-5 py-10">
      <div className="rounded-2xl border border-border bg-surface p-6 text-center">
        <p className="text-xs font-medium uppercase tracking-wide text-foreground-muted">
          Challenge #{results.challenge.challengeNumber}
        </p>
        <h1 className="mt-1 font-display text-2xl font-semibold">{results.challenge.itemName}</h1>

        <div className="my-6">
          {dealReached ? (
            <>
              <p className="text-sm text-foreground-muted">You closed the deal at</p>
              <p className="font-display text-4xl font-bold text-accent">${results.finalPrice}</p>
              <p className="mt-1 text-sm text-foreground-muted">
                {discountPct}% off the ${results.askingPrice} asking price
              </p>
            </>
          ) : (
            <>
              <p className="font-display text-3xl font-bold text-danger">No deal</p>
              <p className="mt-1 text-sm text-foreground-muted">
                {results.status === "walked_away" ? "You walked away." : "You ran out of messages."}
              </p>
            </>
          )}
        </div>

        <div className="mb-6 text-2xl tracking-[0.3em]" aria-label="Result grid">
          {results.grid.join(" ")}
        </div>

        <div className="grid grid-cols-2 gap-3 text-sm sm:grid-cols-4">
          <Stat label="Score" value={`${Math.round(results.score.finalScore)}/100`} />
          <Stat label="Savings captured" value={`${Math.round(results.score.priceScore)}%`} />
          <Stat label="Messages used" value={`${results.messagesUsed}/5`} />
          <Stat label="Floor price" value={`$${results.floorPrice}`} />
        </div>
      </div>

      <div className="mt-4 grid grid-cols-3 gap-3">
        <div className="rounded-xl border border-border bg-surface-muted p-4 text-center">
          <p className="text-xs uppercase tracking-wide text-foreground-muted">Streak</p>
          <p className="font-display text-2xl font-semibold">{streak.currentStreak}</p>
        </div>
        <div className="rounded-xl border border-border bg-surface-muted p-4 text-center">
          <p className="text-xs uppercase tracking-wide text-foreground-muted">Best streak</p>
          <p className="font-display text-2xl font-semibold">{streak.bestStreak}</p>
        </div>
        <div className="rounded-xl border border-border bg-surface-muted p-4 text-center">
          <p className="text-xs uppercase tracking-wide text-foreground-muted">Best score</p>
          <p className="font-display text-2xl font-semibold">{Math.round(bestScore)}</p>
        </div>
      </div>

      <button
        type="button"
        onClick={handleShare}
        className="mt-6 rounded-full bg-accent px-6 py-3 font-semibold text-accent-foreground transition-colors hover:bg-accent-strong"
      >
        {shareState === "copied" ? "Copied to clipboard!" : shareState === "shared" ? "Shared!" : "Share result"}
      </button>

      <p className="mt-4 text-center text-sm text-foreground-muted">
        Come back tomorrow for a brand-new item and shopkeeper.
      </p>
      <Link href="/" className="mt-2 text-center text-sm underline hover:text-foreground">
        Back to home
      </Link>
    </div>
  );
}

function Stat({ label, value }: { label: string; value: string }) {
  return (
    <div className="rounded-lg border border-border p-2">
      <div className="text-[10px] uppercase tracking-wide text-foreground-muted">{label}</div>
      <div className="font-display text-base font-semibold">{value}</div>
    </div>
  );
}
