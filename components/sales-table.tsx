"use client";

import { formatPeso } from "@/lib/calc";
import { matches } from "@/lib/search";
import { FilteredItems, NoMatches, useSearch } from "./list-search";
import type { SaleRow, SellableVariant } from "@/lib/types";
import { ROW, SaleRowItem } from "./sale-row";

// Same format the rows show, so "dec 14" finds what you can see.
const dateFormat = new Intl.DateTimeFormat("en-PH", { timeZone: "Asia/Manila", dateStyle: "medium" });

export function SalesTable({
  sales,
  variants,
  highlightId,
}: {
  sales: SaleRow[];
  variants: SellableVariant[];
  highlightId?: number | null;
}) {
  const { query } = useSearch();
  const entries = sales.map((sale) => ({
    sale,
    text: [sale.productName, sale.buyerName, dateFormat.format(new Date(sale.soldAt))]
      .filter(Boolean)
      .join(" "),
  }));
  const shown = entries.filter((entry) => matches(entry.text, query));
  const revenueCents = shown.reduce((sum, entry) => sum + entry.sale.revenueCents, 0);
  const profitCents = shown.reduce((sum, entry) => sum + entry.sale.profitCents, 0);

  const items = entries.map(({ sale, text }) => ({
    id: sale.id,
    text,
    node: (
      <SaleRowItem
        key={sale.id}
        sale={sale}
        variants={variants.filter((v) => v.productId === sale.productId)}
        highlight={sale.id === highlightId}
      />
    ),
  }));

  return (
    <div className="space-y-2">
      <p className="flex flex-wrap items-center justify-between gap-x-3 gap-y-1 text-xs text-muted tabular-nums">
        <span>
          {query.trim() === ""
            ? `${sales.length} sale${sales.length === 1 ? "" : "s"}`
            : `${shown.length} of ${sales.length} sale${sales.length === 1 ? "" : "s"}`}
        </span>
        <span>
          Revenue{" "}
          <span className="font-semibold text-ink">{formatPeso(revenueCents)}</span>
          {" · "}Profit after sale costs{" "}
          <span className={profitCents < 0 ? "font-semibold text-accent" : "font-semibold text-ink"}>
            {formatPeso(profitCents)}
          </span>
        </span>
      </p>

      <div className="card overflow-x-auto !p-0">
        {/* Below lg the rows stack into cards, so the table only needs this width on desktop. */}
        <div className="lg:min-w-[46rem]">
          <div
            className={`hidden border-b border-line px-4 py-2 text-[11px] font-semibold uppercase tracking-wider text-muted ${ROW}`}
          >
            <span>Date</span>
            <span>Perfume</span>
            <span className="text-right">Qty</span>
            <span className="text-right">Revenue</span>
            <span className="text-right">Profit after sale costs</span>
            <span>Buyer</span>
            <span />
          </div>

          <ul>
            <FilteredItems
              items={items}
              empty={
                <li className="px-4 py-8 text-center text-sm text-muted">
                  <NoMatches />
                </li>
              }
            />
          </ul>
        </div>
      </div>
    </div>
  );
}
