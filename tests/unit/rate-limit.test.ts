import assert from "node:assert/strict";
import test from "node:test";
import { clearFailures, isBlocked, recordFailure } from "../../lib/rate-limit";

test("five failures in the window block the key", () => {
  const key = "blocked-ip";
  const now = 1_000_000;
  for (let i = 0; i < 4; i++) recordFailure(key, now);
  assert.equal(isBlocked(key, now), false);
  recordFailure(key, now);
  assert.equal(isBlocked(key, now), true);
  assert.equal(isBlocked(key, now + 9 * 60 * 1000), true);
  assert.equal(isBlocked(key, now + 10 * 60 * 1000), false);
});

test("failures spread wider than the window do not accumulate", () => {
  const key = "slow-ip";
  const now = 2_000_000;
  for (let i = 0; i < 4; i++) recordFailure(key, now + i * 11 * 60 * 1000);
  assert.equal(isBlocked(key, now + 4 * 11 * 60 * 1000), false);
});

test("a successful login clears the count", () => {
  const key = "cleared-ip";
  const now = 3_000_000;
  for (let i = 0; i < 4; i++) recordFailure(key, now);
  clearFailures(key);
  recordFailure(key, now);
  assert.equal(isBlocked(key, now), false);
});
