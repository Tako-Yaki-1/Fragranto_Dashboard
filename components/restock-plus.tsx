"use client";

import { useActionState, startTransition, useRef, useTransition } from "react";
import { adjustStockAction } from "@/app/actions/products";
import type { FormState } from "@/lib/types";
import { useToast } from "./toast";

function fields(batchId: number, qty: number, op: "in" | "out"): FormData {
  const fd = new FormData();
  fd.set("id", String(batchId));
  fd.set("qty", String(qty));
  fd.set("op", op);
  return fd;
}

/** One-tap +1 on a Restock row; rapid taps share one toast whose Undo reverts them all. */
export function RestockPlus({ batchId, label }: { batchId: number; label: string }) {
  const toast = useToast();
  const delta = useRef(0);
  const reset = useRef(0);
  const [undoing, startUndo] = useTransition();
  const [, action, pending] = useActionState(async (_prev: FormState, fd: FormData): Promise<FormState> => {
    const result = await adjustStockAction({}, fd);
    if (result.ok) {
      delta.current += 1;
      const total = delta.current;
      window.clearTimeout(reset.current);
      reset.current = window.setTimeout(() => (delta.current = 0), 6500);
      toast.show({
        id: `restock-${batchId}`,
        message: `+${total} piece${total === 1 ? "" : "s"}`,
        undoLabel: "Undo",
        undo: () => {
          const revert = delta.current;
          delta.current = 0;
          startUndo(async () => {
            const undoState = await adjustStockAction({}, fields(batchId, revert, "out"));
            if (undoState.error) toast.show({ message: undoState.error });
          });
        },
      });
    } else if (result.error) {
      toast.show({ message: result.error });
    }
    return result;
  }, {});

  return (
    <button
      type="button"
      disabled={pending || undoing}
      aria-label={`Restock 1 piece of ${label}`}
      className="btn btn-outline !min-h-9 !px-2.5 !text-xs"
      onClick={() => startUndo(() => action(fields(batchId, 1, "in")))}
    >
      {pending || undoing ? "…" : "+1"}
    </button>
  );
}
