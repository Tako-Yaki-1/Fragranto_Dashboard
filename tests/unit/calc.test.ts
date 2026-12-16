import assert from "node:assert/strict";
import test from "node:test";
import {
  decantCostCents,
  formatPeso,
  manilaDateToTimestamp,
  manilaToday,
  pesosToCentavos,
  saleTotals,
} from "../../lib/calc";

test("pesos to centavos is exact", () => {
  assert.equal(pesosToCentavos("350"), 35000);
  assert.equal(pesosToCentavos("350.5"), 35050);
  assert.equal(pesosToCentavos("0.99"), 99);
  assert.equal(pesosToCentavos("1,200"), 120000);
  assert.equal(pesosToCentavos(" 350.05 "), 35005);
  assert.equal(pesosToCentavos(350.5), 35050);
  assert.equal(pesosToCentavos("abc"), null);
  assert.equal(pesosToCentavos(""), null);
  assert.equal(pesosToCentavos("-1"), null);
  assert.equal(pesosToCentavos(null), null);
  assert.equal(pesosToCentavos(Number.POSITIVE_INFINITY), null);
  assert.equal(pesosToCentavos("10000000"), 1000000000); // the largest allowed amount
  assert.equal(pesosToCentavos("10000000.01"), null); // above the cap
  assert.equal(pesosToCentavos("99999999999"), null);
});

test("format peso", () => {
  assert.equal(formatPeso(120000), "₱1,200.00");
  assert.equal(formatPeso(99), "₱0.99");
  assert.equal(formatPeso(0), "₱0.00");
});

test("totals", () => {
  assert.deepEqual(
    saleTotals({ qty: 2, unitSellCents: 35000, unitCostCents: 12000, extraCostCents: 5000 }),
    { revenueCents: 70000, profitCents: 41000, margin: 41000 / 70000 },
  );
  assert.deepEqual(saleTotals({ qty: 1, unitSellCents: 35000, unitCostCents: 12000 }), {
    revenueCents: 35000,
    profitCents: 23000,
    margin: 23000 / 35000,
  });
  assert.equal(saleTotals({ qty: 1, unitSellCents: 0, unitCostCents: 0 }).margin, 0);
});

test("decant cost splits the whole bottle cost across pieces, rounded to the centavo", () => {
  assert.equal(decantCostCents(240000, 9), 26667);
  assert.equal(decantCostCents(240000, 10), 24000);
  assert.equal(decantCostCents(240000, 20), 12000);
  assert.equal(decantCostCents(0, 9), 0);
});

test("manila dates", () => {
  const now = new Date("2026-12-12T16:30:00Z"); // 00:30 Dec 13 in Manila
  assert.equal(manilaToday(now), "2026-12-13");
  assert.equal(manilaDateToTimestamp("2026-12-13", now)?.toISOString(), "2026-12-13T04:00:00.000Z");
  assert.equal(manilaDateToTimestamp("2026-12-14", now), null); // future
  assert.equal(manilaDateToTimestamp("13/12/2026", now), null);
  assert.equal(manilaDateToTimestamp("2026-02-30", now), null); // not a real date
  assert.equal(manilaDateToTimestamp("", now), null);
  assert.equal(manilaDateToTimestamp("2026-12-11", now)?.toISOString(), "2026-12-11T04:00:00.000Z");
});
