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

  if (isPortalOrAuth) {
    return <main className="min-h-screen flex-1">{children}</main>;
  }

  return (
    <>
      <Navbar />
      <main className="flex-1">{children}</main>
      <Footer />
    </>
  );
}
