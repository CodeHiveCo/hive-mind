import { Suspense } from "react";
import type { Metadata } from "next";
import Link from "next/link";
import Image from "next/image";
import { notFound } from "next/navigation";
import { getStoreBySlug } from "@/lib/data/marketplace";
import { CmsRenderer } from "@/components/CmsRenderer";
import { TrackEvent } from "@/components/TrackEvent";

export async function generateMetadata({
  params,
}: {
  params: Promise<{ slug: string }>;
}): Promise<Metadata> {
  const { slug } = await params;
  const data = await getStoreBySlug(slug);
  if (!data) return { title: "Store Not Found | HiveMind" };
  return {
    title: data.store.seoConfig.metaTitle || `${data.store.name} | HiveMind Marketplace`,
    description: data.store.seoConfig.metaDescription || data.store.tagline,
  };
}

async function VendorStorefrontContent({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  const { slug } = await params;
  const data = await getStoreBySlug(slug);
  if (!data) notFound();

  return (
    <div className="min-h-screen bg-[#FAF8F5]">
      <TrackEvent storeSlug={data.store.slug} eventType="store_view" />

      <div className="mx-auto max-w-7xl space-y-8 px-4 py-8 sm:px-6">
        <nav className="text-xs text-neutral-500">
          <Link href="/" className="hover:text-[#090E1A]">
            Marketplace
          </Link>{" "}
          /{" "}
          <Link href="/search" className="hover:text-[#090E1A]">
            Stores
          </Link>{" "}
          / <span className="font-semibold text-[#090E1A]">{data.store.name}</span>
        </nav>

        <div className="flex flex-wrap items-center justify-between gap-6 border-b border-neutral-200 pb-6">
          <div className="flex items-center gap-4">
            {data.store.logoUrl ? (
              <div className="relative h-14 w-14 shrink-0 overflow-hidden rounded-xl border border-neutral-200 bg-white">
                <Image
                  src={data.store.logoUrl}
                  alt={`${data.store.name} logo`}
                  fill
                  sizes="56px"
                  className="object-cover"
                />
              </div>
            ) : (
              <div className="flex h-14 w-14 shrink-0 items-center justify-center rounded-xl bg-[#090E1A] text-lg font-bold text-[#B17C27]">
                {data.store.name[0]}
              </div>
            )}

            <div>
              <h1 className="text-2xl font-bold text-[#090E1A]">{data.store.name}</h1>
              <p className="mt-1 text-sm text-neutral-500">{data.store.tagline}</p>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-6 text-xs font-semibold text-neutral-600">
            <a href="#products" className="hover:text-[#090E1A]">
              All Products ({data.products.length})
            </a>
            <a href="#about" className="hover:text-[#090E1A]">
              About
            </a>
            <a href="#contact" className="hover:text-[#090E1A]">
              Contact
            </a>
          </div>
        </div>

        <CmsRenderer store={data.store} products={data.products} />
      </div>
    </div>
  );
}

export default function VendorStorefrontPage({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  return (
    <Suspense
      fallback={
        <div className="mx-auto max-w-7xl px-4 py-12 text-sm text-neutral-500">
          Loading storefront...
        </div>
      }
    >
      <VendorStorefrontContent params={params} />
    </Suspense>
  );
}
