import Link from "next/link";
import { RangeToggle } from "@/components/range-toggle";
import { SalesChart } from "@/components/sales-chart";
import { ShowMoreList } from "@/components/show-more-list";
import { StatCard } from "@/components/stat-card";
import { formatPeso, sizeText } from "@/lib/calc";
import { getDashboard, inventoryCounts, listProducts } from "@/lib/queries";
import { requireAuth } from "@/lib/auth";
import type { Range, VariantKind } from "@/lib/types";

const RANGES: Range[] = ["day", "week", "month", "year"];

const HINTS: Record<Range, string> = {
  day: "Last 30 days",
  week: "Last 12 weeks",
  month: "Last 12 months",
  year: "Last 5 years",
};

const VISIBLE_STOCK = 5;
const VISIBLE_LOW_STOCK = 8;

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

type StockRow = {
  id: number;
  name: string;
  sizes: { kind: VariantKind; sizeMl: number; stock: number }[];
  units: number;
  valueCents: number;
};

function StockRowItem({ row }: { row: StockRow }) {
  return (
    <li className="py-2">
      <div className="flex flex-wrap items-baseline justify-between gap-x-3">
        <span className="text-sm font-medium">{row.name}</span>
        {row.sizes.length === 0 ? (
          <span className="text-sm text-muted">No sizes yet</span>
        ) : (
          <span className="text-right">
            <span className="block font-display text-lg font-semibold tabular-nums">
              {row.units} piece{row.units === 1 ? "" : "s"}
            </span>
            <span className="block text-xs tabular-nums text-muted">
              {formatPeso(row.valueCents)} value
            </span>
          </span>
        )}
      </div>
      {row.sizes.length > 0 && (
        <p className="text-xs text-muted">
          {row.sizes.map((variant) => `${sizeText(variant.kind, variant.sizeMl)} ×${variant.stock}`).join(" · ")}
        </p>
      )}
    </li>
  );
}

