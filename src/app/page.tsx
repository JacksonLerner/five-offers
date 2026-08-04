import Image from "next/image";
import Link from "next/link";
import { getChallengeForDate } from "@/lib/data/challenges";
import { toPublicChallenge } from "@/lib/types";

// This page shows "today's" item, which depends on the wall-clock date —
// without this, Next would prerender it once at build time and freeze
// the same item in place until the next deploy, defeating the daily
// rotation entirely.
export const dynamic = "force-dynamic";

export default function HomePage() {
  const challenge = toPublicChallenge(getChallengeForDate());

  return (
    <div className="flex flex-1 flex-col">
      <section className="border-b border-border bg-surface-muted">
        <div className="mx-auto flex max-w-3xl flex-col items-center gap-6 px-5 py-16 text-center sm:py-20">
          <p className="rounded-full border border-border bg-surface px-3 py-1 text-xs font-medium uppercase tracking-wide text-foreground-muted">
            Challenge #{challenge.challengeNumber} · today only
          </p>
          <h1 className="font-display text-4xl font-semibold tracking-tight sm:text-5xl">
            Talk the price down in five messages.
          </h1>
          <p className="max-w-xl text-base text-foreground-muted sm:text-lg">
            Everyone gets the same item. Everyone gets the same shopkeeper. How much of the available
            discount can you capture before your five offers run out?
          </p>
          <Link
            href="/play"
            className="rounded-full bg-accent px-7 py-3 text-base font-semibold text-accent-foreground shadow-sm transition-colors hover:bg-accent-strong"
          >
            Play today&apos;s game
          </Link>
        </div>
      </section>

      <section className="mx-auto w-full max-w-3xl px-5 py-14">
        <h2 className="mb-4 text-sm font-medium uppercase tracking-wide text-foreground-muted">
          Today&apos;s item
        </h2>
        <div className="flex flex-col gap-6 overflow-hidden rounded-2xl border border-border bg-surface sm:flex-row">
          <div className="relative h-56 w-full shrink-0 sm:h-auto sm:w-64">
            <Image src={challenge.imageUrl} alt={challenge.imageAlt} fill className="object-cover" priority />
          </div>
          <div className="flex flex-1 flex-col justify-center gap-3 px-6 py-6">
            <h3 className="font-display text-2xl font-semibold">{challenge.itemName}</h3>
            <p className="text-sm text-foreground-muted">{challenge.itemDescription}</p>
            <div className="mt-2 flex flex-wrap items-center gap-x-6 gap-y-2 text-sm">
              <span>
                Asking price:{" "}
                <strong className="font-display text-lg">${challenge.askingPrice}</strong>
              </span>
              <span className="text-foreground-muted">
                Selling: <strong className="text-foreground">{challenge.shopkeeperName}</strong>
              </span>
            </div>
            <p className="text-sm italic text-foreground-muted">{challenge.publicPersonaSummary}</p>
          </div>
        </div>
      </section>

      <section className="mx-auto w-full max-w-3xl px-5 py-4">
        <h2 className="mb-4 text-sm font-medium uppercase tracking-wide text-foreground-muted">
          How it works
        </h2>
        <ol className="grid gap-4 sm:grid-cols-2">
          {[
            "You have five messages.",
            "Make your case, name your price, or accept the seller's offer.",
            "Close the deal for the highest score.",
            "Share your result without spoiling the negotiation.",
          ].map((step, i) => (
            <li key={step} className="flex gap-3 rounded-xl border border-border bg-surface p-4">
              <span className="font-display text-lg font-semibold text-accent">{i + 1}</span>
              <span className="text-sm text-foreground-muted">{step}</span>
            </li>
          ))}
        </ol>
      </section>

      <section className="mx-auto w-full max-w-3xl px-5 py-14">
        <h2 className="mb-4 text-sm font-medium uppercase tracking-wide text-foreground-muted">
          Example result
        </h2>
        <div className="max-w-sm rounded-2xl border border-border bg-surface p-5 font-mono text-sm leading-relaxed">
          <p>🛍️ FIVE OFFERS #47</p>
          <p className="mt-2">1974 Film Camera</p>
          <p>Deal: $176</p>
          <p>Savings captured: 82%</p>
          <p>Messages: 4/5</p>
          <p className="mt-2 tracking-widest">⬛🟨🟩💰⬜</p>
        </div>
      </section>

      <section className="border-t border-border bg-surface-muted">
        <div className="mx-auto flex max-w-3xl flex-col items-center gap-4 px-5 py-14 text-center">
          <p className="text-sm text-foreground-muted">
            No account needed to play — start haggling right now.
          </p>
          <Link
            href="/play"
            className="rounded-full bg-accent px-7 py-3 text-base font-semibold text-accent-foreground shadow-sm transition-colors hover:bg-accent-strong"
          >
            Play today&apos;s game
          </Link>
        </div>
      </section>
    </div>
  );
}
