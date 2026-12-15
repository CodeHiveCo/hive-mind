"use client";

import { useState } from "react";
import Link from "next/link";
import Image from "next/image";
import type { CmsBlock } from "@/lib/cms/blocks";
import type { DemoProduct, DemoStore } from "@/lib/demo-data";
import { ProductCard } from "@/components/ProductCard";
import { formatNaira } from "@/lib/format";
import {
  ArrowRight,
  Mail,
  MapPin,
  Phone,
  Search,
  ShieldCheck,
  Sparkles,
  Truck,
} from "lucide-react";

export function CmsRenderer({
  store,
  products,
}: {
  store: DemoStore;
  products: DemoProduct[];
}) {
  const [inStoreQuery, setInStoreQuery] = useState("");
  const [sortBy, setSortBy] = useState<"featured" | "price_asc" | "price_desc">("featured");

  const spotlightProduct = products[0];

  const filteredProducts = products
    .filter(
      (p) =>
        !inStoreQuery ||
        p.title.toLowerCase().includes(inStoreQuery.toLowerCase()) ||
        p.description.toLowerCase().includes(inStoreQuery.toLowerCase())
    )
    .sort((a, b) => {
      if (sortBy === "price_asc") return a.priceKobo - b.priceKobo;
      if (sortBy === "price_desc") return b.priceKobo - a.priceKobo;
      return 0;
    });

  return (
    <div className="space-y-10">
      {store.sections.map((block: CmsBlock) => {
        switch (block.type) {
          case "hero_banner":
            return (
              <section
                key={block.id}
                className="overflow-hidden rounded-3xl bg-[#090E1A] p-6 text-white sm:p-10"
              >
                <div className="grid grid-cols-1 items-center gap-8 lg:grid-cols-12">
                  <div className="lg:col-span-7">
                    <span className="inline-flex items-center gap-1.5 rounded-full border border-[#B17C27]/40 bg-[#B17C27]/15 px-3 py-1 text-[11px] font-semibold uppercase tracking-wider text-[#B17C27]">
                      <Sparkles className="h-3 w-3" />
                      Official Storefront
                    </span>
                    <h2 className="mt-4 text-2xl font-bold tracking-tight sm:text-4xl">
                      {block.headline}
                    </h2>
                    {block.subheadline && (
                      <p className="mt-3 max-w-xl text-sm leading-relaxed text-neutral-300 sm:text-base">
                        {block.subheadline}
                      </p>
                    )}
                    <div className="mt-6 flex flex-wrap gap-3">
                      <a
                        href={block.ctaHref}
                        className="inline-flex items-center gap-2 rounded-full bg-[#B17C27] px-6 py-2.5 text-xs font-semibold text-white transition hover:bg-[#996a1f]"
                      >
                        {block.ctaLabel}
                        <ArrowRight className="h-3.5 w-3.5" />
                      </a>
                      <a
                        href="#about"
                        className="inline-flex items-center rounded-full border border-white/20 px-5 py-2.5 text-xs font-semibold text-white hover:bg-white/10"
                      >
                        Our Story
                      </a>
                    </div>
                  </div>

                  {/* Featured Product Spotlight Card */}
                  {spotlightProduct && (
                    <div className="lg:col-span-5">
                      <Link
                        href={`/products/${spotlightProduct.slug}`}
                        className="group block rounded-2xl bg-white p-4 text-[#090E1A] transition hover:shadow-lg"
                      >
                        <div className="relative aspect-[16/10] overflow-hidden rounded-xl bg-[#F6F6F7]">
                          <Image
                            src={spotlightProduct.images[0] || "/images/products/adire-set.jpg"}
                            alt={spotlightProduct.title}
                            fill
                            sizes="(min-width: 1024px) 36vw, 100vw"
                            className="object-cover transition duration-300 group-hover:scale-[1.03]"
                          />
                          <span className="absolute left-3 top-3 rounded-full bg-[#090E1A] px-2.5 py-1 text-[10px] font-semibold uppercase tracking-wide text-[#B17C27]">
                            Featured Pick
                          </span>
                        </div>
                        <div className="mt-3 flex items-center justify-between gap-3">
                          <div className="min-w-0">
                            <p className="truncate text-sm font-bold text-[#090E1A]">
                              {spotlightProduct.title}
                            </p>
                            <p className="text-xs text-neutral-500">
                              {spotlightProduct.stockQty > 0 ? "In Stock • Ready to ship" : "Out of stock"}
                            </p>
                          </div>
                          <span className="shrink-0 rounded-full bg-[#FAF8F5] px-3 py-1 text-sm font-bold text-[#090E1A]">
                            {formatNaira(spotlightProduct.priceKobo)}
                          </span>
                        </div>
                      </Link>
                    </div>
                  )}
                </div>
              </section>
            );

          case "featured_products":
            return (
              <section key={block.id} id="products" className="space-y-5">
                <div className="flex flex-wrap items-center justify-between gap-4 rounded-2xl border border-neutral-200 bg-white px-5 py-4">
                  <div>
                    <h3 className="text-lg font-bold text-[#090E1A]">{block.title}</h3>
                    <p className="text-xs text-neutral-500">
                      {filteredProducts.length}{" "}
                      {filteredProducts.length === 1 ? "product" : "products"} available in store
                    </p>
                  </div>

                  <div className="flex flex-wrap items-center gap-2.5">
                    <div className="relative">
                      <Search className="absolute left-3 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-neutral-400" />
                      <input
                        value={inStoreQuery}
                        onChange={(e) => setInStoreQuery(e.target.value)}
                        placeholder="Search in store..."
                        className="w-44 rounded-full bg-[#F6F6F7] py-1.5 pl-8 pr-3 text-xs text-[#090E1A] placeholder:text-neutral-400 focus:bg-white focus:outline-none focus:ring-1 focus:ring-[#090E1A]"
                      />
                    </div>
                    <select
                      value={sortBy}
                      onChange={(e) => setSortBy(e.target.value as typeof sortBy)}
                      className="rounded-full border border-neutral-200 bg-white px-3 py-1.5 text-xs font-medium text-[#090E1A] focus:outline-none"
                    >
                      <option value="featured">Featured</option>
                      <option value="price_asc">Price: Low to High</option>
                      <option value="price_desc">Price: High to Low</option>
                    </select>
                  </div>
                </div>

                {filteredProducts.length === 0 ? (
                  <div className="rounded-2xl border border-neutral-200 bg-white p-10 text-center text-xs text-neutral-500">
                    No products match &ldquo;{inStoreQuery}&rdquo; in this store.
                  </div>
                ) : (
                  <div className="grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-3">
                    {filteredProducts.slice(0, block.limit).map((product) => (
                      <ProductCard key={product.id} product={product} />
                    ))}
                  </div>
                )}
              </section>
            );

          case "rich_text_about":
            return (
              <section
                key={block.id}
                id="about"
                className="grid grid-cols-1 gap-6 rounded-3xl border border-[#B17C27]/25 bg-[#FDF8EE] p-6 sm:p-8 lg:grid-cols-12"
              >
                <div className="lg:col-span-7">
                  <span className="text-[11px] font-semibold uppercase tracking-wider text-[#B17C27]">
                    About {store.name}
                  </span>
                  <h3 className="mt-1 text-xl font-bold text-[#090E1A]">{block.title}</h3>
                  <p className="mt-3 text-sm leading-relaxed text-neutral-700">{block.body}</p>
                </div>
                <div className="grid grid-cols-1 gap-3 sm:grid-cols-3 lg:col-span-5 lg:grid-cols-1">
                  <div className="flex items-center gap-3 rounded-xl bg-white p-3.5 border border-neutral-200">
                    <ShieldCheck className="h-5 w-5 shrink-0 text-[#B17C27]" />
                    <span className="text-xs font-semibold text-[#090E1A]">
                      Verified Quality & Buyer Protection
                    </span>
                  </div>
                  <div className="flex items-center gap-3 rounded-xl bg-white p-3.5 border border-neutral-200">
                    <Truck className="h-5 w-5 shrink-0 text-[#B17C27]" />
                    <span className="text-xs font-semibold text-[#090E1A]">
                      Tracked Nationwide Delivery
                    </span>
                  </div>
                </div>
              </section>
            );

          case "contact_info":
            return (
              <section
                key={block.id}
                id="contact"
                className="rounded-3xl border border-neutral-200 bg-white p-6 sm:p-8"
              >
                <h3 className="text-lg font-bold text-[#090E1A]">Store Contact & Location</h3>
                <div className="mt-4 grid gap-4 sm:grid-cols-3 text-sm">
                  {block.email && (
                    <div className="flex items-center gap-3 rounded-2xl bg-[#FAF8F5] p-4">
                      <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-[#090E1A] text-[#B17C27]">
                        <Mail className="h-4 w-4" />
                      </div>
                      <span className="truncate text-xs font-medium text-[#090E1A]">
                        {block.email}
                      </span>
                    </div>
                  )}
                  {block.phone && (
                    <div className="flex items-center gap-3 rounded-2xl bg-[#FAF8F5] p-4">
                      <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-[#090E1A] text-[#B17C27]">
                        <Phone className="h-4 w-4" />
                      </div>
                      <span className="text-xs font-medium text-[#090E1A]">{block.phone}</span>
                    </div>
                  )}
                  {block.location && (
                    <div className="flex items-center gap-3 rounded-2xl bg-[#FAF8F5] p-4">
                      <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-[#090E1A] text-[#B17C27]">
                        <MapPin className="h-4 w-4" />
                      </div>
                      <span className="text-xs font-medium text-[#090E1A]">{block.location}</span>
                    </div>
                  )}
                </div>
              </section>
            );

          case "custom_faq":
            return (
              <section key={block.id} id="faq" className="space-y-4">
                <h3 className="text-lg font-bold text-[#090E1A]">{block.title}</h3>
                <div className="grid gap-4 sm:grid-cols-2">
                  {block.items.map((item, idx) => (
                    <div
                      key={idx}
                      className="rounded-2xl border border-neutral-200 bg-white p-5"
                    >
                      <p className="text-sm font-bold text-[#090E1A]">{item.question}</p>
                      <p className="mt-1.5 text-xs leading-relaxed text-neutral-600">
                        {item.answer}
                      </p>
                    </div>
                  ))}
                </div>
              </section>
            );

          default:
            return null;
        }
      })}
    </div>
  );
}
