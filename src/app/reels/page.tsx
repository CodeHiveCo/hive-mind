import { Suspense } from "react";
import { ReelsFeed } from "@/components/ReelsFeed";

export const metadata = {
  title: "Reels & Stories | HiveMind Marketplace",
  description: "Watch live product videos and editorial stories from verified HiveMind vendors.",
};

async function ReelsContent({
  searchParams,
}: {
  searchParams: Promise<{ storeSlug?: string }>;
}) {
  const params = await searchParams;
  return <ReelsFeed initialStoreSlug={params.storeSlug} />;
}

export default function ReelsPage({
  searchParams,
}: {
  searchParams: Promise<{ storeSlug?: string }>;
}) {
  return (
    <div className="h-full bg-[#090E1A]">
      <Suspense
        fallback={
          <div className="flex h-full items-center justify-center bg-[#090E1A] text-xs font-semibold text-neutral-300">
            Loading Reels...
          </div>
        }
      >
        <ReelsContent searchParams={searchParams} />
      </Suspense>
    </div>
  );
}
