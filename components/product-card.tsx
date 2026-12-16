import {
  addBottleAction,
  addVariantAction,
  archiveProductAction,
  deleteProductAction,
  updateProductAction,
} from "@/app/actions/products";
import type { ProductWithVariants } from "@/lib/types";
import { splitBatches } from "@/lib/batches";
import { ArchiveProductButton } from "./archive-product-button";
import { BottleForm } from "./bottle-form";
import { DeleteButton } from "./delete-button";
import { ProductForm } from "./product-form";
import { ProductImage } from "./product-image";
import { ProductThumb } from "./product-thumb";
import { VariantForm } from "./variant-form";
import { VariantRow } from "./variant-row";

/** Pieces left in these batches, ignoring archived ones. */
function pieces(rows: ProductWithVariants["variants"]): number {
  return rows.reduce((sum, variant) => (variant.archived ? sum : sum + variant.stock), 0);
}

/** Current batches open as today; sold-out and archived ones hide behind one toggle. */
function BatchRows({
  rows,
  sellBySize,
  productArchived = false,
}: {
  rows: ProductWithVariants["variants"];
  sellBySize?: Record<number, number>;
  productArchived?: boolean;
}) {
  const { current, older } = splitBatches(rows);
  return (
    <>
      {current.length > 0 && (
        <ul className="space-y-2">
          {current.map((variant) => (
            <VariantRow key={variant.id} variant={variant} sellBySize={sellBySize} productArchived={productArchived} />
          ))}
        </ul>
      )}
      {older.length > 0 && (
        <details className="mt-2">
          <summary className="btn btn-outline !min-h-11 w-fit cursor-pointer list-none !px-3 !text-xs [&::-webkit-details-marker]:hidden">
            Show {older.length} older batch{older.length === 1 ? "" : "es"}
          </summary>
          <ul className="mt-2 space-y-2">
            {older.map((variant) => (
              <VariantRow key={variant.id} variant={variant} sellBySize={sellBySize} productArchived={productArchived} />
            ))}
          </ul>
        </details>
      )}
    </>
  );
}

/** "10 ml · 7 in stock"; the count is left off when there are none. */
function heading(label: string, rows: ProductWithVariants["variants"]): string {
  const count = pieces(rows);
  return count === 0 ? label : `${label} · ${count} in stock`;
}

export function ProductCard({ product }: { product: ProductWithVariants }) {
  const bottles = product.variants.filter((variant) => variant.kind === "bottle");
  const decants = product.variants.filter((variant) => variant.kind === "decant");
  const sizes = [...new Set(decants.map((variant) => variant.sizeMl))].sort((a, b) => a - b);
  const inStock = pieces(product.variants);
  // Variants arrive oldest first, so the last active batch per size carries the latest price.
  const sellBySize: Record<number, number> = {};
  for (const decant of decants) {
    if (!decant.archived) sellBySize[decant.sizeMl] = decant.sellCents;
  }

  return (
    <details className={`card group ${product.archived ? "opacity-70" : ""}`}>
      <summary className="group/summary flex cursor-pointer list-none items-center gap-3 [&::-webkit-details-marker]:hidden">
        <ProductThumb
          productId={product.id}
          productName={product.name}
          hasImage={product.hasImage}
          imageVersion={product.imageVersion}
          className="size-12 sm:size-16"
        />
        <div className="min-w-0 flex-1">
          <h2 className="font-display text-lg font-semibold transition-colors group-hover/summary:text-accent sm:text-2xl">
            {product.name}
            {product.archived && <span className="ml-2 text-xs font-medium text-muted">Archived</span>}
          </h2>
          {product.brand && <p className="text-sm text-muted">{product.brand}</p>}
          {product.notes && <p className="mt-1 line-clamp-1 text-sm text-muted">{product.notes}</p>}
          <p className="mt-1 text-xs text-muted sm:hidden">
            {inStock === 0 ? <span className="font-semibold text-accent">Out of stock</span> : `${inStock} in stock`}
          </p>
        </div>
        <div className="flex shrink-0 items-center gap-2 sm:gap-3">
          <span className="hidden text-right sm:block">
            <span
              className={`block font-display text-lg font-semibold tabular-nums ${
                inStock === 0 ? "text-accent" : ""
              }`}
            >
              {inStock === 0 ? "Out of stock" : `${inStock} in stock`}
            </span>
            <span className="block text-xs text-muted">Tap to manage</span>
          </span>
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
        </div>
      </summary>

      <div className="mt-4 border-t border-line pt-4">
        <div className="flex flex-wrap items-start justify-between gap-3">
          <ProductImage
            productId={product.id}
            productName={product.name}
            hasImage={product.hasImage}
            imageVersion={product.imageVersion}
          />
          <div className="flex flex-wrap items-center gap-2">
            <details>
              <summary className="btn btn-outline !min-h-11 !px-3 !text-xs">Edit details</summary>
              <div className="mt-2 w-full max-w-xl rounded-xl border border-line bg-bg p-3">
                <ProductForm
                  action={updateProductAction}
                  initial={{ id: product.id, name: product.name, brand: product.brand, notes: product.notes }}
                  submitLabel="Save details"
                />
              </div>
            </details>
            <ArchiveProductButton
              id={product.id}
              name={product.name}
              archived={product.archived}
              action={archiveProductAction}
            />
            <DeleteButton
              id={product.id}
              name={product.name}
              description="This removes the perfume, its sizes and its photo. It cannot be undone."
              forceLabel="Also delete all sales of this perfume. This changes my revenue and profit history."
              action={deleteProductAction}
            />
          </div>
        </div>

        <section className="mt-4">
          <h3 className="label">{heading("Full bottles", bottles)}</h3>
          {bottles.length > 0 && (
            <BatchRows rows={bottles} sellBySize={sellBySize} productArchived={product.archived} />
          )}
          <BottleForm productId={product.id} action={addBottleAction} />
        </section>

        {sizes.length === 0 ? (
          <p className="mt-4 text-sm text-muted">No decants yet.</p>
        ) : (
          sizes.map((size) => {
            const batches = decants.filter((variant) => variant.sizeMl === size);
            return (
              <section key={size} className="mt-4">
                <h3 className="label">{heading(`${size} ml`, batches)}</h3>
                {batches.length > 0 && <BatchRows rows={batches} />}
                <VariantForm productId={product.id} action={addVariantAction} sizeMl={size} />
              </section>
            );
          })
        )}

        <VariantForm productId={product.id} action={addVariantAction} />
      </div>
    </details>
  );
}
