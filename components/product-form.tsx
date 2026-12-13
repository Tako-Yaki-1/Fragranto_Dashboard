"use client";

import { useActionState } from "react";
import type { FormState } from "@/lib/types";

type Props = {
  action: (prev: FormState, fd: FormData) => Promise<FormState>;
  initial?: { id: number; name: string; brand: string | null; notes: string | null };
  submitLabel: string;
};

export function ProductForm({ action, initial, submitLabel }: Props) {
  const [state, formAction, pending] = useActionState(action, {});

  return (
    <form action={formAction} className="grid gap-3 sm:grid-cols-2">
      {initial && <input type="hidden" name="id" value={initial.id} />}
      <label>
        <span className="label">Perfume</span>
        <input
          name="name"
          required
          maxLength={80}
          defaultValue={initial?.name}
          placeholder="e.g. Noir Oud"
          className="field"
        />
      </label>
      <label>
        <span className="label">Brand (optional)</span>
        <input name="brand" maxLength={200} defaultValue={initial?.brand ?? ""} className="field" />
      </label>
      <label className="sm:col-span-2">
        <span className="label">Notes (optional)</span>
        <input
          name="notes"
          maxLength={200}
          defaultValue={initial?.notes ?? ""}
          placeholder="smoky, amber, vanilla"
          className="field"
        />
      </label>
      {state.error && (
        <p role="alert" className="text-sm text-accent sm:col-span-2">
          {state.error}
        </p>
      )}
      <div className="sm:col-span-2">
        <button type="submit" disabled={pending} className="btn btn-primary">
          {pending ? "Saving…" : submitLabel}
        </button>
      </div>
    </form>
  );
}
