export type FormState = { error?: string; ok?: boolean; saleId?: number };

export type VariantKind = "decant" | "bottle";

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
  kind: VariantKind;
  sellCents: number;
  costCents: number;
  stock: number;
  /** Millilitres in one full bottle; 0 for decants. */
  volumeMl: number;
  /** The bottle batch this decant was poured from, for conversion history. */
  convertedFrom: number | null;
  /** Empty decant bottle cost included in this batch's allocated unit cost. */
  containerCostCents: number;
  archived: boolean;
  createdAt: string;
};

export type ProductWithVariants = Product & { variants: Variant[] };

export type SellableVariant = {
  variantId: number;
  productId: number;
  productName: string;
  brand: string | null;
  sizeMl: number;
  kind: VariantKind;
  sellCents: number;
  costCents: number;
  stock: number;
  createdAt: string;
  hasImage: boolean;
  imageVersion: string | null;
};

export type SaleRow = {
  id: number;
  variantId: number;
  productId: number;
  soldAt: string;
  productName: string;
  sizeMl: number;
  kind: VariantKind;
  qty: number;
  unitSellCents: number;
  unitCostCents: number;
  extraCostCents: number;
  buyerName: string | null;
  revenueCents: number;
  profitCents: number;
};

export type Range = "day" | "week" | "month" | "year";

export type ExpenseRow = {
  id: number;
  amountCents: number;
  note: string | null;
  spentAt: string;
};

export type Bucket = {
  label: string;
  revenueCents: number;
  cogsCents: number;
  grossProfitCents: number;
  saleCostsCents: number;
  expensesCents: number;
  netProfitCents: number;
  units: number;
};

export type LowStock = {
  productId: number;
  productName: string;
  sizeMl: number;
  kind: VariantKind;
  stock: number;
  /** First active batch of this size — the one a quick +1 restock adjusts. */
  batchId: number;
};

export type BestSeller = {
  productId: number;
  productName: string;
  kind: VariantKind;
  sizeMl: number;
  units: number;
  revenueCents: number;
  grossProfitCents: number;
};

export type DashboardTotals = {
  revenueCents: number;
  cogsCents: number;
  grossProfitCents: number;
  saleCostsCents: number;
  expensesCents: number;
  netProfitCents: number;
  units: number;
};

export type Dashboard = DashboardTotals & {
  buckets: Bucket[];
  previous: DashboardTotals;
  lowStock: LowStock[];
  lowStockCount: number;
};
