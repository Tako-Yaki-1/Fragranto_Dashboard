import Link from "next/link";
import { ClearSaleHighlight } from "@/components/clear-sale-highlight";
import { SalesTable } from "@/components/sales-table";
import { listSales } from "@/lib/queries";

const LIMIT = 100;

export default async function SalesPage({
  searchParams,
}: {
  searchParams: Promise<{ new?: string }>;
}) {
  const sales = await listSales(LIMIT);
  const newId = Number((await searchParams).new);
  const highlightId = Number.isInteger(newId) && newId > 0 ? newId : null;

  return (
    <div className="space-y-6">
      <header>
        <h1 className="font-display text-3xl font-semibold sm:text-4xl">Sales</h1>
        <p className="mt-1 text-sm text-muted">
          {sales.length === 0
            ? "No sales yet."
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
        <>
          <SalesTable sales={sales} highlightId={highlightId} />
          {sales.length === LIMIT && (
            <p className="text-xs text-muted">Showing the newest {LIMIT} sales.</p>
          )}
        </>
      )}
    </div>
  );
}
