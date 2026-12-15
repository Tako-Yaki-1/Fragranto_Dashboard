import Link from "next/link";
import { ClearSaleHighlight } from "@/components/clear-sale-highlight";
import { SalesTable } from "@/components/sales-table";
import { requireAuth } from "@/lib/auth";
import { listSales, listSellableVariants } from "@/lib/queries";

const STEP = 100;
const MAX = 1000;

export default async function SalesPage({
  searchParams,
}: {
  searchParams: Promise<{ new?: string; limit?: string }>;
}) {
  await requireAuth();
  const params = await searchParams;

  // ?limit= grows by STEP each time "Show more" is pressed, capped at MAX.
  const requested = Number(params.limit);
  const limit = Number.isInteger(requested) && requested > STEP ? Math.min(requested, MAX) : STEP;

  const [sales, variants] = await Promise.all([listSales(limit), listSellableVariants()]);
  const newId = Number(params.new);
  const highlightId = Number.isInteger(newId) && newId > 0 ? newId : null;
  const maybeMore = sales.length === limit && limit < MAX;

  return (
    <div className="space-y-6">
      <header>
        <h1 className="font-display text-3xl font-semibold sm:text-4xl">Sales</h1>
        <p className="mt-1 text-sm text-muted">
          {sales.length === 0
            ? "No sales yet."
            : sales.length === limit
              ? `Newest ${limit} sales · newest first`
              : `${sales.length} recorded sale${sales.length === 1 ? "" : "s"} · newest first`}
        </p>
      </header>

      <ClearSaleHighlight active={highlightId !== null} />

      {sales.length === 0 ? (
        <div className="card text-center">
          <p className="text-sm text-muted">Sell something and it shows up here.</p>
          <Link href="/sold" className="btn btn-primary mt-4">
            Record a sale
          </Link>
        </div>
      ) : (
        <SalesTable sales={sales} variants={variants} highlightId={highlightId} />
      )}

      {maybeMore && (
        <div className="text-center">
          <Link href={`/sales?limit=${limit + STEP}`} scroll={false} className="btn btn-outline">
            Show {STEP} more
          </Link>
        </div>
      )}
    </div>
  );
}
