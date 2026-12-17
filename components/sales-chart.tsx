"use client";

import { useEffect, useId, useRef, useState } from "react";
import {
  Bar,
  CartesianGrid,
  ComposedChart,
  Line,
  ReferenceArea,
  ReferenceLine,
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

function axisMoney(value: number): string {
  return value < 0 ? `-₱${pesos.format(Math.abs(value))}` : `₱${pesos.format(value)}`;
}

type View = "overview" | "profit" | "units";

const VIEWS: { key: View; label: string }[] = [
  { key: "overview", label: "Overview" },
  { key: "profit", label: "Profit" },
  { key: "units", label: "Pieces" },
];

type Point = {
  label: string;
  units: number;
  revenue: number;
  cogs: number;
  grossProfit: number;
  saleCosts: number;
  expenses: number;
  profit: number;
};

type TooltipEntry = { payload?: Point };

function ChartTooltip({ active, payload }: { active?: boolean; payload?: TooltipEntry[] }) {
  const point = payload?.[0]?.payload;
  if (!active || !point) return null;
  const rows = [
    { label: "Revenue", value: point.revenue },
    { label: "− Cost of goods sold", value: point.cogs },
    { label: "Gross profit", value: point.grossProfit },
    { label: "− Sale costs", value: point.saleCosts },
    { label: "Operating expenses", value: point.expenses },
    { label: "Net profit", value: point.profit },
  ];
  return (
    <div className="min-w-[11rem] rounded-lg border border-line bg-surface px-3 py-2 text-xs shadow-lg">
      <p className="flex items-baseline justify-between gap-4 border-b border-line pb-1.5">
        <span className="font-medium text-ink">{point.label}</span>
        <span className="text-muted">{point.units} sold</span>
      </p>
      <dl className="mt-1.5 space-y-1">
        {rows.map((row) => {
          const emphasis = row.label === "Net profit";
          return (
            <div key={row.label} className="flex items-baseline justify-between gap-4">
              <dt className={emphasis ? "text-ink" : "text-muted"}>{row.label}</dt>
              <dd
                className={`tabular-nums ${emphasis ? "font-semibold" : ""} ${
                  row.value < 0 ? "text-accent" : "text-ink"
                }`}
              >
                {formatPeso(Math.round(row.value * 100))}
              </dd>
            </div>
          );
        })}
      </dl>
    </div>
  );
}

/** Dots only where something happened, so a long zero stretch stays a clean line. */
function DataDot({
  cx,
  cy,
  payload,
  color,
  valueKey,
  ring,
}: {
  cx?: number;
  cy?: number;
  payload?: Point;
  color: string;
  valueKey: "profit" | "grossProfit";
  ring?: boolean;
}) {
  if (cx == null || cy == null || !payload) return <g />;
  if (payload.units === 0 && payload.expenses === 0) return <g />;
  const negative = payload[valueKey] < 0;
  return (
    <g>
      <circle cx={cx} cy={cy} r={2.5} fill={negative ? "var(--accent)" : color} />
      {ring && payload.expenses > 0 && (
        <circle
          cx={cx}
          cy={cy}
          r={5}
          fill="none"
          stroke="var(--accent)"
          strokeWidth={1}
          strokeDasharray="2 2"
        />
      )}
    </g>
  );
}

function LineLegend({ color, dashed, label }: { color: string; dashed?: boolean; label: string }) {
  return (
    <span className="flex items-center gap-1.5">
      <svg aria-hidden="true" width="18" height="8">
        <line
          x1="0"
          y1="4"
          x2="18"
          y2="4"
          stroke={color}
          strokeWidth="2"
          strokeDasharray={dashed ? "5 3" : undefined}
        />
      </svg>
      {label}
    </span>
  );
}

function BarLegend({ color, label }: { color: string; label: string }) {
  return (
    <span className="flex items-center gap-1.5">
      <span
        aria-hidden="true"
        className="h-2.5 w-3 rounded-[2px]"
        style={{ background: color, opacity: 0.78 }}
      />
      {label}
    </span>
  );
}

function ExpenseLegend() {
  return (
    <span className="flex items-center gap-1.5 text-muted">
      <svg aria-hidden="true" width="10" height="10">
        <circle cx="5" cy="5" r="3.5" fill="none" stroke="var(--accent)" strokeWidth="1" strokeDasharray="2 2" />
      </svg>
      Expense period
    </span>
  );
}

export function SalesChart({ data, range }: { data: Bucket[]; range: Range }) {
  const [reducedMotion, setReducedMotion] = useState(false);
  const [view, setView] = useState<View>("overview");
  const [compact, setCompact] = useState(false);
  const wrapperId = useId().replace(/[^a-zA-Z0-9_-]/g, "");
  const boxRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const query = window.matchMedia("(prefers-reduced-motion: reduce)");
    const update = () => setReducedMotion(query.matches);
    update();
    query.addEventListener("change", update);
    return () => query.removeEventListener("change", update);
  }, []);

  useEffect(() => {
    const el = boxRef.current;
    if (!el) return;
    const observer = new ResizeObserver(([entry]) => setCompact(entry.contentRect.width < 460));
    observer.observe(el);
    return () => observer.disconnect();
  }, []);

  const points: Point[] = data.map((bucket) => ({
    label: labelFor(bucket.label, range),
    units: bucket.units,
    revenue: bucket.revenueCents / 100,
    cogs: bucket.cogsCents / 100,
    grossProfit: bucket.grossProfitCents / 100,
    saleCosts: bucket.saleCostsCents / 100,
    expenses: bucket.expensesCents / 100,
    profit: bucket.netProfitCents / 100,
  }));

  const hasExpenses = points.some((point) => point.expenses > 0);
  const plottedProfits =
    view === "profit"
      ? points.flatMap((point) => [point.profit, point.grossProfit])
      : view === "overview"
        ? points.map((point) => point.profit)
        : [];
  const minProfit = Math.min(0, ...plottedProfits);
  const hasNegative = minProfit < 0;
  const revenueFill = `url(#${wrapperId}-revenue)`;
  const unitsFill = `url(#${wrapperId}-units)`;
  const grossColor = "var(--chart-profit)";

  const legend =
    view === "overview" ? (
      <>
        <BarLegend color="var(--chart-revenue)" label="Revenue" />
        <LineLegend color="var(--chart-profit)" label="Net profit" />
        {hasExpenses && <ExpenseLegend />}
      </>
    ) : view === "profit" ? (
      <>
        <LineLegend color="var(--chart-profit)" label="Net profit" />
        <LineLegend color={grossColor} dashed label="Gross profit" />
        {hasExpenses && <ExpenseLegend />}
      </>
    ) : (
      <BarLegend color="var(--chart-profit)" label="Pieces sold" />
    );

  const cursor =
    view === "profit"
      ? { stroke: "var(--muted)", strokeDasharray: "3 3" }
      : { fill: "var(--line)", fillOpacity: 0.3 };

  return (
    <div className="min-w-0">
      <div className="flex flex-wrap items-center justify-between gap-x-4 gap-y-2 text-xs">
        <div className="flex flex-wrap items-center gap-x-4 gap-y-1">{legend}</div>
        <div
          role="group"
          aria-label="Chart view"
          className="flex gap-1 rounded-lg border border-line bg-bg p-1"
        >
          {VIEWS.map((option) => (
            <button
              key={option.key}
              type="button"
              aria-pressed={view === option.key}
              onClick={() => setView(option.key)}
              className={`inline-flex min-h-11 items-center rounded-md px-1.5 text-[11px] font-semibold transition-colors sm:px-3 sm:text-xs ${
                view === option.key
                  ? "bg-accent-soft text-accent"
                  : "text-muted hover:text-ink"
              }`}
            >
              {option.label}
            </button>
          ))}
        </div>
      </div>

      <div ref={boxRef} className="mt-2 h-[16.5rem] min-w-0 sm:h-80">
        <ResponsiveContainer width="100%" height="100%" minWidth={0}>
          <ComposedChart
            data={points}
            accessibilityLayer
            margin={{ top: 8, right: 8, left: 0, bottom: 0 }}
          >
            <defs>
              <linearGradient id={`${wrapperId}-revenue`} x1="0" y1="0" x2="0" y2="1">
                <stop offset="0%" stopColor="var(--chart-revenue)" stopOpacity={0.78} />
                <stop offset="100%" stopColor="var(--chart-revenue)" stopOpacity={0.28} />
              </linearGradient>
              <linearGradient id={`${wrapperId}-units`} x1="0" y1="0" x2="0" y2="1">
                <stop offset="0%" stopColor="var(--chart-profit)" stopOpacity={0.72} />
                <stop offset="100%" stopColor="var(--chart-profit)" stopOpacity={0.25} />
              </linearGradient>
            </defs>
            <CartesianGrid stroke="var(--line)" strokeDasharray="3 3" vertical={false} />
            {hasNegative && (
              <ReferenceArea
                y1={minProfit}
                y2={0}
                fill="var(--accent-soft)"
                fillOpacity={0.55}
                ifOverflow="extendDomain"
              />
            )}
            <XAxis
              dataKey="label"
              tick={{ fill: "var(--muted)", fontSize: compact ? 10 : 11 }}
              tickMargin={8}
              minTickGap={compact ? 36 : 24}
              axisLine={false}
              tickLine={false}
            />
            <YAxis
              width={compact ? 42 : 48}
              tick={{ fill: "var(--muted)", fontSize: compact ? 10 : 11 }}
              tickFormatter={view === "units" ? (value: number) => String(value) : axisMoney}
              allowDecimals={view !== "units"}
              axisLine={false}
              tickLine={false}
            />
            <Tooltip
              content={<ChartTooltip />}
              cursor={cursor}
              wrapperStyle={{ outline: "none" }}
            />
            {hasNegative && (
              <ReferenceLine y={0} stroke="var(--muted)" strokeOpacity={0.55} ifOverflow="extendDomain" />
            )}

            {view === "overview" && (
              <>
                <Bar
                  dataKey="revenue"
                  name="Revenue"
                  fill={revenueFill}
                  radius={[4, 4, 0, 0]}
                  maxBarSize={28}
                  isAnimationActive={!reducedMotion}
                  animationDuration={480}
                  animationEasing="ease-out"
                />
                <Line
                  type="monotone"
                  dataKey="profit"
                  name="Net profit"
                  stroke="var(--chart-profit)"
                  strokeWidth={2}
                  dot={<DataDot color="var(--chart-profit)" valueKey="profit" ring={hasExpenses} />}
                  activeDot={{ r: 5, strokeWidth: 2, stroke: "var(--surface)" }}
                  isAnimationActive={!reducedMotion}
                  animationDuration={480}
                  animationEasing="ease-out"
                />
              </>
            )}

            {view === "profit" && (
              <>
                <Line
                  type="monotone"
                  dataKey="profit"
                  name="Net profit"
                  stroke="var(--chart-profit)"
                  strokeWidth={2}
                  dot={<DataDot color="var(--chart-profit)" valueKey="profit" ring={hasExpenses} />}
                  activeDot={{ r: 5, strokeWidth: 2, stroke: "var(--surface)" }}
                  isAnimationActive={!reducedMotion}
                  animationDuration={480}
                  animationEasing="ease-out"
                />
                <Line
                  type="monotone"
                  dataKey="grossProfit"
                  name="Gross profit"
                  stroke={grossColor}
                  strokeOpacity={0.55}
                  strokeWidth={1.75}
                  strokeDasharray="5 4"
                  dot={<DataDot color={grossColor} valueKey="grossProfit" />}
                  activeDot={{ r: 4 }}
                  isAnimationActive={!reducedMotion}
                  animationDuration={480}
                  animationEasing="ease-out"
                />
              </>
            )}

            {view === "units" && (
              <Bar
                dataKey="units"
                name="Pieces sold"
                fill={unitsFill}
                radius={[4, 4, 0, 0]}
                maxBarSize={28}
                isAnimationActive={!reducedMotion}
                animationDuration={480}
                animationEasing="ease-out"
              />
            )}
          </ComposedChart>
        </ResponsiveContainer>
      </div>
    </div>
  );
}
