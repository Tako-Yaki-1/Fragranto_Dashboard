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

test("part words match and absent text does not", () => {
  assert.equal(matches("Sample — Rose Oud", "amp"), true);
  assert.equal(matches("Sample — Rose Oud", "10 ml"), false);
});
