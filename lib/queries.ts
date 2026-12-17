import { decantCostCents } from "./calc";
import { pool, query } from "./db";
import type { BestSeller, Bucket, Dashboard, ExpenseRow, LowStock, ProductWithVariants, Range, SaleRow, SellableVariant } from "./types";

type ProductRow = Omit<ProductWithVariants, "variants"> & { variants: ProductWithVariants["variants"] };

const PRODUCT_SELECT = `
  SELECT p.id, p.name, p.brand, p.notes, p.archived,
         (i.product_id IS NOT NULL) AS "hasImage",
         i.updated_at::text AS "imageVersion",
         COALESCE(
           json_agg(
             json_build_object(
               'id', v.id, 'sizeMl', v.size_ml, 'kind', v.kind, 'sellCents', v.sell_cents,
               'costCents', v.cost_cents, 'stock', v.stock, 'volumeMl', v.volume_ml,
               'convertedFrom', v.converted_from, 'containerCostCents', v.container_cost_cents,
               'archived', v.archived,
               'createdAt', v.created_at
             ) ORDER BY v.size_ml, v.created_at, v.id
           ) FILTER (WHERE v.id IS NOT NULL),
           '[]'
         ) AS variants
  FROM products p
  LEFT JOIN product_images i ON i.product_id = p.id
  LEFT JOIN variants v ON v.product_id = p.id
`;

export async function listProducts(): Promise<ProductWithVariants[]> {
  const { rows } = await query<ProductRow>(
    `${PRODUCT_SELECT} GROUP BY p.id, i.product_id, i.updated_at ORDER BY p.archived, p.name`,
  );
  return rows;
}

export async function createProduct(input: {
  name: string;
  brand: string | null;
  notes: string | null;
}): Promise<number> {
  const { rows } = await query<{ id: number }>(
    "INSERT INTO products (name, brand, notes) VALUES ($1, $2, $3) RETURNING id",
    [input.name, input.brand, input.notes],
  );
  return rows[0].id;
}

export async function updateProduct(
  id: number,
  input: { name: string; brand: string | null; notes: string | null },
): Promise<void> {
  await query("UPDATE products SET name = $2, brand = $3, notes = $4 WHERE id = $1", [
    id,
    input.name,
    input.brand,
    input.notes,
  ]);
}

export async function addVariant(input: {
  productId: number;
  sizeMl: number;
  sellCents: number;
  costCents: number;
  stock: number;
}): Promise<number> {
  const { rows } = await query<{ id: number }>(
    `INSERT INTO variants (product_id, size_ml, kind, sell_cents, cost_cents, stock)
     VALUES ($1, $2, 'decant', $3, $4, $5) RETURNING id`,
    [input.productId, input.sizeMl, input.sellCents, input.costCents, input.stock],
  );
  return rows[0].id;
}

/** Adds one whole-bottle batch at its own price; calling again adds another bottle. */
export async function addBottle(input: {
  productId: number;
  sellCents: number;
  costCents: number;
  stock: number;
  volumeMl: number;
}): Promise<void> {
  await query(
    `INSERT INTO variants (product_id, size_ml, kind, sell_cents, cost_cents, stock, volume_ml)
     VALUES ($1, 0, 'bottle', $2, $3, $4, $5)`,
    [input.productId, input.sellCents, input.costCents, input.stock, input.volumeMl],
  );
}

export async function updateVariant(
  id: number,
  input: { sellCents: number; costCents: number; volumeMl?: number },
): Promise<void> {
  await query(
    "UPDATE variants SET sell_cents = $2, cost_cents = $3, volume_ml = COALESCE($4, volume_ml) WHERE id = $1",
    [id, input.sellCents, input.costCents, input.volumeMl ?? null],
  );
}

/**
 * Pours one full bottle into a single decant size. The bottle's whole cost is split
 * across the pieces produced; going over the bottle's volume is refused, under is allowed.
 */
