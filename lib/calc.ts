import type { VariantKind } from "./types";

const MANILA = "Asia/Manila";

/** What a row is called: decants carry their size, a full bottle has none. */
export function sizeText(kind: VariantKind, sizeMl: number): string {
  return kind === "bottle" ? "full bottle" : `${sizeMl} ml`;
}

const SHORT_DATE = new Intl.DateTimeFormat("en-PH", {
  timeZone: MANILA,
  month: "short",
  day: "numeric",
  year: "numeric",
});

/** Short Manila date for telling stock batches apart, e.g. "16 Dec 2026". */
export function addedText(createdAt: string): string {
  return SHORT_DATE.format(new Date(createdAt));
}

/** Largest amount accepted for one price or cost: 10,000,000 pesos, safely inside Postgres's int range. */
const MAX_CENTAVOS = 1_000_000_000;

/** Converts a peso amount (string or number) to integer centavos. Null when invalid, negative or too large. */
export function pesosToCentavos(input: string | number | null): number | null {
  if (input === null) return null;
  const cleaned = typeof input === "string" ? input.replace(/[,\s]/g, "") : input;
  if (cleaned === "") return null;
  const pesos = Number(cleaned);
  if (!Number.isFinite(pesos) || pesos < 0) return null;
  const centavos = Math.round(pesos * 100);
  return centavos <= MAX_CENTAVOS ? centavos : null;
}

/** Cost per decant when a bottle's whole cost is split across the pieces produced. */
export function decantCostCents(bottleCostCents: number, pieces: number): number {
  return Math.round(bottleCostCents / pieces);
}

export function formatPeso(cents: number): string {
  return new Intl.NumberFormat("en-PH", {
    style: "currency",
    currency: "PHP",
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  }).format(cents / 100);
}

export function saleTotals(input: {
  qty: number;
  unitSellCents: number;
  unitCostCents: number;
  extraCostCents?: number;
}): { revenueCents: number; profitCents: number; margin: number } {
  const revenueCents = input.qty * input.unitSellCents;
  const profitCents =
    input.qty * (input.unitSellCents - input.unitCostCents) - (input.extraCostCents ?? 0);
  return { revenueCents, profitCents, margin: revenueCents === 0 ? 0 : profitCents / revenueCents };
}

/** Today's date in Asia/Manila as YYYY-MM-DD. */
export function manilaToday(now: Date = new Date()): string {
  return new Intl.DateTimeFormat("en-CA", { timeZone: MANILA }).format(now);
}

/**
 * Maps a YYYY-MM-DD sale date to noon Manila time. Null for malformed or future dates.
 * Noon keeps the sale inside its local day regardless of UTC offset edges.
 */
export function manilaDateToTimestamp(dateISO: string, now: Date = new Date()): Date | null {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(dateISO)) return null;
  const [y, m, d] = dateISO.split("-").map(Number);
  const utc = new Date(Date.UTC(y, m - 1, d));
  if (utc.getUTCFullYear() !== y || utc.getUTCMonth() !== m - 1 || utc.getUTCDate() !== d) {
    return null;
  }
  if (dateISO > manilaToday(now)) return null;
  return new Date(`${dateISO}T12:00:00+08:00`);
}
