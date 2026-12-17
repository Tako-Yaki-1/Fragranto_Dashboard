"use client";

import { useActionState } from "react";
import type { FormState } from "@/lib/types";

type Props = {
  action: (prev: FormState, fd: FormData) => Promise<FormState>;
  today: string;
};

export function ExpenseForm({ action, today }: Props) {
  const [state, formAction, pending] = useActionState(action, {});

  return (
    <form action={formAction} className="grid gap-2 sm:grid-cols-[8rem_1fr_11rem_auto]">
      <label>
        <span className="label">Amount ₱</span>
        <input name="amount" inputMode="decimal" required placeholder="0.00" className="field" />
      </label>
      <label>
        <span className="label">Description (optional)</span>
        <input name="note" maxLength={80} placeholder="BDO transfer fee" className="field" />
      </label>
      <label>
        <span className="label">Date</span>
        <input type="date" name="spentDate" defaultValue={today} max={today} required className="field" />
      </label>
      <div className="flex items-end">
        <button type="submit" disabled={pending} className="btn btn-primary w-full sm:w-auto">
          {pending ? "Saving…" : "Add expense"}
        </button>
      </div>
      {state.error && (
        <p role="alert" className="text-sm text-accent sm:col-span-4">
          {state.error}
        </p>
      )}
    </form>
  );
}
