"use client";

import { useActionState, startTransition, useId, useRef } from "react";
import type { FormState } from "@/lib/types";
import { useToast } from "./toast";

/** Reversible archive: a native dialog for the confirm, then the same styled pending state. */
export function ArchiveProductButton({
  id,
  name,
  archived,
  action,
}: {
  id: number;
  name: string;
  archived: boolean;
  action: (prev: FormState, fd: FormData) => Promise<FormState>;
}) {
  const toast = useToast();
  const [state, formAction, pending] = useActionState(async (prev: FormState, fd: FormData) => {
    try {
      const result = await action(prev, fd);
      if (result.ok && String(fd.get("archived")) === "true") {
        toast.show({
          id: `archive-product-${id}`,
          message: "Archived",
          undoLabel: "Undo",
          undo: () => {
            const restore = new FormData();
            restore.set("id", String(id));
            restore.set("archived", "false");
            startTransition(async () => {
              const undoState = await action({}, restore);
              if (undoState.error) toast.show({ message: "Couldn't undo" });
            });
          },
        });
      }
      return result;
    } catch (error) {
      if ((error as { digest?: string }).digest?.startsWith("NEXT_REDIRECT")) throw error;
      return { error: "Couldn't reach the server. Reload the page and try again." };
    }
  }, {});
  const dialog = useRef<HTMLDialogElement>(null);
  const titleId = useId();

  if (archived) {
    return (
      <form action={formAction}>
        <input type="hidden" name="id" value={id} />
        <input type="hidden" name="archived" value="false" />
        <button
          type="submit"
          disabled={pending}
          className="btn btn-outline !min-h-11 !px-3 !text-xs"
        >
          {pending ? "Restoring…" : "Restore"}
        </button>
      </form>
    );
  }

  return (
    <>
      <button
        type="button"
        className="btn btn-danger !min-h-11 !px-3 !text-xs"
        onClick={() => dialog.current?.showModal()}
      >
        Archive
      </button>

      <dialog ref={dialog} aria-labelledby={titleId} className="confirm-dialog">
        <h1 id={titleId} className="font-display text-2xl font-semibold">
          Archive “{name}”?
        </h1>
        <p className="mt-2 text-sm text-muted">Its stock leaves the totals until you restore it.</p>

        {state.error && (
          <p role="alert" className="mt-3 rounded-lg bg-accent-soft p-3 text-sm text-accent">
            {state.error}
          </p>
        )}

        <form action={formAction} className="mt-5 flex flex-wrap justify-end gap-2">
          <input type="hidden" name="id" value={id} />
          <input type="hidden" name="archived" value="true" />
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
            {pending ? "Archiving…" : "Archive"}
          </button>
        </form>
      </dialog>
    </>
  );
}
