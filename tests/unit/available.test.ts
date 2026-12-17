import assert from "node:assert/strict";
import test from "node:test";
import { availableRows } from "../../lib/available";
import type { ProductWithVariants, Variant } from "../../lib/types";

const base = {
  sizeMl: 0,
  kind: "bottle" as const,
  sellCents: 100000,
  costCents: 50000,
  stock: 0,
  volumeMl: 0,
  convertedFrom: null,
  containerCostCents: 0,
  archived: false,
  createdAt: "2026-01-01T00:00:00.000Z",
};

function variant(id: number, over: Partial<Variant>): Variant {
  return { ...base, id, ...over };
}

function product(id: number, over: Partial<ProductWithVariants> = {}): ProductWithVariants {
  return {
    id,
    name: `Perfume ${id}`,
    brand: null,
    notes: null,
    archived: false,
    hasImage: false,
    imageVersion: null,
    variants: [],
    ...over,
  };
}

test("sizes are summed across batches and keep their price range", () => {
  const rows = availableRows([
    product(1, {
      name: "Ambre",
      variants: [
        variant(1, { sizeMl: 10, kind: "decant", stock: 1, sellCents: 95000 }),
        variant(2, { sizeMl: 10, kind: "decant", stock: 2, sellCents: 100000 }),
        variant(3, { stock: 0, sellCents: 650000 }),
      ],
    }),
  ]);

  assert.equal(rows.length, 1);
  assert.deepEqual(rows[0].sizes, [
    { kind: "bottle", sizeMl: 0, stock: 0, minSellCents: 650000, maxSellCents: 650000, sellBatchId: null, sellBatchSellCents: null },
    { kind: "decant", sizeMl: 10, stock: 3, minSellCents: 95000, maxSellCents: 100000, sellBatchId: 1, sellBatchSellCents: 95000 },
  ]);
  assert.equal(rows[0].pieces, 3);
  assert.equal(rows[0].soldOut, false);
});

test("archived rows are left out and a perfume with no batches is dropped", () => {
  const rows = availableRows([
    product(1, { name: "Archived batch", variants: [variant(1, { stock: 5, archived: true })] }),
    product(2, { name: "Archived perfume", archived: true, variants: [variant(2, { stock: 5 })] }),
    product(3, { name: "Sold out", variants: [variant(3, { stock: 0 })] }),
  ]);

  assert.deepEqual(
    rows.map((row) => [row.name, row.soldOut, row.pieces]),
    [["Sold out", true, 0]],
  );
});

test("in-stock perfumes come first, then by name", () => {
  const rows = availableRows([
    product(1, { name: "Zeta", variants: [variant(1, { stock: 0 })] }),
    product(2, { name: "Beta", variants: [variant(2, { stock: 2 })] }),
    product(3, { name: "Alpha", variants: [variant(3, { stock: 1 })] }),
  ]);

  assert.deepEqual(
    rows.map((row) => row.name),
    ["Alpha", "Beta", "Zeta"],
  );
});
