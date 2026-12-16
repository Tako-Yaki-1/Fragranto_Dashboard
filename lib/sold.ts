import type { SellableVariant } from "./types";

export type SalePrefill = {
  productId: number;
  variantId: number;
  price: string;
};

/**
 * Which batch a "Sell this" tap preselects: the requested batch when it has stock,
 * else the first active batch with stock of that same size, else nothing.
 */
export function pickPrefill(
  variants: SellableVariant[],
  initialVariantId: number | null,
): SalePrefill | null {
  const sellable = variants.filter((variant) => variant.stock > 0);
  const prefill = (variant: SellableVariant): SalePrefill => ({
    productId: variant.productId,
    variantId: variant.variantId,
    price: (variant.sellCents / 100).toFixed(2),
  });

  if (initialVariantId !== null) {
    const requested = variants.find((variant) => variant.variantId === initialVariantId);
    if (requested) {
      const sameSize = sellable.find(
        (variant) =>
          variant.productId === requested.productId &&
          variant.kind === requested.kind &&
          variant.sizeMl === requested.sizeMl,
      );
      return sameSize ? prefill(sameSize) : null;
    }
  }
  return sellable.length > 0 ? prefill(sellable[0]) : null;
}
