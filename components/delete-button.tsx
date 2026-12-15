"use client";

import { useActionState, useId, useRef } from "react";
import type { FormState } from "@/lib/types";

type Props = {
  id: number;
  name: string;
  description: string;
  action: (prev: FormState, fd: FormData) => Promise<FormState>;
};

/** Armed confirm for a destructive delete: native dialog, so focus and Esc come free. */
export function DeleteButton({ id, name, description, action }: Props) {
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
          Delete “{name}”?
        </h1>
        <p className="mt-2 text-sm text-muted">{description}</p>

        {state.error && (
          <p role="alert" className="mt-3 rounded-lg bg-accent-soft p-3 text-sm text-accent">
            {state.error}
          </p>
        )}

        <form action={formAction} className="mt-5 flex flex-wrap justify-end gap-2">
          <input type="hidden" name="id" value={id} />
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
