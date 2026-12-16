import {
  addBottleAction,
  addVariantAction,
  archiveProductAction,
  deleteProductAction,
  updateProductAction,
} from "@/app/actions/products";
import type { ProductWithVariants } from "@/lib/types";
import { ArchiveProductButton } from "./archive-product-button";
import { BottleForm } from "./bottle-form";
import { DeleteButton } from "./delete-button";
import { ProductForm } from "./product-form";
import { ProductImage } from "./product-image";
import { VariantForm } from "./variant-form";
import { VariantRow } from "./variant-row";

export function ProductCard({ product }: { product: ProductWithVariants }) {
  const bottle = product.variants.find((variant) => variant.kind === "bottle");
  const decants = product.variants.filter((variant) => variant.kind === "decant");

  return (
    <article className={`card ${product.archived ? "opacity-70" : ""}`}>
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div className="flex items-start gap-3">
          <ProductImage
            productId={product.id}
            productName={product.name}
            hasImage={product.hasImage}
            imageVersion={product.imageVersion}
          />
          <div>
            <h2 className="font-display text-2xl font-semibold">
              {product.name}
              {product.archived && <span className="ml-2 text-xs font-medium text-muted">Archived</span>}
            </h2>
            {product.brand && <p className="text-sm text-muted">{product.brand}</p>}
            {product.notes && <p className="mt-1 text-sm text-muted">{product.notes}</p>}
          </div>
        </div>
        <div className="flex items-center gap-2">
          <details>
            <summary className="btn btn-outline !min-h-9 !px-3 !text-xs">Edit details</summary>
            <div className="mt-2 w-full max-w-xl rounded-xl border border-line bg-bg p-3">
              <ProductForm
                action={updateProductAction}
                initial={{ id: product.id, name: product.name, brand: product.brand, notes: product.notes }}
                submitLabel="Save details"
              />
            </div>
          </details>
          <form action={archiveProductAction}>
            <input type="hidden" name="id" value={product.id} />
            <input type="hidden" name="archived" value={product.archived ? "false" : "true"} />
            <ArchiveProductButton archived={product.archived} />
          </form>
          <DeleteButton
            id={product.id}
            name={product.name}
            description="This removes the perfume, its sizes and its photo. It cannot be undone."
            forceLabel="Also delete all sales of this perfume. This changes my revenue and profit history."
            action={deleteProductAction}
          />
        </div>
      </div>

      {bottle ? (
        <ul className="mt-4">
          <VariantRow variant={bottle} />
        </ul>
      ) : (
        <BottleForm productId={product.id} action={addBottleAction} />
      )}

      {decants.length > 0 ? (
        <ul className="mt-2 space-y-2">
          {decants.map((variant) => (
            <VariantRow key={variant.id} variant={variant} />
          ))}
        </ul>
      ) : (
        <p className="mt-4 text-sm text-muted">No decants yet.</p>
      )}

      <VariantForm productId={product.id} action={addVariantAction} />
    </article>
  );
}
