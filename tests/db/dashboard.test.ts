import assert from "node:assert/strict";
import test, { before } from "node:test";
import { resetDb, useTestDb } from "./helper";

useTestDb();

let q: typeof import("../../lib/queries");

before(async () => {
  q = await import("../../lib/queries");
});

const now = new Date("2026-03-15T12:00:00+08:00");

async function seedSale(soldAt: Date, qty: number, stock = 10): Promise<void> {
  const productId = await q.createProduct({ name: "Test Noir", brand: null, notes: null });
  const variantId = await q.addVariant({
    productId,
    sizeMl: 50,
    sellCents: 250000,
    costCents: 120000,
    stock,
  });
  const result = await q.createSale({
    variantId,
    qty,
    unitSellCents: 250000,
    extraCostCents: 5000,
    buyerName: null,
    soldAt,
  });
  assert.equal(result.ok, true);
}

test("day buckets split sales by Manila day and total them", async () => {
  await resetDb();
  // 23:30 and 00:10 Manila fall on different local days, one UTC day apart.
  await seedSale(new Date("2026-03-14T23:30:00+08:00"), 1);
  await seedSale(new Date("2026-03-15T00:10:00+08:00"), 2);
  // 10:00 and 23:30 the same local day share a bucket.
  await seedSale(new Date("2026-03-01T10:00:00+08:00"), 1);

  const dash = await q.getDashboard("day", now);
  assert.equal(dash.buckets.length, 30);
  assert.equal(dash.buckets[0].label, "2026-02-14");
  assert.equal(dash.buckets.at(-1)?.label, "2026-03-15");

  const byLabel = new Map(dash.buckets.map((b) => [b.label, b]));
  assert.deepEqual(byLabel.get("2026-03-14"), {
    label: "2026-03-14",
    revenueCents: 250000,
    cogsCents: 120000,
    grossProfitCents: 130000,
    saleCostsCents: 5000,
    expensesCents: 0,
    netProfitCents: 125000,
    units: 1,
  });
  assert.deepEqual(byLabel.get("2026-03-15"), {
    label: "2026-03-15",
    revenueCents: 500000,
    cogsCents: 240000,
    grossProfitCents: 260000,
    saleCostsCents: 5000,
    expensesCents: 0,
    netProfitCents: 255000,
    units: 2,
  });
  assert.deepEqual(byLabel.get("2026-03-01"), {
    label: "2026-03-01",
    revenueCents: 250000,
    cogsCents: 120000,
    grossProfitCents: 130000,
    saleCostsCents: 5000,
    expensesCents: 0,
    netProfitCents: 125000,
    units: 1,
  });

  assert.equal(dash.revenueCents, 1000000);
  assert.equal(dash.cogsCents, 480000);
  assert.equal(dash.grossProfitCents, 520000);
  assert.equal(dash.saleCostsCents, 15000);
  assert.equal(dash.expensesCents, 0);
  assert.equal(dash.netProfitCents, 505000);
  assert.equal(dash.units, 4);
});

test("expenses lower net profit in their own bucket and the total", async () => {
  await resetDb();
  await seedSale(new Date("2026-03-14T23:30:00+08:00"), 1);
  await seedSale(new Date("2026-03-15T00:10:00+08:00"), 2);
  await q.createExpense({ amountCents: 1500, note: "BDO", spentAt: new Date("2026-03-14T09:00:00+08:00") });
  await q.createExpense({ amountCents: 25000, note: null, spentAt: new Date("2026-03-15T09:00:00+08:00") });
  // Outside the 30 day window: counted nowhere, so the totals stay honest.
  await q.createExpense({ amountCents: 5000, note: "old", spentAt: new Date("2026-01-05T09:00:00+08:00") });

  const dash = await q.getDashboard("day", now);
  const byLabel = new Map(dash.buckets.map((bucket) => [bucket.label, bucket]));
  assert.equal(byLabel.get("2026-03-14")?.revenueCents, 250000);
  assert.equal(byLabel.get("2026-03-14")?.cogsCents, 120000);
  assert.equal(byLabel.get("2026-03-14")?.grossProfitCents, 130000);
  assert.equal(byLabel.get("2026-03-14")?.saleCostsCents, 5000);
  assert.equal(byLabel.get("2026-03-14")?.expensesCents, 1500);
  assert.equal(byLabel.get("2026-03-14")?.netProfitCents, 123500);
  assert.equal(byLabel.get("2026-03-15")?.revenueCents, 500000);
  assert.equal(byLabel.get("2026-03-15")?.cogsCents, 240000);
  assert.equal(byLabel.get("2026-03-15")?.grossProfitCents, 260000);
  assert.equal(byLabel.get("2026-03-15")?.saleCostsCents, 5000);
  assert.equal(byLabel.get("2026-03-15")?.expensesCents, 25000);
  assert.equal(byLabel.get("2026-03-15")?.netProfitCents, 230000);
  assert.equal(dash.revenueCents, 750000);
  assert.equal(dash.cogsCents, 360000);
  assert.equal(dash.grossProfitCents, 130000 + 260000);
  assert.equal(dash.saleCostsCents, 10000);
  assert.equal(dash.expensesCents, 26500);
  assert.equal(dash.netProfitCents, 130000 + 260000 - 10000 - 26500);
});

