"use client";

import type { ReactNode } from "react";
import { AnimatedMoney, AnimatedUnits } from "./animated-number";

export function StatCard({
  label,
  value,
  hint,
  delta,
  animateCents,
  animateUnits,
  action,
}: {
  label: string;
  value: string;
  hint: string;
  delta?: { text: string; trend: -1 | 0 | 1 };
  animateCents?: number;
  animateUnits?: number;
  action?: ReactNode;
}) {
  return (
    <div className="card card-hover">
      <div className="flex items-start justify-between gap-2">
        <p className="label">{label}</p>
        {action}
      </div>
      <p className="font-display text-xl font-semibold break-words tabular-nums max-[359px]:text-lg sm:text-2xl xl:text-3xl">
        {animateCents !== undefined ? (
          <AnimatedMoney cents={animateCents} />
        ) : animateUnits !== undefined ? (
          <AnimatedUnits units={animateUnits} />
        ) : (
          value
        )}
      </p>
      <p className="mt-1 text-xs text-muted">{hint}</p>
      {delta && (
        <p className={`mt-0.5 text-[11px] ${delta.trend < 0 ? "text-accent" : "text-muted"}`}>
          {delta.text}
        </p>
      )}
    </div>
  );
}
