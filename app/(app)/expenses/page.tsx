import { addExpenseAction, deleteExpenseAction } from "@/app/actions/expenses";
import { DeleteButton } from "@/components/delete-button";
import { ExpenseForm } from "@/components/expense-form";
import { requireAuth } from "@/lib/auth";
import { formatPeso, manilaToday } from "@/lib/calc";
import { listExpenses } from "@/lib/queries";

const dateFormat = new Intl.DateTimeFormat("en-PH", { timeZone: "Asia/Manila", dateStyle: "medium" });

export default async function ExpensesPage() {
  await requireAuth();
  const expenses = await listExpenses();
  const total = expenses.reduce((sum, expense) => sum + expense.amountCents, 0);

  return (
    <div className="space-y-6">
      <header>
        <h1 className="font-display text-3xl font-semibold sm:text-4xl">Expenses</h1>
        <p className="mt-1 text-sm text-muted">
          {expenses.length === 0
            ? "Nothing recorded yet."
            : `${expenses.length} recorded · ${formatPeso(total)} total`}
        </p>
      </header>

      <section className="card">
        <h2 className="mb-3 font-display text-xl font-semibold">Add an expense</h2>
        <ExpenseForm action={addExpenseAction} today={manilaToday()} />
      </section>

      {expenses.length === 0 ? (
        <p className="rounded-2xl border border-dashed border-line p-8 text-center text-sm text-muted">
          Bank fees, transport, packaging — anything you spent outside a sale.
        </p>
      ) : (
        <ul className="card divide-y divide-line">
          {expenses.map((expense) => (
            <li key={expense.id} className="flex flex-wrap items-center gap-3 py-3 first:pt-0 last:pb-0">
              <span className="text-sm font-medium">{dateFormat.format(new Date(expense.spentAt))}</span>
              <span className="min-w-0 flex-1 truncate text-sm text-muted">{expense.note ?? "—"}</span>
              <span className="text-sm font-semibold tabular-nums">{formatPeso(expense.amountCents)}</span>
              <DeleteButton
                id={expense.id}
                name={`${formatPeso(expense.amountCents)}${expense.note ? ` — ${expense.note}` : ""}`}
                description="This removes the expense from your totals. It cannot be undone."
                action={deleteExpenseAction}
              />
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
