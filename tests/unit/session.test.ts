import assert from "node:assert/strict";
import test from "node:test";
import { constantTimeEqual, signSession, verifySession } from "../../lib/session";

const SECRET = "test-secret";

test("session round-trips", () => {
  const token = signSession(Date.now() + 60_000, SECRET);
  assert.equal(verifySession(token, SECRET), true);
});

test("tampered signature fails", () => {
  const token = signSession(Date.now() + 60_000, SECRET);
  const [exp, sig] = token.split(".");
  const flipped = (sig[0] === "a" ? "b" : "a") + sig.slice(1);
  assert.equal(verifySession(`${exp}.${flipped}`, SECRET), false);
});

test("tampered expiry fails", () => {
  const token = signSession(Date.now() + 60_000, SECRET);
  const sig = token.split(".")[1];
  assert.equal(verifySession(`${Date.now() + 120_000}.${sig}`, SECRET), false);
});

test("wrong secret fails", () => {
  const token = signSession(Date.now() + 60_000, SECRET);
  assert.equal(verifySession(token, "other-secret"), false);
});

test("expired session fails", () => {
  const token = signSession(Date.now() - 1, SECRET);
  assert.equal(verifySession(token, SECRET), false);
});

test("garbage fails", () => {
  assert.equal(verifySession("", SECRET), false);
  assert.equal(verifySession("nonsense", SECRET), false);
  assert.equal(verifySession("1.2.3", SECRET), false);
});

test("constant time compare", () => {
  assert.equal(constantTimeEqual("fragranto", "fragranto"), true);
  assert.equal(constantTimeEqual("fragranto", "fragrant0"), false);
  assert.equal(constantTimeEqual("short", "longer"), false);
  assert.equal(constantTimeEqual("", ""), true);
});
