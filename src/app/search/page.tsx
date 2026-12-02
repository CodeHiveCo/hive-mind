import { Suspense } from "react";
import Link from "next/link";
import { getCategories, getMarketplaceProducts, getPublishedStores } from "@/lib/data/marketplace";
import { CatalogWithCompare } from "@/components/CatalogWithCompare";

async function SearchResults({
  searchParams,
}: {
  searchParams: Promise<{ q?: string; category?: string; vendor?: string; maxPrice?: string }>;
}) {
  const params = await searchParams;
  const maxPriceNaira = params.maxPrice ? Number(params.maxPrice) : undefined;

  const [products, categories, stores] = await Promise.all([
    getMarketplaceProducts({
      q: params.q,
      category: params.category,
      vendor: params.vendor,
      maxPriceNaira: Number.isFinite(maxPriceNaira) ? maxPriceNaira : undefined,
    }),
    getCategories(),
    getPublishedStores(),
  ]);

  return (
    <div className="mx-auto max-w-7xl px-4 py-8 sm:px-6">
      <div className="grid grid-cols-1 gap-8 lg:grid-cols-4">
        {/* Left Filter Sidebar (Drone Shop + VeggieVault Filter Concept) */}
        <aside className="h-fit space-y-6 rounded-2xl border border-neutral-200 bg-white p-5">
          <div className="flex items-center justify-between border-b border-neutral-200 pb-3">
            <h2 className="text-sm font-bold text-[#090E1A]">Filter by</h2>
            <Link href="/search" className="text-xs font-semibold text-[#B17C27] hover:underline">
              Reset all
            </Link>
          </div>

          <form method="GET" action="/search" className="space-y-5">
            <div>
              <label className="mb-1.5 block text-xs font-semibold text-[#090E1A]">
                Keyword
              </label>
              <input
                name="q"
                defaultValue={params.q ?? ""}
                placeholder="Search catalog..."
                className="w-full rounded-lg bg-[#F6F6F7] px-3 py-2 text-sm text-[#090E1A] placeholder:text-neutral-400 focus:bg-white focus:outline-none focus:ring-1 focus:ring-[#090E1A]"
              />
            </div>

            <div>
              <label className="mb-2 block text-xs font-semibold text-[#090E1A]">
                Category
              </label>
              <select
                name="category"
                defaultValue={params.category ?? ""}
                className="w-full rounded-lg bg-[#F6F6F7] px-3 py-2 text-sm text-[#090E1A] focus:bg-white focus:outline-none focus:ring-1 focus:ring-[#090E1A]"
              >
                <option value="">All Categories</option>
                {categories.map((c) => (
                  <option key={c.id} value={c.slug}>
                    {c.name}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className="mb-2 block text-xs font-semibold text-[#090E1A]">
                Vendor Store
              </label>
              <select
                name="vendor"
                defaultValue={params.vendor ?? ""}
                className="w-full rounded-lg bg-[#F6F6F7] px-3 py-2 text-sm text-[#090E1A] focus:bg-white focus:outline-none focus:ring-1 focus:ring-[#090E1A]"
              >
                <option value="">All Vendors</option>
                {stores.map((s) => (
                  <option key={s.id} value={s.slug}>
                    {s.name}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className="mb-1.5 block text-xs font-semibold text-[#090E1A]">
                Max Price (₦)
              </label>
              <input
                type="number"
                name="maxPrice"
                defaultValue={params.maxPrice ?? ""}
                placeholder="e.g. 50000"
                className="w-full rounded-lg bg-[#F6F6F7] px-3 py-2 text-sm text-[#090E1A] focus:bg-white focus:outline-none focus:ring-1 focus:ring-[#090E1A]"
              />
            </div>

            <button
              type="submit"
              className="w-full rounded-full bg-[#090E1A] py-2.5 text-xs font-semibold text-white hover:bg-[#141c30]"
            >
              Apply Filters
            </button>
          </form>
        </aside>

        {/* Right Product Grid */}
        <div className="lg:col-span-3 space-y-5">
          <div className="flex flex-wrap items-center justify-between gap-4 rounded-2xl border border-neutral-200 bg-white px-5 py-4">
            <div>
              <h1 className="text-lg font-bold text-[#090E1A]">Marketplace Catalog</h1>
              <p className="text-xs text-neutral-500">
                {products.length} {products.length === 1 ? "item" : "items"} available
                {params.q ? ` for "${params.q}"` : ""}
              </p>
            </div>
          </div>

          {products.length === 0 ? (
            <div className="rounded-2xl border border-neutral-200 bg-white p-12 text-center">
              <p className="text-sm font-semibold text-[#090E1A]">No products match your filters</p>
              <p className="mt-1 text-xs text-neutral-500">
                Try resetting your filters or searching a different keyword.
              </p>
            </div>
          ) : (
            <CatalogWithCompare products={products} />
          )}
        </div>
      </div>
    </div>
  );
}

export default function SearchPage({
  searchParams,
}: {
  searchParams: Promise<{ q?: string; category?: string; vendor?: string; maxPrice?: string }>;
}) {
  return (
    <Suspense fallback={<div className="mx-auto max-w-7xl px-4 py-12 text-sm text-neutral-500">Loading catalog...</div>}>
      <SearchResults searchParams={searchParams} />
    </Suspense>
  );
}