export async function convertBottle(input: {
  bottleId: number;
  sizeMl: number;
  qty: number;
  sellCents: number;
  /** Empty decant bottle cost per piece, included in the allocated unit cost. */
  containerCostCents?: number;
}): Promise<{ ok: true; batchId: number; warning?: string } | { ok: false; error: string }> {
  const producedMl = input.sizeMl * input.qty;
  const client = await pool.connect();
  try {
    await client.query("BEGIN");
    const { rows } = await client.query<{
      product_id: number;
      cost_cents: number;
      stock: number;
      volume_ml: number;
    }>(
      `SELECT v.product_id, v.cost_cents, v.stock, v.volume_ml
       FROM variants v JOIN products p ON p.id = v.product_id
       WHERE v.id = $1 AND v.kind = 'bottle' AND NOT v.archived AND NOT p.archived
       FOR UPDATE OF v`,
      [input.bottleId],
    );
    const bottle = rows[0];
    if (!bottle) {
      await client.query("ROLLBACK");
      return { ok: false, error: "That bottle batch is not available to convert." };
    }
    if (bottle.stock < 1) {
      await client.query("ROLLBACK");
      return { ok: false, error: "That bottle batch is out of stock." };
    }
    if (bottle.volume_ml <= 0) {
      await client.query("ROLLBACK");
      return { ok: false, error: "Set this bottle's volume before converting it." };
    }
    if (producedMl > bottle.volume_ml) {
      await client.query("ROLLBACK");
      return {
        ok: false,
        error: `That pours ${producedMl} ml from a ${bottle.volume_ml} ml bottle. Lower the quantity or size.`,
      };
    }

    await client.query("UPDATE variants SET stock = stock - 1 WHERE id = $1", [input.bottleId]);
    // Decant unit cost = (whole bottle cost + containers for the produced pieces) / pieces.
    const containerCostCents = input.containerCostCents ?? 0;
    const totalConversionCost = bottle.cost_cents + containerCostCents * input.qty;
    const inserted = await client.query<{ id: number }>(
      `INSERT INTO variants (product_id, size_ml, kind, sell_cents, cost_cents, stock, volume_ml, converted_from, container_cost_cents)
       VALUES ($1, $2, 'decant', $3, $4, $5, 0, $6, $7) RETURNING id`,
      [
        bottle.product_id,
        input.sizeMl,
        input.sellCents,
        decantCostCents(totalConversionCost, input.qty),
        input.qty,
        input.bottleId,
        containerCostCents,
      ],
    );
    await client.query("COMMIT");
    const batchId = inserted.rows[0].id;
    if (producedMl < bottle.volume_ml) {
      return {
        ok: true,
        batchId,
        warning: `Used ${producedMl} of ${bottle.volume_ml} ml; the whole bottle cost still splits across the ${input.qty} piece${input.qty === 1 ? "" : "s"}.`,
      };
    }
    return { ok: true, batchId };
  } catch (error) {
    await client.query("ROLLBACK").catch(() => {});
    throw error;
  } finally {
    client.release();
  }
}

/** Adds or removes stock; a restock may carry a new cost and sell price. Archived batches are frozen. */
export async function adjustStock(
  id: number,
  delta: number,
  prices: { costCents?: number; sellCents?: number } = {},
): Promise<{ ok: true; stock: number } | { ok: false; error: string }> {
  const { rows } = await query<{ stock: number }>(
    `UPDATE variants v
     SET stock = v.stock + $2,
         sell_cents = COALESCE($4::int, v.sell_cents),
         cost_cents = CASE
           WHEN $3::int IS NULL OR v.stock + $2 = 0 THEN v.cost_cents
           ELSE ROUND(($3::numeric * $2 + v.cost_cents::numeric * v.stock) / (v.stock + $2))::int
         END
     WHERE v.id = $1 AND NOT v.archived AND v.stock + $2 >= 0
     RETURNING v.stock`,
    [id, delta, prices.costCents ?? null, prices.sellCents ?? null],
  );
  if (rows.length === 0) {
    const archived = await query<{ archived: boolean }>(
      "SELECT archived FROM variants WHERE id = $1",
      [id],
    );
    if (archived.rows[0]?.archived) return { ok: false, error: "This batch is archived. Restore it before adjusting stock." };
    return { ok: false, error: "Not enough stock to remove that many." };
  }
  return { ok: true, stock: rows[0].stock };
}

