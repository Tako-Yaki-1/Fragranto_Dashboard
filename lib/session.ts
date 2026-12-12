import { createHmac, timingSafeEqual } from "node:crypto";

export function constantTimeEqual(a: string, b: string): boolean {
  const left = Buffer.from(a);
  const right = Buffer.from(b);
  if (left.length !== right.length) return false;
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
