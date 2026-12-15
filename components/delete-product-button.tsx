"use client";

import { useActionState } from "react";
import type { FormState } from "@/lib/types";

type Props = {
  productId: number;
  action: (prev: FormState, fd: FormData) => Promise<FormState>;
};

export function DeleteProductButton({ productId, action }: Props) {
  const [state, formAction, pending] = useActionState(action, {});

  return (
    <form
      action={formAction}
      onSubmit={(event) => {
        if (!confirm("Delete this perfume permanently? Its sizes and photo go with it. This cannot be undone.")) {
          event.preventDefault();
        }
      }}
    >
      <input type="hidden" name="id" value={productId} />
      <button type="submit" disabled={pending} className="btn btn-danger !min-h-9 !px-3 !text-xs">
        {pending ? "Deleting…" : "Delete"}
      </button>
      {state.error && (
        <p role="alert" className="mt-2 max-w-64 text-xs text-accent">
          {state.error}
        </p>
      )}
    </form>
  );
}