export async function archiveProduct(id: number, archived: boolean): Promise<void> {
  await query("UPDATE products SET archived = $2 WHERE id = $1", [id, archived]);
}

export async function archiveVariant(id: number, archived: boolean): Promise<void> {
  await query("UPDATE variants SET archived = $2 WHERE id = $1", [id, archived]);
}

export async function setProductImage(productId: number, mime: string, bytes: Buffer): Promise<void> {
  await query(
    `INSERT INTO product_images (product_id, mime, bytes, updated_at)
     VALUES ($1, $2, $3, now())
     ON CONFLICT (product_id)
     DO UPDATE SET mime = EXCLUDED.mime, bytes = EXCLUDED.bytes, updated_at = clock_timestamp()`,
    [productId, mime, bytes],
  );
}

export async function deleteProductImage(productId: number): Promise<void> {
  await query("DELETE FROM product_images WHERE product_id = $1", [productId]);
}

/**
 * Deletes a perfume and its sizes only when it has no sales, so recorded revenue
 * can never disappear. One statement keeps the check and the delete atomic.
 */
export async function deleteProduct(
  id: number,
): Promise<{ ok: true } | { ok: false; sales: number }> {
  const { rows } = await query<{ sales: number }>(
    `WITH blocked AS (
       SELECT count(*)::int AS sales
       FROM sales s JOIN variants v ON v.id = s.variant_id
       WHERE v.product_id = $1
     ),
     gone AS (
       DELETE FROM variants WHERE product_id = $1 AND (SELECT sales FROM blocked) = 0 RETURNING id
     ),
     removed AS (
       DELETE FROM products WHERE id = $1 AND (SELECT sales FROM blocked) = 0 RETURNING id
     )
     SELECT sales FROM blocked`,
    [id],
  );
  return rows[0].sales > 0 ? { ok: false, sales: rows[0].sales } : { ok: true };
}

/** Same guard as deleting a perfume, for one size. */
export async function deleteVariant(
  id: number,
): Promise<{ ok: true } | { ok: false; sales: number }> {
  const { rows } = await query<{ sales: number }>(
    `WITH blocked AS (
       SELECT count(*)::int AS sales FROM sales WHERE variant_id = $1
     ),
     gone AS (
       DELETE FROM variants WHERE id = $1 AND (SELECT sales FROM blocked) = 0 RETURNING id
     )
     SELECT sales FROM blocked`,
    [id],
  );
  return rows[0].sales > 0 ? { ok: false, sales: rows[0].sales } : { ok: true };
}

/**
 * Deletes a size AND every sale recorded for it. This changes revenue and profit history.
 * Runs in one transaction, so either everything is deleted or nothing is.
 */
export async function deleteVariantWithSales(id: number): Promise<void> {
  const client = await pool.connect();
  try {
    await client.query("BEGIN");
    await client.query("DELETE FROM sales WHERE variant_id = $1", [id]);
    await client.query("DELETE FROM variants WHERE id = $1", [id]);
    await client.query("COMMIT");
  } catch (error) {
    await client.query("ROLLBACK").catch(() => {});
    throw error;
  } finally {
    client.release();
  }
}