export default async function DashboardPage({
  searchParams,
}: {
  searchParams: Promise<{ range?: string }>;
}) {
  await requireAuth();
  const { range: raw } = await searchParams;
  const range = RANGES.find((r) => r === raw) ?? "day";
  const [dash, counts, products] = await Promise.all([
    getDashboard(range),
    inventoryCounts(),
    listProducts(),
  ]);
  const hint = HINTS[range];
  const hasChartData = dash.units > 0 || dash.expensesCents > 0;
  const revenueDelta = delta(dash.revenueCents, dash.previous.revenueCents);
  const profitDelta = delta(dash.netProfitCents, dash.previous.netProfitCents);
  const grossMarginPct =
    dash.revenueCents === 0 ? null : Math.round((dash.grossProfitCents / dash.revenueCents) * 100);
  const netMarginPct =
    dash.revenueCents === 0 ? null : Math.round((dash.netProfitCents / dash.revenueCents) * 100);
  const stockRows = products
    .filter((product) => !product.archived)
    .map((product) => {
      const bySize = new Map<string, { kind: VariantKind; sizeMl: number; stock: number }>();
      for (const variant of product.variants) {
        if (variant.archived) continue;
        const key = `${variant.kind}:${variant.sizeMl}`;
        const entry = bySize.get(key);
        if (entry) entry.stock += variant.stock;
        else bySize.set(key, { kind: variant.kind, sizeMl: variant.sizeMl, stock: variant.stock });
      }
      const sizes = [...bySize.values()];
      const valueCents = product.variants.reduce(
        (sum, variant) => (variant.archived ? sum : sum + variant.stock * variant.costCents),
        0,
      );
      return {
        id: product.id,
        name: product.name,
        sizes,
        units: sizes.reduce((sum, size) => sum + size.stock, 0),
        valueCents,
      };
    });
  const lowStockItems = dash.lowStock.map((item) => ({
    id: `${item.productId}-${item.kind}-${item.sizeMl}`,
    node: (
      <li className="flex items-center justify-between gap-3 py-2">
        <span className="text-sm">
          {item.productName}
          <span className="text-muted"> · {sizeText(item.kind, item.sizeMl)}</span>
        </span>
        <span
          className={`rounded-full px-2 py-0.5 text-xs font-semibold ${
            item.stock === 0 ? "bg-accent-soft text-accent" : "bg-bg text-muted"
          }`}
        >
          {item.stock === 0 ? "Out of stock" : `${item.stock} left`}
        </span>
      </li>
    ),
  }));

  return (
    <div className="space-y-6">
      <header>
        <h1 className="font-display text-3xl font-semibold sm:text-4xl">Dashboard</h1>
      </header>

      <section
        aria-label="Summary"
        className="summary-grid grid grid-cols-2 gap-3 sm:gap-4 lg:grid-cols-5"
      >
        <StatCard label="Products" value={String(counts.perfumes)} hint="In catalogue" />
        <StatCard label="Total units sold" value={String(dash.units)} hint={hint} />
        <StatCard label="Available stock" value={String(counts.units)} hint="Pieces on hand" />
        <StatCard label="Out of stock" value={String(counts.outOfStock)} hint="Products with none" />
        <StatCard label="Total sales revenue" value={formatPeso(dash.revenueCents)} hint={hint} />
        <StatCard
          label="Gross margin"
          value={grossMarginPct === null ? "—" : `${grossMarginPct}%`}
          hint={`${hint} · Gross profit ÷ revenue`}
        />
        <StatCard
          label="Operating expenses"
          value={formatPeso(dash.expensesCents)}
          hint={hint}
          action={
            <Link href="/expenses" className="-m-2 p-2 text-xs font-medium text-muted underline hover:text-accent">
              + Add
            </Link>
          }
        />
        <StatCard
          label="Net profit (est.)"
          value={formatPeso(dash.netProfitCents)}
          hint={`${hint} · after expenses`}
        />
        <StatCard label="Low stock items" value={String(dash.lowStockCount)} hint="Sizes at 2 or fewer" />
        <StatCard
          label="Inventory value"
          value={formatPeso(counts.inventoryValueCents)}
          hint="Paid for stock on hand"
        />
      </section>

      {/* On a wide screen the chart takes two thirds and the two lists sit beside it. */}
      <div className="grid gap-6 xl:grid-cols-3">
        <section aria-labelledby="chart" className="card xl:col-span-2">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <h2 id="chart" className="font-display text-xl font-semibold">
              Sales overview
            </h2>
            <RangeToggle current={range} />
          </div>
          {hasChartData && (
            <dl className="mt-4 grid grid-cols-2 gap-x-4 gap-y-3 border-t border-line pt-4 sm:grid-cols-3">
              <div className="min-w-0">
                <dt className="text-[11px] font-medium tracking-[0.12em] text-muted uppercase">
                  Revenue
                </dt>
                <dd className="mt-1 font-display text-xl font-semibold break-words tabular-nums sm:text-2xl">
                  {formatPeso(dash.revenueCents)}
                </dd>
                <dd
                  className={`mt-0.5 text-[11px] ${revenueDelta.trend < 0 ? "text-accent" : "text-muted"}`}
                >
                  {revenueDelta.text}
                </dd>
              </div>
              <div className="min-w-0">
                <dt className="text-[11px] font-medium tracking-[0.12em] text-muted uppercase">
                  Net profit
                </dt>
                <dd
                  className={`mt-1 font-display text-xl font-semibold break-words tabular-nums sm:text-2xl ${
                    dash.netProfitCents < 0 ? "text-accent" : ""
                  }`}
                >
                  {formatPeso(dash.netProfitCents)}
                </dd>
                <dd
                  className={`mt-0.5 text-[11px] ${profitDelta.trend < 0 ? "text-accent" : "text-muted"}`}
                >
                  {profitDelta.text}
                </dd>
              </div>
              <div className="col-span-2 min-w-0 sm:col-span-1">
                <dt className="text-[11px] font-medium tracking-[0.12em] text-muted uppercase">
                  Net margin
                </dt>
                <dd
                  className={`mt-1 font-display text-xl font-semibold tabular-nums sm:text-2xl ${
                    netMarginPct !== null && netMarginPct < 0 ? "text-accent" : ""
                  }`}
                >
                  {netMarginPct === null ? "—" : `${netMarginPct}%`}
                </dd>
                <dd className="mt-0.5 text-[11px] text-muted">Net profit ÷ revenue</dd>
              </div>
            </dl>
          )}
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
          <section
            aria-labelledby="low-stock"
            className="card flex flex-col xl:absolute xl:inset-0"
          >
            <div className="flex shrink-0 items-baseline justify-between gap-3">
              <h2 id="low-stock" className="font-display text-xl font-semibold">
                Low stock
              </h2>
              <Link href="/products" className="-m-2 p-2 text-xs text-muted underline hover:text-accent">
                All products
              </Link>
            </div>

            {dash.lowStock.length === 0 ? (
              <p className="mt-3 text-sm text-muted">Stock looks healthy.</p>
            ) : (
              <ShowMoreList
                items={lowStockItems}
                limit={VISIBLE_LOW_STOCK}
                moreLabel="Show more"
                className="mt-3 divide-y divide-line xl:min-h-0 xl:flex-1 xl:overflow-y-auto"
              />
            )}
          </section>
        </div>
      </div>

      <section aria-labelledby="stock" className="card">
        <h2 id="stock" className="font-display text-xl font-semibold">
          Inventory stock per product
        </h2>
        {stockRows.length === 0 ? (
          <p className="mt-3 text-sm text-muted">
            No products yet.{" "}
            <Link href="/products" className="underline">
              Add one
            </Link>
            .
          </p>
        ) : (
          <ShowMoreList
            items={stockRows.map((row) => ({ id: row.id, node: <StockRowItem row={row} /> }))}
            limit={VISIBLE_STOCK}
            moreLabel={`Show all ${stockRows.length} products`}
            className="mt-3 divide-y divide-line"
          />
        )}
      </section>
    </div>
  );
}
