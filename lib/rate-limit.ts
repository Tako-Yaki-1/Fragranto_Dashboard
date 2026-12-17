/**
 * Failed-login throttle: one budget for the whole login, because the only client
 * address available is a client-controlled header.
 */
// shortcut: memory is per instance, so serverless replicas each get a fresh budget;
// move to a shared store (DB/Upstash) if this ever needs to hold across instances.
const MAX_FAILS = 5;
const WINDOW_MS = 10 * 60 * 1000;

let fails = 0;
let firstAt = 0;
let blockedUntil = 0;

export function isBlocked(now: number = Date.now()): boolean {
  return blockedUntil > now;
}

export function recordFailure(now: number = Date.now()): void {
  if (now - firstAt > WINDOW_MS) {
    fails = 1;
    firstAt = now;
    blockedUntil = 0;
    return;
  }
  fails += 1;
  if (fails >= MAX_FAILS) blockedUntil = now + WINDOW_MS;
}

export function clearFailures(): void {
  fails = 0;
  firstAt = 0;
  blockedUntil = 0;
}