/** Deletes a perfume, all its sizes, its photo and every sale of those sizes (one transaction). */
export async function deleteProductWithSales(id: number): Promise<void> {
  const client = await pool.connect();
  try {
    await client.query("BEGIN");
    await client.query(
      "DELETE FROM sales WHERE variant_id IN (SELECT id FROM variants WHERE product_id = $1)",
      [id],
    );
    await client.query("DELETE FROM variants WHERE product_id = $1", [id]);
    await client.query("DELETE FROM products WHERE id = $1", [id]);
    await client.query("COMMIT");
  } catch (error) {
    await client.query("ROLLBACK").catch(() => {});
    throw error;
  } finally {
    client.release();
  }
}

export async function getProductImage(
  productId: number,
): Promise<{ mime: string; bytes: Buffer } | null> {
  const { rows } = await query<{ mime: string; bytes: Buffer }>(
    "SELECT mime, bytes FROM product_images WHERE product_id = $1",
    [productId],
  );
  return rows[0] ?? null;
}

export async function listSellableVariants(): Promise<SellableVariant[]> {
  const { rows } = await query<SellableVariant>(
    `SELECT v.id AS "variantId", p.id AS "productId", p.name AS "productName", p.brand,
            v.size_ml AS "sizeMl", v.kind, v.sell_cents AS "sellCents", v.cost_cents AS "costCents", v.stock,
            to_json(v.created_at)#>>'{}' AS "createdAt",
            (i.product_id IS NOT NULL) AS "hasImage", i.updated_at::text AS "imageVersion"
     FROM variants v
     JOIN products p ON p.id = v.product_id
     LEFT JOIN product_images i ON i.product_id = p.id
     WHERE NOT v.archived AND NOT p.archived
     ORDER BY p.name, v.size_ml, v.created_at, v.id`,
  );
  return rows;
}

/** Active perfumes with no active size: listed on /sold because they cannot be sold yet. */
export async function listUnsizedProductNames(): Promise<string[]> {
  const { rows } = await query<{ name: string }>(
    `SELECT p.name
     FROM products p
     WHERE NOT p.archived
       AND NOT EXISTS (SELECT 1 FROM variants v WHERE v.product_id = p.id AND NOT v.archived)
     ORDER BY p.name`,
  );
  return rows.map((row) => row.name);
}

export async function inventoryCounts(): Promise<{
  perfumes: number;
  available: number;
  outOfStock: number;
  units: number;
  inventoryValueCents: number;
}> {
  const { rows } = await query<{
    perfumes: number;
    available: number;
    outOfStock: number;
    units: number;
    inventoryValueCents: string;
  }>(
    `SELECT count(*)::int AS perfumes,
            count(*) FILTER (WHERE EXISTS (
              SELECT 1 FROM variants v
              WHERE v.product_id = p.id AND NOT v.archived AND v.stock > 0
            ))::int AS available,
            count(*) FILTER (WHERE NOT EXISTS (
              SELECT 1 FROM variants v
              WHERE v.product_id = p.id AND NOT v.archived AND v.stock > 0
            ))::int AS "outOfStock",
            COALESCE((
              SELECT sum(v.stock)
              FROM variants v
              JOIN products ap ON ap.id = v.product_id
              WHERE NOT v.archived AND NOT ap.archived
            ), 0)::int AS units,
            COALESCE((
              SELECT sum(v.stock::bigint * v.cost_cents)
              FROM variants v
              JOIN products ap ON ap.id = v.product_id
              WHERE NOT v.archived AND NOT ap.archived
            ), 0)::text AS "inventoryValueCents"
     FROM products p
     WHERE NOT p.archived`,
  );
  const row = rows[0];
  return { ...row, inventoryValueCents: Number(row.inventoryValueCents) };
}

