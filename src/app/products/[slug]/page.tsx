import { Suspense } from "react";
import Link from "next/link";
import Image from "next/image";
import { notFound } from "next/navigation";
import { ShieldCheck, Star, Truck, Headphones } from "lucide-react";
import { getMarketplaceProducts, getProductBySlug } from "@/lib/data/marketplace";
import { formatNaira } from "@/lib/format";
import { AddToCartButton } from "@/components/AddToCartButton";
import { ProductCard } from "@/components/ProductCard";
import { TrackEvent } from "@/components/TrackEvent";

async function ProductDetailContent({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  const { slug } = await params;
  const [product, allProducts] = await Promise.all([
    getProductBySlug(slug),
    getMarketplaceProducts(),
  ]);
  if (!product) notFound();

  const imageSrc = product.images[0] || "/images/products/adire-set.jpg";
  const related = allProducts.filter((p) => p.id !== product.id).slice(0, 3);

  return (
    <div className="mx-auto max-w-6xl space-y-12 px-4 py-8 sm:px-6">
      <TrackEvent storeSlug={product.storeSlug} productId={product.id} eventType="product_view" />
      <nav className="text-xs text-neutral-500">
        <Link href="/search" className="hover:text-[#090E1A]">
          Categories
        </Link>{" "}
        &gt;{" "}
        <Link href={`/search?category=${product.categoryId}`} className="hover:text-[#090E1A]">
          {product.categoryName}
        </Link>{" "}
        &gt; <span className="font-medium text-[#090E1A]">{product.title}</span>
      </nav>

      {/* Main PDP Grid (VeggieVault Product Detail Concept) */}
      <div className="grid grid-cols-1 gap-10 md:grid-cols-2">
        <div className="space-y-3">
          <div className="relative aspect-[4/3] overflow-hidden rounded-2xl bg-[#F6F6F7]">
            <Image
              src={imageSrc}
              alt={product.title}
              fill
              sizes="(min-width: 768px) 50vw, 100vw"
              className="object-cover"
              priority
            />
          </div>
        </div>

        <div className="flex flex-col">
          <span className="w-fit rounded-full border border-neutral-200 px-3 py-1 text-[11px] font-semibold text-[#090E1A]">
            {product.categoryName}
          </span>

          <h1 className="mt-3 text-2xl font-bold text-[#090E1A] sm:text-3xl">{product.title}</h1>

          <div className="mt-2 flex items-center gap-1.5 text-xs">
            <div className="flex items-center text-[#B17C27]">
              {Array.from({ length: 5 }).map((_, i) => (
                <Star key={i} className="h-3.5 w-3.5 fill-current" />
              ))}
            </div>
            <span className="font-semibold text-[#090E1A]">4.8</span>
            <span className="text-neutral-500">(Verified Reviews)</span>
          </div>

          <p className="mt-4 text-2xl font-bold text-[#090E1A]">{formatNaira(product.priceKobo)}</p>

          <p className="mt-4 text-sm leading-relaxed text-neutral-600">{product.description}</p>

          <div className="mt-6">
            <AddToCartButton product={product} />
          </div>

          <Link
            href={`/store/${product.storeSlug}`}
            className="mt-3 inline-flex w-full items-center justify-center rounded-full border border-neutral-200 py-2.5 text-xs font-semibold text-[#090E1A] hover:bg-[#F6F6F7]"
          >
            Visit {product.storeName} Storefront
          </Link>

          <div className="mt-6 grid grid-cols-3 gap-3 border-t border-neutral-200 pt-5 text-xs">
            <div className="flex items-center gap-2 text-neutral-600">
              <Truck className="h-4 w-4 text-[#B17C27] shrink-0" />
              <span>Nationwide Delivery</span>
            </div>
            <div className="flex items-center gap-2 text-neutral-600">
              <ShieldCheck className="h-4 w-4 text-[#B17C27] shrink-0" />
              <span>Paystack Secure</span>
            </div>
            <div className="flex items-center gap-2 text-neutral-600">
              <Headphones className="h-4 w-4 text-[#B17C27] shrink-0" />
              <span>24/7 Support</span>
            </div>
          </div>
        </div>
      </div>

      {/* Related Items */}
      {related.length > 0 && (
        <section>
          <div className="mb-4 flex items-center justify-between">
            <h2 className="text-lg font-bold text-[#090E1A]">Related Items</h2>
            <Link href="/search" className="text-xs font-semibold text-[#B17C27] hover:underline">
              See All
            </Link>
          </div>
          <div className="grid grid-cols-1 gap-5 sm:grid-cols-3">
            {related.map((item) => (
              <ProductCard key={item.id} product={item} />
            ))}
          </div>
        </section>
      )}
    </div>
  );
}

export default function ProductDetailPage({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  return (
    <Suspense fallback={<div className="mx-auto max-w-6xl px-4 py-10 text-sm text-neutral-500">Loading product...</div>}>
      <ProductDetailContent params={params} />
    </Suspense>
  );
}
