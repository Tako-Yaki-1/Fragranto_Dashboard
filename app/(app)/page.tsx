import Link from "next/link";
import { RangeToggle } from "@/components/range-toggle";
import { SalesChart } from "@/components/sales-chart";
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

  return (
    <div className="space-y-6">
      <header>
        <h1 className="font-display text-3xl font-semibold sm:text-4xl">Dashboard</h1>
      </header>

      <section aria-label="Summary" className="grid grid-cols-2 gap-3 sm:gap-4 lg:grid-cols-4 xl:grid-cols-5">
        <StatCard label="Total products" value={String(counts.perfumes)} hint="Current stock" />
        <StatCard label="Total units sold" value={String(dash.units)} hint={hint} />
        <StatCard label="Available stock" value={String(counts.units)} hint="Current stock" />
        <StatCard label="Out of stock" value={String(counts.outOfStock)} hint="Current stock" />
        <StatCard
          label="Total sales revenue"
          value={formatPeso(dash.revenueCents)}
          hint={hint}
        />
        <StatCard
          label="Gross profit"
          value={formatPeso(dash.grossProfitCents)}
          hint={`${hint} · before expenses`}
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
          value={formatPeso(dash.profitCents)}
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
      <div className="grid gap-6 xl:grid-cols-3 xl:items-start">
        <section aria-labelledby="chart" className="card xl:col-span-2">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <h2 id="chart" className="font-display text-xl font-semibold">
              Revenue &amp; profit
            </h2>
            <RangeToggle current={range} />
          </div>
          <div className="mt-4">
            {dash.units === 0 && dash.expensesCents === 0 ? (
              <p className="rounded-xl border border-dashed border-line p-8 text-center text-sm text-muted">
                No sales in this range yet.
              </p>
            ) : (
              <SalesChart data={dash.buckets} range={range} />
            )}
          </div>
        </section>

        <div className="grid gap-6 lg:grid-cols-2 xl:grid-cols-1">
          <section aria-labelledby="inventory" className="card">
            <h2 id="inventory" className="font-display text-xl font-semibold">
              Inventory
            </h2>
            <dl className="mt-3 flex flex-wrap gap-x-10 gap-y-3">
              <div>
                <dt className="label">Products</dt>
                <dd className="font-display text-2xl font-semibold tabular-nums">{counts.perfumes}</dd>
              </div>
              <div>
                <dt className="label">In stock (products)</dt>
                <dd className="font-display text-2xl font-semibold tabular-nums">{counts.available}</dd>
              </div>
              <div>
                <dt className="label">Pieces</dt>
                <dd className="font-display text-2xl font-semibold tabular-nums">{counts.units}</dd>
              </div>
            </dl>
          </section>

          <section aria-labelledby="low-stock" className="card">
            <div className="flex items-baseline justify-between gap-3">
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
              <ul className="mt-3 divide-y divide-line">
                {dash.lowStock.map((item) => (
                  <li key={`${item.productId}-${item.kind}-${item.sizeMl}`} className="flex items-center justify-between gap-3 py-2">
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
                ))}
              </ul>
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
          <ul className="mt-3 divide-y divide-line">
            {stockRows.map((row) => (
              <li key={row.id} className="py-2">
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
            ))}
          </ul>
        )}
      </section>
    </div>
  );
}
