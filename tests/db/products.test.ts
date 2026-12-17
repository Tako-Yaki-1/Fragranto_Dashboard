import assert from "node:assert/strict";
import test, { before } from "node:test";
import { resetDb, useTestDb } from "./helper";

useTestDb();

let q: typeof import("../../lib/queries");

before(async () => {
  q = await import("../../lib/queries");
  await resetDb();
});

test("creates a product with variants ordered by size", async () => {
  const productId = await q.createProduct({ name: "Noir Oud", brand: "Maison", notes: "smoky" });
  await q.addVariant({ productId, sizeMl: 100, sellCents: 500000, costCents: 300000, stock: 3 });
  await q.addVariant({ productId, sizeMl: 10, sellCents: 80000, costCents: 40000, stock: 5 });

  const products = await q.listProducts();
  assert.equal(products.length, 1);
  assert.equal(products[0].name, "Noir Oud");
  assert.equal(products[0].brand, "Maison");
  assert.equal(products[0].archived, false);
  assert.deepEqual(
    products[0].variants.map((v) => v.sizeMl),
    [10, 100],
  );
  assert.equal(products[0].variants[1].sellCents, 500000);
  assert.equal(products[0].variants[1].stock, 3);
});

test("stock adjustment and floor at zero", async () => {
  const [product] = await q.listProducts();
  const variant = product.variants[0];

  assert.deepEqual(await q.adjustStock(variant.id, 3), { ok: true, stock: 8 });
  assert.deepEqual(await q.adjustStock(variant.id, -2), { ok: true, stock: 6 });

  const refused = await q.adjustStock(variant.id, -7);
  assert.equal(refused.ok, false);

  const [after] = await q.listProducts();
  assert.equal(after.variants.find((v) => v.id === variant.id)?.stock, 6);
});

test("adjusting a missing variant is refused", async () => {
  const result = await q.adjustStock(999999, 1);
  assert.equal(result.ok, false);
});

test("adjusting an archived batch is refused, in either direction", async () => {
  await resetDb();
  const productId = await q.createProduct({ name: "Archived Batch", brand: null, notes: null });
  const variantId = await q.addVariant({ productId, sizeMl: 10, sellCents: 100000, costCents: 50000, stock: 2 });
  await q.archiveVariant(variantId, true);
  const stockOf = async () =>
    (await q.listProducts()).find((p) => p.id === productId)!.variants.find((v) => v.id === variantId)!.stock;

  const added = await q.adjustStock(variantId, 3);
  assert.equal(added.ok, false);
  assert.equal(await stockOf(), 2);

  const removed = await q.adjustStock(variantId, -1);
  assert.equal(removed.ok, false);
  assert.equal(await stockOf(), 2);
});

test("restocking at a new cost blends the price", async () => {
  const productId = await q.createProduct({ name: "Z Blend Test", brand: null, notes: null });
  const id = await q.addVariant({ productId, sizeMl: 30, sellCents: 100000, costCents: 30000, stock: 2 });
  const find = async () =>
    (await q.listProducts()).find((p) => p.name === "Z Blend Test")?.variants.find((v) => v.id === id);

  // 2 at ₱300 + 3 at ₱350 = ₱1,650 over 5 = ₱330 each.
  assert.deepEqual(await q.adjustStock(id, 3, { costCents: 35000 }), { ok: true, stock: 5 });
  assert.equal((await find())?.costCents, 33000);
  assert.equal((await find())?.sellCents, 100000);

  // No price given: the cost stays as it was.
  await q.adjustStock(id, 1);
  assert.equal((await find())?.costCents, 33000);

  // Empty stock takes the new cost outright, and a new sell price is stored.
  await q.adjustStock(id, -6);
  await q.adjustStock(id, 1, { costCents: 30000, sellCents: 120000 });
  const restocked = await find();
  assert.equal(restocked?.costCents, 30000);
  assert.equal(restocked?.sellCents, 120000);
  assert.equal(restocked?.stock, 1);

  // Leave the shared fixture as it was.
  assert.deepEqual(await q.deleteProduct(productId), { ok: true });
});

