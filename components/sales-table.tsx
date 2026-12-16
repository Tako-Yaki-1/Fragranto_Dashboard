import type { SaleRow, SellableVariant } from "@/lib/types";
import { ROW, SaleRowItem } from "./sale-row";

export function SalesTable({
  sales,
  variants,
  highlightId,
}: {
  sales: SaleRow[];
  variants: SellableVariant[];
  highlightId?: number | null;
}) {
  return (
    <div className="card !p-0 overflow-x-auto">
      {/* Below ~46rem the row columns need more width than the card: scroll, don't clip. */}
      <div className="sm:min-w-[46rem]">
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
          {sales.map((sale) => (
            <SaleRowItem
              key={sale.id}
              sale={sale}
              variants={variants.filter((v) => v.productId === sale.productId)}
              highlight={sale.id === highlightId}
            />
          ))}
        </ul>
      </div>
    </div>
  );
}