export async function createSale(input: {
  variantId: number;
  qty: number;
  unitSellCents: number;
  /** When set (sale undo), the sale keeps this cost instead of the batch's current one. */
  unitCostCents?: number;
  extraCostCents: number;
  buyerName: string | null;
  soldAt: Date;
}): Promise<{ ok: true; id: number } | { ok: false; error: string }> {
  const { rows } = await query<{ id: number }>(
    `WITH sold AS (
       UPDATE variants AS v SET stock = v.stock - $2
       WHERE v.id = $1 AND v.stock >= $2 AND NOT v.archived
         AND NOT EXISTS (SELECT 1 FROM products p WHERE p.id = v.product_id AND p.archived)
       RETURNING v.id, v.cost_cents
     )
     INSERT INTO sales (variant_id, qty, unit_sell_cents, unit_cost_cents, extra_cost_cents, buyer_name, sold_at)
     SELECT sold.id, $2, $3, COALESCE($7::int, sold.cost_cents), $4, $5, $6 FROM sold
     RETURNING id`,
    [
      input.variantId,
      input.qty,
      input.unitSellCents,
      input.extraCostCents,
      input.buyerName,
      input.soldAt,
      input.unitCostCents ?? null,
    ],
  );
  if (rows.length === 0) return { ok: false, error: "Not enough stock for that size." };
  return { ok: true, id: rows[0].id };
}

export async function listSales(limit = 100): Promise<SaleRow[]> {
  const { rows } = await query<
    Omit<SaleRow, "soldAt" | "revenueCents" | "profitCents"> & {
      soldAt: Date;
      revenueCents: string;
      profitCents: string;
    }
  >(
    `SELECT s.id, s.sold_at AS "soldAt", s.variant_id AS "variantId", v.product_id AS "productId",
            p.name AS "productName", v.size_ml AS "sizeMl", v.kind,
            s.qty, s.unit_sell_cents AS "unitSellCents", s.unit_cost_cents AS "unitCostCents",
            s.extra_cost_cents AS "extraCostCents",
            s.buyer_name AS "buyerName",
            (s.qty::bigint * s.unit_sell_cents)::text AS "revenueCents",
            (s.qty::bigint * (s.unit_sell_cents - s.unit_cost_cents) - s.extra_cost_cents)::text AS "profitCents"
     FROM sales s
     JOIN variants v ON v.id = s.variant_id
     JOIN products p ON p.id = v.product_id
     ORDER BY s.sold_at DESC, s.id DESC
     LIMIT $1`,
    [limit],
  );
  return rows.map((row) => ({
    ...row,
    soldAt: row.soldAt.toISOString(),
    revenueCents: Number(row.revenueCents),
    profitCents: Number(row.profitCents),
  }));
}

/** Edits a recorded sale; stock moves between sizes or by the difference in quantity. */
export async function updateSale(
  id: number,
  input: {
    variantId: number;
    qty: number;
    unitSellCents: number;
    unitCostCents: number;
    extraCostCents: number;
    buyerName: string | null;
    soldAt: Date;
  },
): Promise<{ ok: true } | { ok: false; error: string }> {
  // One statement: moving to another size only restores the old stock once the new size
  // has committed its units, so a refused move leaves both sizes untouched.
  const { rows } = await query<{ id: number }>(
    `WITH cur AS (
       SELECT s.variant_id, s.qty, v.product_id
       FROM sales s JOIN variants v ON v.id = s.variant_id
       WHERE s.id = $1
     ),
     take AS (
       UPDATE variants v SET stock = v.stock - $3
       FROM cur
       WHERE v.id = $2 AND v.product_id = cur.product_id AND v.id <> cur.variant_id
         AND v.stock >= $3 AND NOT v.archived
       RETURNING v.id
     ),
     restore AS (
       UPDATE variants v SET stock = v.stock + cur.qty
       FROM cur
       WHERE v.id = cur.variant_id AND EXISTS (SELECT 1 FROM take)
       RETURNING v.id
     ),
     same AS (
       UPDATE variants v SET stock = v.stock + cur.qty - $3
       FROM cur
       WHERE v.id = $2 AND v.product_id = cur.product_id AND v.id = cur.variant_id
         AND v.stock + cur.qty - $3 >= 0
       RETURNING v.id
     )
     UPDATE sales
     SET variant_id = $2, qty = $3, unit_sell_cents = $4, unit_cost_cents = $5,
         extra_cost_cents = $6, buyer_name = $7, sold_at = $8
     WHERE id = $1 AND (EXISTS (SELECT 1 FROM take) OR EXISTS (SELECT 1 FROM same))
     RETURNING id`,
    [
      id,
      input.variantId,
      input.qty,
      input.unitSellCents,
      input.unitCostCents,
      input.extraCostCents,
      input.buyerName,
      input.soldAt,
    ],
  );
  if (rows.length === 0) return { ok: false, error: "Not enough stock for that size or quantity." };
  return { ok: true };
}

