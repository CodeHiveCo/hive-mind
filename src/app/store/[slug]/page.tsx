import { Suspense } from "react";
import type { Metadata } from "next";
import Link from "next/link";
import Image from "next/image";
import { notFound } from "next/navigation";
import { CheckCircle2, ShieldCheck, Star, Truck } from "lucide-react";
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
    <div className="bg-[#FAF8F5] min-h-screen">
      <TrackEvent storeSlug={data.store.slug} eventType="store_view" />

      <div className="mx-auto max-w-7xl space-y-8 px-4 py-8 sm:px-6">
        {/* Clean Breadcrumb */}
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

        {/* Boutique Store Header Card */}
        <div className="flex flex-wrap items-center justify-between gap-6 rounded-3xl border border-neutral-200 bg-white p-6">
          <div className="flex items-center gap-4">
            {data.store.logoUrl ? (
              <div className="relative h-16 w-16 shrink-0 overflow-hidden rounded-2xl border border-neutral-200 bg-[#F6F6F7]">
                <Image
                  src={data.store.logoUrl}
                  alt={`${data.store.name} logo`}
                  fill
                  sizes="64px"
                  className="object-cover"
                />
              </div>
            ) : (
              <div className="flex h-16 w-16 shrink-0 items-center justify-center rounded-2xl bg-[#090E1A] text-xl font-bold text-[#B17C27]">
                {data.store.name[0]}
              </div>
            )}

            <div>
              <div className="flex flex-wrap items-center gap-2.5">
                <h1 className="text-2xl font-bold text-[#090E1A]">{data.store.name}</h1>
                {data.vendorVerified && (
                  <span className="inline-flex items-center gap-1 rounded-full bg-[#FDF8EE] border border-[#B17C27]/30 px-2.5 py-0.5 text-xs font-semibold text-[#090E1A]">
                    <CheckCircle2 className="h-3.5 w-3.5 text-[#B17C27]" />
                    Verified Vendor
                  </span>
                )}
              </div>
              <p className="mt-1 text-sm text-neutral-500">{data.store.tagline}</p>

              <div className="mt-2.5 flex flex-wrap items-center gap-4 text-xs text-neutral-600">
                <span className="inline-flex items-center gap-1 font-semibold text-[#090E1A]">
                  <Star className="h-3.5 w-3.5 fill-[#B17C27] text-[#B17C27]" />
                  4.9 Store Rating
                </span>
                <span className="inline-flex items-center gap-1">
                  <ShieldCheck className="h-3.5 w-3.5 text-[#B17C27]" />
                  Paystack Escrow
                </span>
                <span className="inline-flex items-center gap-1">
                  <Truck className="h-3.5 w-3.5 text-[#B17C27]" />
                  Nationwide Shipping
                </span>
              </div>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2 text-xs font-semibold">
            <a
              href="#products"
              className="rounded-full bg-[#090E1A] px-4 py-2 text-white hover:bg-[#141c30]"
            >
              All Products ({data.products.length})
            </a>
            <a
              href="#about"
              className="rounded-full border border-neutral-200 bg-white px-4 py-2 text-[#090E1A] hover:bg-[#FAF8F5]"
            >
              About
            </a>
            <a
              href="#contact"
              className="rounded-full border border-neutral-200 bg-white px-4 py-2 text-[#090E1A] hover:bg-[#FAF8F5]"
            >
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
