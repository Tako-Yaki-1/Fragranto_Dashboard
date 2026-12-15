"use client";

import { useActionState } from "react";
import type { FormState } from "@/lib/types";

type Props = {
  productId: number;
  action: (prev: FormState, fd: FormData) => Promise<FormState>;
};

export function VariantForm({ productId, action }: Props) {
  const [state, formAction, pending] = useActionState(action, {});

  return (
    <form action={formAction} className="mt-3 rounded-xl border border-dashed border-line p-3">
      <input type="hidden" name="productId" value={productId} />
      <div className="grid grid-cols-2 gap-2 sm:grid-cols-3 lg:grid-cols-6">
        <label>
          <span className="label">Type</span>
          <select name="kind" defaultValue="bottle" className="field">
            <option value="bottle">Whole bottle</option>
            <option value="decant">Decant</option>
          </select>
        </label>
        <label>
          <span className="label">Size (ml)</span>
          <input name="sizeMl" inputMode="numeric" required placeholder="100" className="field" />
        </label>
        <label>
          <span className="label">Sell ₱</span>
          <input name="sell" inputMode="decimal" required placeholder="3500" className="field" />
        </label>
        <label>
          <span className="label">Cost ₱</span>
          <input name="cost" inputMode="decimal" required placeholder="2400" className="field" />
        </label>
        <label>
          <span className="label">Stock</span>
          <input name="stock" inputMode="numeric" defaultValue="0" required className="field" />
        </label>
        <div className="flex items-end">
          <button type="submit" disabled={pending} className="btn btn-outline w-full">
            {pending ? "Adding…" : "Add size"}
          </button>
        </div>
      </div>
      {state.error && (
        <p role="alert" className="mt-2 text-sm text-accent">
          {state.error}
        </p>
      )}
    </form>
  );
}
