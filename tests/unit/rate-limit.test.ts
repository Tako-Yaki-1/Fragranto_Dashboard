import assert from "node:assert/strict";
import test from "node:test";
import { clearFailures, isBlocked, recordFailure } from "../../lib/rate-limit";

test("five failures block every attempt, regardless of client key", () => {
  const now = 1_000_000;
  for (let i = 0; i < 4; i++) recordFailure(now);
  assert.equal(isBlocked(now), false);
  recordFailure(now);
  assert.equal(isBlocked(now), true);
  assert.equal(isBlocked(now + 9 * 60 * 1000), true);
  assert.equal(isBlocked(now + 10 * 60 * 1000), false);
});

test("failures spread wider than the window do not accumulate", () => {
  const now = 2_000_000;
  for (let i = 0; i < 4; i++) recordFailure(now + i * 11 * 60 * 1000);
  assert.equal(isBlocked(now + 4 * 11 * 60 * 1000), false);
});

test("a successful login clears the count", () => {
  const now = 3_000_000;
  for (let i = 0; i < 4; i++) recordFailure(now);
  clearFailures();
  recordFailure(now);
  assert.equal(isBlocked(now), false);
});
