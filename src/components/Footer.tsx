import Link from "next/link";
import { AfricanRootDivider } from "@/components/AfricanRootsPattern";

export function Footer() {
  return (
    <footer className="mt-auto border-t border-[#B17C27]/30 bg-african-roots-dark text-white">
      <div className="mx-auto max-w-7xl px-4 pt-4 sm:px-6">
        <AfricanRootDivider dark />
      </div>
      <div className="mx-auto flex max-w-7xl flex-col gap-4 px-4 py-8 sm:flex-row sm:items-center sm:justify-between sm:px-6">
        <div>
          <p className="text-sm font-bold text-white">
            HiveMind<span className="text-[#B17C27]">.</span> Marketplace
          </p>
          <p className="mt-0.5 text-xs text-neutral-400">
            Built under Code Hive — CMS-powered vendor stores with Paystack checkout & analytics.
          </p>
        </div>
        <div className="flex flex-wrap gap-5 text-xs text-neutral-300">
          <Link href="/search" className="hover:text-[#B17C27]">
            Browse Marketplace
          </Link>
          <Link href="/reels" className="hover:text-[#B17C27]">
            Reels &amp; Stories
          </Link>
          <Link href="/vendor" className="hover:text-[#B17C27]">
            Sell on HiveMind
          </Link>
          <Link href="/profile" className="hover:text-[#B17C27]">
            Profile &amp; Settings
          </Link>
          <Link href="/login" className="hover:text-[#B17C27]">
            Account
          </Link>
        </div>
      </div>
    </footer>
  );
}
