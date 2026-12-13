export type FormState = { error?: string; ok?: boolean };

export type Product = {
  id: number;
  name: string;
  brand: string | null;
  notes: string | null;
  archived: boolean;
};

export type Variant = {
  id: number;
  sizeMl: number;
  sellCents: number;
  costCents: number;
  stock: number;
  archived: boolean;
};

export type ProductWithVariants = Product & { variants: Variant[] };

export type SellableVariant = {
  variantId: number;
  productId: number;
  productName: string;
  brand: string | null;
  sizeMl: number;
  sellCents: number;
  costCents: number;
  stock: number;
};

export type SaleRow = {
  id: number;
  soldAt: string;
  productName: string;
  sizeMl: number;
  qty: number;
  unitSellCents: number;
  extraCostCents: number;
  buyerName: string | null;
  revenueCents: number;
  profitCents: number;
};
