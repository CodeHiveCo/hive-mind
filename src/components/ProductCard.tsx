"use client";

import Link from "next/link";
import Image from "next/image";
import { useRouter } from "next/navigation";
import { formatNaira } from "@/lib/format";
import { useCart } from "@/components/CartProvider";
import type { DemoProduct } from "@/lib/demo-data";

export function ProductCard({ product }: { product: DemoProduct }) {
  const { addItem } = useCart();
  const router = useRouter();
  const imageSrc = product.images[0] || "/images/products/adire-set.jpg";

  const handleAdd = () => {
    addItem({
      productId: product.id,
      vendorId: product.vendorId,
      storeName: product.storeName,
      storeSlug: product.storeSlug,
      title: product.title,
      slug: product.slug,
      priceKobo: product.priceKobo,
    });
    fetch("/api/analytics/track", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        storeSlug: product.storeSlug,
        productId: product.id,
        eventType: "add_to_cart",
      }),
    }).catch(() => {});
  };

  const handleBuyNow = () => {
    handleAdd();
    router.push("/checkout");
  };

  return (
    <div className="flex flex-col rounded-2xl border border-neutral-200 bg-white p-3.5 transition hover:border-neutral-300">
      <Link
        href={`/products/${product.slug}`}
        className="relative aspect-[4/3] overflow-hidden rounded-xl bg-[#F6F6F7]"
      >
        <Image
          src={imageSrc}
          alt={product.title}
          fill
          sizes="(min-width: 1024px) 33vw, (min-width: 640px) 50vw, 100vw"
          className="object-cover transition duration-300 hover:scale-[1.03]"
        />
      </Link>

      <div className="mt-3.5 flex flex-1 flex-col">
        <div className="flex items-start justify-between gap-2">
          <Link
            href={`/products/${product.slug}`}
            className="line-clamp-1 text-sm font-semibold text-[#090E1A] hover:text-[#B17C27]"
          >
            {product.title}
          </Link>
          <span className="shrink-0 text-sm font-bold text-[#090E1A]">
            {formatNaira(product.priceKobo)}
          </span>
        </div>

        <Link
          href={`/store/${product.storeSlug}`}
          className="mt-0.5 text-xs text-neutral-500 hover:text-[#090E1A]"
        >
          {product.storeName}
        </Link>

        <div className="mt-4 flex flex-col gap-2">
          <button
            type="button"
            disabled={product.stockQty <= 0}
            onClick={handleBuyNow}
            className="w-full rounded-full bg-[#090E1A] py-2 text-xs font-semibold text-white transition hover:bg-[#141c30] disabled:bg-neutral-300"
          >
            {product.stockQty > 0 ? "Buy Now" : "Out of Stock"}
          </button>
          <button
            type="button"
            disabled={product.stockQty <= 0}
            onClick={handleAdd}
            className="w-full rounded-full border border-neutral-200 bg-white py-2 text-xs font-semibold text-[#090E1A] transition hover:bg-[#F6F6F7] disabled:opacity-40"
          >
            Add to Cart
          </button>
        </div>
      </div>
    </div>
  );
}
