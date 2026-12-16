import { Client } from "pg";

try {
  process.loadEnvFile(".env.local");
} catch {
  // Deployed environments provide real env vars instead of .env.local.
}

const databaseUrl = process.env.DATABASE_URL;
if (!databaseUrl) {
  console.error("DATABASE_URL is not set");
  process.exit(1);
}

const MANILA = "Asia/Manila";
const today = new Intl.DateTimeFormat("en-CA", { timeZone: MANILA }).format(new Date());

function daysAgo(n) {
  const date = new Date(`${today}T12:00:00+08:00`);
  date.setUTCDate(date.getUTCDate() - n);
  return new Intl.DateTimeFormat("en-CA", { timeZone: MANILA }).format(date);
}

const products = [
  {
    name: "Sample — Ambre Nuit",
    brand: "Maison",
    notes: "smoky amber, rose",
    variants: [
      { sizeMl: 0, kind: "bottle", sellCents: 650000, costCents: 420000, stock: 3 },
      { sizeMl: 10, kind: "decant", sellCents: 95000, costCents: 60000, stock: 12 },
      { sizeMl: 5, kind: "decant", sellCents: 55000, costCents: 35000, stock: 20 },
    ],
  },
  {
    name: "Sample — Rose Oud",
    brand: "Atelier",
    notes: "oud, Turkish rose",
    variants: [
      { sizeMl: 0, kind: "bottle", sellCents: 580000, costCents: 390000, stock: 2 },
      { sizeMl: 10, kind: "decant", sellCents: 85000, costCents: 52000, stock: 9 },
      { sizeMl: 5, kind: "decant", sellCents: 48000, costCents: 30000, stock: 18 },
    ],
  },
];

// [days ago, product index, variant index, qty] — spread over the last 60 days.
const sales = [
  [2, 0, 1, 1],
  [3, 1, 2, 2],
  [5, 1, 0, 1],
  [7, 0, 2, 1],
  [9, 0, 1, 1],
  [11, 1, 2, 3],
  [14, 0, 0, 1],
  [18, 1, 1, 2],
  [21, 0, 2, 1],
  [26, 1, 0, 1],
  [31, 0, 1, 1],
  [36, 1, 2, 2],
  [42, 0, 0, 1],
  [50, 1, 1, 1],
  [57, 0, 2, 1],
];

// [days ago, what for, amount in centavos]
const expenses = [
  [2, "Bank transfer fee", 1500],
  [9, "Packaging", 8500],
  [20, "Transport", 12000],
];

async function main() {
  const client = new Client({ connectionString: databaseUrl });
  await client.connect();
  try {
    const { rows } = await client.query("SELECT count(*)::int AS n FROM products");
    if (rows[0].n > 0) {
      console.log("seed skipped: products exist");
      return;
    }

    await client.query("BEGIN");
    const variantIds = [];
    for (const product of products) {
      const inserted = await client.query(
        "INSERT INTO products (name, brand, notes) VALUES ($1, $2, $3) RETURNING id",
        [product.name, product.brand, product.notes],
      );
      const productId = inserted.rows[0].id;
      const ids = [];
      for (const variant of product.variants) {
        const row = await client.query(
          `INSERT INTO variants (product_id, size_ml, kind, sell_cents, cost_cents, stock, volume_ml)
           VALUES ($1, $2, $3, $4, $5, $6, $7) RETURNING id`,
          [
            productId,
            variant.sizeMl,
            variant.kind,
            variant.sellCents,
            variant.costCents,
            variant.stock,
            variant.kind === "bottle" ? 100 : 0,
          ],
        );
        ids.push({ id: row.rows[0].id, ...variant });
      }
      variantIds.push(ids);
    }

    // Sales are already reflected in the seeded stock; stock is not adjusted again.
    for (const [index, [ago, productIndex, variantIndex, qty]] of sales.entries()) {
      const variant = variantIds[productIndex][variantIndex];
      const soldAt = `${daysAgo(ago)}T12:00:00+08:00`;
      const extraCostCents = index % 4 === 0 ? 5000 : 0;
      await client.query(
        `INSERT INTO sales (variant_id, qty, unit_sell_cents, unit_cost_cents, extra_cost_cents, buyer_name, sold_at)
         VALUES ($1, $2, $3, $4, $5, $6, $7)`,
        [
          variant.id,
          qty,
          variant.sellCents,
          variant.costCents,
          extraCostCents,
          `Sample buyer ${index + 1}`,
          soldAt,
        ],
      );
    }

    for (const [ago, note, amountCents] of expenses) {
      await client.query(
        "INSERT INTO expenses (amount_cents, note, spent_at) VALUES ($1, $2, $3)",
        [amountCents, note, `${daysAgo(ago)}T12:00:00+08:00`],
      );
    }
    await client.query("COMMIT");
    console.log(`seeded ${products.length} perfumes, ${sales.length} sales and ${expenses.length} expenses`);
  } catch (error) {
    await client.query("ROLLBACK").catch(() => {});
    throw error;
  } finally {
    await client.end();
  }
}

main().catch((error) => {
  console.error(error);
  process.exit(1);
});
