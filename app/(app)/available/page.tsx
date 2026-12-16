import Link from "next/link";
import { BestSellers } from "@/components/best-sellers";
import { FilteredItems, NoMatches, SearchBox, SearchScope } from "@/components/list-search";
import { availableRows, type AvailableProduct, type AvailableSize } from "@/lib/available";
import { requireAuth } from "@/lib/auth";
import { formatPeso, sizeText } from "@/lib/calc";
import { getBestSellers, listProducts } from "@/lib/queries";

/** "₱950.00", or "₱950.00–₱1,000.00" when batches of the size were bought at different prices. */
function priceText(size: AvailableSize): string {
  return size.minSellCents === size.maxSellCents
    ? formatPeso(size.minSellCents)
    : `${formatPeso(size.minSellCents)}–${formatPeso(size.maxSellCents)}`;
}

/** Everything the search box looks at: the perfume's details plus each size it comes in. */
function searchText(row: AvailableProduct): string {
  return [row.name, row.brand, row.notes, ...row.sizes.map((size) => sizeText(size.kind, size.sizeMl))]
    .filter(Boolean)
    .join(" ");
}

export default async function AvailablePage() {
  await requireAuth();
  const [products, bestSellers] = await Promise.all([listProducts(), getBestSellers()]);
  const rows = availableRows(products);
  const pieces = rows.reduce((sum, row) => sum + row.pieces, 0);
  const soldOut = rows.filter((row) => row.soldOut).length;
  const stockBySize = new Map<string, number>();
  const sellBatchBySize = new Map<string, number>();
  for (const row of rows) {
    for (const size of row.sizes) {
      stockBySize.set(`${row.id}:${size.kind}:${size.sizeMl}`, size.stock);
      if (size.sellBatchId) {
        sellBatchBySize.set(`${row.id}:${size.kind}:${size.sizeMl}`, size.sellBatchId);
      }
    }
  }
  const sellerItems = bestSellers.map((seller) => ({
    ...seller,
    soldOut: (stockBySize.get(`${seller.productId}:${seller.kind}:${seller.sizeMl}`) ?? 0) === 0,
    sellBatchId: sellBatchBySize.get(`${seller.productId}:${seller.kind}:${seller.sizeMl}`) ?? null,
  }));

  const items = rows.map((row) => ({
    id: row.id,
    text: searchText(row),
    node: (
      <li>
        <details className="card group !p-0">
          <summary className="group/summary flex cursor-pointer list-none items-start gap-3 p-5 [&::-webkit-details-marker]:hidden">
            {row.hasImage ? (
              <img
                src={`/products/${row.id}/image?v=${encodeURIComponent(row.imageVersion ?? "")}`}
                width={96}
                height={96}
                alt={row.name}
                className={`h-24 w-24 shrink-0 rounded-xl border border-line object-cover ${row.soldOut ? "opacity-50 grayscale" : ""}`}
              />
            ) : (
              <div
                aria-hidden
                className={`flex h-24 w-24 shrink-0 items-center justify-center rounded-xl border border-dashed border-line text-muted ${row.soldOut ? "opacity-50" : ""}`}
              >
                <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={1.5} className="size-7">
                  <path d="M4 8h3l1.5-2h7L17 8h3v11H4Z" strokeLinejoin="round" />
                  <circle cx="12" cy="13" r="3" />
                </svg>
              </div>
            )}
            <div className="min-w-0 flex-1">
              <div className="flex flex-wrap items-start justify-between gap-x-3 gap-y-1">
                <h2 className="font-display text-lg font-semibold transition-colors group-hover/summary:text-accent">{row.name}</h2>
                <span className="flex shrink-0 items-center gap-2">
                  {row.soldOut ? (
                    <span className="whitespace-nowrap rounded-full bg-accent-soft px-2 py-0.5 text-xs font-semibold text-accent">
                      Sold out
                    </span>
                  ) : (
                    <span className="whitespace-nowrap text-xs tabular-nums text-muted">
                      {row.pieces} piece{row.pieces === 1 ? "" : "s"}
                    </span>
                  )}
                  <svg
                    aria-hidden
                    viewBox="0 0 24 24"
                    fill="none"
                    stroke="currentColor"
                    strokeWidth={2}
                    className="size-5 shrink-0 text-muted transition-[transform,color] duration-200 ease-[var(--ease-out)] group-hover/summary:text-accent group-open:rotate-180 group-open:text-accent motion-reduce:transition-none"
                  >
                    <path d="m6 9 6 6 6-6" strokeLinecap="round" strokeLinejoin="round" />
                  </svg>
                </span>
              </div>
              {row.brand && <p className="text-sm text-muted">{row.brand}</p>}
              {row.notes && <p className="mt-1 text-xs text-muted">{row.notes}</p>}
            </div>
          </summary>

          <div className="px-5 pb-5">
            <ul className="divide-y divide-line border-t border-line">
              {row.sizes.map((size) => (
                <li key={`${size.kind}:${size.sizeMl}`} className="flex flex-wrap items-center justify-between gap-x-3 gap-y-1 py-2">
                  <span className="text-sm">{sizeText(size.kind, size.sizeMl)}</span>
                  <span className="flex flex-wrap items-center justify-end gap-x-2 gap-y-1">
                    <span className="text-sm tabular-nums text-muted">{priceText(size)}</span>
                    <span
                      className={`whitespace-nowrap rounded-full px-2 py-0.5 text-xs font-semibold ${
                        size.stock === 0 ? "bg-accent-soft text-accent" : "bg-bg text-muted"
                      }`}
                    >
                      {size.stock === 0 ? "Out of stock" : `${size.stock} in stock`}
                    </span>
                    {size.sellBatchId && (
                      <Link
                        href={`/sold?variant=${size.sellBatchId}`}
                        className="btn btn-outline !min-h-9 !px-2.5 !text-xs"
                      >
                        Sell
                      </Link>
                    )}
                  </span>
                </li>
              ))}
            </ul>
          </div>
        </details>
      </li>
    ),
  }));

  return (
    <div className="space-y-6">
      <header>
        <h1 className="font-display text-3xl font-semibold sm:text-4xl">Available</h1>
        <p className="mt-1 text-sm text-muted">
          {rows.length} perfume{rows.length === 1 ? "" : "s"} · {pieces} piece
          {pieces === 1 ? "" : "s"} on hand
          {soldOut > 0 && ` · ${soldOut} sold out`}
        </p>
      </header>

      <BestSellers items={sellerItems} />

      {rows.length === 0 ? (
        <p className="rounded-2xl border border-dashed border-line p-8 text-center text-sm text-muted">
          Nothing in stock yet.{" "}
          <Link href="/products" className="underline">
            Add a perfume
          </Link>
          .
        </p>
      ) : (
        <SearchScope>
          <SearchBox label="Search available perfumes" placeholder="Search name, brand, notes or size" />
          <ul className="grid items-start gap-4 sm:grid-cols-2 xl:grid-cols-3">
            <FilteredItems
              items={items}
              empty={
                <li className="rounded-2xl border border-dashed border-line p-8 text-center text-sm text-muted sm:col-span-2">
                  <NoMatches />
                </li>
              }
            />
          </ul>
        </SearchScope>
      )}
    </div>
  );
}
