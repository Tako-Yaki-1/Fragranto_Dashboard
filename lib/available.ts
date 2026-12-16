import type { ProductWithVariants, VariantKind } from "./types";

export type AvailableSize = {
  kind: VariantKind;
  sizeMl: number;
  /** Pieces on hand across every active batch of this size. */
  stock: number;
  /** Cheapest and dearest batch price; equal when every batch shares one price. */
  minSellCents: number;
  maxSellCents: number;
  /** First active batch with stock — the one a "Sell this" tap preselects. */
  sellBatchId: number | null;
  sellBatchSellCents: number | null;
};

export type AvailableProduct = {
  id: number;
  name: string;
  brand: string | null;
  notes: string | null;
  hasImage: boolean;
  imageVersion: string | null;
  sizes: AvailableSize[];
  pieces: number;
  soldOut: boolean;
};

/**
 * What the Available page shows: every active perfume that has a batch, one line per size
 * with its total stock, sold-out perfumes last. Batches keep their own price, so a size
 * bought at two prices carries the range.
 */
export function availableRows(products: ProductWithVariants[]): AvailableProduct[] {
  return products
    .filter((product) => !product.archived)
    .map((product) => {
      const bySize = new Map<string, AvailableSize>();
      for (const variant of product.variants) {
        if (variant.archived) continue;
        const key = `${variant.kind}:${variant.sizeMl}`;
        let entry = bySize.get(key);
        if (!entry) {
          entry = {
            kind: variant.kind,
            sizeMl: variant.sizeMl,
            stock: 0,
            minSellCents: variant.sellCents,
            maxSellCents: variant.sellCents,
            sellBatchId: null,
            sellBatchSellCents: null,
          };
          bySize.set(key, entry);
        }
        entry.stock += variant.stock;
        entry.minSellCents = Math.min(entry.minSellCents, variant.sellCents);
        entry.maxSellCents = Math.max(entry.maxSellCents, variant.sellCents);
        // Variants arrive oldest first, so the first one with stock wins the prefill.
        if (entry.sellBatchId === null && variant.stock > 0) {
          entry.sellBatchId = variant.id;
          entry.sellBatchSellCents = variant.sellCents;
        }
      }
      const sizes = [...bySize.values()].sort((a, b) => a.sizeMl - b.sizeMl);
      const pieces = sizes.reduce((sum, size) => sum + size.stock, 0);
      return {
        id: product.id,
        name: product.name,
        brand: product.brand,
        notes: product.notes,
        hasImage: product.hasImage,
        imageVersion: product.imageVersion,
        sizes,
        pieces,
        soldOut: pieces === 0,
      };
    })
    .filter((row) => row.sizes.length > 0)
    .sort((a, b) => Number(a.soldOut) - Number(b.soldOut) || a.name.localeCompare(b.name));
}
