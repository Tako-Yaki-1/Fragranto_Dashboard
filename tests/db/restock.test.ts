import assert from "node:assert/strict";
import test, { before } from "node:test";
import { resetDb, useTestDb } from "./helper";

useTestDb();

let q: typeof import("../../lib/queries");

before(async () => {
  q = await import("../../lib/queries");
});

const now = new Date("2026-03-15T12:00:00+08:00");
const daysAgo = (days: number) => new Date(now.getTime() - days * 24 * 60 * 60 * 1000);

async function productWithSize(
  name: string,
  sizeMl: number,
  stockOnHand: number,
  unitsSold: number,
  priceCents = 100000,
  costCents = 50000,
): Promise<{ productId: number; variantId: number }> {
  const productId = await q.createProduct({ name, brand: null, notes: null });
  const variantId = await q.addVariant({
    productId,
    sizeMl,
    sellCents: priceCents,
    costCents,
    stock: stockOnHand + unitsSold,
  });
  if (unitsSold > 0) {
    const sale = await q.createSale({
      variantId,
      qty: unitsSold,
      unitSellCents: priceCents,
      extraCostCents: 0,
      buyerName: null,
      soldAt: daysAgo(2),
    });
    assert.equal(sale.ok, true);
  }
  return { productId, variantId };
}

test("restock shows 30-day pace days left, reorder soon at 14 days, and the <=2 fallback", async () => {
  await resetDb();
  // 10 left, 30 sold in 30 days: 10 days left.
  await productWithSize("Fast Ten", 10, 10, 30);
  // 5 left, 5 sold in 30 days: 30 days left, not flagged.
  await productWithSize("Slow Twenty", 20, 5, 5);
  // 3 left, 1 sold: 90 days left, not flagged.
  await productWithSize("Slower Thirty", 30, 3, 1);
  // 2 left, no sales: fallback low-stock row.
  await productWithSize("Fallback Forty", 40, 2, 0);
  // Sold out after recent sales: 0 days left.
  await productWithSize("Gone Fifty", 50, 0, 10);
  // One old sale outside the 30-day window does not count as pace.
  const sixty = await q.createProduct({ name: "Old Sixty", brand: null, notes: null });
  const sixtyVariant = await q.addVariant({
    productId: sixty,
    sizeMl: 60,
    sellCents: 100000,
    costCents: 50000,
    stock: 2,
  });
  const sale = await q.createSale({
    variantId: sixtyVariant,
    qty: 1,
    unitSellCents: 100000,
    extraCostCents: 0,
    buyerName: null,
    soldAt: daysAgo(31),
  });
  assert.equal(sale.ok, true);
  // Archived variant is ignored.
  const archived = await productWithSize("Hidden Seventy", 70, 0, 5);
  await q.archiveVariant(archived.variantId, true);

  const dash = await q.getDashboard("day", now);
  assert.deepEqual(
    dash.lowStock.map((item) => [item.productName, item.sizeMl, item.stock, item.daysLeft]),
    [
      ["Gone Fifty", 50, 0, 0],
      ["Fast Ten", 10, 10, 10],
      ["Old Sixty", 60, 1, null],
      ["Fallback Forty", 40, 2, null],
    ],
  );
  assert.equal(dash.lowStockCount, 4);

  await resetDb();
});

test("best sellers rank top five by 30-day units, break ties by revenue then name, and skip archived/old", async () => {
  await resetDb();
  await productWithSize("Beta", 10, 0, 5, 120000, 60000); // 5 units, ₱6,000 revenue
  await productWithSize("Alpha", 10, 3, 5, 100000, 50000); // 5 units, ₱5,000 revenue
  await productWithSize("Gamma", 10, 0, 7, 80000, 40000); // 7 units, ₱5,600 revenue
  await productWithSize("Delta", 10, 2, 4, 100000, 60000); // 4 units, ₱4,000
  await productWithSize("Echo", 10, 2, 4, 100000, 60000); // 4 units, ₱4,000
  await productWithSize("Foxtrot", 10, 2, 3, 100000, 50000); // 6th place, cut

  // Archived product and archived variant are excluded even with huge sales.
  const archivedProduct = await productWithSize("Archived Perfume", 10, 0, 50);
  await q.archiveProduct(archivedProduct.productId, true);
  const archivedVariant = await productWithSize("Archived Batch", 10, 0, 40);
  await q.archiveVariant(archivedVariant.variantId, true);

  // Old sales fall outside the fixed 30-day window.
  const old = await q.createProduct({ name: "Old Sales", brand: null, notes: null });
  const oldVariant = await q.addVariant({
    productId: old,
    sizeMl: 10,
    sellCents: 100000,
    costCents: 50000,
    stock: 99,
  });
  await q.createSale({
    variantId: oldVariant,
    qty: 99,
    unitSellCents: 100000,
    extraCostCents: 0,
    buyerName: null,
    soldAt: daysAgo(31),
  });

  const top = await q.getBestSellers(now);
  assert.deepEqual(
    top.map((row) => [row.productName, row.sizeMl, row.units, row.revenueCents, row.grossProfitCents]),
    [
      ["Gamma", 10, 7, 560000, 280000],
      ["Beta", 10, 5, 600000, 300000],
      ["Alpha", 10, 5, 500000, 250000],
      ["Delta", 10, 4, 400000, 160000],
      ["Echo", 10, 4, 400000, 160000],
    ],
  );

  await resetDb();
});
