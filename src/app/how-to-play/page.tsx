import Link from "next/link";

export default function HowToPlayPage() {
  return (
    <div className="mx-auto flex w-full max-w-2xl flex-1 flex-col gap-8 px-5 py-12">
      <div>
        <h1 className="font-display text-3xl font-semibold">How to play</h1>
        <p className="mt-2 text-foreground-muted">
          Everyone gets the same item. Everyone gets the same shopkeeper. How much of the available
          discount can you capture before your five offers run out?
        </p>
      </div>

      <ol className="space-y-4">
        {[
          {
            title: "You have five messages.",
            body: "Each one counts — plan what you'll say, don't waste a turn.",
          },
          {
            title: "Make your case, name your price, or accept the seller's offer.",
            body: "A specific, credible reason works better than a generic lowball. Knowing something about the item, offering to make things easy for the seller, or just being reasonable all matter.",
          },
          {
            title: "Close the deal for the highest score.",
            body: "Your score is based on how much of the gap between the asking price and the seller's hidden minimum you actually captured — plus a small bonus for closing quickly.",
          },
          {
            title: "Share your result without spoiling the negotiation.",
            body: "The result grid shows the shape of your negotiation — no movement, small concessions, strong concessions, and the deal itself — without giving away exactly what worked.",
          },
        ].map((step, i) => (
          <li key={step.title} className="flex gap-4 rounded-xl border border-border bg-surface p-4">
            <span className="font-display text-xl font-semibold text-accent">{i + 1}</span>
            <div>
              <p className="font-medium">{step.title}</p>
              <p className="mt-1 text-sm text-foreground-muted">{step.body}</p>
            </div>
          </li>
        ))}
      </ol>

      <div className="rounded-xl border border-border bg-surface-muted p-4 text-sm text-foreground-muted">
        <p className="font-medium text-foreground">A few things worth knowing</p>
        <ul className="mt-2 list-disc space-y-1 pl-5">
          <li>You can accept the shopkeeper&apos;s current offer at any time — it doesn&apos;t use up a message.</li>
          <li>Repeating the same offer or getting hostile makes the shopkeeper less willing to move.</li>
          <li>The shopkeeper won&apos;t reveal their minimum price, no matter how you ask.</li>
          <li>A new item and shopkeeper arrive every day at midnight Eastern time.</li>
        </ul>
      </div>

      <Link
        href="/play"
        className="self-start rounded-full bg-accent px-6 py-2.5 font-semibold text-accent-foreground hover:bg-accent-strong"
      >
        Play today&apos;s game
      </Link>
    </div>
  );
}
