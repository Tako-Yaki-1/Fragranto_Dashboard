import { createHash, createHmac, timingSafeEqual } from "node:crypto";

export function constantTimeEqual(a: string, b: string): boolean {
  // Compare fixed-length digests so the time taken cannot reveal the input length.
  const left = createHash("sha256").update(a).digest();
  const right = createHash("sha256").update(b).digest();
  return timingSafeEqual(left, right);
}

function signature(expiresAtMs: number, secret: string): string {
  return createHmac("sha256", secret).update(String(expiresAtMs)).digest("hex");
}

/** Token format: `<expiresAtMs>.<hmac-sha256 hex>`. */
export function signSession(expiresAtMs: number, secret: string): string {
  return `${expiresAtMs}.${signature(expiresAtMs, secret)}`;
}

export function verifySession(token: string, secret: string, now: number = Date.now()): boolean {
  const dot = token.indexOf(".");
  if (dot <= 0) return false;
  const expiresAt = Number(token.slice(0, dot));
  if (!Number.isSafeInteger(expiresAt) || expiresAt <= now) return false;
  return constantTimeEqual(token.slice(dot + 1), signature(expiresAt, secret));
}
