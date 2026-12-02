"use client";

import { useState } from "react";
import Link from "next/link";
import { Scale, X } from "lucide-react";
import type { DemoProduct } from "@/lib/demo-data";
import { ProductCard } from "@/components/ProductCard";
import { formatNaira } from "@/lib/format";

export function CatalogWithCompare({ products }: { products: DemoProduct[] }) {
  const [compareIds, setCompareIds] = useState<string[]>([]);
  const [showModal, setShowModal] = useState(false);

  const toggleCompare = (id: string) => {
    setCompareIds((prev) => {
      if (prev.includes(id)) return prev.filter((i) => i !== id);
      if (prev.length >= 3) return [...prev.slice(1), id];
      return [...prev, id];
    });
  };

  const comparedProducts = products.filter((p) => compareIds.includes(p.id));

  return (
    <div className="space-y-5">
      <div className="grid grid-cols-1 gap-5 sm:grid-cols-2 xl:grid-cols-3">
        {products.map((product) => {
          const isCompared = compareIds.includes(product.id);
          return (
            <div key={product.id} className="space-y-2">
              <ProductCard product={product} />
              <button
                type="button"
                onClick={() => toggleCompare(product.id)}
                className={`flex w-full items-center justify-center gap-1.5 rounded-full border py-1.5 text-[11px] font-semibold transition ${
                  isCompared
                    ? "border-[#B17C27] bg-[#B17C27]/10 text-[#090E1A]"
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

      {/* Floating Compare Bar */}
      {comparedProducts.length >= 2 && (
        <div className="fixed bottom-5 left-1/2 z-40 flex -translate-x-1/2 items-center gap-4 rounded-full bg-[#090E1A] px-5 py-3 text-xs text-white shadow-lg">
          <span className="font-semibold">
            {comparedProducts.length} products selected
          </span>
          <button
            type="button"
            onClick={() => setShowModal(true)}
            className="rounded-full bg-[#B17C27] px-4 py-1.5 font-semibold text-white hover:bg-[#996a1f]"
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
      {showModal && comparedProducts.length >= 2 && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-[#090E1A]/60 p-4">
          <div className="w-full max-w-4xl rounded-2xl bg-white p-6">
            <div className="mb-4 flex items-center justify-between border-b border-neutral-200 pb-3">
              <h2 className="text-base font-bold text-[#090E1A]">Product Comparison</h2>
              <button
                type="button"
                onClick={() => setShowModal(false)}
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
