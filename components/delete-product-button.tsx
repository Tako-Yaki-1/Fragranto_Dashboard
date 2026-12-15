"use client";

import { useActionState, useId, useRef } from "react";
import type { FormState } from "@/lib/types";

type Props = {
  productId: number;
  productName: string;
  action: (prev: FormState, fd: FormData) => Promise<FormState>;
};

export function DeleteProductButton({ productId, productName, action }: Props) {
  const [state, formAction, pending] = useActionState(action, {});
  const dialog = useRef<HTMLDialogElement>(null);
  const titleId = useId();

  return (
    <>
      <button
        type="button"
        className="btn btn-danger !min-h-9 !px-3 !text-xs"
        onClick={() => dialog.current?.showModal()}
      >
        Delete
      </button>

      <dialog ref={dialog} aria-labelledby={titleId} className="confirm-dialog fade-in">
        <h1 id={titleId} className="font-display text-2xl font-semibold">
          Delete “{productName}”?
        </h1>
        <p className="mt-2 text-sm text-muted">
          This removes the perfume, its sizes and its photo. It cannot be undone.
        </p>

        {state.error && (
          <p role="alert" className="mt-3 rounded-lg bg-accent-soft p-3 text-sm text-accent">
            {state.error}
          </p>
        )}

        <form action={formAction} className="mt-5 flex flex-wrap justify-end gap-2">
          <input type="hidden" name="id" value={productId} />
          <button
            type="button"
            autoFocus
            disabled={pending}
            className="btn btn-outline"
            onClick={() => dialog.current?.close()}
          >
            Cancel
          </button>
          <button type="submit" disabled={pending} className="btn btn-primary">
            {pending ? "Deleting…" : "Delete permanently"}
          </button>
        </form>
      </dialog>
    </>
  );
}
