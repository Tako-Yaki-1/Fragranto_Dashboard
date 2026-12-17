import Link from "next/link";
import { formatPeso, sizeText } from "@/lib/calc";
import type { BestSeller } from "@/lib/types";

type Item = BestSeller & { soldOut: boolean; sellBatchId?: number | null };

/** Compact top-five sellers for the Available page; tap a line for profit and margin. */
export function BestSellers({ items }: { items: Item[] }) {
  return (
    <section aria-labelledby="best-sellers" className="card">
      <div className="flex flex-wrap items-baseline justify-between gap-2">
        <h2 id="best-sellers" className="font-display text-xl font-semibold">
          Best sellers
        </h2>
        <p className="text-xs text-muted">Last 30 days · top 5</p>
      </div>

      {items.length === 0 ? (
        <p className="mt-3 text-sm text-muted">No sales in the last 30 days.</p>
      ) : (
        <ol className="mt-1 divide-y divide-line">
          {items.map((item, index) => {
            const margin =
              item.revenueCents === 0
                ? null
                : Math.round((item.grossProfitCents / item.revenueCents) * 100);
            return (
              <li key={`${item.productId}:${item.kind}:${item.sizeMl}`}>
                <details className="group/bs">
                  <summary className="flex cursor-pointer list-none items-center gap-3 rounded-xl py-3 pl-3 pr-1 transition-colors duration-150 hover:bg-bg [&::-webkit-details-marker]:hidden">
                    <span
                      className={`grid size-7 shrink-0 place-items-center rounded-full text-xs font-semibold ${
                        index === 0 ? "bg-accent-soft text-accent" : "bg-bg text-muted"
                      }`}
                    >
                      {index + 1}
                    </span>
                    <span className="min-w-0 flex-1 text-sm transition-colors duration-150 group-hover/bs:text-accent">
                      {item.productName}
                      <span className="text-muted"> · {sizeText(item.kind, item.sizeMl)}</span>
                      {item.soldOut && (
                        <span className="ml-2 inline-block whitespace-nowrap rounded-full bg-accent-soft px-2 py-0.5 text-xs font-semibold text-accent">
                          Out of stock
                        </span>
                      )}
                    </span>
                    <span className="shrink-0 text-right text-sm">
                      <span className="block font-semibold tabular-nums">{item.units} sold</span>
                      <span className="block text-xs tabular-nums text-muted">
                        {formatPeso(item.revenueCents)}
                      </span>
                    </span>
                    <svg
                      aria-hidden
                      viewBox="0 0 24 24"
                      fill="none"
                      stroke="currentColor"
                      strokeWidth={2}
                      className="size-5 shrink-0 text-muted transition-[transform,color] duration-200 ease-[var(--ease-out)] group-open/bs:rotate-180 group-open/bs:text-accent motion-reduce:transition-none"
                    >
                      <path d="m6 9 6 6 6-6" strokeLinecap="round" strokeLinejoin="round" />
                    </svg>
                  </summary>
                  <dl className="grid grid-cols-2 gap-2 pb-3 pl-10 text-sm">
                    <div>
                      <dt className="text-[11px] font-medium tracking-[0.12em] text-muted uppercase">
                        Gross profit
                      </dt>
                      <dd
                        className={`mt-0.5 font-display text-lg font-semibold tabular-nums ${
                          item.grossProfitCents < 0 ? "text-accent" : ""
                        }`}
                      >
                        {formatPeso(item.grossProfitCents)}
                      </dd>
                    </div>
                    <div>
                      <dt className="text-[11px] font-medium tracking-[0.12em] text-muted uppercase">
                        Gross margin
                      </dt>
                      <dd
                        className={`mt-0.5 font-display text-lg font-semibold tabular-nums ${
                          margin !== null && margin < 0 ? "text-accent" : ""
                        }`}
                      >
                        {margin === null ? "—" : `${margin}%`}
                      </dd>
                    </div>
                    {item.sellBatchId ? (
                      <div className="col-span-2">
                        <Link
                          href={`/sold?variant=${item.sellBatchId}`}
                          className="btn btn-outline !min-h-9 !px-3 !text-xs"
                        >
                          Sell
                        </Link>
                      </div>
                    ) : null}
                  </dl>
                </details>
              </li>
            );
          })}
        </ol>
      )}
    </section>
  );
}
