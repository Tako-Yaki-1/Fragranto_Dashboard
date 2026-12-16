"use client";

import { useFormStatus } from "react-dom";

export function DeleteSaleButton() {
  const { pending } = useFormStatus();
  return (
    <button
      type="submit"
      disabled={pending}
      data-pending={pending ? "" : undefined}
      className="btn btn-danger !min-h-11 !px-3 !text-xs"
      onClick={(event) => {
        if (!confirm("Delete this sale? Stock will be returned.")) event.preventDefault();
      }}
    >
      {pending ? "Deleting…" : "Delete"}
    </button>
  );
}
