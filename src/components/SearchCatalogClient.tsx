"use client";

import { useMemo, useState } from "react";
import Link from "next/link";
import { ChevronDown, Scale, Search, SlidersHorizontal, X } from "lucide-react";
import type { DemoCategory, DemoProduct, DemoStore } from "@/lib/demo-data";
import { ProductCard } from "@/components/ProductCard";
import { formatNaira } from "@/lib/format";

interface SearchCatalogClientProps {
  initialProducts: DemoProduct[];
  categories: DemoCategory[];
  stores: DemoStore[];
  initialQuery?: string;
  initialCategory?: string;
  initialVendor?: string;
  initialMaxPrice?: number;
}

export function SearchCatalogClient({
  initialProducts,
  categories,
  stores,
  initialQuery = "",
  initialCategory = "",
  initialVendor = "",
  initialMaxPrice,
}: SearchCatalogClientProps) {
  const [query, setQuery] = useState(initialQuery);
  const [selectedCategories, setSelectedCategories] = useState<string[]>(
    initialCategory ? [initialCategory] : []
  );
  const [selectedVendors, setSelectedVendors] = useState<string[]>(
    initialVendor ? [initialVendor] : []
  );
  const [minPriceNaira, setMinPriceNaira] = useState<string>("");
  const [maxPriceNaira, setMaxPriceNaira] = useState<string>(
    initialMaxPrice ? String(initialMaxPrice) : ""
  );
  const [inStockOnly, setInStockOnly] = useState(false);
  const [sortBy, setSortBy] = useState<"featured" | "price_asc" | "price_desc" | "name_asc">(
    "featured"
  );
  const [mobileFiltersOpen, setMobileFiltersOpen] = useState(false);

  // Accordion states
  const [openSections, setOpenSections] = useState({
    categories: true,
    price: true,
    vendors: true,
    availability: true,
  });

  // Product comparison
  const [compareIds, setCompareIds] = useState<string[]>([]);
  const [showCompareModal, setShowCompareModal] = useState(false);

  const toggleSection = (key: keyof typeof openSections) => {
    setOpenSections((prev) => ({ ...prev, [key]: !prev[key] }));
  };

  const toggleCategory = (slug: string) => {
    setSelectedCategories((prev) =>
      prev.includes(slug) ? prev.filter((c) => c !== slug) : [...prev, slug]
    );
  };

  const toggleVendor = (slug: string) => {
    setSelectedVendors((prev) =>
      prev.includes(slug) ? prev.filter((v) => v !== slug) : [...prev, slug]
    );
  };

  const resetAll = () => {
    setQuery("");
    setSelectedCategories([]);
    setSelectedVendors([]);
    setMinPriceNaira("");
    setMaxPriceNaira("");
    setInStockOnly(false);
    setSortBy("featured");
  };

  const filteredProducts = useMemo(() => {
    const q = query.trim().toLowerCase();
    const minKobo = minPriceNaira ? Number(minPriceNaira) * 100 : null;
    const maxKobo = maxPriceNaira ? Number(maxPriceNaira) * 100 : null;

    const result = initialProducts.filter((p) => {
      if (q) {
        const matchesText =
          p.title.toLowerCase().includes(q) ||
          p.description.toLowerCase().includes(q) ||
          p.storeName.toLowerCase().includes(q) ||
          p.categoryName.toLowerCase().includes(q);
        if (!matchesText) return false;
      }

      if (selectedCategories.length > 0) {
        const matchedCat = categories.find((c) => c.name === p.categoryName);
        if (!matchedCat || !selectedCategories.includes(matchedCat.slug)) return false;
      }

      if (selectedVendors.length > 0 && !selectedVendors.includes(p.storeSlug)) {
        return false;
      }

      if (minKobo !== null && Number.isFinite(minKobo) && p.priceKobo < minKobo) {
        return false;
      }

      if (maxKobo !== null && Number.isFinite(maxKobo) && p.priceKobo > maxKobo) {
        return false;
      }

      if (inStockOnly && p.stockQty <= 0) {
        return false;
      }

      return true;
    });

    if (sortBy === "price_asc") {
      return [...result].sort((a, b) => a.priceKobo - b.priceKobo);
    }
    if (sortBy === "price_desc") {
      return [...result].sort((a, b) => b.priceKobo - a.priceKobo);
    }
    if (sortBy === "name_asc") {
      return [...result].sort((a, b) => a.title.localeCompare(b.title));
    }
    return result;
  }, [
    initialProducts,
    categories,
    query,
    selectedCategories,
    selectedVendors,
    minPriceNaira,
    maxPriceNaira,
    inStockOnly,
    sortBy,
  ]);

  const activeFilterCount =
    (query.trim() ? 1 : 0) +
    selectedCategories.length +
    selectedVendors.length +
    (minPriceNaira ? 1 : 0) +
    (maxPriceNaira ? 1 : 0) +
    (inStockOnly ? 1 : 0);

  const toggleCompare = (id: string) => {
    setCompareIds((prev) => {
      if (prev.includes(id)) return prev.filter((i) => i !== id);
      if (prev.length >= 3) return [...prev.slice(1), id];
      return [...prev, id];
    });
  };

  const comparedProducts = initialProducts.filter((p) => compareIds.includes(p.id));

  const FilterPanelContent = (
    <div className="space-y-6">
      <div className="flex items-center justify-between border-b border-neutral-200 pb-4">
        <h2 className="text-sm font-bold text-[#090E1A]">
          Filters {activeFilterCount > 0 ? `(${activeFilterCount})` : ""}
        </h2>
        {activeFilterCount > 0 && (
          <button
            type="button"
            onClick={resetAll}
            className="text-xs font-semibold text-[#B17C27] hover:underline"
          >
            Reset all
          </button>
        )}
      </div>

      {/* Keyword */}
      <div>
        <label className="mb-2 block text-xs font-semibold text-[#090E1A]">Search</label>
        <div className="relative">
          <Search className="absolute left-3 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-neutral-400" />
          <input
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Keyword, brand, item..."
            className="w-full rounded-lg border border-neutral-200 bg-[#F4F4F5] py-2 pl-8 pr-3 text-xs text-[#090E1A] placeholder:text-neutral-400 focus:bg-white focus:border-[#090E1A] focus:outline-none"
          />
        </div>
      </div>

      {/* Categories Accordion */}
      <div className="border-t border-neutral-200 pt-4">
        <button
          type="button"
          onClick={() => toggleSection("categories")}
          className="flex w-full items-center justify-between text-xs font-bold text-[#090E1A]"
        >
          <span>Category</span>
          <ChevronDown
            className={`h-4 w-4 text-neutral-500 transition ${
              openSections.categories ? "rotate-180" : ""
            }`}
          />
        </button>
        {openSections.categories && (
          <div className="mt-3 space-y-2.5">
            {categories.map((cat) => {
              const count = initialProducts.filter((p) => p.categoryName === cat.name).length;
              const checked = selectedCategories.includes(cat.slug);
              return (
                <label
                  key={cat.id}
                  className="flex cursor-pointer items-center justify-between text-xs text-neutral-700 hover:text-[#090E1A]"
                >
                  <span className="flex items-center gap-2.5">
                    <input
                      type="checkbox"
                      checked={checked}
                      onChange={() => toggleCategory(cat.slug)}
                      className="h-3.5 w-3.5 rounded border-neutral-300 accent-[#090E1A]"
                    />
                    <span className={checked ? "font-semibold text-[#090E1A]" : ""}>
                      {cat.name}
                    </span>
                  </span>
                  <span className="text-[11px] text-neutral-400">{count}</span>
                </label>
              );
            })}
          </div>
        )}
      </div>

      {/* Price Range Accordion */}
      <div className="border-t border-neutral-200 pt-4">
        <button
          type="button"
          onClick={() => toggleSection("price")}
          className="flex w-full items-center justify-between text-xs font-bold text-[#090E1A]"
        >
          <span>Price Range (₦)</span>
          <ChevronDown
            className={`h-4 w-4 text-neutral-500 transition ${
              openSections.price ? "rotate-180" : ""
            }`}
          />
        </button>
        {openSections.price && (
          <div className="mt-3 space-y-3">
            <div className="grid grid-cols-2 gap-2">
              <input
                type="number"
                min={0}
                value={minPriceNaira}
                onChange={(e) => setMinPriceNaira(e.target.value)}
                placeholder="Min ₦"
                className="w-full rounded-lg border border-neutral-200 bg-[#F4F4F5] px-2.5 py-1.5 text-xs text-[#090E1A] focus:bg-white focus:border-[#090E1A] focus:outline-none"
              />
              <input
                type="number"
                min={0}
                value={maxPriceNaira}
                onChange={(e) => setMaxPriceNaira(e.target.value)}
                placeholder="Max ₦"
                className="w-full rounded-lg border border-neutral-200 bg-[#F4F4F5] px-2.5 py-1.5 text-xs text-[#090E1A] focus:bg-white focus:border-[#090E1A] focus:outline-none"
              />
            </div>

            <input
              type="range"
              min={5000}
              max={200000}
              step={5000}
              value={maxPriceNaira ? Math.min(200000, Number(maxPriceNaira)) : 200000}
              onChange={(e) => setMaxPriceNaira(e.target.value)}
              className="w-full accent-[#090E1A]"
            />

            <div className="grid grid-cols-2 gap-1.5 text-[11px]">
              <button
                type="button"
                onClick={() => {
                  setMinPriceNaira("");
                  setMaxPriceNaira("25000");
                }}
                className="rounded-lg border border-neutral-200 bg-white py-1.5 font-medium text-neutral-700 hover:border-[#090E1A]"
              >
                Under ₦25k
              </button>
              <button
                type="button"
                onClick={() => {
                  setMinPriceNaira("25000");
                  setMaxPriceNaira("50000");
                }}
                className="rounded-lg border border-neutral-200 bg-white py-1.5 font-medium text-neutral-700 hover:border-[#090E1A]"
              >
                ₦25k – ₦50k
              </button>
            </div>
          </div>
        )}
      </div>

      {/* Vendor Store Accordion */}
      <div className="border-t border-neutral-200 pt-4">
        <button
          type="button"
          onClick={() => toggleSection("vendors")}
          className="flex w-full items-center justify-between text-xs font-bold text-[#090E1A]"
        >
          <span>Storefront</span>
          <ChevronDown
            className={`h-4 w-4 text-neutral-500 transition ${
              openSections.vendors ? "rotate-180" : ""
            }`}
          />
        </button>
        {openSections.vendors && (
          <div className="mt-3 space-y-2.5">
            {stores.map((s) => {
              const checked = selectedVendors.includes(s.slug);
              return (
                <label
                  key={s.id}
                  className="flex cursor-pointer items-center gap-2.5 text-xs text-neutral-700 hover:text-[#090E1A]"
                >
                  <input
                    type="checkbox"
                    checked={checked}
                    onChange={() => toggleVendor(s.slug)}
                    className="h-3.5 w-3.5 rounded border-neutral-300 accent-[#090E1A]"
                  />
                  <span className={checked ? "font-semibold text-[#090E1A]" : ""}>{s.name}</span>
                </label>
              );
            })}
          </div>
        )}
      </div>

      {/* Availability */}
      <div className="border-t border-neutral-200 pt-4">
        <button
          type="button"
          onClick={() => toggleSection("availability")}
          className="flex w-full items-center justify-between text-xs font-bold text-[#090E1A]"
        >
          <span>Availability</span>
          <ChevronDown
            className={`h-4 w-4 text-neutral-500 transition ${
              openSections.availability ? "rotate-180" : ""
            }`}
          />
        </button>
        {openSections.availability && (
          <label className="mt-3 flex cursor-pointer items-center gap-2.5 text-xs text-neutral-700">
            <input
              type="checkbox"
              checked={inStockOnly}
              onChange={(e) => setInStockOnly(e.target.checked)}
              className="h-3.5 w-3.5 rounded border-neutral-300 accent-[#090E1A]"
            />
            <span>In stock only</span>
          </label>
        )}
      </div>
    </div>
  );

  return (
    <div className="mx-auto max-w-7xl px-4 py-10 sm:px-6">
      <div className="grid grid-cols-1 gap-8 lg:grid-cols-12">
        {/* Fixed / Sticky Desktop Sidebar */}
        <aside className="hidden lg:block lg:col-span-3">
          <div className="sticky top-20 max-h-[calc(100vh-6rem)] overflow-y-auto rounded-2xl border border-[#B17C27]/25 bg-african-roots-stone p-6">
            {FilterPanelContent}
          </div>
        </aside>

        {/* Right Catalog Content */}
        <div className="lg:col-span-9 space-y-6">
          <div className="flex flex-wrap items-center justify-between gap-4 border-b border-neutral-200 pb-5">
            <div>
              <h1 className="text-2xl font-bold tracking-tight text-[#090E1A]">
                Marketplace Catalog
              </h1>
              <p className="mt-1 text-xs text-neutral-500">
                Showing {filteredProducts.length} of {initialProducts.length} products
                {query.trim() ? ` matching "${query.trim()}"` : ""}
              </p>
            </div>

            <div className="flex items-center gap-3">
              <button
                type="button"
                onClick={() => setMobileFiltersOpen(true)}
                className="inline-flex items-center gap-2 rounded-lg border border-neutral-200 bg-white px-4 py-2 text-xs font-semibold text-[#090E1A] lg:hidden"
              >
                <SlidersHorizontal className="h-3.5 w-3.5 text-[#B17C27]" />
                Filters {activeFilterCount > 0 ? `(${activeFilterCount})` : ""}
              </button>

              <select
                value={sortBy}
                onChange={(e) => setSortBy(e.target.value as typeof sortBy)}
                className="rounded-lg border border-neutral-200 bg-white px-3.5 py-2 text-xs font-medium text-[#090E1A] focus:border-[#090E1A] focus:outline-none"
              >
                <option value="featured">Sort: Featured</option>
                <option value="price_asc">Price: Low to High</option>
                <option value="price_desc">Price: High to Low</option>
                <option value="name_asc">Name: A to Z</option>
              </select>
            </div>
          </div>

          {filteredProducts.length === 0 ? (
            <div className="rounded-2xl border border-neutral-200 bg-white p-14 text-center">
              <p className="text-sm font-semibold text-[#090E1A]">No products match your filters</p>
              <p className="mt-1.5 text-xs text-neutral-500">
                Try clearing a category, expanding your price range, or resetting filters.
              </p>
              <button
                type="button"
                onClick={resetAll}
                className="mt-5 rounded-lg bg-[#090E1A] px-5 py-2 text-xs font-semibold text-white hover:bg-[#141c30]"
              >
                Reset all filters
              </button>
            </div>
          ) : (
            <div className="grid grid-cols-1 gap-6 sm:grid-cols-2 xl:grid-cols-3">
              {filteredProducts.map((product) => {
                const isCompared = compareIds.includes(product.id);
                return (
                  <div key={product.id} className="space-y-2">
                    <ProductCard product={product} />
                    <button
                      type="button"
                      onClick={() => toggleCompare(product.id)}
                      className={`flex w-full items-center justify-center gap-1.5 rounded-lg border py-1.5 text-[11px] font-semibold transition ${
                        isCompared
                          ? "border-[#B17C27] bg-[#FDF8EE] text-[#090E1A]"
                          : "border-neutral-200 bg-white text-neutral-500 hover:text-[#090E1A]"
                      }`}
                    >
                      <Scale className="h-3 w-3 text-[#B17C27]" />
                      {isCompared ? "Selected for Compare" : "Compare"}
                    </button>
                  </div>
                );
              })}
            </div>
          )}
        </div>
      </div>

      {/* Mobile Slide-Over Filter Drawer */}
      {mobileFiltersOpen && (
        <div className="fixed inset-0 z-50 flex lg:hidden">
          <div
            className="fixed inset-0 bg-[#090E1A]/50"
            onClick={() => setMobileFiltersOpen(false)}
          />
          <div className="relative z-10 h-full w-80 max-w-full overflow-y-auto bg-white p-6">
            <div className="mb-4 flex justify-end">
              <button
                type="button"
                onClick={() => setMobileFiltersOpen(false)}
                className="rounded-lg border border-neutral-200 p-1.5 text-neutral-500"
                aria-label="Close filters"
              >
                <X className="h-4 w-4" />
              </button>
            </div>
            {FilterPanelContent}
            <button
              type="button"
              onClick={() => setMobileFiltersOpen(false)}
              className="mt-6 w-full rounded-lg bg-[#090E1A] py-2.5 text-xs font-semibold text-white"
            >
              Show {filteredProducts.length} Results
            </button>
          </div>
        </div>
      )}

      {/* Floating Compare Bar */}
      {comparedProducts.length >= 2 && (
        <div className="fixed bottom-5 left-1/2 z-40 flex -translate-x-1/2 items-center gap-4 rounded-xl bg-[#090E1A] px-5 py-3 text-xs text-white shadow-lg">
          <span className="font-semibold">{comparedProducts.length} products selected</span>
          <button
            type="button"
            onClick={() => setShowCompareModal(true)}
            className="rounded-lg bg-[#B17C27] px-4 py-1.5 font-semibold text-white hover:bg-[#996a1f]"
          >
            Compare Now
          </button>
          <button
            type="button"
            onClick={() => setCompareIds([])}
            className="text-neutral-300 hover:text-white"
          >
            Clear
          </button>
        </div>
      )}

      {/* Comparison Modal */}
      {showCompareModal && comparedProducts.length >= 2 && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-[#090E1A]/60 p-4">
          <div className="w-full max-w-4xl rounded-2xl bg-white p-6">
            <div className="mb-4 flex items-center justify-between border-b border-neutral-200 pb-3">
              <h2 className="text-base font-bold text-[#090E1A]">Product Comparison</h2>
              <button
                type="button"
                onClick={() => setShowCompareModal(false)}
                className="text-neutral-400 hover:text-[#090E1A]"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs">
                <thead>
                  <tr className="border-b border-neutral-200">
                    <th className="py-3 pr-4 font-semibold text-neutral-500">Attribute</th>
                    {comparedProducts.map((p) => (
                      <th key={p.id} className="py-3 px-3 font-bold text-[#090E1A]">
                        <Link href={`/products/${p.slug}`} className="hover:text-[#B17C27]">
                          {p.title}
                        </Link>
                      </th>
                    ))}
                  </tr>
                </thead>
                <tbody className="divide-y divide-neutral-200">
                  <tr>
                    <td className="py-3 pr-4 font-semibold text-neutral-500">Price</td>
                    {comparedProducts.map((p) => (
                      <td key={p.id} className="py-3 px-3 font-bold text-[#090E1A]">
                        {formatNaira(p.priceKobo)}
                      </td>
                    ))}
                  </tr>
                  <tr>
                    <td className="py-3 pr-4 font-semibold text-neutral-500">Vendor Store</td>
                    {comparedProducts.map((p) => (
                      <td key={p.id} className="py-3 px-3 text-neutral-700">
                        {p.storeName}
                      </td>
                    ))}
                  </tr>
                  <tr>
                    <td className="py-3 pr-4 font-semibold text-neutral-500">Category</td>
                    {comparedProducts.map((p) => (
                      <td key={p.id} className="py-3 px-3 text-neutral-700">
                        {p.categoryName}
                      </td>
                    ))}
                  </tr>
                  <tr>
                    <td className="py-3 pr-4 font-semibold text-neutral-500">Availability</td>
                    {comparedProducts.map((p) => (
                      <td key={p.id} className="py-3 px-3 text-neutral-700">
                        {p.stockQty > 0 ? `${p.stockQty} in stock` : "Out of stock"}
                      </td>
                    ))}
                  </tr>
                  <tr>
                    <td className="py-3 pr-4 font-semibold text-neutral-500">Details</td>
                    {comparedProducts.map((p) => (
                      <td key={p.id} className="py-3 px-3 text-neutral-600">
                        {p.description}
                      </td>
                    ))}
                  </tr>
                </tbody>
              </table>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
