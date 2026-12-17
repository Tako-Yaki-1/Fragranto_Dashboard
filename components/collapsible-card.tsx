import type { ReactNode } from "react";

/** A card whose form opens from its header; pass defaultOpen for ?add=1 or an empty page. */
export function CollapsibleCard({
  title,
  defaultOpen = false,
  children,
}: {
  title: string;
  defaultOpen?: boolean;
  children: ReactNode;
}) {
  return (
    <details className="card group !p-0" open={defaultOpen || undefined}>
      <summary className="flex min-h-14 cursor-pointer list-none items-center gap-2 px-5 py-3 [&::-webkit-details-marker]:hidden">
        <span
          aria-hidden
          className="text-lg leading-none font-semibold text-accent transition-transform duration-200 ease-[var(--ease-out)] group-open:rotate-45 motion-reduce:transition-none"
        >
          +
        </span>
        <span className="font-display text-xl font-semibold transition-colors duration-150 group-hover:text-accent">{title}</span>
        <svg
          aria-hidden
          viewBox="0 0 24 24"
          fill="none"
          stroke="currentColor"
          strokeWidth={2}
          className="ml-auto size-5 shrink-0 text-muted transition-[transform,color] duration-200 ease-[var(--ease-out)] group-hover:text-accent group-open:rotate-180 group-open:text-accent motion-reduce:transition-none"
        >
          <path d="m6 9 6 6 6-6" strokeLinecap="round" strokeLinejoin="round" />
        </svg>
      </summary>
      <div className="px-5 pb-5">{children}</div>
    </details>
  );
}
