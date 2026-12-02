"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import Image from "next/image";
import {
  LayoutDashboard,
  Headphones,
  Store,
  LogOut,
  CheckCircle2,
  XCircle,
  ShieldAlert,
  Download,
  Search,
  ExternalLink,
  Bell,
  HelpCircle,
  ArrowRight,
} from "lucide-react";
import {
  DEMO_ORDERS,
  DEMO_PRODUCTS,
  DEMO_VENDORS,
  type DemoVendor,
  type DemoProduct,
} from "@/lib/demo-data";
import { formatNaira } from "@/lib/format";

interface AdminVendorRow extends DemoVendor {
  storeSlug?: string | null;
  storePublished?: boolean;
  productCount?: number;
  gmvKobo?: number;
  planCode?: string;
}

type AdminTab = "overview" | "vendors";

export function AdminConsole() {
  const [tab, setTab] = useState<AdminTab>("overview");
  const [vendors, setVendors] = useState<AdminVendorRow[]>(DEMO_VENDORS);
  const [products, setProducts] = useState<DemoProduct[]>(DEMO_PRODUCTS);
  const [selectedVendor, setSelectedVendor] = useState<AdminVendorRow | null>(null);
  const [globalSearch, setGlobalSearch] = useState("");
  const [vendorStatusFilter, setVendorStatusFilter] = useState<string>("all");
  const [totalGmv, setTotalGmv] = useState(
    DEMO_ORDERS.reduce((sum, o) => sum + o.totalKobo, 0)
  );
  const [totalCommission, setTotalCommission] = useState(
    DEMO_ORDERS.reduce((sum, o) => sum + o.items.reduce((s, i) => s + i.commissionKobo, 0), 0)
  );
  const [escalatedCount, setEscalatedCount] = useState(0);

  useEffect(() => {
    fetch("/api/admin/overview")
      .then((r) => (r.ok ? r.json() : null))
      .then((data) => {
        if (!data) return;
        if (Array.isArray(data.vendors)) {
          setVendors(data.vendors);
          if (data.vendors.length > 0) setSelectedVendor(data.vendors[0]);
        }
        if (Array.isArray(data.products)) setProducts(data.products);
        if (typeof data.totalGmvKobo === "number") setTotalGmv(data.totalGmvKobo);
        if (typeof data.totalCommissionKobo === "number") setTotalCommission(data.totalCommissionKobo);
        if (typeof data.escalatedCount === "number") setEscalatedCount(data.escalatedCount);
      })
      .catch(() => {});
  }, []);

  const updateVendorStatus = async (id: string, status: DemoVendor["status"]) => {
    setVendors((prev) =>
      prev.map((v) =>
        v.id === id
          ? { ...v, status, verified: status === "approved", storePublished: status === "approved" }
          : v
      )
    );
    if (selectedVendor?.id === id) {
      setSelectedVendor((prev) =>
        prev
          ? { ...prev, status, verified: status === "approved", storePublished: status === "approved" }
          : null
      );
    }
    await fetch("/api/admin/vendors", {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ vendorId: id, status }),
    });
  };

  const toggleFlagProduct = async (id: string) => {
    const target = products.find((p) => p.id === id);
    const nextStatus = target?.status === "flagged" ? "active" : "flagged";
    setProducts((prev) =>
      prev.map((p) => (p.id === id ? { ...p, status: nextStatus } : p))
    );
    await fetch("/api/admin/products", {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ productId: id, status: nextStatus }),
    });
  };

  const exportVendorsCsv = () => {
    const header = "Business Name,City,State,Plan,Products,Status\n";
    const rows = vendors
      .map(
        (v) =>
          `"${v.businessName}","${v.city}","${v.state}","${v.planCode ?? "free"}","${
            v.productCount ?? 0
          }","${v.status}"`
      )
      .join("\n");
    const blob = new Blob([header + rows], { type: "text/csv;charset=utf-8;" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = "hivemind-vendors-report.csv";
    a.click();
    URL.revokeObjectURL(url);
  };

  const filteredVendors = vendors.filter((v) => {
    if (vendorStatusFilter !== "all" && v.status !== vendorStatusFilter) return false;
    if (
      globalSearch &&
      !v.businessName.toLowerCase().includes(globalSearch.toLowerCase()) &&
      !v.city.toLowerCase().includes(globalSearch.toLowerCase())
    ) {
      return false;
    }
    return true;
  });

  const filteredProducts = products.filter(
    (p) =>
      !globalSearch ||
      p.title.toLowerCase().includes(globalSearch.toLowerCase()) ||
      p.storeName.toLowerCase().includes(globalSearch.toLowerCase())
  );

  const selectedVendorProducts = selectedVendor
    ? products.filter((p) => p.vendorId === selectedVendor.id)
    : [];

  const pendingVendorsCount = vendors.filter((v) => v.status === "pending").length;

  return (
    <div className="flex min-h-screen bg-[#FFFFFF] text-[#090E1A]">
      {/* Claude-Inspired Warm Stone Sidebar */}
      <aside className="hidden w-64 shrink-0 flex-col justify-between border-r border-neutral-200/80 bg-[#F7F6F3] p-5 lg:flex">
        <div>
          <Link href="/" className="block px-2">
            <span className="text-xl font-bold tracking-tight text-[#090E1A]">
              HiveMind<span className="text-[#B17C27]">.</span>
            </span>
          </Link>

          <p className="mt-7 px-3 text-[10px] font-semibold uppercase tracking-wider text-neutral-400">
            Platform
          </p>
          <nav className="mt-2 space-y-1 text-xs font-semibold">
            <button
              type="button"
              onClick={() => setTab("overview")}
              className={`flex w-full items-center gap-3 rounded-full px-4 py-2.5 transition ${
                tab === "overview"
                  ? "bg-[#090E1A] text-white"
                  : "text-neutral-600 hover:bg-white hover:text-[#090E1A]"
              }`}
            >
              <LayoutDashboard className={`h-4 w-4 ${tab === "overview" ? "text-[#B17C27]" : ""}`} />
              Marketplace Oversight
            </button>

            <button
              type="button"
              onClick={() => setTab("vendors")}
              className={`flex w-full items-center justify-between rounded-full px-4 py-2.5 transition ${
                tab === "vendors"
                  ? "bg-[#090E1A] text-white"
                  : "text-neutral-600 hover:bg-white hover:text-[#090E1A]"
              }`}
            >
              <span className="flex items-center gap-3">
                <Store className={`h-4 w-4 ${tab === "vendors" ? "text-[#B17C27]" : ""}`} />
                Vendor Management
              </span>
              {pendingVendorsCount > 0 && (
                <span className="rounded-full bg-[#B17C27] px-2 py-0.5 text-[10px] text-white">
                  {pendingVendorsCount}
                </span>
              )}
            </button>
          </nav>

          <p className="mt-6 px-3 text-[10px] font-semibold uppercase tracking-wider text-neutral-400">
            Operations
          </p>
          <nav className="mt-2 space-y-1 text-xs font-semibold">
            <Link
              href="/support"
              className="flex items-center justify-between rounded-full px-4 py-2.5 text-neutral-600 hover:bg-white hover:text-[#090E1A]"
            >
              <span className="flex items-center gap-3">
                <Headphones className="h-4 w-4" />
                Support Desk
              </span>
              {escalatedCount > 0 && (
                <span className="rounded-full bg-[#B17C27] px-2 py-0.5 text-[10px] text-white">
                  {escalatedCount}
                </span>
              )}
            </Link>

            <Link
              href="/"
              className="flex items-center gap-3 rounded-full px-4 py-2.5 text-neutral-600 hover:bg-white hover:text-[#090E1A]"
            >
              <LogOut className="h-4 w-4" />
              Back to Marketplace
            </Link>
          </nav>
        </div>

        {/* Claude Help Center Bottom Card */}
        <div className="rounded-2xl border border-neutral-200/80 bg-[#ECEAE4] p-4 text-center">
          <div className="mx-auto mb-2 flex h-8 w-8 items-center justify-center rounded-full bg-[#090E1A] text-[#B17C27]">
            <HelpCircle className="h-4 w-4" />
          </div>
          <p className="text-xs font-bold text-[#090E1A]">Escalations Desk</p>
          <p className="mt-1 text-[11px] text-neutral-600">
            {escalatedCount > 0
              ? `${escalatedCount} escalated case(s) waiting.`
              : "Review support tickets & disputes."}
          </p>
          <Link
            href="/support"
            className="mt-3 inline-flex items-center justify-center gap-1 rounded-full bg-[#090E1A] px-4 py-2 text-[11px] font-semibold text-white hover:bg-[#141c30]"
          >
            Open Support →
          </Link>
        </div>
      </aside>

      {/* Main Content */}
      <div className="flex-1 overflow-x-hidden">
        {/* Claude Top Bar */}
        <header className="flex flex-wrap items-center justify-between gap-4 border-b border-neutral-200/80 bg-white px-6 py-3.5">
          <div className="flex items-center gap-6">
            <h1 className="text-lg font-bold text-[#090E1A]">
              {tab === "vendors" ? "Vendor Management" : "Marketplace Oversight"}
            </h1>
            <div className="relative hidden sm:block w-64">
              <input
                value={globalSearch}
                onChange={(e) => setGlobalSearch(e.target.value)}
                placeholder="Search vendors or listings..."
                className="w-full rounded-full border border-neutral-200 bg-[#F7F6F3] py-1.5 pl-4 pr-9 text-xs text-[#090E1A] placeholder:text-neutral-400 focus:bg-white focus:outline-none focus:ring-1 focus:ring-[#090E1A]"
              />
              <Search className="absolute right-3 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-neutral-400" />
            </div>
          </div>

          <div className="flex items-center gap-3">
            <button
              type="button"
              onClick={exportVendorsCsv}
              className="inline-flex items-center gap-1.5 rounded-full border border-neutral-200 px-3.5 py-1.5 text-xs font-semibold text-[#090E1A] hover:bg-[#F7F6F3]"
            >
              <Download className="h-3.5 w-3.5 text-[#B17C27]" />
              Export CSV
            </button>
            <Link
              href="/support"
              className="relative rounded-full border border-neutral-200 p-2 text-neutral-600 hover:bg-[#F7F6F3]"
              aria-label="Escalations"
            >
              <Bell className="h-4 w-4" />
              {escalatedCount > 0 && (
                <span className="absolute right-1.5 top-1.5 h-2 w-2 rounded-full bg-[#B17C27]" />
              )}
            </Link>
            <div className="flex items-center gap-2">
              <div className="flex h-8 w-8 items-center justify-center rounded-full bg-[#090E1A] text-xs font-bold text-[#B17C27]">
                A
              </div>
              <div className="hidden md:block leading-tight">
                <p className="text-xs font-semibold text-[#090E1A]">Platform Admin</p>
                <p className="text-[10px] text-neutral-500">Code Hive</p>
              </div>
            </div>
          </div>
        </header>

        {/* Mobile Nav */}
        <div className="flex gap-2 border-b border-neutral-200 bg-white px-4 py-2.5 lg:hidden">
          <button
            type="button"
            onClick={() => setTab("overview")}
            className={`rounded-full px-3.5 py-1.5 text-xs font-semibold ${
              tab === "overview" ? "bg-[#090E1A] text-white" : "bg-[#F7F6F3] text-neutral-600"
            }`}
          >
            Oversight
          </button>
          <button
            type="button"
            onClick={() => setTab("vendors")}
            className={`rounded-full px-3.5 py-1.5 text-xs font-semibold ${
              tab === "vendors" ? "bg-[#090E1A] text-white" : "bg-[#F7F6F3] text-neutral-600"
            }`}
          >
            Vendors
          </button>
          <Link
            href="/support"
            className="rounded-full bg-[#F7F6F3] px-3.5 py-1.5 text-xs font-semibold text-neutral-600"
          >
            Support
          </Link>
        </div>

        <div className="p-6 space-y-6">
          {/* Claude Wide Top Hero Banner */}
          <div className="flex flex-wrap items-center justify-between gap-4 rounded-2xl bg-[#090E1A] p-6 text-white">
            <div>
              <h2 className="text-lg font-bold sm:text-xl">
                Platform Health & Governance
              </h2>
              <p className="mt-1 max-w-lg text-xs text-neutral-300">
                Approve new vendor storefronts, moderate marketplace listings, and monitor
                7.5% platform commissions across Nigeria.
              </p>
              <button
                type="button"
                onClick={() => setTab("vendors")}
                className="mt-4 inline-flex items-center gap-1.5 rounded-full bg-white px-4 py-2 text-xs font-semibold text-[#090E1A] hover:bg-neutral-100"
              >
                Review Vendors
              </button>
            </div>
            <div className="rounded-2xl bg-white px-5 py-3 text-center text-[#090E1A]">
              <p className="text-xl font-bold text-[#090E1A]">7.5%</p>
              <p className="text-[10px] font-semibold uppercase tracking-wide text-[#B17C27]">
                Commission
              </p>
            </div>
          </div>

          {/* Claude Filter Pills + 3-Card Spotlight Row */}
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="flex flex-wrap gap-2">
              {["all", "pending", "approved", "suspended"].map((st) => (
                <button
                  key={st}
                  type="button"
                  onClick={() => {
                    setVendorStatusFilter(st);
                    if (st !== "all") setTab("vendors");
                  }}
                  className={`rounded-full px-4 py-1.5 text-xs font-semibold capitalize transition ${
                    vendorStatusFilter === st
                      ? "bg-[#090E1A] text-white"
                      : "bg-[#F7F6F3] text-neutral-600 hover:text-[#090E1A]"
                  }`}
                >
                  {st === "all" ? "All Vendors" : st}
                </button>
              ))}
            </div>
          </div>

          <div className="grid grid-cols-1 gap-4 md:grid-cols-12">
            {/* Metric Card 1 */}
            <div className="flex flex-col justify-between rounded-2xl border border-neutral-200 bg-[#FAF9F7] p-5 md:col-span-3">
              <span className="w-fit rounded-full bg-white px-3 py-1 text-[11px] font-semibold text-[#090E1A] border border-neutral-200">
                Tracked GMV
              </span>
              <div className="mt-6">
                <p className="text-2xl font-bold text-[#090E1A]">{formatNaira(totalGmv)}</p>
                <p className="mt-1 text-xs text-neutral-500">
                  {vendors.length} registered vendors
                </p>
              </div>
            </div>

            {/* Metric Card 2 */}
            <div className="flex flex-col justify-between rounded-2xl border border-[#B17C27]/25 bg-[#FDF8EE] p-5 md:col-span-3">
              <span className="w-fit rounded-full bg-white px-3 py-1 text-[11px] font-semibold text-[#B17C27] border border-[#B17C27]/20">
                Platform Revenue
              </span>
              <div className="mt-6">
                <p className="text-2xl font-bold text-[#090E1A]">
                  {formatNaira(totalCommission)}
                </p>
                <p className="mt-1 text-xs text-neutral-600">
                  {products.filter((p) => p.status === "flagged").length} flagged listings
                </p>
              </div>
            </div>

            {/* Wide Spotlight Card (Claude 3rd Card) */}
            <div className="flex items-center justify-between gap-4 rounded-2xl border border-neutral-200 bg-[#F7F6F3] p-5 md:col-span-6">
              <div className="flex flex-col justify-between h-full">
                <div>
                  <span className="rounded-full bg-white px-3 py-1 text-[11px] font-semibold text-[#090E1A]">
                    Featured Storefront
                  </span>
                  <h3 className="mt-3 text-base font-bold text-[#090E1A]">
                    {vendors[0]?.businessName ?? "Zuri Lagos Atelier"}
                  </h3>
                  <p className="mt-1 text-xs text-neutral-500">
                    {pendingVendorsCount > 0
                      ? `${pendingVendorsCount} vendor application waiting for approval.`
                      : "All vendor applications are up to date."}
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => setTab("vendors")}
                  className="mt-4 inline-flex w-fit items-center gap-2 rounded-full bg-[#090E1A] px-4 py-2 text-xs font-semibold text-white hover:bg-[#141c30]"
                >
                  Open Vendor Directory
                  <ArrowRight className="h-3.5 w-3.5 text-[#B17C27]" />
                </button>
              </div>
              <div className="relative hidden h-28 w-28 shrink-0 overflow-hidden rounded-xl bg-white sm:block">
                <Image
                  src="/images/products/adire-set.jpg"
                  alt="Featured store product"
                  fill
                  sizes="112px"
                  className="object-cover"
                />
              </div>
            </div>
          </div>

          {tab === "vendors" ? (
            <div className="grid grid-cols-1 gap-6 xl:grid-cols-3">
              <section className="overflow-hidden rounded-2xl border border-neutral-200 bg-white xl:col-span-2">
                <div className="overflow-x-auto">
                  <table className="w-full text-left text-xs">
                    <thead className="border-b border-neutral-200 bg-[#F7F6F3] text-neutral-500">
                      <tr>
                        <th className="px-6 py-3.5 font-semibold">Business</th>
                        <th className="px-6 py-3.5 font-semibold">Plan</th>
                        <th className="px-6 py-3.5 font-semibold">Products</th>
                        <th className="px-6 py-3.5 font-semibold">Status</th>
                        <th className="px-6 py-3.5 text-right font-semibold">Action</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-neutral-200">
                      {filteredVendors.map((v) => (
                        <tr
                          key={v.id}
                          onClick={() => setSelectedVendor(v)}
                          className={`cursor-pointer transition ${
                            selectedVendor?.id === v.id
                              ? "bg-[#FAF9F7]"
                              : "hover:bg-[#FAF9F7]/60"
                          }`}
                        >
                          <td className="px-6 py-4">
                            <p className="font-semibold text-[#090E1A]">{v.businessName}</p>
                            <p className="text-[11px] text-neutral-500">
                              {v.city}, {v.state}
                            </p>
                          </td>
                          <td className="px-6 py-4 capitalize font-medium">
                            {v.planCode ?? "free"}
                          </td>
                          <td className="px-6 py-4">{v.productCount ?? 0}</td>
                          <td className="px-6 py-4">
                            <span className="rounded-full border border-neutral-200 bg-white px-2.5 py-1 text-[11px] font-semibold capitalize text-[#090E1A]">
                              {v.status}
                            </span>
                          </td>
                          <td className="px-6 py-4 text-right space-x-1.5">
                            <button
                              type="button"
                              onClick={(e) => {
                                e.stopPropagation();
                                updateVendorStatus(v.id, "approved");
                              }}
                              className="rounded-full bg-[#090E1A] px-3 py-1 text-[11px] font-semibold text-white"
                            >
                              Approve
                            </button>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </section>

              <aside className="h-fit rounded-2xl border border-neutral-200 bg-[#FAF9F7] p-5 space-y-5">
                {selectedVendor ? (
                  <>
                    <div className="border-b border-neutral-200 pb-4">
                      <span className="text-[11px] font-semibold uppercase tracking-wide text-[#B17C27]">
                        Vendor Inspector
                      </span>
                      <h2 className="mt-1 text-lg font-bold text-[#090E1A]">
                        {selectedVendor.businessName}
                      </h2>
                      <p className="text-xs text-neutral-500">
                        {selectedVendor.city}, {selectedVendor.state} • Plan:{" "}
                        <span className="capitalize font-semibold text-[#090E1A]">
                          {selectedVendor.planCode ?? "free"}
                        </span>
                      </p>
                    </div>

                    <div className="grid grid-cols-2 gap-3 text-xs">
                      <div className="rounded-xl bg-white p-3 border border-neutral-200">
                        <p className="text-neutral-500">Storefront</p>
                        <p className="mt-1 font-semibold text-[#090E1A]">
                          {selectedVendor.storePublished ? "Published" : "Unpublished"}
                        </p>
                      </div>
                      <div className="rounded-xl bg-white p-3 border border-neutral-200">
                        <p className="text-neutral-500">Vendor GMV</p>
                        <p className="mt-1 font-semibold text-[#090E1A]">
                          {formatNaira(selectedVendor.gmvKobo ?? 0)}
                        </p>
                      </div>
                    </div>

                    {selectedVendor.storeSlug && (
                      <Link
                        href={`/store/${selectedVendor.storeSlug}`}
                        target="_blank"
                        className="inline-flex w-full items-center justify-center gap-1.5 rounded-full border border-neutral-200 bg-white py-2 text-xs font-semibold text-[#090E1A] hover:bg-[#F7F6F3]"
                      >
                        View Public Storefront
                        <ExternalLink className="h-3.5 w-3.5 text-[#B17C27]" />
                      </Link>
                    )}

                    <div className="space-y-2">
                      <p className="text-xs font-bold text-[#090E1A]">
                        Vendor Listings ({selectedVendorProducts.length})
                      </p>
                      <div className="max-h-40 space-y-1.5 overflow-y-auto">
                        {selectedVendorProducts.map((p) => (
                          <div
                            key={p.id}
                            className="flex items-center justify-between rounded-lg border border-neutral-200 bg-white px-3 py-2 text-[11px]"
                          >
                            <span className="truncate font-medium text-[#090E1A]">{p.title}</span>
                            <span className="font-semibold">{formatNaira(p.priceKobo)}</span>
                          </div>
                        ))}
                      </div>
                    </div>

                    <div className="grid grid-cols-3 gap-2 border-t border-neutral-200 pt-4">
                      <button
                        type="button"
                        onClick={() => updateVendorStatus(selectedVendor.id, "approved")}
                        className="rounded-full bg-[#090E1A] py-2 text-[11px] font-semibold text-white hover:bg-[#141c30]"
                      >
                        Approve
                      </button>
                      <button
                        type="button"
                        onClick={() => updateVendorStatus(selectedVendor.id, "rejected")}
                        className="rounded-full border border-neutral-200 bg-white py-2 text-[11px] font-semibold text-neutral-700"
                      >
                        Reject
                      </button>
                      <button
                        type="button"
                        onClick={() => updateVendorStatus(selectedVendor.id, "suspended")}
                        className="rounded-full border border-red-200 bg-white py-2 text-[11px] font-semibold text-red-600"
                      >
                        Suspend
                      </button>
                    </div>
                  </>
                ) : (
                  <p className="text-xs text-neutral-500">Select a vendor to inspect.</p>
                )}
              </aside>
            </div>
          ) : (
            /* Claude Clean Table for Product Moderation + Vendor Queue */
            <section className="overflow-hidden rounded-2xl border border-neutral-200 bg-white">
              <div className="overflow-x-auto">
                <table className="w-full text-left text-xs">
                  <thead className="border-b border-neutral-200 bg-[#F7F6F3] text-neutral-500">
                    <tr>
                      <th className="px-6 py-3.5 font-semibold">Product</th>
                      <th className="px-6 py-3.5 font-semibold">Store</th>
                      <th className="px-6 py-3.5 font-semibold">Price</th>
                      <th className="px-6 py-3.5 font-semibold">Stock</th>
                      <th className="px-6 py-3.5 font-semibold">Status</th>
                      <th className="px-6 py-3.5 text-right font-semibold">Action</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-neutral-200">
                    {filteredProducts.map((p) => (
                      <tr key={p.id} className="hover:bg-[#FAF9F7]">
                        <td className="px-6 py-3.5">
                          <div className="flex items-center gap-3">
                            <div className="relative h-9 w-9 shrink-0 overflow-hidden rounded-lg bg-[#F7F6F3]">
                              <Image
                                src={p.images?.[0] || "/images/products/adire-set.jpg"}
                                alt={p.title}
                                fill
                                sizes="36px"
                                className="object-cover"
                              />
                            </div>
                            <div>
                              <p className="font-semibold text-[#090E1A]">{p.title}</p>
                              <p className="text-[11px] text-neutral-400">{p.categoryName}</p>
                            </div>
                          </div>
                        </td>
                        <td className="px-6 py-3.5 text-neutral-600">{p.storeName}</td>
                        <td className="px-6 py-3.5 font-semibold text-[#090E1A]">
                          {formatNaira(p.priceKobo)}
                        </td>
                        <td className="px-6 py-3.5 text-neutral-600">{p.stockQty} units</td>
                        <td className="px-6 py-3.5">
                          <span className="rounded-full bg-[#F7F6F3] px-2.5 py-1 text-[11px] font-semibold capitalize text-[#090E1A]">
                            {p.status}
                          </span>
                        </td>
                        <td className="px-6 py-3.5 text-right">
                          <button
                            type="button"
                            onClick={() => toggleFlagProduct(p.id)}
                            className={`inline-flex items-center gap-1 rounded-full px-3 py-1.5 text-[11px] font-semibold ${
                              p.status === "flagged"
                                ? "bg-[#B17C27] text-white"
                                : "border border-neutral-200 text-neutral-700 hover:bg-[#F7F6F3]"
                            }`}
                          >
                            <ShieldAlert className="h-3 w-3" />
                            {p.status === "flagged" ? "Unflag" : "Flag"}
                          </button>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </section>
          )}
        </div>
      </div>
    </div>
  );
}
