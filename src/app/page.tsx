import { Suspense } from "react";
import Link from "next/link";
import Image from "next/image";
import { ArrowRight } from "lucide-react";
import {
  getCategories,
  getMarketplaceProducts,
  getPublishedStores,
} from "@/lib/data/marketplace";
import { PopularProductsSection } from "@/components/PopularProductsSection";
import { ProductCard } from "@/components/ProductCard";
import { HeroEntrance, RevealSection, StaggerGrid } from "@/components/MotionPrimitives";
import { AfricanRootDivider } from "@/components/AfricanRootsPattern";
import { AfricanLoader } from "@/components/AfricanLoader";
import { formatNaira } from "@/lib/format";

async function HomeContent() {
  const [categories, products, stores] = await Promise.all([
    getCategories(),
    getMarketplaceProducts(),
    getPublishedStores(),
  ]);

  const spotlightProduct = products[0];
  const collectionProducts = products.slice(1, 3);

  const categoryCards = [
    {
      name: "Fashion & Apparel",
      slug: "fashion-apparel",
      image: "/images/products/adire-set.jpg",
      span: "md:col-span-2",
    },
    {
      name: "Electronics & Gadgets",
      slug: "electronics-gadgets",
      image: "/images/products/headphones.jpg",
      span: "",
    },
    {
      name: "Beauty & Skincare",
      slug: "beauty-skincare",
      image: "/images/products/body-butter.jpg",
      span: "",
    },
    {
      name: "Home & Living",
      slug: "home-living",
      image: "/images/products/pendant-lamp.jpg",
      span: "",
    },
    {
      name: "Power & Accessories",
      slug: "electronics-gadgets",
      image: "/images/products/powerbank.jpg",
      span: "md:col-span-2",
    },
  ];

  return (
    <div className="bg-white">
      <div className="mx-auto max-w-7xl space-y-20 px-4 py-10 sm:px-6 lg:py-12">
        {/* 1. Asymmetric Editorial Hero (ESTORE Concept) */}
        <HeroEntrance className="grid grid-cols-1 gap-6 lg:grid-cols-12">
          {/* Left: Wide Architectural Lifestyle Photo */}
          <div
            data-hero-item
            className="relative min-h-[380px] overflow-hidden rounded-2xl bg-[#090E1A] lg:col-span-8 lg:min-h-[460px]"
          >
            <Image
              src="/images/hero-interior.jpg"
              alt="Curated African-inspired modern living space"
              fill
              sizes="(min-width: 1024px) 66vw, 100vw"
              className="object-cover"
              priority
            />
            <div className="absolute inset-0 bg-gradient-to-t from-[#090E1A]/75 via-[#090E1A]/15 to-transparent" />
            <div className="absolute bottom-6 left-6 right-6 flex flex-wrap items-end justify-between gap-4 sm:bottom-8 sm:left-8 sm:right-8">
              <div className="max-w-lg text-white">
                <h1 className="text-2xl font-semibold tracking-tight sm:text-3xl">
                  Elevate your space and wardrobe with verified African brands
                </h1>
                <p className="mt-2 text-xs text-neutral-200 sm:text-sm">
                  Direct from independent Nigerian studios with Paystack protection.
                </p>
              </div>
              <Link
                href="/search"
                className="inline-flex items-center gap-2 rounded-lg bg-white px-5 py-2.5 text-xs font-semibold text-[#090E1A] transition hover:bg-neutral-100"
              >
                Explore Catalog
                <ArrowRight className="h-3.5 w-3.5" />
              </Link>
            </div>
          </div>

          {/* Right: Clean Studio Spotlight Card */}
          <div
            data-hero-item
            className="flex flex-col justify-between rounded-2xl bg-[#F4F4F5] p-6 lg:col-span-4"
          >
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-1.5">
                <span className="h-3.5 w-3.5 rounded-full bg-[#090E1A]" />
                <span className="h-3.5 w-3.5 rounded-full bg-[#B17C27]" />
                <span className="h-3.5 w-3.5 rounded-full bg-neutral-300" />
              </div>
              <span className="text-xs font-medium text-neutral-500">Featured</span>
            </div>

            <Link
              href={spotlightProduct ? `/products/${spotlightProduct.slug}` : "/search"}
              className="relative my-6 aspect-[4/3] w-full overflow-hidden rounded-xl bg-white"
            >
              <Image
                src={spotlightProduct?.images[0] || "/images/products/pendant-lamp.jpg"}
                alt={spotlightProduct?.title || "Featured product"}
                fill
                sizes="(min-width: 1024px) 30vw, 100vw"
                className="object-cover transition duration-300 hover:scale-[1.03]"
              />
            </Link>

            <div className="flex items-end justify-between gap-3">
              <div className="min-w-0">
                <p className="truncate text-sm font-semibold text-[#090E1A]">
                  {spotlightProduct?.title ?? "Ceramic Pendant Lamp"}
                </p>
                <p className="text-xs text-neutral-500">
                  {spotlightProduct?.storeName ?? "HiveMind Studio"}
                </p>
              </div>
              <Link
                href={spotlightProduct ? `/products/${spotlightProduct.slug}` : "/search"}
                className="shrink-0 rounded-lg bg-[#090E1A] px-4 py-2 text-xs font-semibold text-white hover:bg-[#141c30]"
              >
                {spotlightProduct ? formatNaira(spotlightProduct.priceKobo) : "Shop"}
              </Link>
            </div>
          </div>
        </HeroEntrance>

        {/* 2. Popular Products with Interactive Category Tabs */}
        <RevealSection>
          <PopularProductsSection products={products} categories={categories} />
        </RevealSection>

        {/* 3. Popular Categories Bento Grid with Real Photos */}
        <RevealSection className="space-y-8">
          <div className="flex items-center justify-between">
            <h2 className="text-2xl font-bold tracking-tight text-[#090E1A]">
              Popular categories
            </h2>
            <Link
              href="/search"
              className="text-xs font-semibold text-[#090E1A] hover:text-[#B17C27]"
            >
              All categories →
            </Link>
          </div>

          <StaggerGrid className="grid grid-cols-1 gap-4 md:grid-cols-4">
            {categoryCards.map((cat) => {
              const count = products.filter((p) => p.categoryName === cat.name).length;
              return (
                <Link
                  key={cat.name}
                  href={`/search?category=${cat.slug}`}
                  className={`group flex items-center justify-between gap-4 overflow-hidden rounded-2xl bg-[#F4F4F5] p-6 transition hover:bg-[#ECECEF] ${cat.span}`}
                >
                  <div className="self-start">
                    <h3 className="text-base font-semibold text-[#090E1A]">{cat.name}</h3>
                    <p className="mt-1 text-xs text-neutral-500">
                      {count > 0 ? `${count} items` : "Explore"}
                    </p>
                  </div>
                  <div className="relative h-28 w-28 shrink-0 overflow-hidden rounded-xl bg-white sm:h-32 sm:w-32">
                    <Image
                      src={cat.image}
                      alt={cat.name}
                      fill
                      sizes="128px"
                      className="object-cover transition duration-300 group-hover:scale-105"
                    />
                  </div>
                </Link>
              );
            })}
          </StaggerGrid>
        </RevealSection>

        {/* 4. Editorial Lookbook & Curated Collection Split */}
        <RevealSection className="grid grid-cols-1 gap-8 lg:grid-cols-12">
          <div className="relative min-h-[360px] overflow-hidden rounded-2xl bg-[#090E1A] lg:col-span-5">
            <Image
              src="/images/login-editorial.jpg"
              alt="Curated editorial collection"
              fill
              sizes="(min-width: 1024px) 40vw, 100vw"
              className="object-cover"
            />
          </div>

          <div className="flex flex-col justify-between gap-8 lg:col-span-7">
            <div className="grid grid-cols-1 gap-6 sm:grid-cols-2">
              {collectionProducts.map((product) => (
                <ProductCard key={product.id} product={product} />
              ))}
            </div>

            <div className="flex flex-wrap items-end justify-between gap-4 border-t border-neutral-200 pt-6">
              <div className="max-w-md">
                <h2 className="text-xl font-bold text-[#090E1A]">2026 Studio Collection</h2>
                <p className="mt-1.5 text-xs leading-relaxed text-neutral-600 sm:text-sm">
                  Thoughtfully crafted garments, audio gear, and everyday essentials from
                  independent Nigerian storefronts.
                </p>
              </div>
              <Link
                href="/vendor"
                className="inline-flex items-center gap-2 rounded-lg border border-neutral-200 bg-white px-5 py-2.5 text-xs font-semibold text-[#090E1A] hover:bg-[#F4F4F5]"
              >
                Sell on HiveMind
                <ArrowRight className="h-3.5 w-3.5" />
              </Link>
            </div>
          </div>
        </RevealSection>

        {/* 5. Featured Storefronts (Clean, Zero Pills/Badges) */}
        <AfricanRootDivider />
        <RevealSection className="space-y-6 pt-2">
          <div className="flex items-center justify-between">
            <h2 className="text-2xl font-bold tracking-tight text-[#090E1A]">
              Featured storefronts
            </h2>
            <Link
              href="/search"
              className="text-xs font-semibold text-[#090E1A] hover:text-[#B17C27]"
            >
              Browse all →
            </Link>
          </div>

          <div className="grid grid-cols-1 gap-5 md:grid-cols-2">
            {stores.map((store) => (
              <Link
                key={store.id}
                href={`/store/${store.slug}`}
                className="flex items-center justify-between gap-4 rounded-2xl border border-neutral-200 bg-white p-6 transition hover:border-[#090E1A]"
              >
                <div className="flex items-center gap-4">
                  {store.logoUrl ? (
                    <div className="relative h-14 w-14 shrink-0 overflow-hidden rounded-xl border border-neutral-200 bg-[#F4F4F5]">
                      <Image
                        src={store.logoUrl}
                        alt={`${store.name} logo`}
                        fill
                        sizes="56px"
                        className="object-cover"
                      />
                    </div>
                  ) : (
                    <div className="flex h-14 w-14 shrink-0 items-center justify-center rounded-xl bg-[#090E1A] text-lg font-bold text-[#B17C27]">
                      {store.name[0]}
                    </div>
                  )}
                  <div>
                    <h3 className="text-base font-semibold text-[#090E1A]">{store.name}</h3>
                    <p className="mt-1 text-xs text-neutral-500">{store.tagline}</p>
                  </div>
                </div>
                <span className="inline-flex shrink-0 items-center gap-1.5 text-xs font-semibold text-[#090E1A]">
                  Visit store
                  <ArrowRight className="h-3.5 w-3.5 text-[#B17C27]" />
                </span>
              </Link>
            ))}
          </div>
        </RevealSection>
      </div>
    </div>
  );
}

export default function HomePage() {
  return (
    <Suspense
      fallback={
        <div className="mx-auto max-w-7xl px-4">
          <AfricanLoader
            variant="light"
            size="lg"
            label="Loading marketplace..."
            fullHeight
          />
        </div>
      }
    >
      <HomeContent />
    </Suspense>
  );
}
