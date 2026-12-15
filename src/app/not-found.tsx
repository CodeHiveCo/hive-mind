import Link from "next/link";
import { ArrowRight, Search } from "lucide-react";

export default function NotFound() {
  return (
    <div className="mx-auto flex min-h-[70vh] max-w-2xl flex-col items-center justify-center px-4 py-16 text-center">
      <span className="rounded-full border border-[#B17C27]/30 bg-[#FDF8EE] px-3.5 py-1 text-xs font-semibold uppercase tracking-widest text-[#B17C27]">
        404 • Page Not Found
      </span>
      <h1 className="mt-4 text-3xl font-bold tracking-tight text-[#090E1A] sm:text-4xl">
        We couldn&apos;t find that page
      </h1>
      <p className="mt-3 max-w-md text-sm text-neutral-600">
        The store, product, or page you&apos;re looking for may have moved, been unpublished, or no
        longer exists.
      </p>
      <div className="mt-7 flex flex-wrap justify-center gap-3">
        <Link
          href="/"
          className="inline-flex items-center gap-2 rounded-full bg-[#090E1A] px-6 py-2.5 text-xs font-semibold text-white hover:bg-[#141c30]"
        >
          Back to Marketplace
          <ArrowRight className="h-3.5 w-3.5 text-[#B17C27]" />
        </Link>
        <Link
          href="/search"
          className="inline-flex items-center gap-2 rounded-full border border-neutral-200 bg-white px-5 py-2.5 text-xs font-semibold text-[#090E1A] hover:bg-[#FAF8F5]"
        >
          <Search className="h-3.5 w-3.5 text-[#B17C27]" />
          Browse Catalog
        </Link>
      </div>
    </div>
  );
}
