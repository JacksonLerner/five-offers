"use client";

import Image from "next/image";
import Link from "next/link";
import { useCallback, useEffect, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import type { LiveTurn, PublicChallenge } from "@/lib/types";
import type { PublicGameState } from "@/lib/session/gameSession";

const MAX_MESSAGE_LENGTH = 300;

type LoadState = "loading" | "ready" | "error";

export default function PlayPage() {
  const router = useRouter();
  const [loadState, setLoadState] = useState<LoadState>("loading");
  const [challenge, setChallenge] = useState<PublicChallenge | null>(null);
  const [gameState, setGameState] = useState<PublicGameState | null>(null);
  // Full turn text lives only here, client-side — the server never stores
  // or returns it except once, immediately after each turn happens (see
  // the module comment in src/lib/session/gameSession.ts for why). If the
  // page reloads mid-game, this resets to empty and the game resumes from
  // its numbers (price, messages used) without the old transcript text.
  const [turns, setTurns] = useState<LiveTurn[]>([]);
  const [input, setInput] = useState("");
  const [sending, setSending] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [confirmingWalkAway, setConfirmingWalkAway] = useState(false);
  const [actionPending, setActionPending] = useState<"accept" | "walk" | null>(null);
  const inputRef = useRef<HTMLTextAreaElement>(null);
  const transcriptEndRef = useRef<HTMLDivElement>(null);
  // React (in dev) intentionally mounts effects twice to surface bugs like
  // this one — without this guard that meant two /api/game/start requests
  // firing back to back, which could race and leave the browser's cookie
  // and the page's in-memory game state disagreeing about the turn count.
  const hasStartedRef = useRef(false);
  const sendingRef = useRef(false);

  useEffect(() => {
    if (hasStartedRef.current) return;
    hasStartedRef.current = true;
    (async () => {
      try {
        const res = await fetch("/api/game/start", { method: "POST" });
        const data = await res.json();
        if (!res.ok) throw new Error(data.error ?? "Couldn't load today's game.");
        setChallenge(data.challenge);
        setGameState(data.gameState);
        setLoadState("ready");
      } catch (err) {
        setError(err instanceof Error ? err.message : "Couldn't load today's game.");
        setLoadState("error");
      }
    })();
  }, []);

  useEffect(() => {
    if (loadState === "ready" && gameState?.status === "active") {
      inputRef.current?.focus();
    }
  }, [loadState, gameState?.status, turns.length]);

  useEffect(() => {
    transcriptEndRef.current?.scrollIntoView({ behavior: "smooth", block: "end" });
  }, [turns.length]);

  // Best-effort recovery for the rare case where the page's in-memory
  // game state and the server's cookie disagree (e.g. a stale tab, or a
  // request that raced with another one) — re-fetch the authoritative
  // state from the server rather than leaving the player stuck on an
  // error with no way forward.
  const resync = useCallback(async () => {
    try {
      const res = await fetch("/api/game/start", { method: "POST" });
      const data = await res.json();
      if (res.ok) {
        setChallenge(data.challenge);
        setGameState(data.gameState);
        // The server can't hand back old dialogue text (see module
        // comment), so a resync also means the visible transcript resets —
        // the numbers (price, messages used) stay authoritative either way.
        setTurns([]);
      }
    } catch {
      // best effort — if this also fails, the original error message stands
    }
  }, []);

  const isSyncError = (message: string) =>
    message.includes("already ended") || message.includes("Out-of-order") || message.includes("No active game");

  const sendMessage = useCallback(async () => {
    const trimmed = input.trim();
    if (!trimmed || !gameState || sendingRef.current) return;
    sendingRef.current = true;
    setSending(true);
    setError(null);
    try {
      const res = await fetch("/api/game/message", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ message: trimmed, expectedTurnNumber: gameState.messagesUsed + 1 }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error ?? "Something went wrong — try again.");
      setGameState(data.gameState);
      if (data.turn) {
        setTurns((prev) => [...prev, data.turn as LiveTurn]);
      }
      setInput("");
    } catch (err) {
      const message = err instanceof Error ? err.message : "Something went wrong — try again.";
      if (isSyncError(message)) {
        await resync();
        setError("Your game had drifted out of sync, so I refreshed it from the server — please try again.");
      } else {
        setError(message);
      }
    } finally {
      sendingRef.current = false;
      setSending(false);
    }
  }, [input, gameState, resync]);

  const acceptDeal = useCallback(async () => {
    setActionPending("accept");
    setError(null);
    try {
      const res = await fetch("/api/game/accept", { method: "POST" });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error ?? "Couldn't accept the offer — try again.");
      setGameState(data.gameState);
    } catch (err) {
      const message = err instanceof Error ? err.message : "Couldn't accept the offer — try again.";
      if (isSyncError(message)) {
        await resync();
        setError("Your game had drifted out of sync, so I refreshed it from the server — please try again.");
      } else {
        setError(message);
      }
    } finally {
      setActionPending(null);
    }
  }, [resync]);

  const walkAway = useCallback(async () => {
    setActionPending("walk");
    setError(null);
    try {
      const res = await fetch("/api/game/walk-away", { method: "POST" });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error ?? "Couldn't walk away — try again.");
      setGameState(data.gameState);
    } catch (err) {
      const message = err instanceof Error ? err.message : "Couldn't walk away — try again.";
      if (isSyncError(message)) {
        await resync();
        setError("Your game had drifted out of sync, so I refreshed it from the server — please try again.");
      } else {
        setError(message);
      }
    } finally {
      setActionPending(null);
      setConfirmingWalkAway(false);
    }
  }, [resync]);

  if (loadState === "loading") {
    return (
      <div className="flex flex-1 items-center justify-center px-5 py-20">
        <p className="text-foreground-muted" role="status">
          Loading today&apos;s challenge…
        </p>
      </div>
    );
  }

  if (loadState === "error" || !challenge || !gameState) {
    return (
      <div className="flex flex-1 flex-col items-center justify-center gap-4 px-5 py-20 text-center">
        <p className="text-danger">{error ?? "Couldn't load today's game."}</p>
        <button
          type="button"
          onClick={() => window.location.reload()}
          className="rounded-full bg-accent px-5 py-2 font-medium text-accent-foreground hover:bg-accent-strong"
        >
          Try again
        </button>
      </div>
    );
  }

  const gameOver = gameState.status !== "active";
  const hasStandingOffer = gameState.messagesUsed > 0;
  const isResumedWithoutTranscript = gameState.messagesUsed > 0 && turns.length === 0;

  return (
    <div className="mx-auto flex w-full max-w-2xl flex-1 flex-col px-5 py-8">
      <div className="mb-6 flex flex-col gap-4 rounded-2xl border border-border bg-surface p-4 sm:flex-row">
        <div className="relative h-32 w-full shrink-0 overflow-hidden rounded-xl sm:h-auto sm:w-32">
          <Image src={challenge.imageUrl} alt={challenge.imageAlt} fill className="object-cover" />
        </div>
        <div className="flex flex-1 flex-col justify-center gap-1">
          <h1 className="font-display text-xl font-semibold">{challenge.itemName}</h1>
          <p className="text-sm text-foreground-muted">{challenge.itemDescription}</p>
          <p className="mt-1 text-xs italic text-foreground-muted">{challenge.publicPersonaSummary}</p>
        </div>
        <div className="flex shrink-0 flex-row items-center justify-between gap-2 border-t border-border pt-3 text-sm sm:flex-col sm:items-end sm:border-t-0 sm:pt-0 sm:text-right">
          <div>
            <div className="text-xs uppercase tracking-wide text-foreground-muted">Current price</div>
            <div className="font-display text-2xl font-semibold text-accent">${gameState.currentPrice}</div>
          </div>
          <div className="text-xs text-foreground-muted">{gameState.messagesRemaining} messages left</div>
        </div>
      </div>

      <div
        className="mb-4 max-h-[50vh] space-y-3 overflow-y-auto"
        role="log"
        aria-live="polite"
        aria-label={`Negotiation with ${challenge.shopkeeperName}`}
      >
        {turns.length === 0 && !isResumedWithoutTranscript && (
          <p className="rounded-xl border border-dashed border-border p-4 text-center text-sm text-foreground-muted">
            Make your opening offer to {challenge.shopkeeperName}.
          </p>
        )}
        {isResumedWithoutTranscript && (
          <p className="rounded-xl border border-dashed border-border p-4 text-center text-sm text-foreground-muted">
            Resuming your negotiation — {gameState.messagesUsed} of 5 messages used, current price $
            {gameState.currentPrice}.
          </p>
        )}
        {turns.map((turn) => (
          <div key={turn.turnNumber} className="rounded-xl border border-border bg-surface p-4">
            <div className="mb-2 flex items-baseline justify-between gap-2">
              <span className="text-xs font-medium uppercase tracking-wide text-foreground-muted">You</span>
              <span className="text-xs text-foreground-muted">Turn {turn.turnNumber}/5</span>
            </div>
            <p className="text-sm">{turn.playerMessage}</p>
            <div className="my-3 border-t border-dashed border-border" />
            <div className="mb-1 flex items-baseline justify-between gap-2">
              <span className="text-xs font-medium uppercase tracking-wide text-accent">
                {challenge.shopkeeperName}
              </span>
              {turn.shopkeeperPrice !== null && (
                <span className="font-display text-base font-semibold">${turn.shopkeeperPrice}</span>
              )}
            </div>
            <p className="text-sm text-foreground-muted">{turn.shopkeeperDialogue}</p>
          </div>
        ))}
        <div ref={transcriptEndRef} />
      </div>

      {gameOver && (
        <div className="mt-4 rounded-xl border border-accent/40 bg-surface-muted p-4 text-center">
          <p className="mb-3 text-sm font-medium">
            {gameState.status === "deal"
              ? "Deal struck! See how you scored."
              : gameState.status === "walked_away"
                ? "You walked away."
                : "Out of messages."}
          </p>
          <button
            type="button"
            onClick={() => router.push("/results")}
            className="rounded-full bg-accent px-6 py-2.5 font-semibold text-accent-foreground hover:bg-accent-strong"
          >
            See your results
          </button>
        </div>
      )}

      {error && (
        <p role="alert" className="mt-3 text-sm text-danger">
          {error}
        </p>
      )}

      {!gameOver && (
        <div className="mt-4 space-y-3">
          <div className="flex flex-wrap items-center gap-3">
            {hasStandingOffer && (
              <button
                type="button"
                onClick={acceptDeal}
                disabled={actionPending !== null}
                className="rounded-full bg-success px-4 py-2 text-sm font-semibold text-white transition-opacity hover:opacity-90 disabled:opacity-50"
              >
                {actionPending === "accept" ? "Accepting…" : `Accept $${gameState.currentPrice}`}
              </button>
            )}
            {!confirmingWalkAway ? (
              <button
                type="button"
                onClick={() => setConfirmingWalkAway(true)}
                disabled={actionPending !== null}
                className="text-sm text-foreground-muted underline decoration-dotted underline-offset-4 hover:text-foreground disabled:opacity-50"
              >
                Walk away
              </button>
            ) : (
              <span className="flex items-center gap-2 text-sm text-foreground-muted">
                Walk away for good today?
                <button
                  type="button"
                  onClick={walkAway}
                  disabled={actionPending !== null}
                  className="font-semibold text-danger hover:underline"
                >
                  {actionPending === "walk" ? "Leaving…" : "Yes, walk away"}
                </button>
                <button
                  type="button"
                  onClick={() => setConfirmingWalkAway(false)}
                  className="text-foreground-muted hover:underline"
                >
                  Cancel
                </button>
              </span>
            )}
          </div>

          <form
            onSubmit={(e) => {
              e.preventDefault();
              void sendMessage();
            }}
            className="flex flex-col gap-2"
          >
            <label htmlFor="player-message" className="sr-only">
              Your message to {challenge.shopkeeperName}
            </label>
            <textarea
              id="player-message"
              ref={inputRef}
              value={input}
              onChange={(e) => setInput(e.target.value.slice(0, MAX_MESSAGE_LENGTH))}
              onKeyDown={(e) => {
                if (e.key === "Enter" && !e.shiftKey) {
                  e.preventDefault();
                  void sendMessage();
                }
              }}
              disabled={sending}
              rows={2}
              placeholder={`Make your case to ${challenge.shopkeeperName}...`}
              className="w-full resize-none rounded-xl border border-border bg-surface p-3 text-sm outline-none focus:border-accent disabled:opacity-60"
            />
            <div className="flex items-center justify-between">
              <span className="text-xs text-foreground-muted">
                {input.length}/{MAX_MESSAGE_LENGTH}
              </span>
              <button
                type="submit"
                disabled={sending || !input.trim()}
                className="rounded-full bg-accent px-6 py-2 text-sm font-semibold text-accent-foreground transition-colors hover:bg-accent-strong disabled:opacity-50"
              >
                {sending ? "Sending…" : "Send"}
              </button>
            </div>
          </form>
        </div>
      )}

      <p className="mt-6 text-center text-xs text-foreground-muted">
        Need the rules? <Link href="/how-to-play" className="underline hover:text-foreground">How to play</Link>
      </p>
      <p className="mt-1 text-center text-xs text-foreground-muted/70">
        For fun only — nothing here is a real offer, and no real transaction takes place.
      </p>
    </div>
  );
}
