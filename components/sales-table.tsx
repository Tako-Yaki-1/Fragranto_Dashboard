import { deleteSaleAction } from "@/app/actions/sales";
import { DeleteSaleButton } from "@/components/delete-sale-button";
import { formatPeso, kindLabel } from "@/lib/calc";
import type { SaleRow } from "@/lib/types";

const dateFormat = new Intl.DateTimeFormat("en-PH", {
  timeZone: "Asia/Manila",
  dateStyle: "medium",
});

const ROW = "sm:grid sm:grid-cols-[7rem_1fr_3rem_7rem_7rem_7rem_5.5rem] sm:items-center sm:gap-3";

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
          <li
            key={sale.id}
            className={`sale-row flex flex-wrap items-baseline gap-x-3 gap-y-1 border-b border-line px-4 py-3 transition-opacity duration-200 last:border-0 ${ROW} ${
              sale.id === highlightId ? "sale-new" : ""
            }`}
          >
            <span className="text-sm font-medium">{dateFormat.format(new Date(sale.soldAt))}</span>

            <span className="text-sm">
              {sale.productName}
              <span className="text-muted"> · {sale.sizeMl} ml {kindLabel(sale.kind)}</span>
            </span>

            <span className="text-sm text-muted sm:text-right sm:text-ink">×{sale.qty}</span>

            <span className="text-sm font-semibold sm:text-right">{formatPeso(sale.revenueCents)}</span>

            <span
              className={`text-sm sm:text-right ${sale.profitCents < 0 ? "font-semibold text-accent" : "text-muted sm:text-ink"}`}
            >
              <span className="text-muted sm:hidden">profit </span>
              {formatPeso(sale.profitCents)}
            </span>

            <span className="truncate text-sm text-muted">{sale.buyerName ?? "—"}</span>

            <form action={deleteSaleAction} className="ml-auto sm:ml-0 sm:justify-self-end">
              <input type="hidden" name="id" value={sale.id} />
              <DeleteSaleButton />
            </form>
          </li>
        ))}
      </ul>
    </div>
  );
}
