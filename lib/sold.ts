import type { SellableVariant } from "./types";

export type SalePrefill = {
  productId: number;
  variantId: number;
  price: string;
};

/**
 * Which batch a "Sell this" tap preselects: the requested batch when it has stock,
 * else the first active batch with stock of that same size. Without a variant param —
 * or with a stale one — the form stays blank, so a sale is never one accidental Enter away.
 */
export function pickPrefill(
  variants: SellableVariant[],
  initialVariantId: number | null,
): SalePrefill | null {
  if (initialVariantId === null) return null;
  const requested = variants.find((variant) => variant.variantId === initialVariantId);
  if (!requested) return null;
  const sameSize = variants.find(
    (variant) =>
      variant.stock > 0 &&
      variant.productId === requested.productId &&
      variant.kind === requested.kind &&
      variant.sizeMl === requested.sizeMl,
  );
  if (!sameSize) return null;
  return {
    productId: sameSize.productId,
    variantId: sameSize.variantId,
    price: (sameSize.sellCents / 100).toFixed(2),
  };
}
