"use client";

import { useActionState } from "react";
import type { FormState } from "@/lib/types";

type Props = {
  productId: number;
  action: (prev: FormState, fd: FormData) => Promise<FormState>;
  /** When set, adds another batch of this size instead of a new size. */
  sizeMl?: number;
};

export function VariantForm({ productId, action, sizeMl }: Props) {
  const [state, formAction, pending] = useActionState(action, {});
  const fixed = sizeMl !== undefined;

  return (
    <details className="mt-3">
      <summary className="btn btn-outline !min-h-11 w-fit cursor-pointer list-none !px-3 !text-xs [&::-webkit-details-marker]:hidden">
        {fixed ? `+ Add ${sizeMl} ml batch` : "+ Add decant size"}
      </summary>
      <form action={formAction} className="mt-2 rounded-xl border border-dashed border-line p-3">
        <input type="hidden" name="productId" value={productId} />
        {fixed && <input type="hidden" name="sizeMl" value={sizeMl} />}
        <div className={`grid grid-cols-2 gap-2 sm:items-end ${fixed ? "sm:grid-cols-4" : "sm:grid-cols-5"}`}>
          {!fixed && (
            <label className="col-span-2 sm:col-span-1">
              <span className="label">Size (ml)</span>
              <input name="sizeMl" inputMode="numeric" required placeholder="10" className="field" />
            </label>
          )}
          <label>
            <span className="label">Sell ₱</span>
            <input name="sell" inputMode="decimal" required placeholder="250" className="field" />
          </label>
          <label>
            <span className="label">Cost per piece ₱</span>
            <input name="cost" inputMode="decimal" required placeholder="150" className="field" />
          </label>
          <label>
            <span className="label">Stock</span>
            <input name="stock" inputMode="numeric" defaultValue="0" required className="field" />
          </label>
          <div className={`flex items-end ${fixed ? "" : "col-span-2 sm:col-span-1"}`}>
            <button type="submit" disabled={pending} className="btn btn-outline w-full">
              {pending ? "Adding…" : fixed ? "Add batch" : "Add decant"}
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
