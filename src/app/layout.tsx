import { Suspense } from "react";
import type { Metadata } from "next";
import "./globals.css";
import { CartProvider } from "@/components/CartProvider";
import { AppShell } from "@/components/AppShell";

export const metadata: Metadata = {
  title: "HiveMind Marketplace | CMS-Powered Stores for Africa",
  description:
    "Discover products across verified Nigerian & African vendors, or launch your own CMS-powered online store with built-in payments and analytics.",
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html lang="en" className="h-full antialiased">
      <body className="min-h-full flex flex-col bg-white text-[#090E1A] font-sans">
        <CartProvider>
          <Suspense fallback={<main className="flex-1">{children}</main>}>
            <AppShell>{children}</AppShell>
          </Suspense>
        </CartProvider>
      </body>
    </html>
  );
}
