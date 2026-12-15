"use client";

import { useActionState } from "react";
import type { FormState } from "@/lib/types";

type Props = {
  productId: number;
  action: (prev: FormState, fd: FormData) => Promise<FormState>;
};

/** Sets up the perfume's single sealed-bottle row; decants are added below. */
export function BottleForm({ productId, action }: Props) {
  const [state, formAction, pending] = useActionState(action, {});

  return (
    <form action={formAction} className="mt-4 rounded-xl border border-dashed border-line p-3">
      <input type="hidden" name="productId" value={productId} />
      <div className="grid grid-cols-2 gap-2 sm:grid-cols-4">
        <label>
          <span className="label">Bottle sell ₱</span>
          <input name="sell" inputMode="decimal" required placeholder="3500" className="field" />
        </label>
        <label>
          <span className="label">Bottle cost ₱</span>
          <input name="cost" inputMode="decimal" required placeholder="2400" className="field" />
        </label>
        <label>
          <span className="label">Sealed bottles</span>
          <input name="stock" inputMode="numeric" defaultValue="1" required className="field" />
        </label>
        <div className="flex items-end">
          <button type="submit" disabled={pending} className="btn btn-outline w-full">
            {pending ? "Saving…" : "Set up bottle"}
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
