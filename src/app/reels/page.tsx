import { Suspense } from "react";
import { ReelsFeed } from "@/components/ReelsFeed";
import { AfricanLoader } from "@/components/AfricanLoader";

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
          <div className="flex h-full items-center justify-center bg-african-roots-dark">
            <AfricanLoader variant="dark" size="lg" label="Loading Reels..." />
          </div>
        }
      >
        <ReelsContent searchParams={searchParams} />
      </Suspense>
    </div>
  );
}
