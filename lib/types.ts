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
