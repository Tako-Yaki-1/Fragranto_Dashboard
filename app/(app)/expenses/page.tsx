import { addExpenseAction } from "@/app/actions/expenses";
import { ExpenseForm } from "@/components/expense-form";
import { ExpenseRowItem } from "@/components/expense-row";
import { requireAuth } from "@/lib/auth";
import { formatPeso, manilaToday } from "@/lib/calc";
import { listExpenses } from "@/lib/queries";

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
            <ExpenseRowItem key={expense.id} expense={expense} />
          ))}
        </ul>
      )}
    </div>
  );
}
