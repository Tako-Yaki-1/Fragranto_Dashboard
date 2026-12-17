import Link from "next/link";
import { SoldForm } from "@/components/sold-form";
import { manilaToday } from "@/lib/calc";
import { requireAuth } from "@/lib/auth";
import { listSellableVariants, listUnsizedProductNames } from "@/lib/queries";

export default async function SoldPage({
  searchParams,
}: {
  searchParams: Promise<{ variant?: string }>;
}) {
  await requireAuth();
  const params = await searchParams;
  const requested = Number(params.variant);
  const initialVariantId = Number.isInteger(requested) && requested > 0 ? requested : null;
  const [variants, unsized] = await Promise.all([listSellableVariants(), listUnsizedProductNames()]);
  const today = manilaToday();

  return (
    <div className="mx-auto max-w-2xl space-y-6">
      <header>
        <h1 className="font-display text-3xl font-semibold sm:text-4xl">Record a sale</h1>
        <p className="mt-1 text-sm text-muted">
          Records the sale and removes the quantity from stock.
        </p>
      </header>

      {variants.length === 0 ? (
        <div className="card text-center">
          <p className="text-sm text-muted">No sellable sizes yet.</p>
          <Link href="/products" className="btn btn-primary mt-4">
            Add perfumes and stock
          </Link>
        </div>
      ) : (
        <SoldForm variants={variants} today={today} initialVariantId={initialVariantId} />
      )}

      {unsized.length > 0 && (
        <p className="text-sm text-muted">
          Not listed because they have no size yet: {unsized.join(", ")}.{" "}
          <Link href="/products" className="underline">
            Add a size
          </Link>
        </p>
      )}
    </div>
  );
}
