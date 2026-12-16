"use client";

import { Fragment, useState, type ReactNode } from "react";

export type ShowMoreItem = { id: string | number; node: ReactNode };

/** Shows the first `limit` rows; the toggle sits after the whole list so it stays at the bottom. */
export function ShowMoreList({
  items,
  limit,
  moreLabel,
  lessLabel = "Show less",
  className,
}: {
  items: ShowMoreItem[];
  limit: number;
  moreLabel: string;
  lessLabel?: string;
  className?: string;
}) {
  const [expanded, setExpanded] = useState(false);
  const shown = expanded ? items : items.slice(0, limit);

  return (
    <>
      <ul className={`${className ?? ""} reveal-${limit}`}>
        {shown.map((item) => (
          <Fragment key={item.id}>{item.node}</Fragment>
        ))}
      </ul>
      {items.length > limit && (
        <button
          type="button"
          className="btn btn-outline mt-3 w-full shrink-0"
          onClick={() => setExpanded((value) => !value)}
        >
          {expanded ? lessLabel : moreLabel}
        </button>
      )}
    </>
  );
}
