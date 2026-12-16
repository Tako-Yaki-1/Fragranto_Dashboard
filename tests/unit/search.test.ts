import assert from "node:assert/strict";
import test from "node:test";
import { matches } from "../../lib/search";

test("an empty query keeps everything", () => {
  assert.equal(matches("Rose Oud", ""), true);
  assert.equal(matches("Rose Oud", "   "), true);
});

test("matching ignores case and accents", () => {
  assert.equal(matches("Ambré Nuit", "ambre"), true);
  assert.equal(matches("Ambre Nuit", "AMBRÉ"), true);
  assert.equal(matches("Nuit d'Issey", "D'ISSEY"), true);
});

test("every word must appear, in any order", () => {
  assert.equal(matches("Oud, Turkish rose", "rose oud"), true);
  assert.equal(matches("Oud, Turkish rose", "oud   rose"), true);
  assert.equal(matches("Oud, Turkish rose", "rose musk"), false);
  assert.equal(matches("Rose Oud", "rose zzz"), false);
});

test("word starts match, the middle of a word does not", () => {
  assert.equal(matches("Sample — Rose Oud", "ros"), true);
  assert.equal(matches("Sample — Rose Oud", "amp"), false);
  assert.equal(matches("Ambre Nuit", "mbre"), false);
});

test("a number must be a whole word, so it cannot hide inside a date", () => {
  assert.equal(matches("Dec 13, 2026 Sample buyer 2", "buyer 1"), false);
  assert.equal(matches("Dec 14, 2026 Sample buyer 1", "buyer 1"), true);
  assert.equal(matches("Sample buyer 10", "10"), true);
  assert.equal(matches("Sample buyer 10", "1"), false);
});
