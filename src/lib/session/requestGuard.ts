import { headers } from "next/headers";
import { checkRateLimit } from "./rateLimit";

// Returns an error message if this request should be blocked, or null if
// it's fine to proceed. See rateLimit.ts for the (in-memory, best-effort)
// limiting strategy this relies on.
export async function rateLimitOrNull(bucket: string): Promise<string | null> {
  const headerList = await headers();
  const ip = headerList.get("x-forwarded-for")?.split(",")[0]?.trim() ?? "unknown";
  if (!checkRateLimit(`${bucket}:${ip}`)) {
    return "Too many requests — please slow down and try again in a minute.";
  }
  return null;
}