test("a blocked delete reports every sale, not just one", async () => {
  const productId = await q.createProduct({ name: "Count Test", brand: null, notes: null });
  const id = await q.addVariant({ productId, sizeMl: 10, sellCents: 100000, costCents: 50000, stock: 3 });
  const soldAt = new Date("2026-05-01T12:00:00+08:00");
  for (let i = 0; i < 2; i++) {
    await q.createSale({
      variantId: id,
      qty: 1,
      unitSellCents: 100000,
      extraCostCents: 0,
      buyerName: null,
      soldAt,
    });
  }

  assert.deepEqual(await q.deleteVariant(id), { ok: false, sales: 2 });
  assert.deepEqual(await q.deleteProduct(productId), { ok: false, sales: 2 });

  await q.deleteProductWithSales(productId);
});

test("updates product metadata and variant price", async () => {
  const [product] = await q.listProducts();
  await q.updateProduct(product.id, { name: "Noir Oud Intense", brand: null, notes: "smoky, amber" });
  const variant = product.variants[0];
  await q.updateVariant(variant.id, { sellCents: 95000, costCents: 41000 });

  const [updated] = await q.listProducts();
  assert.equal(updated.name, "Noir Oud Intense");
  assert.equal(updated.brand, null);
  assert.equal(updated.notes, "smoky, amber");
  assert.equal(updated.variants.find((v) => v.id === variant.id)?.sellCents, 95000);
  assert.equal(updated.variants.find((v) => v.id === variant.id)?.costCents, 41000);
});

test("archiving persists and keeps the row listed", async () => {
  const [product] = await q.listProducts();
  const variant = product.variants[0];

  await q.archiveVariant(variant.id, true);
  await q.archiveProduct(product.id, true);

  const [after] = await q.listProducts();
  assert.equal(after.archived, true);
  assert.equal(after.variants.find((v) => v.id === variant.id)?.archived, true);

  await q.archiveProduct(product.id, false);
  const [restored] = await q.listProducts();
  assert.equal(restored.archived, false);
});

test("inventory counts skip archived rows and zero stock", async () => {
  await resetDb();

  const noir = await q.createProduct({ name: "Noir Oud", brand: null, notes: null });
  await q.addVariant({ productId: noir, sizeMl: 10, sellCents: 100000, costCents: 50000, stock: 0 });
  await q.addVariant({ productId: noir, sizeMl: 50, sellCents: 200000, costCents: 100000, stock: 3 });
  const archivedSize = await q.addVariant({
    productId: noir,
    sizeMl: 100,
    sellCents: 300000,
    costCents: 150000,
    stock: 5,
  });
  await q.archiveVariant(archivedSize, true);

  const rose = await q.createProduct({ name: "Rose Oud", brand: null, notes: null });
  await q.addVariant({ productId: rose, sizeMl: 10, sellCents: 100000, costCents: 50000, stock: 0 });

  const gone = await q.createProduct({ name: "Gone", brand: null, notes: null });
  await q.addVariant({ productId: gone, sizeMl: 10, sellCents: 100000, costCents: 50000, stock: 9 });
  await q.archiveProduct(gone, true);

  assert.deepEqual(await q.inventoryCounts(), {
    perfumes: 2,
    available: 1,
    outOfStock: 1,
    units: 3,
    inventoryValueCents: 300000,
  });

  await resetDb();
  assert.deepEqual(await q.inventoryCounts(), {
    perfumes: 0,
    available: 0,
    outOfStock: 0,
    units: 0,
    inventoryValueCents: 0,
  });
});

test("a second batch of the same size is a new row, oldest first", async () => {
  await resetDb();
  const productId = await q.createProduct({ name: "Batched Oud", brand: null, notes: null });
  const older = await q.addVariant({ productId, sizeMl: 10, sellCents: 350000, costCents: 240000, stock: 2 });
  const newer = await q.addVariant({ productId, sizeMl: 10, sellCents: 380000, costCents: 260000, stock: 5 });

  const [product] = await q.listProducts();
  const rows = product.variants.filter((v) => v.kind === "decant");
  assert.deepEqual(rows.map((v) => v.id), [older, newer]);
  assert.deepEqual(rows.map((v) => v.sellCents), [350000, 380000]);
  assert.deepEqual(rows.map((v) => v.stock), [2, 5]);
  assert.ok(Date.parse(rows[0].createdAt) <= Date.parse(rows[1].createdAt));

  await resetDb();
});

