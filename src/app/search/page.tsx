import { Suspense } from "react";
import { getCategories, getMarketplaceProducts, getPublishedStores } from "@/lib/data/marketplace";
import { SearchCatalogClient } from "@/components/SearchCatalogClient";

async function SearchResults({
  searchParams,
}: {
  searchParams: Promise<{ q?: string; category?: string; vendor?: string; maxPrice?: string }>;
}) {
  const params = await searchParams;
  const maxPriceNaira = params.maxPrice ? Number(params.maxPrice) : undefined;

  const [products, categories, stores] = await Promise.all([
    getMarketplaceProducts(),
    getCategories(),
    getPublishedStores(),
  ]);

  return (
    <SearchCatalogClient
      initialProducts={products}
      categories={categories}
      stores={stores}
      initialQuery={params.q ?? ""}
      initialCategory={params.category ?? ""}
      initialVendor={params.vendor ?? ""}
      initialMaxPrice={Number.isFinite(maxPriceNaira) ? maxPriceNaira : undefined}
    />
  );
}

export default function SearchPage({
  searchParams,
}: {
  searchParams: Promise<{ q?: string; category?: string; vendor?: string; maxPrice?: string }>;
}) {
  return (
    <Suspense
      fallback={
        <div className="mx-auto max-w-7xl px-4 py-12 text-sm text-neutral-500">
          Loading catalog...
        </div>
      }
    >
      <SearchResults searchParams={searchParams} />
    </Suspense>
  );
}
