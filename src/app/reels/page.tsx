import { Suspense } from "react";
import { Navbar } from "@/components/Navbar";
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
    <div className="min-h-screen bg-[#090E1A]">
      <Navbar />
      <Suspense
        fallback={
          <div className="flex h-[calc(100vh-4rem)] items-center justify-center bg-[#090E1A] text-xs font-semibold text-neutral-300">
            Loading Reels...
          </div>
        }
      >
        <ReelsContent searchParams={searchParams} />
      </Suspense>
    </div>
  );
}