test("each bottle added is its own batch at its own price", async () => {
  await resetDb();
  const productId = await q.createProduct({ name: "Noir Oud", brand: null, notes: null });
  await q.addBottle({ productId, sellCents: 650000, costCents: 420000, stock: 1, volumeMl: 100 });
  await q.addBottle({ productId, sellCents: 700000, costCents: 450000, stock: 2, volumeMl: 100 });

  const [product] = await q.listProducts();
  const bottles = product.variants.filter((v) => v.kind === "bottle");
  assert.equal(bottles.length, 2);
  assert.deepEqual(bottles.map((b) => b.sellCents), [650000, 700000]);
  assert.deepEqual(bottles.map((b) => b.stock), [1, 2]);
  assert.deepEqual(bottles.map((b) => b.volumeMl), [100, 100]);

  await resetDb();
});

test("converting a bottle consumes one, splits its whole cost and adds a decant batch", async () => {
  await resetDb();
  const productId = await q.createProduct({ name: "Pour Oud", brand: null, notes: null });
  await q.addBottle({ productId, sellCents: 650000, costCents: 240000, stock: 2, volumeMl: 100 });
  const [before] = await q.listProducts();
  const bottle = before.variants.find((v) => v.kind === "bottle")!;
  const find = async () =>
    (await q.listProducts()).find((p) => p.id === productId)!.variants;

  // 9 × 10 ml = 90 of 100 ml: allowed with a warning; ₱2,400 split over 9 = ₱266.67 each.
  const under = await q.convertBottle({ bottleId: bottle.id, sizeMl: 10, qty: 9, sellCents: 95000 });
  assert.equal(under.ok, true);
  assert.match(under.ok ? (under.warning ?? "") : "", /90 of 100 ml/);
  let variants = await find();
  assert.equal(variants.find((v) => v.id === bottle.id)?.stock, 1);
  const decant = variants.find((v) => v.kind === "decant")!;
  assert.deepEqual(
    { sizeMl: decant.sizeMl, sellCents: decant.sellCents, costCents: decant.costCents, stock: decant.stock, volumeMl: decant.volumeMl },
    { sizeMl: 10, sellCents: 95000, costCents: 26667, stock: 9, volumeMl: 0 },
  );

  // Over the bottle volume is refused and changes nothing.
  const over = await q.convertBottle({ bottleId: bottle.id, sizeMl: 10, qty: 11, sellCents: 95000 });
  assert.deepEqual(over, {
    ok: false,
    error: "That pours 110 ml from a 100 ml bottle. Lower the quantity or size.",
  });
  assert.equal((await find()).find((v) => v.id === bottle.id)?.stock, 1);
  assert.equal((await find()).filter((v) => v.kind === "decant").length, 1);

  // Exact match: last bottle consumed, no warning, ₱2,400 / 20 = ₱120 each.
  const exact = await q.convertBottle({ bottleId: bottle.id, sizeMl: 5, qty: 20, sellCents: 55000 });
  assert.deepEqual(exact, { ok: true, batchId: exact.ok ? exact.batchId : 0 });
  variants = await find();
  assert.equal(variants.find((v) => v.id === bottle.id)?.stock, 0);
  const second = variants.filter((v) => v.kind === "decant").find((v) => v.sizeMl === 5)!;
  assert.equal(second.costCents, 12000);
  assert.equal(second.stock, 20);

  // Now empty: refused.
  const empty = await q.convertBottle({ bottleId: bottle.id, sizeMl: 5, qty: 1, sellCents: 55000 });
  assert.equal(empty.ok, false);
  assert.match(empty.ok ? "" : empty.error, /out of stock/);

  await resetDb();
});

