"use client";

import { useState } from "react";
import { Check, Minus, Plus, ShoppingCart } from "lucide-react";
import { useCart } from "@/components/CartProvider";
import type { DemoProduct } from "@/lib/demo-data";

export function AddToCartButton({ product }: { product: DemoProduct }) {
  const { addItem } = useCart();
  const [qty, setQty] = useState(1);
  const [added, setAdded] = useState(false);

  const handleAdd = () => {
    addItem(
      {
        productId: product.id,
        vendorId: product.vendorId,
        storeName: product.storeName,
        storeSlug: product.storeSlug,
        title: product.title,
        slug: product.slug,
        priceKobo: product.priceKobo,
      },
      qty
    );
    setAdded(true);
    setTimeout(() => setAdded(false), 1500);
  };

  return (
    <div className="space-y-4">
      <div className="flex items-center gap-4">
        <span className="text-xs font-semibold text-[#090E1A]">Quantity:</span>
        <div className="inline-flex items-center rounded-full border border-neutral-200 bg-white">
          <button
            type="button"
            onClick={() => setQty((q) => Math.max(1, q - 1))}
            className="px-3 py-1.5 text-neutral-600 hover:text-[#090E1A]"
          >
            <Minus className="h-3.5 w-3.5" />
          </button>
          <span className="px-3 text-xs font-semibold text-[#090E1A]">{qty}</span>
          <button
            type="button"
            onClick={() => setQty((q) => Math.min(product.stockQty || 1, q + 1))}
            className="px-3 py-1.5 text-neutral-600 hover:text-[#090E1A]"
          >
            <Plus className="h-3.5 w-3.5" />
          </button>
        </div>
        <span className="rounded-full bg-[#F6F6F7] px-3 py-1 text-xs font-medium text-[#090E1A]">
          {product.stockQty > 0 ? "In Stock" : "Out of Stock"}
        </span>
      </div>

      <button
        type="button"
        disabled={product.stockQty <= 0}
        onClick={handleAdd}
        className="inline-flex w-full items-center justify-center gap-2 rounded-full bg-[#090E1A] px-6 py-3 text-sm font-semibold text-white transition hover:bg-[#141c30] disabled:bg-neutral-300"
      >
        {added ? <Check className="h-4 w-4 text-[#B17C27]" /> : <ShoppingCart className="h-4 w-4" />}
        {product.stockQty <= 0 ? "Out of Stock" : added ? "Added to Cart" : "Add to Cart"}
      </button>
    </div>
  );
}
