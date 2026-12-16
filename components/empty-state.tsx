import type { ReactNode } from "react";

/** The one empty-state style: dashed card, one sentence, optional action. */
export function EmptyState({ title, children }: { title: string; children?: ReactNode }) {
  return (
    <div className="rounded-2xl border border-dashed border-line p-8 text-center">
      <p className="text-sm text-muted">{title}</p>
      {children && <div className="mt-4 flex justify-center">{children}</div>}
    </div>
  );
}
