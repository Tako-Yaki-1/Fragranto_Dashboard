/** Per-key failed-login limiter. Keys are client IPs; state is in memory. */
const MAX_FAILS = 5;
const WINDOW_MS = 10 * 60 * 1000;

type Entry = { fails: number; firstAt: number; blockedUntil: number };
// shortcut: memory is per instance, so serverless replicas each get MAX_FAILS;
// move to a shared store (DB/Upstash) if this ever needs to hold.
const entries = new Map<string, Entry>();

export function isBlocked(key: string, now: number = Date.now()): boolean {
  const entry = entries.get(key);
  return entry !== undefined && entry.blockedUntil > now;
}

export function recordFailure(key: string, now: number = Date.now()): void {
  const entry = entries.get(key);
  if (!entry || now - entry.firstAt > WINDOW_MS) {
    entries.set(key, { fails: 1, firstAt: now, blockedUntil: 0 });
    return;
  }
  entry.fails += 1;
  if (entry.fails >= MAX_FAILS) entry.blockedUntil = now + WINDOW_MS;
}

export function clearFailures(key: string): void {
  entries.delete(key);
}