/** Deletes the sale and returns its quantity to stock; a second delete changes nothing. */
export async function deleteSale(id: number): Promise<void> {
  await query(
    `WITH s AS (DELETE FROM sales WHERE id = $1 RETURNING variant_id, qty)
     UPDATE variants v SET stock = v.stock + s.qty FROM s WHERE v.id = s.variant_id`,
    [id],
  );
}

export async function createExpense(input: {
  amountCents: number;
  note: string | null;
  spentAt: Date;
}): Promise<number> {
  const { rows } = await query<{ id: number }>(
    "INSERT INTO expenses (amount_cents, note, spent_at) VALUES ($1, $2, $3) RETURNING id",
    [input.amountCents, input.note, input.spentAt],
  );
  return rows[0].id;
}

/** Every expense, newest first: the page totals the whole ledger, so nothing is capped. */
export async function listExpenses(): Promise<ExpenseRow[]> {
  const { rows } = await query<Omit<ExpenseRow, "spentAt"> & { spentAt: Date }>(
    `SELECT id, amount_cents AS "amountCents", note, spent_at AS "spentAt"
     FROM expenses
     ORDER BY spent_at DESC, id DESC`,
  );
  return rows.map((row) => ({ ...row, spentAt: row.spentAt.toISOString() }));
}

export async function updateExpense(
  id: number,
  input: { amountCents: number; note: string | null; spentAt: Date },
): Promise<void> {
  await query("UPDATE expenses SET amount_cents = $2, note = $3, spent_at = $4 WHERE id = $1", [
    id,
    input.amountCents,
    input.note,
    input.spentAt,
  ]);
}

/** A second delete changes nothing. */
export async function deleteExpense(id: number): Promise<void> {
  await query("DELETE FROM expenses WHERE id = $1", [id]);
}

// Bucket size per range. Values are code constants, never user input.
const RANGES: Record<Range, { unit: string; step: string; count: number }> = {
  day: { unit: "day", step: "1 day", count: 30 },
  week: { unit: "week", step: "7 days", count: 12 },
  month: { unit: "month", step: "1 month", count: 12 },
  year: { unit: "year", step: "1 year", count: 5 },
};

