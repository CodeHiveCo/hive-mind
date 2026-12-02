import { Suspense } from "react";
import type { Metadata } from "next";
import Image from "next/image";
import { notFound } from "next/navigation";
import { CheckCircle2 } from "lucide-react";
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
    <div className="mx-auto max-w-7xl px-4 py-8 sm:px-6">
      <TrackEvent storeSlug={data.store.slug} eventType="store_view" />
      <div className="mb-6 flex flex-wrap items-center justify-between gap-4 border-b border-neutral-200 pb-4">
        <div className="flex items-center gap-4">
          {data.store.logoUrl ? (
            <div className="relative h-14 w-14 overflow-hidden rounded-xl border border-neutral-200 bg-[#F6F6F7]">
              <Image
                src={data.store.logoUrl}
                alt={`${data.store.name} logo`}
                fill
                sizes="56px"
                className="object-cover"
              />
            </div>
          ) : (
            <div className="flex h-14 w-14 items-center justify-center rounded-xl bg-[#090E1A] text-lg font-bold text-[#B17C27]">
              {data.store.name[0]}
            </div>
          )}
          <div>
            <div className="flex items-center gap-2">
              <h1 className="text-2xl font-bold text-[#090E1A]">{data.store.name}</h1>
              {data.vendorVerified && (
                <span className="inline-flex items-center gap-1 rounded-full bg-[#F6F6F7] px-2.5 py-0.5 text-xs font-semibold text-[#090E1A]">
                  <CheckCircle2 className="h-3.5 w-3.5 text-[#B17C27]" />
                  Verified Vendor
                </span>
              )}
            </div>
            <p className="mt-1 text-sm text-neutral-500">{data.store.tagline}</p>
          </div>
        </div>
        <span className="rounded-lg bg-[#F6F6F7] px-3 py-1.5 text-xs font-medium text-neutral-600">
          CMS Storefront • /store/{data.store.slug}
        </span>
      </div>

      <CmsRenderer store={data.store} products={data.products} />
    </div>
  );
}

export default function VendorStorefrontPage({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  return (
    <Suspense fallback={<div className="mx-auto max-w-7xl px-4 py-8 text-sm text-slate-500">Loading storefront...</div>}>
      <VendorStorefrontContent params={params} />
    </Suspense>
  );
}
