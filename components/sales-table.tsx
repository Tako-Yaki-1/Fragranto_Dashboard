import type { SaleRow } from "@/lib/types";
import { ROW, SaleRowItem } from "./sale-row";

export function SalesTable({ sales, highlightId }: { sales: SaleRow[]; highlightId?: number | null }) {
  return (
    <div className="card !p-0 overflow-hidden">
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
          <SaleRowItem key={sale.id} sale={sale} highlight={sale.id === highlightId} />
        ))}
      </ul>
    </div>
  );
}
