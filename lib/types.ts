export type FormState = { error?: string; ok?: boolean };

export type Product = {
  id: number;
  name: string;
  brand: string | null;
  notes: string | null;
  archived: boolean;
  hasImage: boolean;
  imageVersion: string | null;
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
  hasImage: boolean;
  imageVersion: string | null;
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

export type Range = "day" | "week" | "month" | "year";

export type Bucket = {
  label: string;
  revenueCents: number;
  profitCents: number;
  units: number;
};

export type LowStock = {
  variantId: number;
  productName: string;
  sizeMl: number;
  stock: number;
};

export type Dashboard = {
  buckets: Bucket[];
  revenueCents: number;
  profitCents: number;
  units: number;
  margin: number;
  lowStock: LowStock[];
};
