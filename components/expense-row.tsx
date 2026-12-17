"use client";

import { useActionState, useEffect, useState, useTransition } from "react";
import { deleteExpenseAction, recreateExpenseAction, updateExpenseAction } from "@/app/actions/expenses";
import { formatPeso, manilaToday } from "@/lib/calc";
import type { ExpenseRow } from "@/lib/types";
import { DeleteButton } from "./delete-button";
import { useToast } from "./toast";

const dateFormat = new Intl.DateTimeFormat("en-PH", { timeZone: "Asia/Manila", dateStyle: "medium" });
const inputDateFormat = new Intl.DateTimeFormat("en-CA", { timeZone: "Asia/Manila" });

export function ExpenseRowItem({ expense }: { expense: ExpenseRow }) {
  const [editing, setEditing] = useState(false);
  const [state, formAction, pending] = useActionState(updateExpenseAction, {});
  const [submitting, startTransition] = useTransition();
  const toast = useToast();

  // A saved edit closes the panel, so reopening it shows the new values.
  useEffect(() => {
    if (state.ok) {
      setEditing(false);
      toast.show({ message: "Saved" });
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [state]);

  // Submit through the action manually: the native `action` attribute resets all
  // fields after a refused save, losing the edits.
  function handleSubmit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const data = new FormData(event.currentTarget);
    startTransition(() => formAction(data));
  }

  return (
    <li className="grid grid-cols-[1fr_auto] items-center gap-x-3 gap-y-1 py-3 first:pt-0 last:pb-0 sm:flex sm:flex-wrap sm:gap-3">
      <span className="text-sm font-medium sm:order-1">{dateFormat.format(new Date(expense.spentAt))}</span>
      <span className="text-right text-sm font-semibold tabular-nums sm:order-3">
        {formatPeso(expense.amountCents)}
      </span>
      <span className="col-span-2 min-w-0 break-words text-sm text-muted sm:order-2 sm:flex-1">
        {expense.note ?? "—"}
      </span>
      <div className="col-span-2 ml-auto flex items-center gap-2 sm:order-4">
        <button
          type="button"
          onClick={() => setEditing((open) => !open)}
          aria-expanded={editing}
          className="btn btn-outline !min-h-11 !px-3 !text-xs"
        >
          {editing ? "Close" : "Edit"}
        </button>
        <DeleteButton
          id={expense.id}
          name={`${formatPeso(expense.amountCents)}${expense.note ? ` — ${expense.note}` : ""}`}
          description="This removes the expense from your totals. You can undo for a few seconds."
          action={deleteExpenseAction}
          onSuccess={() => {
            const fd = new FormData();
            fd.set("amount", (expense.amountCents / 100).toFixed(2));
            if (expense.note) fd.set("note", expense.note);
            fd.set("spentDate", inputDateFormat.format(new Date(expense.spentAt)));
            toast.show({
              id: "expense-deleted",
              message: "Expense deleted",
              undoLabel: "Undo",
              undo: () => {
                startTransition(async () => {
                  const undoState = await recreateExpenseAction({}, fd);
                  if (undoState.error) toast.show({ message: undoState.error });
                });
              },
            });
          }}
        />
      </div>

      {editing && (
        <form
          onSubmit={handleSubmit}
          className="col-span-2 mt-2 w-full rounded-xl border border-dashed border-line p-3 sm:order-5 sm:basis-full"
        >
          <input type="hidden" name="id" value={expense.id} />
          <div className="grid gap-2 sm:grid-cols-[8rem_1fr_11rem_auto]">
            <label>
              <span className="label">Amount ₱</span>
              <input
                name="amount"
                inputMode="decimal"
                required
                defaultValue={(expense.amountCents / 100).toFixed(2)}
                className="field"
              />
            </label>
            <label>
              <span className="label">Description (optional)</span>
              <input
                name="note"
                maxLength={80}
                defaultValue={expense.note ?? ""}
                className="field"
              />
            </label>
            <label>
              <span className="label">Date</span>
              <input
                type="date"
                name="spentDate"
                defaultValue={inputDateFormat.format(new Date(expense.spentAt))}
                max={manilaToday()}
                required
                className="field"
              />
            </label>
            <div className="flex items-end">
              <button
                type="submit"
                disabled={pending || submitting}
                className="btn btn-primary w-full sm:w-auto"
              >
                {pending || submitting ? "Saving…" : "Save changes"}
              </button>
            </div>
            {state.error && (
              <p role="alert" className="text-sm text-accent sm:col-span-4">
                {state.error}
              </p>
            )}
          </div>
        </form>
      )}
    </li>
  );
}
