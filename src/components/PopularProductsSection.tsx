"use client";

import { useState } from "react";
import Link from "next/link";
import { ArrowRight } from "lucide-react";
import type { DemoCategory, DemoProduct } from "@/lib/demo-data";
import { ProductCard } from "@/components/ProductCard";

export function PopularProductsSection({
  products,
  categories,
}: {
  products: DemoProduct[];
  categories: DemoCategory[];
}) {
  const [selectedCategory, setSelectedCategory] = useState<string>("all");

  const visibleProducts =
    selectedCategory === "all"
      ? products
      : products.filter((p) => p.categoryName === selectedCategory);

  return (
    <section className="space-y-8">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <h2 className="text-2xl font-bold tracking-tight text-[#090E1A]">
          Popular products
        </h2>

        <div className="flex flex-wrap gap-2">
          <button
            type="button"
            onClick={() => setSelectedCategory("all")}
            className={`rounded-lg px-3.5 py-2 text-xs font-medium transition ${
              selectedCategory === "all"
                ? "bg-[#090E1A] text-white"
                : "border border-neutral-200 bg-white text-neutral-700 hover:border-[#090E1A]"
            }`}
          >
            All
          </button>
          {categories.map((cat) => (
            <button
              key={cat.id}
              type="button"
              onClick={() => setSelectedCategory(cat.name)}
              className={`rounded-lg px-3.5 py-2 text-xs font-medium transition ${
                selectedCategory === cat.name
                  ? "bg-[#090E1A] text-white"
                  : "border border-neutral-200 bg-white text-neutral-700 hover:border-[#090E1A]"
              }`}
            >
              {cat.name}
            </button>
          ))}
        </div>
      </div>

      {visibleProducts.length === 0 ? (
        <div className="rounded-xl border border-neutral-200 bg-white p-12 text-center text-sm text-neutral-500">
          No products found in {selectedCategory}.
        </div>
      ) : (
        <div className="grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-4">
          {visibleProducts.slice(0, 8).map((product) => (
            <ProductCard key={product.id} product={product} />
          ))}
        </div>
      )}

      <div className="flex items-center justify-between border-t border-neutral-200 pt-5">
        <p className="text-xs text-neutral-500">
          {products.length} curated products across {categories.length} categories
        </p>
        <Link
          href="/search"
          className="inline-flex items-center gap-2 rounded-lg bg-[#B17C27] px-5 py-2.5 text-xs font-semibold text-white transition hover:bg-[#996a1f]"
        >
          See all
          <ArrowRight className="h-3.5 w-3.5" />
        </Link>
      </div>
    </section>
  );
}
