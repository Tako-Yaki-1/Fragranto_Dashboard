"use client";

import { useFormStatus } from "react-dom";

export function ArchiveProductButton({ archived }: { archived: boolean }) {
  const { pending } = useFormStatus();
  return (
    <button
      type="submit"
      disabled={pending}
      data-pending={pending ? "" : undefined}
      className="btn btn-danger !min-h-11 !px-3 !text-xs"
      onClick={(event) => {
        if (!archived && !confirm("Archive this perfume? Its stock leaves the totals until you restore it.")) {
          event.preventDefault();
        }
      }}
    >
      {pending ? (archived ? "Restoring…" : "Archiving…") : archived ? "Restore" : "Archive"}
    </button>
  );
}