test("other ranges use Monday weeks, months and years", async () => {
  await resetDb();
  await seedSale(new Date("2026-03-15T10:00:00+08:00"), 1);

  const week = await q.getDashboard("week", now);
  assert.equal(week.buckets.length, 12);
  assert.equal(week.buckets.at(-1)?.label, "2026-03-09");
  assert.equal(week.buckets.at(-1)?.units, 1);

  const month = await q.getDashboard("month", now);
  assert.equal(month.buckets.length, 12);
  assert.equal(month.buckets[0].label, "2025-04-01");
  assert.equal(month.buckets.at(-1)?.label, "2026-03-01");
  assert.equal(month.buckets.at(-1)?.units, 1);

  const year = await q.getDashboard("year", now);
  assert.equal(year.buckets.length, 5);
  assert.equal(year.buckets[0].label, "2022-01-01");
  assert.equal(year.buckets.at(-1)?.label, "2026-01-01");
  assert.equal(year.buckets.at(-1)?.units, 1);
});

test("no sales gives zeroed buckets and totals", async () => {
  await resetDb();
  const dash = await q.getDashboard("day", now);
  assert.equal(dash.buckets.length, 30);
  assert.ok(
    dash.buckets.every(
      (b) =>
        b.revenueCents === 0 &&
        b.cogsCents === 0 &&
        b.grossProfitCents === 0 &&
        b.saleCostsCents === 0 &&
        b.expensesCents === 0 &&
        b.netProfitCents === 0 &&
        b.units === 0,
    ),
  );
  assert.equal(dash.revenueCents, 0);
  assert.equal(dash.cogsCents, 0);
  assert.equal(dash.grossProfitCents, 0);
  assert.equal(dash.saleCostsCents, 0);
  assert.equal(dash.expensesCents, 0);
  assert.equal(dash.netProfitCents, 0);
  assert.equal(dash.units, 0);
  assert.deepEqual(dash.previous, {
    revenueCents: 0,
    cogsCents: 0,
    grossProfitCents: 0,
    saleCostsCents: 0,
    expensesCents: 0,
    netProfitCents: 0,
    units: 0,
  });
  assert.equal(dash.lowStockCount, 0);
});

test("previous period covers the window immediately before the current buckets", async () => {
  await resetDb();
  // Day window is 2026-02-14..2026-03-15, so the previous 30 days are 2026-01-15..2026-02-13.
  await seedSale(new Date("2026-01-15T10:00:00+08:00"), 1);
  await seedSale(new Date("2026-02-13T23:30:00+08:00"), 2);
  await seedSale(new Date("2026-02-14T00:10:00+08:00"), 1);
  await seedSale(new Date("2026-03-15T10:00:00+08:00"), 1);
  await seedSale(new Date("2026-01-14T10:00:00+08:00"), 1);
  await q.createExpense({ amountCents: 4000, note: "prior", spentAt: new Date("2026-02-13T09:00:00+08:00") });
  await q.createExpense({ amountCents: 1000, note: "current", spentAt: new Date("2026-02-14T09:00:00+08:00") });

  const day = await q.getDashboard("day", now);
  assert.deepEqual(day.previous, {
    revenueCents: 750000,
    cogsCents: 360000,
    grossProfitCents: 130000 + 260000,
    saleCostsCents: 10000,
    expensesCents: 4000,
    netProfitCents: 130000 + 260000 - 10000 - 4000,
    units: 3,
  });

  // Week window is 2025-12-22..2026-03-15, so the previous 12 weeks are 2025-09-29..2025-12-15.
  await resetDb();
  await seedSale(new Date("2025-09-29T10:00:00+08:00"), 1);
  await seedSale(new Date("2025-12-15T23:30:00+08:00"), 1);
  await seedSale(new Date("2025-12-22T00:10:00+08:00"), 1);
  await seedSale(new Date("2025-09-28T23:30:00+08:00"), 1);
  await q.createExpense({ amountCents: 3000, note: "prior", spentAt: new Date("2025-12-15T09:00:00+08:00") });
  await q.createExpense({ amountCents: 5000, note: "outside", spentAt: new Date("2025-09-28T09:00:00+08:00") });
  const week = await q.getDashboard("week", now);
  assert.deepEqual(week.previous, {
    revenueCents: 500000,
    cogsCents: 240000,
    grossProfitCents: 2 * 130000,
    saleCostsCents: 10000,
    expensesCents: 3000,
    netProfitCents: 2 * 130000 - 10000 - 3000,
    units: 2,
  });
});

