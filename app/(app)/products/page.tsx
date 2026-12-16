import { createProductAction } from "@/app/actions/products";
import { FilteredItems, NoMatches, SearchBox, SearchScope } from "@/components/list-search";
import { ProductCard } from "@/components/product-card";
import { ProductForm } from "@/components/product-form";
import { requireAuth } from "@/lib/auth";
import { inventoryCounts, listProducts } from "@/lib/queries";

export default async function ProductsPage() {
  await requireAuth();
  const [products, counts] = await Promise.all([listProducts(), inventoryCounts()]);

  return (
    <div className="space-y-6">
      <header>
        <h1 className="font-display text-3xl font-semibold sm:text-4xl">Products</h1>
        <p className="mt-1 text-sm text-muted">
          {counts.perfumes} perfume{counts.perfumes === 1 ? "" : "s"} · {counts.available} in
          stock · {counts.units} piece{counts.units === 1 ? "" : "s"}
        </p>
      </header>

      <section className="card">
        <h2 className="mb-3 font-display text-xl font-semibold">Add a perfume</h2>
        <ProductForm action={createProductAction} submitLabel="Add perfume" />
      </section>

      {products.length === 0 ? (
        <p className="rounded-2xl border border-dashed border-line p-8 text-center text-sm text-muted">
          No perfumes yet — add your first.
        </p>
      ) : (
        <SearchScope>
          <SearchBox label="Search perfumes" placeholder="Search name, brand or notes" />
          <div className="space-y-4">
            <FilteredItems
              items={products.map((product) => ({
                id: product.id,
                text: [product.name, product.brand, product.notes].filter(Boolean).join(" "),
                node: <ProductCard key={product.id} product={product} />,
              }))}
              empty={
                <p className="rounded-2xl border border-dashed border-line p-8 text-center text-sm text-muted">
                  <NoMatches />
                </p>
              }
            />
          </div>
        </SearchScope>
      )}
    </div>
  );
}