test("conversion allocates the bottle cost plus container cost across the pieces", async () => {
  await resetDb();
  const productId = await q.createProduct({ name: "Container Test", brand: null, notes: null });
  // The prompt's example: ₱2,000 bottle → 10 × 10 ml with ₱15 empty bottles.
  await q.addBottle({ productId, sellCents: 300000, costCents: 200000, stock: 1, volumeMl: 100 });
  const [before] = await q.listProducts();
  const bottle = before.variants.find((v) => v.kind === "bottle")!;

  const result = await q.convertBottle({
    bottleId: bottle.id,
    sizeMl: 10,
    qty: 10,
    sellCents: 30000,
    containerCostCents: 1500,
  });
  assert.equal(result.ok, true);
  assert.equal(result.ok ? result.warning : "x", undefined);

  const [after] = await q.listProducts();
  const decant = after.variants.find((v) => v.kind === "decant")!;
  // (₱2,000 + 10 × ₱15) / 10 = ₱215 per decant.
  assert.deepEqual(
    { costCents: decant.costCents, stock: decant.stock, container: decant.containerCostCents, from: decant.convertedFrom },
    { costCents: 21500, stock: 10, container: 1500, from: bottle.id },
  );
  assert.equal(after.variants.find((v) => v.id === bottle.id)?.stock, 0);

  // Pure inventory transfer: no sale, no revenue, no profit.
  assert.equal((await q.listSales()).length, 0);
  const dash = await q.getDashboard("day", new Date());
  assert.equal(dash.revenueCents, 0);
  assert.equal(dash.netProfitCents, 0);

  // Inventory value: bottle gone (0 × cost), decants carry bottle cost + containers.
  assert.equal((await q.inventoryCounts()).inventoryValueCents, 10 * 21500);

  await resetDb();
});

test("selling a converted decant books COGS at its saved unit cost, and history survives cost edits", async () => {
  await resetDb();
  const productId = await q.createProduct({ name: "Converted Sale", brand: null, notes: null });
  await q.addBottle({ productId, sellCents: 300000, costCents: 200000, stock: 1, volumeMl: 100 });
  const bottle = (await q.listProducts())[0].variants.find((v) => v.kind === "bottle")!;
  await q.convertBottle({ bottleId: bottle.id, sizeMl: 10, qty: 10, sellCents: 30000, containerCostCents: 1500 });

  const soldAt = new Date("2026-03-15T12:00:00+08:00");
  const sale = await q.createSale({
    variantId: (await q.listProducts())[0].variants.find((v) => v.kind === "decant")!.id,
    qty: 1,
    unitSellCents: 30000,
    extraCostCents: 0,
    buyerName: null,
    soldAt,
  });
  assert.equal(sale.ok, true);

  // COGS uses the saved unit cost (₱215), not the bottle's ₱2,000 or a blended figure.
  const dash = await q.getDashboard("day", soldAt);
  assert.equal(dash.cogsCents, 21500);
  assert.equal(dash.grossProfitCents, 30000 - 21500);
  assert.equal(dash.netProfitCents, 30000 - 21500);

  // Inventory value drops by exactly the sold decant's allocated cost.
  assert.equal((await q.inventoryCounts()).inventoryValueCents, 9 * 21500);

  // Changing the product's batch costs afterwards leaves recorded sales untouched.
  await q.updateVariant((await q.listProducts())[0].variants.find((v) => v.kind === "decant")!.id, {
    sellCents: 30000,
    costCents: 99900,
  });
  const [row] = await q.listSales();
  assert.equal(row.unitCostCents, 21500);

  await resetDb();
});

test("zero-cost bottles convert silently and archived rows are refused", async () => {
  await resetDb();
  const productId = await q.createProduct({ name: "Free Sample", brand: null, notes: null });
  await q.addBottle({ productId, sellCents: 100000, costCents: 0, stock: 1, volumeMl: 50 });
  await q.addBottle({ productId, sellCents: 100000, costCents: 100000, stock: 1, volumeMl: 50 });
  let variants = (await q.listProducts())[0].variants;
  const free = variants.find((v) => v.costCents === 0)!;
  const archived = variants.find((v) => v.costCents === 100000)!;
  await q.archiveVariant(archived.id, true);

  const result = await q.convertBottle({ bottleId: free.id, sizeMl: 10, qty: 5, sellCents: 30000 });
  assert.equal(result.ok, true);
  assert.equal(result.ok ? result.warning : "x", undefined);
  variants = (await q.listProducts())[0].variants;
  const decant = variants.find((v) => v.kind === "decant")!;
  assert.equal(decant.costCents, 0);
  assert.equal(decant.stock, 5);

  const refused = await q.convertBottle({ bottleId: archived.id, sizeMl: 10, qty: 5, sellCents: 30000 });
  assert.equal(refused.ok, false);
  assert.match(refused.ok ? "" : refused.error, /not available/);

  await q.archiveProduct(productId, true);
  const hidden = await q.convertBottle({ bottleId: free.id, sizeMl: 5, qty: 1, sellCents: 30000 });
  assert.equal(hidden.ok, false);

  await resetDb();
});