export async function getDashboard(range: Range, now: Date = new Date()): Promise<Dashboard> {
  const spec = RANGES[range];
  const { rows } = await query<{
    label: string;
    revenueCents: string;
    cogsCents: string;
    saleCostsCents: string;
    grossProfitCents: string;
    expensesCents: string;
    units: string;
  }>(
    `WITH bounds AS (
       SELECT date_trunc($2::text, $1::timestamptz AT TIME ZONE 'Asia/Manila') AS end_bucket
     ),
     b AS (
       SELECT generate_series(end_bucket - ($3 - 1) * $4::interval, end_bucket, $4::interval) AS bucket
       FROM bounds
     ),
     e AS (
       SELECT date_trunc($2::text, exp.spent_at AT TIME ZONE 'Asia/Manila') AS bucket,
              SUM(exp.amount_cents) AS expense_cents
       FROM expenses exp
       GROUP BY 1
     )
     SELECT to_char(b.bucket, 'YYYY-MM-DD') AS label,
            COALESCE(SUM(s.qty::bigint * s.unit_sell_cents), 0)::text AS "revenueCents",
            COALESCE(SUM(s.qty::bigint * s.unit_cost_cents), 0)::text AS "cogsCents",
            COALESCE(SUM(s.qty::bigint * (s.unit_sell_cents - s.unit_cost_cents)), 0)::text AS "grossProfitCents",
            COALESCE(SUM(s.extra_cost_cents), 0)::text AS "saleCostsCents",
            COALESCE(e.expense_cents, 0)::text AS "expensesCents",
            COALESCE(SUM(s.qty), 0)::text AS units
     FROM b
     LEFT JOIN sales s ON date_trunc($2::text, s.sold_at AT TIME ZONE 'Asia/Manila') = b.bucket
     LEFT JOIN e ON e.bucket = b.bucket
     GROUP BY b.bucket, e.expense_cents
     ORDER BY b.bucket`,
    [now, spec.unit, spec.count, spec.step],
  );

  const buckets: Bucket[] = rows.map((row) => {
    const grossProfitCents = Number(row.grossProfitCents);
    const saleCostsCents = Number(row.saleCostsCents);
    const expensesCents = Number(row.expensesCents);
    return {
      label: row.label,
      revenueCents: Number(row.revenueCents),
      cogsCents: Number(row.cogsCents),
      grossProfitCents,
      saleCostsCents,
      expensesCents,
      netProfitCents: grossProfitCents - saleCostsCents - expensesCents,
      units: Number(row.units),
    };
  });
  const revenueCents = buckets.reduce((sum, b) => sum + b.revenueCents, 0);
  const cogsCents = buckets.reduce((sum, b) => sum + b.cogsCents, 0);
  const grossProfitCents = buckets.reduce((sum, b) => sum + b.grossProfitCents, 0);
  const saleCostsCents = buckets.reduce((sum, b) => sum + b.saleCostsCents, 0);
  const expensesCents = buckets.reduce((sum, b) => sum + b.expensesCents, 0);
  const netProfitCents = grossProfitCents - saleCostsCents - expensesCents;
  const units = buckets.reduce((sum, b) => sum + b.units, 0);

  // The same number of buckets immediately before the current window.
  const { rows: previousRows } = await query<{
    revenueCents: string;
    cogsCents: string;
    saleCostsCents: string;
    grossProfitCents: string;
    expensesCents: string;
    units: string;
  }>(
    `WITH bounds AS (
       SELECT date_trunc($2::text, $1::timestamptz AT TIME ZONE 'Asia/Manila') AS end_bucket
     ),
     b AS (
       SELECT generate_series(
         end_bucket - (2 * $3 - 1) * $4::interval,
         end_bucket - $3 * $4::interval,
         $4::interval
       ) AS bucket
       FROM bounds
     ),
     s AS (
       SELECT date_trunc($2::text, sold_at AT TIME ZONE 'Asia/Manila') AS bucket,
              SUM(qty::bigint * unit_sell_cents) AS revenue_cents,
              SUM(qty::bigint * unit_cost_cents) AS cogs_cents,
               SUM(qty::bigint * (unit_sell_cents - unit_cost_cents)) AS gross_profit_cents,
               SUM(extra_cost_cents) AS sale_costs_cents,
              SUM(qty) AS units
       FROM sales
       GROUP BY 1
     ),
     e AS (
       SELECT date_trunc($2::text, spent_at AT TIME ZONE 'Asia/Manila') AS bucket,
              SUM(amount_cents) AS expense_cents
       FROM expenses
       GROUP BY 1
     )
     SELECT COALESCE(SUM(s.revenue_cents), 0)::text AS "revenueCents",
            COALESCE(SUM(s.cogs_cents), 0)::text AS "cogsCents",
             COALESCE(SUM(s.gross_profit_cents), 0)::text AS "grossProfitCents",
             COALESCE(SUM(s.sale_costs_cents), 0)::text AS "saleCostsCents",
            COALESCE(SUM(e.expense_cents), 0)::text AS "expensesCents",
            COALESCE(SUM(s.units), 0)::text AS units
     FROM b
     LEFT JOIN s ON s.bucket = b.bucket
     LEFT JOIN e ON e.bucket = b.bucket`,
    [now, spec.unit, spec.count, spec.step],
  );
  const previousRow = previousRows[0];
  const previousGrossProfitCents = Number(previousRow.grossProfitCents);
  const previousSaleCostsCents = Number(previousRow.saleCostsCents);
  const previousExpensesCents = Number(previousRow.expensesCents);
  const previous = {
    revenueCents: Number(previousRow.revenueCents),
    cogsCents: Number(previousRow.cogsCents),
    grossProfitCents: previousGrossProfitCents,
    saleCostsCents: previousSaleCostsCents,
    expensesCents: previousExpensesCents,
    netProfitCents: previousGrossProfitCents - previousSaleCostsCents - previousExpensesCents,
    units: Number(previousRow.units),
  };

  // Low stock is judged per size, not per batch: two 1-piece batches are 2 on hand.
  // batchId is the oldest active batch of that size — the one a quick +1 restock adjusts.
  const { rows: lowStock } = await query<LowStock>(
    `SELECT p.id AS "productId", p.name AS "productName", v.size_ml AS "sizeMl", v.kind,
            SUM(v.stock)::int AS stock,
            (SELECT v2.id FROM variants v2
             WHERE v2.product_id = p.id AND v2.kind = v.kind AND v2.size_ml = v.size_ml
               AND NOT v2.archived
             ORDER BY v2.created_at, v2.id LIMIT 1) AS "batchId"
     FROM variants v
     JOIN products p ON p.id = v.product_id
     WHERE NOT v.archived AND NOT p.archived
     GROUP BY p.id, p.name, v.size_ml, v.kind
     HAVING SUM(v.stock) <= 2
     ORDER BY stock, p.name, v.size_ml, v.kind`,
  );

  return {
    buckets,
    revenueCents,
    cogsCents,
    grossProfitCents,
    saleCostsCents,
    expensesCents,
    netProfitCents,
    units,
    previous,
    lowStock,
    lowStockCount: lowStock.length,
  };
}

