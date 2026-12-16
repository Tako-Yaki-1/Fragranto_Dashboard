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
  const { createdAt, ...rest } = list[0];
  assert.ok(Date.parse(createdAt) > 0);
  assert.deepEqual(rest, {
    variantId,
    productId: 1,
    productName: "Test Noir",
    brand: null,
    sizeMl: 50,
    kind: "decant",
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
    variantId,
    productId: 1,
    productName: "Test Noir",
    sizeMl: 50,
    kind: "decant",
    qty: 1,
    unitSellCents: 250000,
    unitCostCents: 120000,
    extraCostCents: 5000,
    buyerName: "Ana",
    revenueCents: 250000,
    profitCents: 125000,
  });
  assert.equal(list[1].revenueCents, 500000);
  assert.equal(list[1].profitCents, 255000);
});

test("editing a sale saves the fields and moves stock by the difference", async () => {
  const { variantId } = await seed(5);
  const created = await q.createSale(saleInput(variantId, 1));
  assert.equal(created.ok, true);
  assert.equal(await stockOf(variantId), 4);
  const [row] = await q.listSales();

  const edit = (qty: number) => ({
    variantId,
    qty,
    unitSellCents: 260000,
    unitCostCents: 130000,
    extraCostCents: 7000,
    buyerName: "Bea",
    soldAt: new Date("2026-03-20T12:00:00+08:00"),
  });

  assert.deepEqual(await q.updateSale(row.id, edit(3)), { ok: true });
  assert.equal(await stockOf(variantId), 2); // 5 − 3

  const [after] = await q.listSales();
  assert.equal(after.qty, 3);
  assert.equal(after.unitSellCents, 260000);
  assert.equal(after.unitCostCents, 130000);
  assert.equal(after.extraCostCents, 7000);
  assert.equal(after.buyerName, "Bea");
  assert.equal(after.soldAt, "2026-03-20T04:00:00.000Z");

  // Lowering the quantity returns the difference to stock.
  assert.deepEqual(await q.updateSale(row.id, edit(1)), { ok: true });
  assert.equal(await stockOf(variantId), 4);

  // More than is on hand is refused and changes nothing.
  assert.equal((await q.updateSale(row.id, edit(9))).ok, false);
  assert.equal(await stockOf(variantId), 4);
  assert.equal((await q.listSales())[0].qty, 1);

  // A missing sale changes nothing.
  assert.equal((await q.updateSale(999999, edit(1))).ok, false);
  assert.equal(await stockOf(variantId), 4);
});

test("editing a sale to another size moves stock between them", async () => {
  await resetDb();
  const productId = await q.createProduct({ name: "Move Test", brand: null, notes: null });
  await q.addBottle({ productId, sellCents: 500000, costCents: 300000, stock: 1, volumeMl: 100 });
  const decantId = await q.addVariant({
    productId,
    sizeMl: 10,
    sellCents: 90000,
    costCents: 50000,
    stock: 2,
  });
  const variants = (await q.listProducts())[0].variants;
  const bottleId = variants.find((v) => v.kind === "bottle")!.id;

  const created = await q.createSale({
    variantId: bottleId,
    qty: 1,
    unitSellCents: 500000,
    extraCostCents: 0,
    buyerName: null,
    soldAt: new Date("2026-04-01T12:00:00+08:00"),
  });
  assert.equal(created.ok, true);
  assert.equal(await stockOf(bottleId), 0);

  const edit = (targetId: number, qty: number) => ({
    variantId: targetId,
    qty,
    unitSellCents: 90000,
    unitCostCents: 50000,
    extraCostCents: 0,
    buyerName: null,
    soldAt: new Date("2026-04-01T12:00:00+08:00"),
  });
  const [row] = await q.listSales();

  // Sold as a full bottle, actually a 10 ml decant: the bottle comes back, the decant goes out.
  assert.deepEqual(await q.updateSale(row.id, edit(decantId, 1)), { ok: true });
  assert.equal(await stockOf(bottleId), 1);
  assert.equal(await stockOf(decantId), 1);
  assert.equal((await q.listSales())[0].kind, "decant");

  // Moving to a size without enough stock is refused and leaves both sizes alone.
  assert.equal((await q.updateSale(row.id, edit(bottleId, 2))).ok, false);
  assert.equal(await stockOf(bottleId), 1);
  assert.equal(await stockOf(decantId), 1);
  const [kept] = await q.listSales();
  assert.equal(kept.kind, "decant");
  assert.equal(kept.qty, 1);

  // Back to the bottle, and a repeat save at the same size changes no stock.
  assert.deepEqual(await q.updateSale(row.id, edit(bottleId, 1)), { ok: true });
  assert.equal(await stockOf(bottleId), 0);
  assert.equal(await stockOf(decantId), 2);
  assert.deepEqual(await q.updateSale(row.id, edit(bottleId, 1)), { ok: true });
  assert.equal(await stockOf(bottleId), 0);

  await resetDb();
});

test("editing a sale cannot move it to another perfume", async () => {
  const { variantId } = await seed(2);
  const otherProduct = await q.createProduct({ name: "Other Perfume", brand: null, notes: null });
  const otherId = await q.addVariant({
    productId: otherProduct,
    sizeMl: 50,
    sellCents: 200000,
    costCents: 120000,
    stock: 3,
  });
  assert.equal((await q.createSale(saleInput(variantId, 1))).ok, true);
  const [row] = await q.listSales();

  const moved = await q.updateSale(row.id, { ...saleInput(otherId, 1), unitCostCents: 120000 });
  assert.equal(moved.ok, false);
  assert.equal(await stockOf(variantId), 1);
  assert.equal(await stockOf(otherId), 3);
  assert.equal((await q.listSales())[0].variantId, variantId);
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

test("recreating a sale keeps the captured cost even when the batch cost changed", async () => {
  await resetDb();
  const productId = await q.createProduct({ name: "Recreate Test", brand: null, notes: null });
  const variantId = await q.addVariant({ productId, sizeMl: 10, sellCents: 100000, costCents: 50000, stock: 3 });
  const soldAt = new Date("2026-03-10T12:00:00+08:00");
  const recorded = await q.createSale({ ...saleInput(variantId, 1), soldAt });
  assert.equal(recorded.ok, true);
  const saleId = recorded.ok ? recorded.id : 0;
  await q.deleteSale(saleId);
  // The batch is repriced while the sale is gone; the undo must keep the captured cost.
  await q.updateVariant(variantId, { sellCents: 100000, costCents: 90000 });

  const recreated = await q.createSale({ ...saleInput(variantId, 1), soldAt, unitCostCents: 50000 });
  assert.equal(recreated.ok, true);
  assert.equal(await stockOf(variantId), 2);
  const { rows } = await db.query<{ unit_cost_cents: number }>("SELECT unit_cost_cents FROM sales");
  assert.equal(rows[0].unit_cost_cents, 50000);

  const refused = await q.createSale({ ...saleInput(variantId, 5), soldAt, unitCostCents: 50000 });
  assert.equal(refused.ok, false);
  assert.equal(await stockOf(variantId), 2);

  await resetDb();
});
