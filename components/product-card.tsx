import { addVariantAction, archiveProductAction, updateProductAction } from "@/app/actions/products";
import type { ProductWithVariants } from "@/lib/types";
import { ProductForm } from "./product-form";
import { ProductImage } from "./product-image";
import { VariantForm } from "./variant-form";
import { VariantRow } from "./variant-row";

export function ProductCard({ product }: { product: ProductWithVariants }) {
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
            <button type="submit" className="btn btn-danger !min-h-9 !px-3 !text-xs">
              {product.archived ? "Restore" : "Archive"}
            </button>
          </form>
        </div>
      </div>

      {product.variants.length > 0 ? (
        <ul className="mt-4 space-y-2">
          {product.variants.map((variant) => (
            <VariantRow key={variant.id} variant={variant} />
          ))}
        </ul>
      ) : (
        <p className="mt-4 text-sm text-muted">No sizes yet — add a bottle or decant below.</p>
      )}

      <VariantForm productId={product.id} action={addVariantAction} />
    </article>
  );
}
