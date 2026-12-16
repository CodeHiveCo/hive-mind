"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { Search, ShoppingCart, MapPin, LogOut, Bell, Menu, X } from "lucide-react";
import { useCart } from "@/components/CartProvider";
import type { SessionPayload } from "@/lib/auth/session";

interface NotificationItem {
  id: string;
  title: string;
  body: string;
  href: string;
  isRead: boolean;
}

export function Navbar() {
  const { totalItems } = useCart();
  const [user, setUser] = useState<SessionPayload | null>(null);
  const [notifications, setNotifications] = useState<NotificationItem[]>([]);
  const [unreadCount, setUnreadCount] = useState(0);
  const [notifOpen, setNotifOpen] = useState(false);
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [query, setQuery] = useState("");
  const router = useRouter();

  useEffect(() => {
    fetch("/api/auth/me")
      .then((r) => r.json())
      .then((d) => {
        const u = d.user ?? null;
        setUser(u);
        if (u) {
          fetch("/api/notifications")
            .then((nr) => (nr.ok ? nr.json() : null))
            .then((nd) => {
              if (nd && Array.isArray(nd.notifications)) {
                setNotifications(nd.notifications);
                setUnreadCount(nd.unreadCount ?? 0);
              }
            })
            .catch(() => {});
        }
      })
      .catch(() => {});
  }, []);

  const markAllRead = async () => {
    setUnreadCount(0);
    setNotifications((prev) => prev.map((n) => ({ ...n, isRead: true })));
    await fetch("/api/notifications", {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ markAll: true }),
    });
  };

  const handleNotificationClick = async (n: NotificationItem) => {
    if (!n.isRead) {
      setUnreadCount((c) => Math.max(0, c - 1));
      setNotifications((prev) =>
        prev.map((item) => (item.id === n.id ? { ...item, isRead: true } : item))
      );
      await fetch("/api/notifications", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ notificationId: n.id }),
      });
    }
    setNotifOpen(false);
    router.push(n.href || "/orders");
  };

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
    <header className="sticky top-0 z-40 border-b border-[#B17C27]/30 bg-african-roots-dark text-white">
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
            className="hidden sm:inline-flex rounded-lg px-3 py-2 text-neutral-200 hover:bg-white/10 hover:text-white"
          >
            Browse
          </Link>
          <Link
            href="/reels"
            className="hidden sm:inline-flex rounded-lg px-3 py-2 text-[#B17C27] font-semibold hover:bg-white/10 hover:text-white"
          >
            Reels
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
              <div className="relative">
                <button
                  type="button"
                  onClick={() => setNotifOpen((o) => !o)}
                  aria-label="Notifications"
                  className="relative rounded-full border border-white/15 p-2 text-neutral-200 hover:bg-white/10 hover:text-white"
                >
                  <Bell className="h-4 w-4" />
                  {unreadCount > 0 && (
                    <span className="absolute -right-1 -top-1 flex h-4 min-w-4 items-center justify-center rounded-full bg-[#B17C27] px-1 text-[10px] font-bold text-white">
                      {unreadCount}
                    </span>
                  )}
                </button>

                {notifOpen && (
                  <div className="absolute right-0 mt-2 w-80 overflow-hidden rounded-2xl border border-neutral-200 bg-white text-[#090E1A] shadow-xl z-50">
                    <div className="flex items-center justify-between border-b border-neutral-200 px-4 py-3">
                      <span className="text-xs font-bold">Notifications</span>
                      {unreadCount > 0 && (
                        <button
                          type="button"
                          onClick={markAllRead}
                          className="text-[11px] font-semibold text-[#B17C27] hover:underline"
                        >
                          Mark all read
                        </button>
                      )}
                    </div>
                    <div className="max-h-72 divide-y divide-neutral-100 overflow-y-auto">
                      {notifications.length === 0 ? (
                        <p className="p-4 text-center text-xs text-neutral-500">
                          No notifications yet.
                        </p>
                      ) : (
                        notifications.map((n) => (
                          <button
                            key={n.id}
                            type="button"
                            onClick={() => handleNotificationClick(n)}
                            className={`block w-full px-4 py-3 text-left transition hover:bg-[#FAF8F5] ${
                              !n.isRead ? "bg-[#FDF8EE]" : ""
                            }`}
                          >
                            <p className="text-xs font-semibold text-[#090E1A]">{n.title}</p>
                            <p className="mt-0.5 text-[11px] text-neutral-500 line-clamp-2">
                              {n.body}
                            </p>
                          </button>
                        ))
                      )}
                    </div>
                  </div>
                )}
              </div>

              <Link
                href="/profile"
                title="Profile & Settings"
                className="hidden md:inline-flex items-center gap-2 rounded-lg border border-white/15 bg-white/5 px-3 py-1.5 text-xs font-medium text-white hover:border-[#B17C27]"
              >
                <span className="flex h-5 w-5 items-center justify-center rounded-md bg-[#B17C27] text-[10px] font-bold text-[#090E1A]">
                  {user.name[0]}
                </span>
                {user.name.split(" ")[0]}
              </Link>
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

          <button
            type="button"
            onClick={() => setMobileMenuOpen((o) => !o)}
            aria-label={mobileMenuOpen ? "Close menu" : "Open menu"}
            className="inline-flex sm:hidden rounded-full border border-white/15 p-2 text-neutral-200 hover:bg-white/10"
          >
            {mobileMenuOpen ? <X className="h-4 w-4" /> : <Menu className="h-4 w-4" />}
          </button>
        </nav>
      </div>

      {/* Mobile Navigation & Search Drawer */}
      {mobileMenuOpen && (
        <div className="border-t border-white/10 bg-[#090E1A] px-4 py-4 sm:hidden space-y-3">
          <form onSubmit={handleSearch} className="relative w-full">
            <input
              type="search"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Search products, stores, categories..."
              className="w-full rounded-full bg-white/10 py-2 pl-4 pr-10 text-sm text-white placeholder:text-neutral-300 focus:bg-white focus:text-[#090E1A] focus:outline-none"
            />
            <Search className="absolute right-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-[#B17C27]" />
          </form>

          <div className="flex flex-col gap-1 text-xs font-medium">
            <Link
              href="/search"
              onClick={() => setMobileMenuOpen(false)}
              className="rounded-xl px-3 py-2.5 text-neutral-200 hover:bg-white/10"
            >
              Browse Marketplace
            </Link>
            <Link
              href="/reels"
              onClick={() => setMobileMenuOpen(false)}
              className="rounded-xl px-3 py-2.5 font-semibold text-[#B17C27] hover:bg-white/10"
            >
              Reels &amp; Stories
            </Link>
            {user && (
              <>
                <Link
                  href="/orders"
                  onClick={() => setMobileMenuOpen(false)}
                  className="rounded-xl px-3 py-2.5 text-neutral-200 hover:bg-white/10"
                >
                  My Orders
                </Link>
                <Link
                  href="/profile"
                  onClick={() => setMobileMenuOpen(false)}
                  className="rounded-xl px-3 py-2.5 text-neutral-200 hover:bg-white/10"
                >
                  Profile &amp; Settings
                </Link>
              </>
            )}
            {(!user || user.role === "vendor") && (
              <Link
                href="/vendor"
                onClick={() => setMobileMenuOpen(false)}
                className="rounded-xl px-3 py-2.5 text-neutral-200 hover:bg-white/10"
              >
                Vendor Portal
              </Link>
            )}
            {user?.role === "admin" && (
              <Link
                href="/admin"
                onClick={() => setMobileMenuOpen(false)}
                className="rounded-xl px-3 py-2.5 text-neutral-200 hover:bg-white/10"
              >
                Admin Console
              </Link>
            )}
            {(user?.role === "support" || user?.role === "admin") && (
              <Link
                href="/support"
                onClick={() => setMobileMenuOpen(false)}
                className="rounded-xl px-3 py-2.5 text-neutral-200 hover:bg-white/10"
              >
                Support Desk
              </Link>
            )}
          </div>
        </div>
      )}
    </header>
  );
}