test("deleting a perfume without sales removes it, its sizes and its photo", async () => {
  await resetDb();
  const productId = await q.createProduct({ name: "Gone", brand: null, notes: null });
  await q.addVariant({ productId, sizeMl: 10, sellCents: 1, costCents: 0, stock: 1 });
  await q.setProductImage(productId, "image/png", Buffer.from([1, 2]));

  assert.deepEqual(await q.deleteProduct(productId), { ok: true });
  assert.equal((await q.listProducts()).length, 0);
  assert.equal(await q.getProductImage(productId), null);
  assert.equal((await q.listSellableVariants()).length, 0);

  await resetDb();
});

test("deleting a perfume with sales is refused", async () => {
  await resetDb();
  const productId = await q.createProduct({ name: "Sold", brand: null, notes: null });
  const variantId = await q.addVariant({ productId, sizeMl: 10, sellCents: 100000, costCents: 50000, stock: 2 });
  const sale = await q.createSale({
    variantId,
    qty: 1,
    unitSellCents: 100000,
    extraCostCents: 0,
    buyerName: null,
    soldAt: new Date(),
  });
  assert.equal(sale.ok, true);

  assert.deepEqual(await q.deleteProduct(productId), { ok: false, sales: 1 });
  assert.equal((await q.listProducts()).length, 1);
  assert.equal((await q.listSellableVariants()).length, 1);

  await resetDb();
});

test("deleting a size removes only that size, and is refused once it has a sale", async () => {
  await resetDb();
  const productId = await q.createProduct({ name: "Noir Oud", brand: null, notes: null });
  const keep = await q.addVariant({ productId, sizeMl: 10, sellCents: 100000, costCents: 50000, stock: 1 });
  const drop = await q.addVariant({ productId, sizeMl: 50, sellCents: 200000, costCents: 90000, stock: 1 });

  assert.deepEqual(await q.deleteVariant(drop), { ok: true });
  let [product] = await q.listProducts();
  assert.deepEqual(
    product.variants.map((v) => v.id),
    [keep],
  );

  await q.createSale({
    variantId: keep,
    qty: 1,
    unitSellCents: 100000,
    extraCostCents: 0,
    buyerName: null,
    soldAt: new Date(),
  });
  assert.deepEqual(await q.deleteVariant(keep), { ok: false, sales: 1 });
  [product] = await q.listProducts();
  assert.deepEqual(
    product.variants.map((v) => v.id),
    [keep],
  );

  await resetDb();
});

test("force deleting a size removes its sales and leaves other sizes alone", async () => {
  await resetDb();
  const productId = await q.createProduct({ name: "Noir Oud", brand: null, notes: null });
  const keep = await q.addVariant({ productId, sizeMl: 10, sellCents: 100000, costCents: 50000, stock: 1 });
  const drop = await q.addVariant({ productId, sizeMl: 50, sellCents: 200000, costCents: 90000, stock: 1 });
  const sold = (variantId: number) =>
    q.createSale({ variantId, qty: 1, unitSellCents: 1, extraCostCents: 0, buyerName: null, soldAt: new Date() });
  await sold(keep);
  await sold(drop);

  await q.deleteVariantWithSales(drop);

  const sales = await q.listSales();
  assert.equal(sales.length, 1);
  assert.equal(sales[0].sizeMl, 10);
  const [product] = await q.listProducts();
  assert.deepEqual(
    product.variants.map((v) => v.id),
    [keep],
  );

  await resetDb();
});

