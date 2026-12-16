import assert from "node:assert/strict";
import test, { before } from "node:test";
import { resetDb, useTestDb } from "./helper";

useTestDb();

let q: typeof import("../../lib/queries");

before(async () => {
  q = await import("../../lib/queries");
});

test("records an expense and lists newest first", async () => {
  await resetDb();
  await q.createExpense({
    amountCents: 1500,
    note: "BDO transfer fee",
    spentAt: new Date("2026-03-02T12:00:00+08:00"),
  });
  await q.createExpense({
    amountCents: 25000,
    note: null,
    spentAt: new Date("2026-03-05T12:00:00+08:00"),
  });

  const list = await q.listExpenses();
  assert.deepEqual(
    list.map((expense) => [expense.amountCents, expense.note]),
    [
      [25000, null],
      [1500, "BDO transfer fee"],
    ],
  );
  assert.equal(list[1].spentAt, "2026-03-02T04:00:00.000Z");
});

test("editing an expense updates its amount, note and date", async () => {
  await resetDb();
  await q.createExpense({ amountCents: 1500, note: "old note", spentAt: new Date("2026-03-02T12:00:00+08:00") });
  const [row] = await q.listExpenses();

  await q.updateExpense(row.id, {
    amountCents: 4200,
    note: "BDO + courier",
    spentAt: new Date("2026-03-04T12:00:00+08:00"),
  });

  const [updated] = await q.listExpenses();
  assert.equal(updated.id, row.id);
  assert.equal(updated.amountCents, 4200);
  assert.equal(updated.note, "BDO + courier");
  assert.equal(updated.spentAt, "2026-03-04T04:00:00.000Z");
});

test("deleting an expense removes it once", async () => {
  await resetDb();
  await q.createExpense({ amountCents: 999, note: "gas", spentAt: new Date("2026-03-01T12:00:00+08:00") });
  const [row] = await q.listExpenses();

  await q.deleteExpense(row.id);
  assert.equal((await q.listExpenses()).length, 0);
  await q.deleteExpense(row.id);
  assert.equal((await q.listExpenses()).length, 0);
});

test("every expense is listed, not just the first hundred", async () => {
  await resetDb();
  const spentAt = new Date("2026-04-01T12:00:00+08:00");
  for (let centavos = 1; centavos <= 101; centavos++) {
    await q.createExpense({ amountCents: centavos, note: null, spentAt });
  }

  const list = await q.listExpenses();
  assert.equal(list.length, 101);
  assert.equal(list[0].amountCents, 101);
  assert.equal(list.at(-1)?.amountCents, 1);
});

test("a zero expense is refused by the database", async () => {
  await resetDb();
  await assert.rejects(
    q.createExpense({ amountCents: 0, note: null, spentAt: new Date("2026-03-01T12:00:00+08:00") }),
    (error: { code?: string }) => error.code === "23514",
  );
});
