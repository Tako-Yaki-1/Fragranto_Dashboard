import Link from "next/link";
import { RangeToggle } from "@/components/range-toggle";
import { RestockPlus } from "@/components/restock-plus";
import { SalesChart } from "@/components/sales-chart";
import { StatCard } from "@/components/stat-card";
import { formatPeso, sizeText } from "@/lib/calc";
import { getDashboard, inventoryCounts } from "@/lib/queries";
import { requireAuth } from "@/lib/auth";
import type { Range } from "@/lib/types";

const RANGES: Range[] = ["day", "week", "month", "year"];

const HINTS: Record<Range, string> = {
  day: "Last 30 days",
  week: "Last 12 weeks",
  month: "Last 12 months",
  year: "Last 5 years",
};

/** Short direction label comparing the selected range with the window before it. */
function delta(current: number, previous: number): { text: string; trend: -1 | 0 | 1 } {
  if (previous === 0) {
    return { text: current === 0 ? "No activity" : "No prior activity", trend: 0 };
  }
  const change = ((current - previous) / Math.abs(previous)) * 100;
  if (Math.abs(change) < 1) return { text: "Steady vs prior", trend: 0 };
  return {
    text: `${change > 0 ? "+" : "−"}${Math.abs(Math.round(change))}% vs prior`,
    trend: change > 0 ? 1 : -1,
  };
}

