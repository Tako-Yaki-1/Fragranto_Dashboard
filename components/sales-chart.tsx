"use client";

import { useEffect, useState } from "react";
import {
  CartesianGrid,
  Line,
  LineChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import { formatPeso } from "@/lib/calc";
import type { Bucket, Range } from "@/lib/types";

const MANILA = "Asia/Manila";

const LABEL_OPTIONS: Record<Range, Intl.DateTimeFormatOptions> = {
  day: { timeZone: MANILA, month: "short", day: "numeric" },
  week: { timeZone: MANILA, month: "short", day: "numeric" },
  month: { timeZone: MANILA, month: "short", year: "numeric" },
  year: { timeZone: MANILA, year: "numeric" },
};

/** Bucket labels are YYYY-MM-DD day starts; format them as a Manila calendar date. */
function labelFor(label: string, range: Range): string {
  return new Intl.DateTimeFormat("en-PH", LABEL_OPTIONS[range]).format(new Date(`${label}T00:00:00+08:00`));
}

const pesos = new Intl.NumberFormat("en-PH", { notation: "compact", maximumFractionDigits: 1 });

type Point = { label: string; units: number; revenue: number; profit: number };

type TooltipEntry = { dataKey?: string | number; name?: string; value?: number };

function ChartTooltip({ active, payload }: { active?: boolean; payload?: TooltipEntry[] }) {
  if (!active || !payload?.length) return null;
  return (
    <div className="rounded-lg border border-line bg-surface px-3 py-2 text-xs shadow-lg">
      {payload.map((entry) => (
        <p key={String(entry.dataKey)} className="flex justify-between gap-4">
          <span className="text-muted">{entry.name}</span>
          <span className="font-semibold text-ink">{formatPeso(Math.round((entry.value ?? 0) * 100))}</span>
        </p>
      ))}
    </div>
  );
}

/** Dots only where something sold, so a long zero stretch stays a clean line. */
function DataDot({ cx, cy, payload, color }: { cx?: number; cy?: number; payload?: Point; color: string }) {
  if (cx == null || cy == null || !payload?.units) return <g />;
  return <circle cx={cx} cy={cy} r={2.5} fill={color} />;
}

export function SalesChart({ data, range }: { data: Bucket[]; range: Range }) {
  const [reducedMotion, setReducedMotion] = useState(false);

  useEffect(() => {
    const query = window.matchMedia("(prefers-reduced-motion: reduce)");
    const update = () => setReducedMotion(query.matches);
    update();
    query.addEventListener("change", update);
    return () => query.removeEventListener("change", update);
  }, []);

  const points: Point[] = data.map((bucket) => ({
    label: labelFor(bucket.label, range),
    units: bucket.units,
    revenue: bucket.revenueCents / 100,
    profit: bucket.netProfitCents / 100,
  }));

  return (
    <div className="min-w-0">
      <div className="mb-2 flex items-center gap-4 text-xs">
        <span className="flex items-center gap-2">
          <svg aria-hidden="true" width="20" height="8">
            <line x1="0" y1="4" x2="20" y2="4" stroke="var(--chart-revenue)" strokeWidth="2" />
          </svg>
          Revenue
        </span>
        <span className="flex items-center gap-2 text-muted">
          <svg aria-hidden="true" width="20" height="8">
            <line
              x1="0"
              y1="4"
              x2="20"
              y2="4"
              stroke="var(--chart-profit)"
              strokeWidth="2"
              strokeDasharray="5 3"
            />
          </svg>
          Net profit
        </span>
      </div>
      <ResponsiveContainer width="100%" height={320} minWidth={0}>
        <LineChart data={points} accessibilityLayer margin={{ top: 8, right: 8, left: 0, bottom: 0 }}>
          <CartesianGrid stroke="var(--line)" strokeDasharray="3 3" vertical={false} />
          <XAxis
            dataKey="label"
            tick={{ fill: "var(--muted)", fontSize: 11 }}
            tickMargin={8}
            minTickGap={24}
            axisLine={false}
            tickLine={false}
          />
          <YAxis
            width={48}
            tick={{ fill: "var(--muted)", fontSize: 11 }}
            tickFormatter={(value: number) =>
              value < 0 ? `-₱${pesos.format(Math.abs(value))}` : `₱${pesos.format(value)}`
            }
            axisLine={false}
            tickLine={false}
          />
          <Tooltip content={<ChartTooltip />} cursor={{ stroke: "var(--muted)", strokeDasharray: "3 3" }} />
          <Line
            type="monotone"
            dataKey="profit"
            name="Net profit"
            stroke="var(--chart-profit)"
            strokeWidth={2}
            strokeDasharray="6 4"
            dot={<DataDot color="var(--chart-profit)" />}
            activeDot={{ r: 4 }}
            isAnimationActive={!reducedMotion}
            animationDuration={450}
            animationEasing="ease-out"
          />
          <Line
            type="monotone"
            dataKey="revenue"
            name="Revenue"
            stroke="var(--chart-revenue)"
            strokeWidth={2}
            dot={<DataDot color="var(--chart-revenue)" />}
            activeDot={{ r: 4 }}
            isAnimationActive={!reducedMotion}
            animationDuration={450}
            animationEasing="ease-out"
          />
        </LineChart>
      </ResponsiveContainer>
    </div>
  );
}
