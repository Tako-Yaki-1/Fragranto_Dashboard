import assert from "node:assert/strict";
import test from "node:test";
import { splitBatches } from "../../lib/batches";
import type { Variant } from "../../lib/types";

const base = {
  id: 0,
  sizeMl: 10,
  kind: "decant" as const,
  sellCents: 95000,
  costCents: 60000,
  stock: 1,
  volumeMl: 0,
  convertedFrom: null,
  containerCostCents: 0,
  archived: false,
  createdAt: "2026-01-01T00:00:00.000Z",
};

function batch(id: number, over: Partial<Variant>): Variant {
  return { ...base, id, ...over };
}

test("current keeps in-stock active batches, older gathers sold-out and archived ones", () => {
  const rows = [
    batch(1, { stock: 4 }),
    batch(2, { stock: 0 }),
    batch(3, { stock: 2, archived: true }),
    batch(4, { stock: 1 }),
  ];
  const { current, older } = splitBatches(rows);
  assert.deepEqual(current.map((v) => v.id), [1, 4]);
  assert.deepEqual(older.map((v) => v.id), [2, 3]);
});

test("a size with nothing in stock puts every batch behind the toggle", () => {
  const rows = [batch(1, { stock: 0 }), batch(2, { stock: 0, archived: true })];
  const { current, older } = splitBatches(rows);
  assert.deepEqual(current, []);
  assert.deepEqual(older.map((v) => v.id), [1, 2]);
});

test("order is preserved within both groups", () => {
  const rows = [
    batch(1, { stock: 0 }),
    batch(2, { stock: 3 }),
    batch(3, { stock: 0 }),
    batch(4, { stock: 2 }),
  ];
  const { current, older } = splitBatches(rows);
  assert.deepEqual(current.map((v) => v.id), [2, 4]);
  assert.deepEqual(older.map((v) => v.id), [1, 3]);
});