export default async function DashboardPage({
  searchParams,
}: {
  searchParams: Promise<{ range?: string }>;
}) {
  await requireAuth();
  const { range: raw } = await searchParams;
  const range = RANGES.find((r) => r === raw) ?? "day";
  const [dash, counts] = await Promise.all([getDashboard(range), inventoryCounts()]);
  const hint = HINTS[range];
  const hasChartData = dash.units > 0 || dash.expensesCents > 0;
  const revenueDelta = delta(dash.revenueCents, dash.previous.revenueCents);
  const grossProfitDelta = delta(dash.grossProfitCents, dash.previous.grossProfitCents);
  const profitDelta = delta(dash.netProfitCents, dash.previous.netProfitCents);
  const lowStockItems = dash.lowStock.map((item) => {
    // Closer to zero, redder: 2 left is lightly tinted, 1 left stronger, 0 solid "Out of stock".
    const tone = item.stock === 0 ? 100 : item.stock === 1 ? 80 : 45;
    const fill = item.stock === 0 ? 100 : item.stock === 1 ? 14 : 8;
    const edge = item.stock === 0 ? 100 : item.stock === 1 ? 65 : 30;
    return (
      <li
        key={`${item.productId}-${item.kind}-${item.sizeMl}`}
        className="flex items-center justify-between gap-3 py-2"
      >
        <span className="min-w-0 text-sm">
          {item.productName}
          <span className="text-muted"> · {sizeText(item.kind, item.sizeMl)}</span>
        </span>
        <span className="flex shrink-0 items-center gap-2">
          <span
            className="whitespace-nowrap rounded-full border px-2 py-0.5 text-xs font-semibold transition-[color,background-color,border-color] duration-500 ease-[var(--ease-out)] motion-reduce:transition-none"
            style={
              item.stock === 0
                ? { borderColor: "transparent", backgroundColor: "var(--accent-soft)", color: "var(--accent)" }
                : {
                    borderColor: `color-mix(in srgb, var(--accent) ${edge}%, var(--line))`,
                    backgroundColor: `color-mix(in srgb, var(--accent) ${fill}%, var(--bg))`,
                    color: `color-mix(in srgb, var(--accent) ${tone}%, var(--muted))`,
                  }
            }
          >
            {item.stock === 0 ? "Out of stock" : `${item.stock} left`}
          </span>
          <RestockPlus
            batchId={item.batchId}
            label={`${item.productName} · ${sizeText(item.kind, item.sizeMl)}`}
          />
        </span>
      </li>
    );
  });

  return (
    <div className="space-y-6">
      <header>
        <h1 className="font-display text-3xl font-semibold sm:text-4xl">Dashboard</h1>
      </header>

      <section aria-labelledby="period">
        <div className="mb-3 flex flex-wrap items-center justify-between gap-x-3 gap-y-1">
          <div className="flex flex-wrap items-baseline gap-x-2">
            <h2 id="period" className="font-display text-xl font-semibold">
              This period
            </h2>
            <p className="text-xs text-muted">
              {hint} · {dash.units} piece{dash.units === 1 ? "" : "s"} sold
            </p>
          </div>
          <Link
            href="/expenses?add=1"
            className="inline-flex min-h-11 items-center text-xs font-medium text-muted underline hover:text-accent"
          >
            + Add expense
          </Link>
        </div>
        {/* P&L order: Revenue − COGS = Gross profit; − Sale costs − Operating expenses = Net profit. */}
        <div className="summary-grid grid grid-cols-2 gap-3 sm:gap-4 lg:grid-cols-6">
          <StatCard
            label="Revenue"
            value={formatPeso(dash.revenueCents)}
            hint="Qty × selling price"
            delta={revenueDelta}
            animateCents={dash.revenueCents}
          />
          <StatCard
            label="− Cost of goods sold"
            value={formatPeso(dash.cogsCents)}
            hint="Stock cost of sold items"
            tone="deduction"
            animateCents={dash.cogsCents}
          />
          <StatCard
            label="Gross profit"
            value={formatPeso(dash.grossProfitCents)}
            hint="Revenue − COGS"
            delta={grossProfitDelta}
            animateCents={dash.grossProfitCents}
          />
          <StatCard
            label="− Sale costs"
            value={formatPeso(dash.saleCostsCents)}
            hint="Shipping & packaging paid on sales"
            tone="deduction"
            animateCents={dash.saleCostsCents}
          />
          <StatCard
            label="− Operating expenses"
            value={formatPeso(dash.expensesCents)}
            hint="Bills outside sales"
            tone="deduction"
            animateCents={dash.expensesCents}
          />
          <StatCard
            label="Net profit"
            value={formatPeso(dash.netProfitCents)}
            hint="Gross profit − sale & operating costs"
            delta={profitDelta}
            animateCents={dash.netProfitCents}
          />
        </div>
      </section>

      <section aria-labelledby="catalogue">
        <h2 id="catalogue" className="mb-3 font-display text-xl font-semibold">
          Catalogue &amp; stock
        </h2>
        <div className="summary-grid grid grid-cols-2 gap-3 sm:gap-4 lg:grid-cols-5">
          <StatCard label="Products" value={String(counts.perfumes)} hint="In catalogue" />
          <StatCard label="Available stock" value={String(counts.units)} hint="Pieces on hand" />
          <StatCard label="Out of stock" value={String(counts.outOfStock)} hint="No stock or no sizes" />
          <StatCard
            label="Restock alerts"
            value={String(dash.lowStockCount)}
            hint="Sizes at 2 or fewer"
          />
          <StatCard
            label="Inventory value"
            value={formatPeso(counts.inventoryValueCents)}
            hint="Paid for stock on hand"
          />
        </div>
      </section>

      {/* On a wide screen the chart takes two thirds and the restock list sits beside it. */}
      <div className="grid gap-6 xl:grid-cols-3">
        <section aria-labelledby="chart" className="card xl:col-span-2">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <h2 id="chart" className="font-display text-xl font-semibold">
              Sales overview
            </h2>
            <RangeToggle current={range} />
          </div>
          <div className="mt-4">
            {hasChartData ? (
              <SalesChart data={dash.buckets} range={range} />
            ) : (
              <p className="rounded-xl border border-dashed border-line p-8 text-center text-sm text-muted">
                No sales in this range yet.
              </p>
            )}
          </div>
        </section>

        <div className="min-w-0 xl:relative">
          <section aria-labelledby="restock" className="card flex flex-col xl:absolute xl:inset-0">
            <div className="flex shrink-0 items-baseline justify-between gap-3">
              <h2 id="restock" className="font-display text-xl font-semibold">
                Restock
              </h2>
              <Link
                href="/products"
                className="inline-flex min-h-11 items-center text-xs text-muted underline hover:text-accent"
              >
                All products
              </Link>
            </div>

            {dash.lowStock.length === 0 ? (
              <p className="mt-3 text-sm text-muted">Stock looks healthy.</p>
            ) : (
              <ul className="mt-1 max-h-80 divide-y divide-line overflow-y-auto xl:max-h-none xl:min-h-0 xl:flex-1">
                {lowStockItems}
              </ul>
            )}
          </section>
        </div>
      </div>
    </div>
  );
}
