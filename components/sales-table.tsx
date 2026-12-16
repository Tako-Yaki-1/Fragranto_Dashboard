import { FilteredItems, NoMatches } from "./list-search";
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
  const items = sales.map((sale) => ({
    id: sale.id,
    text: [sale.productName, sale.buyerName, dateFormat.format(new Date(sale.soldAt))]
      .filter(Boolean)
      .join(" "),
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
    <div className="card !p-0 overflow-x-auto">
      {/* Below lg the rows stack into cards, so the table only needs this width on desktop. */}
      <div className="lg:min-w-[46rem]">
        <div
          className={`hidden border-b border-line px-4 py-2 text-[11px] font-semibold uppercase tracking-wider text-muted ${ROW}`}
        >
          <span>Date</span>
          <span>Perfume</span>
          <span className="text-right">Qty</span>
          <span className="text-right">Revenue</span>
          <span className="text-right">Profit</span>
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
  );
}
