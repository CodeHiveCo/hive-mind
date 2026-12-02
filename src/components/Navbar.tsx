"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { Search, ShoppingCart, MapPin, LogOut } from "lucide-react";
import { useCart } from "@/components/CartProvider";
import type { SessionPayload } from "@/lib/auth/session";

export function Navbar() {
  const { totalItems } = useCart();
  const [user, setUser] = useState<SessionPayload | null>(null);
  const [query, setQuery] = useState("");
  const router = useRouter();

  useEffect(() => {
    fetch("/api/auth/me")
      .then((r) => r.json())
      .then((d) => setUser(d.user ?? null))
      .catch(() => {});
  }, []);

  const handleSearch = (e: React.FormEvent) => {
    e.preventDefault();
    const trimmed = query.trim();
    router.push(trimmed ? `/search?q=${encodeURIComponent(trimmed)}` : "/search");
  };

  const handleLogout = async () => {
    await fetch("/api/auth/logout", { method: "POST" });
    setUser(null);
    router.push("/");
    router.refresh();
  };

  return (
    <header className="sticky top-0 z-40 border-b border-white/10 bg-[#090E1A] text-white">
      <div className="mx-auto flex max-w-7xl items-center justify-between gap-4 px-4 py-3.5 sm:px-6">
        <div className="flex items-center gap-6">
          <Link href="/" className="text-xl font-bold tracking-tight text-white">
            HiveMind<span className="text-[#B17C27]">.</span>
          </Link>

          <div className="hidden lg:flex items-center gap-1.5 text-xs text-neutral-300">
            <MapPin className="h-3.5 w-3.5 text-[#B17C27]" />
            <span className="font-medium text-white">Lagos, Nigeria</span>
          </div>
        </div>

        <form onSubmit={handleSearch} className="hidden md:flex flex-1 max-w-md items-center">
          <div className="relative w-full">
            <input
              type="search"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Search products, stores, categories..."
              className="w-full rounded-full bg-white/10 py-2 pl-4 pr-10 text-sm text-white placeholder:text-neutral-300 focus:bg-white focus:text-[#090E1A] focus:placeholder:text-neutral-400 focus:outline-none"
            />
            <Search className="absolute right-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-[#B17C27]" />
          </div>
        </form>

        <nav className="flex items-center gap-2 sm:gap-3 text-xs font-medium">
          <Link
            href="/search"
            className="hidden sm:inline-flex rounded-full px-3 py-2 text-neutral-200 hover:bg-white/10 hover:text-white"
          >
            Browse
          </Link>

          {user && (
            <Link
              href="/orders"
              className="hidden sm:inline-flex rounded-full px-3 py-2 text-neutral-200 hover:bg-white/10 hover:text-white"
            >
              Orders
            </Link>
          )}

          {(!user || user.role === "vendor") && (
            <Link
              href="/vendor"
              className="hidden sm:inline-flex rounded-full px-3 py-2 text-neutral-200 hover:bg-white/10 hover:text-white"
            >
              Vendor Portal
            </Link>
          )}

          {user?.role === "admin" && (
            <Link
              href="/admin"
              className="hidden sm:inline-flex rounded-full px-3 py-2 text-neutral-200 hover:bg-white/10 hover:text-white"
            >
              Admin
            </Link>
          )}

          {(user?.role === "support" || user?.role === "admin") && (
            <Link
              href="/support"
              className="hidden sm:inline-flex rounded-full px-3 py-2 text-neutral-200 hover:bg-white/10 hover:text-white"
            >
              Support
            </Link>
          )}

          <Link
            href="/cart"
            className="inline-flex items-center gap-1.5 rounded-full bg-[#B17C27] px-3.5 py-2 font-semibold text-white hover:bg-[#996a1f]"
          >
            <ShoppingCart className="h-4 w-4" />
            <span>{String(totalItems).padStart(2, "0")}</span>
          </Link>

          {user ? (
            <div className="flex items-center gap-2">
              <span className="hidden md:inline-flex items-center gap-2 rounded-full border border-white/15 bg-white/5 px-3 py-1.5 text-xs font-medium text-white">
                <span className="flex h-5 w-5 items-center justify-center rounded-full bg-[#B17C27] text-[10px] font-bold text-white">
                  {user.name[0]}
                </span>
                {user.name.split(" ")[0]}
              </span>
              <button
                onClick={handleLogout}
                title="Sign out"
                className="rounded-full border border-white/15 p-2 text-neutral-300 hover:bg-white/10 hover:text-white"
              >
                <LogOut className="h-3.5 w-3.5" />
              </button>
            </div>
          ) : (
            <Link
              href="/login"
              className="inline-flex items-center rounded-full bg-white px-4 py-2 font-semibold text-[#090E1A] hover:bg-neutral-100"
            >
              Sign In
            </Link>
          )}
        </nav>
      </div>
    </header>
  );
}
