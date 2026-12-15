"use client";

import { useState } from "react";
import Link from "next/link";
import Image from "next/image";
import type { CmsBlock } from "@/lib/cms/blocks";
import type { DemoProduct, DemoStore } from "@/lib/demo-data";
import { ProductCard } from "@/components/ProductCard";
import { formatNaira } from "@/lib/format";
import { HeroEntrance, RevealSection, StaggerGrid } from "@/components/MotionPrimitives";
import { ArrowRight, Mail, MapPin, Phone, Search } from "lucide-react";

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
    <div className="space-y-14">
      {store.sections.map((block: CmsBlock) => {
        switch (block.type) {
          case "hero_banner":
            return (
              <HeroEntrance key={block.id}>
                <section className="overflow-hidden rounded-2xl bg-[#090E1A] p-8 text-white sm:p-12">
                  <div className="grid grid-cols-1 items-center gap-10 lg:grid-cols-12">
                    <div data-hero-item className="lg:col-span-7">
                      <p className="text-xs font-semibold uppercase tracking-widest text-[#B17C27]">
                        {store.name}
                      </p>
                      <h2 className="mt-3 text-3xl font-bold tracking-tight sm:text-4xl">
                        {block.headline}
                      </h2>
                      {block.subheadline && (
                        <p className="mt-4 max-w-xl text-sm leading-relaxed text-neutral-300 sm:text-base">
                          {block.subheadline}
                        </p>
                      )}
                      <div className="mt-7 flex flex-wrap gap-3">
                        <a
                          href={block.ctaHref}
                          className="inline-flex items-center gap-2 rounded-lg bg-[#B17C27] px-6 py-3 text-xs font-semibold text-white transition hover:bg-[#996a1f]"
                        >
                          {block.ctaLabel}
                          <ArrowRight className="h-3.5 w-3.5" />
                        </a>
                        <a
                          href="#about"
                          className="inline-flex items-center rounded-lg border border-white/25 px-5 py-3 text-xs font-semibold text-white hover:bg-white/10"
                        >
                          Our Story
                        </a>
                      </div>
                    </div>

                    {spotlightProduct && (
                      <div data-hero-item className="lg:col-span-5">
                        <Link
                          href={`/products/${spotlightProduct.slug}`}
                          className="group block rounded-xl bg-white p-4 text-[#090E1A]"
                        >
                          <div className="relative aspect-[4/3] overflow-hidden rounded-lg bg-[#F4F4F5]">
                            <Image
                              src={spotlightProduct.images[0] || "/images/products/adire-set.jpg"}
                              alt={spotlightProduct.title}
                              fill
                              sizes="(min-width: 1024px) 36vw, 100vw"
                              className="object-cover transition duration-300 group-hover:scale-[1.03]"
                            />
                          </div>
                          <div className="mt-3.5 flex items-center justify-between gap-3">
                            <div className="min-w-0">
                              <p className="truncate text-sm font-semibold text-[#090E1A]">
                                {spotlightProduct.title}
                              </p>
                              <p className="text-xs text-neutral-500">
                                {spotlightProduct.categoryName}
                              </p>
                            </div>
                            <span className="shrink-0 text-sm font-bold text-[#090E1A]">
                              {formatNaira(spotlightProduct.priceKobo)}
                            </span>
                          </div>
                        </Link>
                      </div>
                    )}
                  </div>
                </section>
              </HeroEntrance>
            );

          case "featured_products":
            return (
              <section key={block.id} id="products" className="space-y-6">
                <div className="flex flex-wrap items-center justify-between gap-4 border-b border-neutral-200 pb-4">
                  <div>
                    <h3 className="text-xl font-bold text-[#090E1A]">{block.title}</h3>
                    <p className="text-xs text-neutral-500">
                      {filteredProducts.length}{" "}
                      {filteredProducts.length === 1 ? "product" : "products"} available
                    </p>
                  </div>

                  <div className="flex flex-wrap items-center gap-3">
                    <div className="relative">
                      <Search className="absolute left-3 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-neutral-400" />
                      <input
                        value={inStoreQuery}
                        onChange={(e) => setInStoreQuery(e.target.value)}
                        placeholder="Search in store..."
                        className="w-48 rounded-lg border border-neutral-200 bg-white py-2 pl-8 pr-3 text-xs text-[#090E1A] placeholder:text-neutral-400 focus:border-[#090E1A] focus:outline-none"
                      />
                    </div>
                    <select
                      value={sortBy}
                      onChange={(e) => setSortBy(e.target.value as typeof sortBy)}
                      className="rounded-lg border border-neutral-200 bg-white px-3 py-2 text-xs font-medium text-[#090E1A] focus:outline-none"
                    >
                      <option value="featured">Featured</option>
                      <option value="price_asc">Price: Low to High</option>
                      <option value="price_desc">Price: High to Low</option>
                    </select>
                  </div>
                </div>

                {filteredProducts.length === 0 ? (
                  <div className="rounded-xl border border-neutral-200 bg-white p-10 text-center text-xs text-neutral-500">
                    No products match &ldquo;{inStoreQuery}&rdquo; in this store.
                  </div>
                ) : (
                  <StaggerGrid className="grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-4">
                    {filteredProducts.slice(0, block.limit).map((product) => (
                      <ProductCard key={product.id} product={product} />
                    ))}
                  </StaggerGrid>
                )}
              </section>
            );

          case "rich_text_about":
            return (
              <RevealSection key={block.id}>
                <section
                  id="about"
                  className="grid grid-cols-1 gap-8 rounded-2xl border border-neutral-200 bg-white p-8 lg:grid-cols-12"
                >
                  <div className="lg:col-span-7">
                    <p className="text-xs font-semibold uppercase tracking-wider text-[#B17C27]">
                      About {store.name}
                    </p>
                    <h3 className="mt-2 text-xl font-bold text-[#090E1A]">{block.title}</h3>
                    <p className="mt-3 text-sm leading-relaxed text-neutral-600">{block.body}</p>
                  </div>
                  <div className="space-y-3 border-t border-neutral-200 pt-6 lg:col-span-5 lg:border-l lg:border-t-0 lg:pl-8 lg:pt-0">
                    <p className="text-xs font-semibold uppercase tracking-wider text-neutral-400">
                      Store Standards
                    </p>
                    <p className="text-sm font-medium text-[#090E1A]">
                      Verified Nigerian Merchant
                    </p>
                    <p className="text-sm font-medium text-[#090E1A]">
                      Paystack Protected Checkout
                    </p>
                    <p className="text-sm font-medium text-[#090E1A]">
                      Tracked Nationwide Dispatch
                    </p>
                  </div>
                </section>
              </RevealSection>
            );

          case "contact_info":
            return (
              <section
                key={block.id}
                id="contact"
                className="rounded-2xl border border-neutral-200 bg-white p-8"
              >
                <h3 className="text-lg font-bold text-[#090E1A]">Store Contact & Location</h3>
                <div className="mt-5 grid gap-4 sm:grid-cols-3 text-sm">
                  {block.email && (
                    <div className="flex items-center gap-3 rounded-xl bg-[#F4F4F5] p-4">
                      <Mail className="h-4 w-4 shrink-0 text-[#B17C27]" />
                      <span className="truncate text-xs font-medium text-[#090E1A]">
                        {block.email}
                      </span>
                    </div>
                  )}
                  {block.phone && (
                    <div className="flex items-center gap-3 rounded-xl bg-[#F4F4F5] p-4">
                      <Phone className="h-4 w-4 shrink-0 text-[#B17C27]" />
                      <span className="text-xs font-medium text-[#090E1A]">{block.phone}</span>
                    </div>
                  )}
                  {block.location && (
                    <div className="flex items-center gap-3 rounded-xl bg-[#F4F4F5] p-4">
                      <MapPin className="h-4 w-4 shrink-0 text-[#B17C27]" />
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
                      className="rounded-xl border border-neutral-200 bg-white p-5"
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