test("force deleting a perfume removes all of its sales and leaves other perfumes alone", async () => {
  await resetDb();
  const drop = await q.createProduct({ name: "Gone", brand: null, notes: null });
  const dropSize = await q.addVariant({ productId: drop, sizeMl: 10, sellCents: 1, costCents: 0, stock: 1 });
  const keep = await q.createProduct({ name: "Kept", brand: null, notes: null });
  const keepSize = await q.addVariant({ productId: keep, sizeMl: 10, sellCents: 1, costCents: 0, stock: 1 });
  const sold = (variantId: number) =>
    q.createSale({ variantId, qty: 1, unitSellCents: 1, extraCostCents: 0, buyerName: null, soldAt: new Date() });
  await sold(dropSize);
  await sold(keepSize);

  await q.deleteProductWithSales(drop);

  assert.deepEqual(
    (await q.listProducts()).map((p) => p.name),
    ["Kept"],
  );
  const sales = await q.listSales();
  assert.equal(sales.length, 1);
  assert.equal(sales[0].productName, "Kept");

  await resetDb();
});

test("unsized product names list only active perfumes with no active size", async () => {
  await resetDb();

  await q.createProduct({ name: "Rose Attar", brand: null, notes: null });

  const noir = await q.createProduct({ name: "Noir Oud", brand: null, notes: null });
  await q.addVariant({ productId: noir, sizeMl: 50, sellCents: 1, costCents: 0, stock: 1 });

  const archivedSize = await q.createProduct({ name: "Amber", brand: null, notes: null });
  const hidden = await q.addVariant({
    productId: archivedSize,
    sizeMl: 30,
    sellCents: 1,
    costCents: 0,
    stock: 1,
  });
  await q.archiveVariant(hidden, true);

  const archivedProduct = await q.createProduct({ name: "Gone", brand: null, notes: null });
  await q.archiveProduct(archivedProduct, true);

  assert.deepEqual(await q.listUnsizedProductNames(), ["Amber", "Rose Attar"]);

  await resetDb();
});

test("product images round-trip and show up on the product list", async () => {
  await resetDb();
  const productId = await q.createProduct({ name: "Noir Oud", brand: null, notes: null });
  await q.addVariant({ productId, sizeMl: 50, sellCents: 1, costCents: 0, stock: 1 });

  const [before] = await q.listProducts();
  assert.equal(before.hasImage, false);
  assert.equal(before.imageVersion, null);
  assert.equal(await q.getProductImage(productId), null);

  const jpeg = Buffer.from([0xff, 0xd8, 0xff, 0xe0, 1, 2, 3]);
  await q.setProductImage(productId, "image/jpeg", jpeg);
  const stored = await q.getProductImage(productId);
  assert.equal(stored?.mime, "image/jpeg");
  assert.deepEqual(stored?.bytes, jpeg);

  const [withImage] = await q.listProducts();
  assert.equal(withImage.hasImage, true);
  assert.ok(withImage.imageVersion && !Number.isNaN(Date.parse(withImage.imageVersion)));

  const png = Buffer.from([0x89, 0x50, 0x4e, 0x47]);
  await q.setProductImage(productId, "image/png", png);
  const replaced = await q.getProductImage(productId);
  assert.equal(replaced?.mime, "image/png");
  assert.deepEqual(replaced?.bytes, png);

  await q.deleteProductImage(productId);
  assert.equal(await q.getProductImage(productId), null);
  await q.deleteProductImage(productId); // deleting twice is harmless

  const [after] = await q.listProducts();
  assert.equal(after.hasImage, false);
  assert.equal(after.imageVersion, null);
});

test("sellable variants carry the image flags", async () => {
  await resetDb();
  const productId = await q.createProduct({ name: "Rose Oud", brand: null, notes: null });
  await q.addVariant({ productId, sizeMl: 50, sellCents: 1, costCents: 0, stock: 1 });

  const [without] = await q.listSellableVariants();
  assert.equal(without.hasImage, false);
  assert.equal(without.imageVersion, null);

  await q.setProductImage(productId, "image/webp", Buffer.from([1, 2, 3]));
  const [withImage] = await q.listSellableVariants();
  assert.equal(withImage.hasImage, true);
  assert.ok(withImage.imageVersion);

  await resetDb();
});
