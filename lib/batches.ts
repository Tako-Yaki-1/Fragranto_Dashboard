import type { Variant } from "./types";

/**
 * Splits a size's batches into what the product page shows open (in stock, active)
 * and what hides behind "Show N older batches" (sold-out and archived rows).
 */
export function splitBatches(rows: Variant[]): { current: Variant[]; older: Variant[] } {
  const current: Variant[] = [];
  const older: Variant[] = [];
  for (const row of rows) {
    if (!row.archived && row.stock > 0) current.push(row);
    else older.push(row);
  }
  return { current, older };
}
