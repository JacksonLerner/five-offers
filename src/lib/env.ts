// SESSION_SECRET signs the game-state cookie (see src/lib/session) so the
// client can hold its own state without being able to forge it. It's not
// a third-party credential, so a fixed dev-only fallback is fine locally
// — production must set a real one (`openssl rand -hex 32`).
export function getSessionSecret(): string {
  const secret = process.env.SESSION_SECRET;
  if (secret) return secret;
  if (process.env.NODE_ENV === "production") {
    throw new Error("SESSION_SECRET must be set in production — generate one with `openssl rand -hex 32`.");
  }
  return "dev-only-insecure-session-secret-do-not-use-in-production";
}
