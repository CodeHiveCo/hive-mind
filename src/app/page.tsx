import { Suspense } from "react";
import Link from "next/link";
import Image from "next/image";
import { ArrowRight, Clock, Tag } from "lucide-react";
import {
  getCategories,
  getMarketplaceProducts,
  getPublishedStores,
} from "@/lib/data/marketplace";
import { ProductCard } from "@/components/ProductCard";
import { formatNaira } from "@/lib/format";

async function HomeContent() {
  const [categories, products, stores] = await Promise.all([
    getCategories(),
    getMarketplaceProducts(),
    getPublishedStores(),
  ]);

  const dealProduct = products[0];
  const sideDeals = products.slice(1, 3);
  const sponsoredCampaigns = [
    {
      title: "Lagos Indigo & Linen Drop",
      subtitle: "Hand-dyed Adire two-pieces tailored for everyday comfort.",
      storeName: "Zuri Lagos Atelier",
      href: "/store/zuri-lagos",
      cta: "Shop Collection",
      image: "/images/products/adire-set.jpg",
    },
    {
      title: "Reliable Backup Power",
      subtitle: "65W fast-charge power banks & smart surge protection.",
      storeName: "Abuja Tech Hub",
      href: "/store/abuja-tech-hub",
      cta: "Browse Tech",
      image: "/images/products/powerbank.jpg",
    },
    {
      title: "Pure Nigerian Shea Care",
      subtitle: "Unrefined whipped body butter with hibiscus & almond oil.",
      storeName: "Zuri Lagos Atelier",
      href: "/search?category=beauty-skincare",
      cta: "Explore Skincare",
      image: "/images/products/body-butter.jpg",
    },
  ];

  return (
    <div className="bg-[#FAF8F5]">
      <div className="mx-auto max-w-7xl space-y-12 px-4 py-8 sm:px-6">
        {/* Dual Editorial Banners */}
        <section className="grid grid-cols-1 gap-5 md:grid-cols-2">
          <div className="flex flex-col justify-between rounded-2xl bg-[#090E1A] p-7 text-white sm:p-9">
            <div>
              <p className="text-xs font-semibold uppercase tracking-widest text-[#B17C27]">
                HiveMind Marketplace
              </p>
              <h1 className="mt-2 text-2xl font-bold tracking-tight sm:text-3xl">
                CURATED AFRICAN BRANDS, DELIVERED NATIONWIDE
              </h1>
              <p className="mt-2 max-w-md text-xs text-neutral-300 sm:text-sm">
                Discover verified vendors with Paystack protection and live order tracking.
              </p>
            </div>
            <div className="mt-6">
              <Link
                href="/search"
                className="inline-flex items-center gap-2 rounded-full bg-white px-5 py-2.5 text-xs font-semibold text-[#090E1A] hover:bg-neutral-100"
              >
                Explore Catalog
                <ArrowRight className="h-3.5 w-3.5" />
              </Link>
            </div>
          </div>

          <div className="flex flex-col justify-between rounded-2xl bg-[#B17C27] p-7 text-white sm:p-9">
            <div>
              <p className="text-xs font-semibold uppercase tracking-widest text-white/80">
                For Growing Sellers
              </p>
              <h2 className="mt-2 text-2xl font-bold tracking-tight sm:text-3xl">
                LAUNCH YOUR CMS STOREFRONT IN MINUTES
              </h2>
              <p className="mt-2 max-w-md text-xs text-white/90 sm:text-sm">
                Manage inventory, customize store pages, and run social ads from one workspace.
              </p>
            </div>
            <div className="mt-6">
              <Link
                href="/vendor"
                className="inline-flex items-center gap-2 rounded-full bg-[#090E1A] px-5 py-2.5 text-xs font-semibold text-white hover:bg-[#141c30]"
              >
                Open Vendor Portal
                <ArrowRight className="h-3.5 w-3.5" />
              </Link>
            </div>
          </div>
        </section>

        {/* Shop by Niche & Categories */}
        <section>
          <div className="mb-4 flex items-center justify-between">
            <div>
              <h2 className="text-lg font-bold text-[#090E1A]">Shop by Niche & Category</h2>
              <p className="text-xs text-neutral-500">
                Explore curated categories from verified Nigerian sellers
              </p>
            </div>
            <Link href="/search" className="text-xs font-semibold text-[#B17C27] hover:underline">
              See All
            </Link>
          </div>
          <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-5">
            {categories.map((cat) => {
              const count = products.filter((p) => p.categoryName === cat.name).length;
              return (
                <Link
                  key={cat.id}
                  href={`/search?category=${cat.slug}`}
                  className="flex flex-col justify-between rounded-2xl border border-[#B17C27]/25 bg-white p-4 transition hover:border-[#090E1A] hover:bg-[#FDF9F2]"
                >
                  <span className="text-sm font-bold text-[#090E1A]">{cat.name}</span>
                  <span className="mt-3 inline-flex items-center justify-between text-xs text-neutral-500">
                    <span>{count} {count === 1 ? "item" : "items"}</span>
                    <ArrowRight className="h-3.5 w-3.5 text-[#B17C27]" />
                  </span>
                </Link>
              );
            })}
          </div>
        </section>

        {/* Deal of the Day */}
        {dealProduct && (
          <section className="rounded-3xl bg-[#090E1A] p-6 text-white sm:p-8">
            <div className="mb-6 flex flex-wrap items-center justify-between gap-3 border-b border-white/15 pb-4">
              <div className="flex items-center gap-2.5">
                <Tag className="h-5 w-5 text-[#B17C27]" />
                <div>
                  <h2 className="text-lg font-bold text-white">Deal of the Day</h2>
                  <p className="text-xs text-neutral-300">
                    Limited-time pricing from featured HiveMind stores
                  </p>
                </div>
              </div>
              <span className="inline-flex items-center gap-1.5 rounded-full bg-[#B17C27] px-3.5 py-1.5 text-xs font-semibold text-white">
                <Clock className="h-3.5 w-3.5" />
                Ends at Midnight
              </span>
            </div>

            <div className="grid grid-cols-1 gap-6 lg:grid-cols-3">
              <Link
                href={`/products/${dealProduct.slug}`}
                className="flex flex-col justify-between gap-5 rounded-2xl bg-white p-5 text-[#090E1A] sm:flex-row lg:col-span-2"
              >
                <div className="relative aspect-[4/3] w-full overflow-hidden rounded-xl bg-white sm:w-64 shrink-0">
                  <Image
                    src={dealProduct.images[0] || "/images/products/adire-set.jpg"}
                    alt={dealProduct.title}
                    fill
                    sizes="(min-width: 640px) 256px, 100vw"
                    className="object-cover"
                  />
                </div>
                <div className="flex flex-col justify-between">
                  <div>
                    <span className="text-[11px] font-semibold uppercase tracking-wide text-[#B17C27]">
                      {dealProduct.storeName}
                    </span>
                    <h3 className="mt-1 text-xl font-bold text-[#090E1A]">{dealProduct.title}</h3>
                    <p className="mt-2 text-xs leading-relaxed text-neutral-600">
                      {dealProduct.description}
                    </p>
                  </div>
                  <div className="mt-4 flex items-center justify-between">
                    <div>
                      <span className="text-2xl font-bold text-[#090E1A]">
                        {formatNaira(dealProduct.priceKobo)}
                      </span>
                      <span className="ml-2 text-xs text-neutral-400 line-through">
                        {formatNaira(Math.round(dealProduct.priceKobo * 1.15))}
                      </span>
                    </div>
                    <span className="rounded-full bg-[#090E1A] px-4 py-2 text-xs font-semibold text-white">
                      View Deal
                    </span>
                  </div>
                </div>
              </Link>

              <div className="flex flex-col justify-between gap-3">
                {sideDeals.map((item) => (
                  <Link
                    key={item.id}
                    href={`/products/${item.slug}`}
                    className="flex items-center gap-4 rounded-2xl border border-neutral-200 bg-white p-3.5 transition hover:border-[#090E1A]"
                  >
                    <div className="relative h-20 w-24 shrink-0 overflow-hidden rounded-xl bg-[#F6F6F7]">
                      <Image
                        src={item.images[0] || "/images/products/adire-set.jpg"}
                        alt={item.title}
                        fill
                        sizes="96px"
                        className="object-cover"
                      />
                    </div>
                    <div className="min-w-0 flex-1">
                      <p className="text-[11px] font-medium text-[#B17C27]">{item.storeName}</p>
                      <p className="truncate text-sm font-semibold text-[#090E1A]">{item.title}</p>
                      <p className="mt-1 text-sm font-bold text-[#090E1A]">
                        {formatNaira(item.priceKobo)}
                      </p>
                    </div>
                  </Link>
                ))}
              </div>
            </div>
          </section>
        )}

        {/* Sponsored Vendor Ads Section */}
        <section className="rounded-3xl border border-[#B17C27]/25 bg-[#FDF8EE] p-6 sm:p-8">
          <div className="mb-5 flex items-center justify-between">
            <div>
              <h2 className="text-lg font-bold text-[#090E1A]">Featured Store Campaigns</h2>
              <p className="text-xs text-neutral-600">
                Promoted collections from HiveMind Growth vendors
              </p>
            </div>
          </div>
          <div className="grid grid-cols-1 gap-5 md:grid-cols-3">
            {sponsoredCampaigns.map((ad) => (
              <Link
                key={ad.title}
                href={ad.href}
                className="group flex flex-col overflow-hidden rounded-2xl border border-neutral-200 bg-white transition hover:border-[#090E1A]"
              >
                <div className="relative aspect-[16/9] bg-[#F6F6F7]">
                  <Image
                    src={ad.image}
                    alt={ad.title}
                    fill
                    sizes="(min-width: 768px) 33vw, 100vw"
                    className="object-cover transition duration-300 group-hover:scale-[1.03]"
                  />
                  <span className="absolute left-3 top-3 rounded-full bg-white/95 px-2.5 py-0.5 text-[10px] font-semibold uppercase tracking-wide text-[#090E1A]">
                    Sponsored
                  </span>
                </div>
                <div className="flex flex-1 flex-col justify-between p-4">
                  <div>
                    <p className="text-[11px] font-semibold text-[#B17C27]">{ad.storeName}</p>
                    <h3 className="mt-1 text-sm font-bold text-[#090E1A]">{ad.title}</h3>
                    <p className="mt-1 text-xs text-neutral-500">{ad.subtitle}</p>
                  </div>
                  <span className="mt-4 inline-flex items-center gap-1 text-xs font-semibold text-[#090E1A] group-hover:text-[#B17C27]">
                    {ad.cta}
                    <ArrowRight className="h-3.5 w-3.5" />
                  </span>
                </div>
              </Link>
            ))}
          </div>
        </section>

        {/* Bestseller Products */}
        <section>
          <div className="mb-5 flex items-center justify-between">
            <h2 className="text-lg font-bold text-[#090E1A]">Bestseller Products</h2>
            <Link href="/search" className="text-xs font-semibold text-[#B17C27] hover:underline">
              See All
            </Link>
          </div>
          <div className="grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-3">
            {products.map((product) => (
              <ProductCard key={product.id} product={product} />
            ))}
          </div>
        </section>

        {/* Verified CMS Stores (with Storefront Logo) */}
        <section>
          <h2 className="mb-4 text-lg font-bold text-[#090E1A]">Verified CMS Storefronts</h2>
          <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
            {stores.map((store) => (
              <Link
                key={store.id}
                href={`/store/${store.slug}`}
                className="flex items-center justify-between gap-4 rounded-2xl border border-neutral-200 bg-white p-5 transition hover:border-[#090E1A]"
              >
                <div className="flex items-center gap-3.5">
                  {store.logoUrl ? (
                    <div className="relative h-12 w-12 shrink-0 overflow-hidden rounded-xl border border-neutral-200 bg-[#F6F6F7]">
                      <Image
                        src={store.logoUrl}
                        alt={`${store.name} logo`}
                        fill
                        sizes="48px"
                        className="object-cover"
                      />
                    </div>
                  ) : (
                    <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-xl bg-[#090E1A] text-base font-bold text-[#B17C27]">
                      {store.name[0]}
                    </div>
                  )}
                  <div>
                    <h3 className="text-base font-bold text-[#090E1A]">{store.name}</h3>
                    <p className="mt-0.5 text-xs text-neutral-500">{store.tagline}</p>
                  </div>
                </div>
                <span className="inline-flex shrink-0 items-center gap-1.5 rounded-full bg-[#F6F6F7] px-4 py-2 text-xs font-semibold text-[#090E1A]">
                  Visit Store
                  <ArrowRight className="h-3.5 w-3.5" />
                </span>
              </Link>
            ))}
          </div>
        </section>
      </div>
    </div>
  );
}

export default function HomePage() {
  return (
    <Suspense fallback={<div className="mx-auto max-w-7xl px-4 py-12 text-sm text-neutral-500">Loading marketplace...</div>}>
      <HomeContent />
    </Suspense>
  );
}
