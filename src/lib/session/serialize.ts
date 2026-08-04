import { createHmac, timingSafeEqual } from "crypto";
import { getSessionSecret } from "../env";

function toBase64Url(buf: Buffer): string {
  return buf.toString("base64url");
}

function signature(payload: string): string {
  return toBase64Url(createHmac("sha256", getSessionSecret()).update(payload).digest());
}

// Signed, not encrypted: game state has no secrets in it (the floor price
// lives only in the challenge config and is looked up server-side by id,
// never embedded in the session), so integrity is all that's needed here
// — the client must not be able to forge messagesUsed, currentPrice, or
// turn history by editing the cookie.
export function sign<T>(data: T): string {
  const payload = toBase64Url(Buffer.from(JSON.stringify(data), "utf8"));
  return `${payload}.${signature(payload)}`;
}

export function verify<T>(token: string): T | null {
  const separatorIndex = token.lastIndexOf(".");
  if (separatorIndex === -1) return null;
  const payload = token.slice(0, separatorIndex);
  const sig = token.slice(separatorIndex + 1);

  let sigBuf: Buffer;
  let expectedBuf: Buffer;
  try {
    sigBuf = Buffer.from(sig, "base64url");
    expectedBuf = Buffer.from(signature(payload), "base64url");
  } catch {
    return null;
  }
  if (sigBuf.length !== expectedBuf.length || !timingSafeEqual(sigBuf, expectedBuf)) {
    return null;
  }

  try {
    return JSON.parse(Buffer.from(payload, "base64url").toString("utf8")) as T;
  } catch {
    return null;
  }
}