test("low stock lists active sizes at or below two, smallest first, with the first active batch id", async () => {
  await resetDb();
  const productId = await q.createProduct({ name: "Noir Oud", brand: null, notes: null });
  const add = (sizeMl: number, stock: number) =>
    q.addVariant({ productId, sizeMl, sellCents: 100000, costCents: 50000, stock });
  await add(10, 3);
  const id30 = await add(30, 2);
  const id50 = await add(50, 0);
  const id100 = await add(100, 1);
  const hidden = await add(200, 1);
  await q.archiveVariant(hidden, true);

  const archivedProduct = await q.createProduct({ name: "Gone", brand: null, notes: null });
  await q.addVariant({ productId: archivedProduct, sizeMl: 10, sellCents: 1, costCents: 0, stock: 0 });
  await q.archiveProduct(archivedProduct, true);

  const dash = await q.getDashboard("day", now);
  assert.deepEqual(dash.lowStock, [
    { productId, productName: "Noir Oud", sizeMl: 50, kind: "decant", stock: 0, batchId: id50 },
    { productId, productName: "Noir Oud", sizeMl: 100, kind: "decant", stock: 1, batchId: id100 },
    { productId, productName: "Noir Oud", sizeMl: 30, kind: "decant", stock: 2, batchId: id30 },
  ]);
  assert.equal(dash.lowStockCount, 3);
});

test("a size with several batches is judged on its total stock, and batchId is the oldest active batch", async () => {
  await resetDb();
  const productId = await q.createProduct({ name: "Noir Oud", brand: null, notes: null });
  // 1 + 2 = 3 on hand: not low, however it is split across batches.
  await q.addVariant({ productId, sizeMl: 10, sellCents: 100000, costCents: 50000, stock: 1 });
  await q.addVariant({ productId, sizeMl: 10, sellCents: 100000, costCents: 50000, stock: 2 });
  // 1 + 1 = 2: one low row, not two.
  const older = await q.addVariant({ productId, sizeMl: 30, sellCents: 100000, costCents: 50000, stock: 1 });
  await q.addVariant({ productId, sizeMl: 30, sellCents: 100000, costCents: 50000, stock: 1 });
  const archivedBatch = await q.addVariant({ productId, sizeMl: 30, sellCents: 100000, costCents: 50000, stock: 4 });
  await q.archiveVariant(archivedBatch, true);

  const dash = await q.getDashboard("day", now);
  assert.deepEqual(dash.lowStock, [
    { productId, productName: "Noir Oud", sizeMl: 30, kind: "decant", stock: 2, batchId: older },
  ]);
});

test("low stock returns every low size, not a capped preview", async () => {
  await resetDb();
  const productId = await q.createProduct({ name: "Many Sizes", brand: null, notes: null });
  for (let sizeMl = 1; sizeMl <= 25; sizeMl++) {
    await q.addVariant({ productId, sizeMl, sellCents: 100000, costCents: 50000, stock: 1 });
  }

  const dash = await q.getDashboard("day", now);
  assert.equal(dash.lowStockCount, 25);
  assert.equal(dash.lowStock.length, 25);
  assert.equal(dash.lowStock[0].sizeMl, 1);
  assert.equal(dash.lowStock.at(-1)?.sizeMl, 25);
});
