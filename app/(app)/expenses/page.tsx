import { addExpenseAction } from "@/app/actions/expenses";
import { CollapsibleCard } from "@/components/collapsible-card";
import { EmptyState } from "@/components/empty-state";
import { ExpenseForm } from "@/components/expense-form";
import { ExpenseRowItem } from "@/components/expense-row";
import { requireAuth } from "@/lib/auth";
import { formatPeso, manilaToday } from "@/lib/calc";
import { listExpenses } from "@/lib/queries";

export default async function ExpensesPage({
  searchParams,
}: {
  searchParams: Promise<{ add?: string }>;
}) {
  await requireAuth();
  const params = await searchParams;
  const expenses = await listExpenses();
  const total = expenses.reduce((sum, expense) => sum + expense.amountCents, 0);
  const autoOpen = params.add === "1" || expenses.length === 0;

  return (
    <div className="space-y-6">
      <header>
        <h1 className="font-display text-3xl font-semibold sm:text-4xl">Expenses</h1>
        <p className="mt-1 text-sm text-muted">
          {expenses.length === 0
            ? "Nothing recorded yet."
            : `${expenses.length} recorded · ${formatPeso(total)} all-time total`}
        </p>
      </header>

      {autoOpen ? (
        <section className="card">
          <h2 className="mb-3 font-display text-xl font-semibold">Add an expense</h2>
          <ExpenseForm action={addExpenseAction} today={manilaToday()} />
        </section>
      ) : (
        <CollapsibleCard title="Add an expense">
          <ExpenseForm action={addExpenseAction} today={manilaToday()} />
        </CollapsibleCard>
      )}

      {expenses.length === 0 ? (
        <EmptyState title="Bank fees, transport, supplies: costs not already entered on a sale." />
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
