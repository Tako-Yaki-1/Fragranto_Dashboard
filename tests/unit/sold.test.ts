import assert from "node:assert/strict";
import test from "node:test";
import { pickPrefill } from "../../lib/sold";
import type { SellableVariant } from "../../lib/types";

const base = {
  productId: 1,
  productName: "Noir Oud",
  brand: null,
  hasImage: false,
  imageVersion: null,
  kind: "decant" as const,
  sizeMl: 10,
  sellCents: 95000,
  costCents: 60000,
  stock: 0,
  createdAt: "2026-01-01T00:00:00.000Z",
};

function variant(id: number, over: Partial<SellableVariant>): SellableVariant {
  return { ...base, variantId: id, ...over };
}

const variants: SellableVariant[] = [
  variant(11, { stock: 0, sellCents: 90000, createdAt: "2026-01-01T00:00:00.000Z" }),
  variant(12, { stock: 4, sellCents: 95000, createdAt: "2026-01-02T00:00:00.000Z" }),
  variant(13, { stock: 2, sellCents: 98000, createdAt: "2026-01-03T00:00:00.000Z" }),
  variant(20, { sizeMl: 5, stock: 3, sellCents: 55000 }),
];

test("sell prefill picks the requested batch when it has stock", () => {
  assert.deepEqual(pickPrefill(variants, 12), {
    productId: 1,
    variantId: 12,
    price: "950.00",
  });
});

test("sell prefill falls back to the first active batch with stock of the same size", () => {
  // 11 is out of stock: the next active batch of that size carries the sale.
  assert.deepEqual(pickPrefill(variants, 11), {
    productId: 1,
    variantId: 12,
    price: "950.00",
  });
});

test("sell prefill without an id takes the first active batch with stock overall", () => {
  assert.deepEqual(pickPrefill(variants, null), {
    productId: 1,
    variantId: 12,
    price: "950.00",
  });
});

test("sell prefill is null when nothing is sellable", () => {
  const empty = [variant(11, { stock: 0 })];
  assert.equal(pickPrefill(empty, 11), null);
  assert.equal(pickPrefill(empty, null), null);
});
