import type { ReactNode } from "react";

export function StatCard({
  label,
  value,
  hint,
  action,
}: {
  label: string;
  value: string;
  hint: string;
  action?: ReactNode;
}) {
  return (
    <div className="card card-hover">
      <div className="flex items-start justify-between gap-2">
        <p className="label">{label}</p>
        {action}
      </div>
      <p className="font-display text-xl font-semibold break-words tabular-nums max-[359px]:text-lg sm:text-2xl xl:text-3xl">{value}</p>
      <p className="mt-1 text-xs text-muted">{hint}</p>
    </div>
  );
}
