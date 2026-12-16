"use client";

import Link from "next/link";
import type { Range } from "@/lib/types";

const RANGES: { key: Range; label: string }[] = [
  { key: "day", label: "Daily" },
  { key: "week", label: "Weekly" },
  { key: "month", label: "Monthly" },
  { key: "year", label: "Yearly" },
];

export function RangeToggle({ current }: { current: Range }) {
  return (
    <nav
      aria-label="Time range"
      className="flex gap-1 rounded-lg border border-line bg-bg p-1"
    >
      {RANGES.map(({ key, label }) => (
        <Link
          key={key}
          href={`/?range=${key}`}
          scroll={false}
          aria-current={current === key ? "page" : undefined}
          className={`inline-flex min-h-11 items-center rounded-md px-1.5 text-[11px] font-semibold transition-colors sm:px-3 sm:text-xs ${
            current === key ? "bg-accent-soft text-accent" : "text-muted hover:text-ink"
          }`}
        >
          {label}
        </Link>
      ))}
    </nav>
  );
}
