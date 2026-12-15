"use client";

import { usePathname } from "next/navigation";
import { Navbar } from "@/components/Navbar";
import { Footer } from "@/components/Footer";

const PORTAL_PREFIXES = ["/login", "/vendor", "/admin", "/support"];

export function AppShell({ children }: { children: React.ReactNode }) {
  const pathname = usePathname();
  const isPortalOrAuth = PORTAL_PREFIXES.some(
    (prefix) => pathname === prefix || pathname.startsWith(`${prefix}/`)
  );

  const isReels = pathname === "/reels" || pathname.startsWith("/reels/");

  if (isPortalOrAuth) {
    return <main className="min-h-screen flex-1">{children}</main>;
  }

  if (isReels) {
    return (
      <div className="flex h-dvh flex-col overflow-hidden bg-african-roots-dark">
        <Navbar />
        <main className="flex-1 overflow-hidden">{children}</main>
      </div>
    );
  }

  return (
    <>
      <Navbar />
      <main className="flex-1 bg-african-roots-light">{children}</main>
      <Footer />
    </>
  );
}
