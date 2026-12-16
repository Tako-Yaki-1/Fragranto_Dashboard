"use client";

import Link from "next/link";
import type { Range } from "@/lib/types";

const RANGES: { key: Range; label: string }[] = [
  { key: "day", label: "Day" },
  { key: "week", label: "Week" },
  { key: "month", label: "Month" },
  { key: "year", label: "Year" },
];

export function RangeToggle({ current }: { current: Range }) {
  return (
    <nav
      aria-label="Chart range"
      className="flex gap-1 rounded-lg border border-line bg-bg p-1"
    >
      {RANGES.map(({ key, label }) => (
        <Link
          key={key}
          href={`/?range=${key}`}
          scroll={false}
          aria-current={current === key ? "page" : undefined}
          className={`inline-flex min-h-11 items-center rounded-md px-3 text-xs font-semibold transition-[background-color,color,transform] duration-200 active:scale-95 ${
            current === key ? "bg-accent text-white" : "text-muted hover:text-ink"
          }`}
        >
          {label}
        </Link>
      ))}
    </nav>
  );
}
