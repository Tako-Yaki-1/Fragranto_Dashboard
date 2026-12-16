"use client";

import { useActionState } from "react";
import type { FormState } from "@/lib/types";

type Props = {
  productId: number;
  action: (prev: FormState, fd: FormData) => Promise<FormState>;
};

/** Adds a bottle batch; decants are added below. */
export function BottleForm({ productId, action }: Props) {
  const [state, formAction, pending] = useActionState(action, {});

  return (
    <details className="mt-3">
      <summary className="btn btn-outline !min-h-11 w-fit cursor-pointer list-none !px-3 !text-xs [&::-webkit-details-marker]:hidden">
        + Add bottle batch
      </summary>
      <form action={formAction} className="mt-2 rounded-xl border border-dashed border-line p-3">
        <input type="hidden" name="productId" value={productId} />
        <div className="grid grid-cols-2 gap-2 sm:grid-cols-5">
          <label>
            <span className="label">Bottle sell ₱</span>
            <input name="sell" inputMode="decimal" required placeholder="3500" className="field" />
          </label>
          <label>
            <span className="label">Bottle cost ₱</span>
            <input name="cost" inputMode="decimal" required placeholder="2400" className="field" />
          </label>
          <label>
            <span className="label">Volume (ml)</span>
            <input
              name="volumeMl"
              inputMode="numeric"
              required
              min="1"
              defaultValue="100"
              className="field"
            />
          </label>
          <label>
            <span className="label">Full bottles</span>
            <input name="stock" inputMode="numeric" defaultValue="1" required className="field" />
          </label>
          <div className="col-span-2 flex items-end sm:col-span-1">
            <button type="submit" disabled={pending} className="btn btn-outline w-full">
              {pending ? "Saving…" : "Add bottle"}
            </button>
          </div>
        </div>
        {state.error && (
          <p role="alert" className="mt-2 text-sm text-accent">
            {state.error}
          </p>
        )}
      </form>
    </details>
  );
}
