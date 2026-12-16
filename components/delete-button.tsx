"use client";

import { useActionState, useId, useRef } from "react";
import type { FormState } from "@/lib/types";

type Props = {
  id: number;
  name: string;
  description: string;
  /** When set, the dialog shows a checkbox (sent as force=true) to also delete recorded sales. */
  forceLabel?: string;
  action: (prev: FormState, fd: FormData) => Promise<FormState>;
  /** Called once when the delete succeeds; used to raise the undo toast. */
  onSuccess?: () => void;
};

/** Armed confirm for a destructive delete: native dialog, so focus and Esc come free. */
export function DeleteButton({ id, name, description, forceLabel, action, onSuccess }: Props) {
  // A failed request (stale tab after a deploy, dropped call) would otherwise leave the
  // dialog frozen with no state at all, so surface it as a normal error.
  const [state, formAction, pending] = useActionState(async (prev: FormState, fd: FormData) => {
    try {
      const result = await action(prev, fd);
      // Raised inside the action: the row often unmounts on refetch before an effect would run.
      if (result.ok) onSuccess?.();
      return result;
    } catch (error) {
      if ((error as { digest?: string }).digest?.startsWith("NEXT_REDIRECT")) throw error;
      return { error: "Couldn't reach the server. Reload the page and try again." };
    }
  }, {});
  const dialog = useRef<HTMLDialogElement>(null);
  const titleId = useId();

  return (
    <>
      <button
        type="button"
        className="btn btn-danger !min-h-11 !px-3 !text-xs"
        onClick={() => dialog.current?.showModal()}
      >
        Delete
      </button>

      <dialog ref={dialog} aria-labelledby={titleId} className="confirm-dialog">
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
          {forceLabel && (
            <label className="flex w-full cursor-pointer items-start gap-2 rounded-lg border border-line p-3 text-sm">
              <input type="checkbox" name="force" value="true" className="mt-0.5 size-4 shrink-0" />
              <span>{forceLabel}</span>
            </label>
          )}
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
