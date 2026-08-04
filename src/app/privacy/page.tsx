export default function PrivacyPage() {
  return (
    <div className="mx-auto flex w-full max-w-2xl flex-1 flex-col gap-4 px-5 py-12 text-sm text-foreground-muted">
      <h1 className="font-display text-3xl font-semibold text-foreground">Privacy</h1>
      <p>
        Five Offers is a game, for entertainment only. Please don&apos;t enter real personal information,
        passwords, financial details, or anything sensitive into the negotiation chat.
      </p>
      <p>
        Messages you send during a negotiation are processed by a third-party AI provider (Anthropic) in
        order to generate the shopkeeper&apos;s replies and to keep the game fair. Game conversations may be
        stored to operate and improve the game, and to investigate abuse (for example, attempts to break
        the game&apos;s rules).
      </p>
      <p>
        Game progress for the day is stored in a cookie in your browser. If you play without creating an
        account, streaks and history are stored only in your browser&apos;s local storage and are not sent
        to us.
      </p>
      <p>
        This page is a plain-language summary, not a legal document, and will be expanded as accounts and
        additional features are added.
      </p>
    </div>
  );
}
