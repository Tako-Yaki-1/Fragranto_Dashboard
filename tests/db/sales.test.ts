import assert from "node:assert/strict";
import test, { before } from "node:test";
import { resetDb, useTestDb } from "./helper";

useTestDb();

let q: typeof import("../../lib/queries");
let db: typeof import("../../lib/db");

before(async () => {
  q = await import("../../lib/queries");
  db = await import("../../lib/db");
});

async function seed(stock: number, opts: { archiveVariant?: boolean; archiveProduct?: boolean } = {}) {
  await resetDb();
  const productId = await q.createProduct({ name: "Test Noir", brand: null, notes: null });
  const variantId = await q.addVariant({
    productId,
    sizeMl: 50,
    sellCents: 200000,
    costCents: 120000,
    stock,
  });
  if (opts.archiveVariant) await q.archiveVariant(variantId, true);
  if (opts.archiveProduct) await q.archiveProduct(productId, true);
  return { productId, variantId };
}

const soldAt = new Date("2026-03-14T23:30:00+08:00");

function saleInput(variantId: number, qty: number) {
  return {
    variantId,
    qty,
    unitSellCents: 250000,
    extraCostCents: 5000,
    buyerName: "Ana",
    soldAt,
  };
}

async function stockOf(variantId: number): Promise<number> {
  const { rows } = await db.query<{ stock: number }>("SELECT stock FROM variants WHERE id = $1", [variantId]);
  return rows[0].stock;
}

async function saleCount(): Promise<number> {
  const { rows } = await db.query<{ n: string }>("SELECT count(*)::text AS n FROM sales");
  return Number(rows[0].n);
}

test("selling all stock records one sale at the given time", async () => {
  const { variantId } = await seed(2);
  const result = await q.createSale(saleInput(variantId, 2));
  assert.equal(result.ok, true);

  assert.equal(await stockOf(variantId), 0);
  assert.equal(await saleCount(), 1);

  const { rows } = await db.query<{ sold_at: Date; unit_cost_cents: number; qty: number }>(
    "SELECT sold_at, unit_cost_cents, qty FROM sales",
  );
  assert.equal(rows[0].sold_at.getTime(), soldAt.getTime());
  assert.equal(rows[0].unit_cost_cents, 120000); // cost snapshotted from the variant
  assert.equal(rows[0].qty, 2);
});

test("selling with no stock is refused and writes nothing", async () => {
  const { variantId } = await seed(0);
  const result = await q.createSale(saleInput(variantId, 1));
  assert.equal(result.ok, false);
  assert.equal(await stockOf(variantId), 0);
  assert.equal(await saleCount(), 0);
});

test("two concurrent sells of the last unit: exactly one wins", async () => {
  const { variantId } = await seed(1);
  const [a, b] = await Promise.all([
    q.createSale(saleInput(variantId, 1)),
    q.createSale(saleInput(variantId, 1)),
  ]);
  assert.equal([a.ok, b.ok].filter(Boolean).length, 1);
  assert.equal(await stockOf(variantId), 0);
  assert.equal(await saleCount(), 1);
});

test("archived variants and archived products are refused", async () => {
  const archivedVariant = await seed(5, { archiveVariant: true });
  const variantResult = await q.createSale(saleInput(archivedVariant.variantId, 1));
  assert.equal(variantResult.ok, false);

  const archivedProduct = await seed(5, { archiveProduct: true });
  const productResult = await q.createSale(saleInput(archivedProduct.variantId, 1));
  assert.equal(productResult.ok, false);

  assert.equal(await saleCount(), 0);
});

test("sellable list excludes archived and keeps zero stock", async () => {
  const { variantId } = await seed(0);
  const list = await q.listSellableVariants();
  assert.equal(list.length, 1);
  assert.deepEqual(list[0], {
    variantId,
    productId: 1,
    productName: "Test Noir",
    brand: null,
    sizeMl: 50,
    kind: "bottle",
    sellCents: 200000,
    costCents: 120000,
    stock: 0,
    hasImage: false,
    imageVersion: null,
  });

  await q.archiveVariant(variantId, true);
  assert.equal((await q.listSellableVariants()).length, 0);
});

test("sales list is newest first with revenue and profit", async () => {
  const { variantId } = await seed(3);
  await q.createSale({ ...saleInput(variantId, 2), soldAt: new Date("2026-03-01T12:00:00+08:00") });
  await q.createSale({ ...saleInput(variantId, 1), soldAt: new Date("2026-03-10T12:00:00+08:00") });

  const list = await q.listSales();
  assert.equal(list.length, 2);
  assert.deepEqual(list[0], {
    id: list[0].id,
    soldAt: "2026-03-10T04:00:00.000Z",
    productName: "Test Noir",
    sizeMl: 50,
    kind: "bottle",
    qty: 1,
    unitSellCents: 250000,
    extraCostCents: 5000,
    buyerName: "Ana",
    revenueCents: 250000,
    profitCents: 125000,
  });
  assert.equal(list[1].revenueCents, 500000);
  assert.equal(list[1].profitCents, 255000);
});

test("deleting a sale returns stock exactly once", async () => {
  const { variantId } = await seed(1);
  const sale = await q.createSale(saleInput(variantId, 1));
  assert.equal(sale.ok, true);
  assert.equal(await stockOf(variantId), 0);

  const [row] = await q.listSales();
  await q.deleteSale(row.id);
  assert.equal(await stockOf(variantId), 1);
  assert.equal(await saleCount(), 0);

  // A stale list or double click deletes nothing more.
  await q.deleteSale(row.id);
  assert.equal(await stockOf(variantId), 1);
  assert.equal(await saleCount(), 0);
});