/** Top five product sizes by units sold in the last 30 days; ties break by revenue then name. */
export async function getBestSellers(now: Date = new Date()): Promise<BestSeller[]> {
  const { rows } = await query<{
    productId: number;
    productName: string;
    kind: BestSeller["kind"];
    sizeMl: number;
    units: number;
    revenueCents: string;
    grossProfitCents: string;
  }>(
    `SELECT p.id AS "productId", p.name AS "productName", v.kind, v.size_ml AS "sizeMl",
            SUM(s.qty)::int AS units,
            SUM(s.qty::bigint * s.unit_sell_cents)::text AS "revenueCents",
            SUM(s.qty::bigint * (s.unit_sell_cents - s.unit_cost_cents))::text AS "grossProfitCents"
     FROM sales s
     JOIN variants v ON v.id = s.variant_id
     JOIN products p ON p.id = v.product_id
     WHERE NOT v.archived AND NOT p.archived
       AND s.sold_at > $1::timestamptz - interval '30 days'
       AND s.sold_at <= $1::timestamptz
     GROUP BY p.id, p.name, v.kind, v.size_ml
     ORDER BY SUM(s.qty) DESC, SUM(s.qty::bigint * s.unit_sell_cents) DESC,
              p.name ASC, v.size_ml ASC, v.kind ASC
     LIMIT 5`,
    [now],
  );
  return rows.map((row) => ({
    ...row,
    revenueCents: Number(row.revenueCents),
    grossProfitCents: Number(row.grossProfitCents),
  }));
}
