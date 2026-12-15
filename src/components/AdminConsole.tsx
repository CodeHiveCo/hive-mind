"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import Image from "next/image";
import {
  LayoutDashboard,
  Headphones,
  Store,
  LogOut,
  ShieldAlert,
  Download,
  Search,
  ExternalLink,
  Bell,
  HelpCircle,
  ArrowRight,
  Film,
} from "lucide-react";
import {
  DEMO_ORDERS,
  DEMO_PRODUCTS,
  DEMO_VENDORS,
  type DemoVendor,
  type DemoProduct,
} from "@/lib/demo-data";
import { formatNaira } from "@/lib/format";
import { HeroEntrance, RevealSection, StaggerGrid } from "@/components/MotionPrimitives";

interface AdminVendorRow extends DemoVendor {
  storeSlug?: string | null;
  storePublished?: boolean;
  productCount?: number;
  gmvKobo?: number;
  planCode?: string;
}

type AdminTab = "overview" | "vendors" | "reels";

interface ReelReportRow {
  id: string;
  storyId: string;
  reason: string;
  details: string | null;
  status: string;
  createdAt: string;
  reporterName: string;
  storyCaption: string;
  storyMediaUrl: string;
  storyMediaType: string;
  storyStatus: string;
  vendorName: string;
}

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
  const [reelReports, setReelReports] = useState<ReelReportRow[]>([]);

  useEffect(() => {
    fetch("/api/admin/reels")
      .then((r) => (r.ok ? r.json() : null))
      .then((data) => {
        if (data && Array.isArray(data.reports)) setReelReports(data.reports);
      })
      .catch(() => {});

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
    <div className="flex min-h-screen bg-african-roots-light text-[#090E1A]">
      {/* Warm Stone Sidebar with African Root Lines */}
      <aside className="hidden w-64 shrink-0 flex-col justify-between border-r border-[#B17C27]/20 bg-african-roots-stone p-6 lg:flex">
        <div>
          <Link href="/" className="block px-2">
            <span className="text-xl font-bold tracking-tight text-[#090E1A]">
              HiveMind<span className="text-[#B17C27]">.</span>
            </span>
          </Link>

          <p className="mt-8 px-3 text-[10px] font-semibold uppercase tracking-wider text-neutral-400">
            Platform
          </p>
          <nav className="mt-2 space-y-1.5 text-xs font-semibold">
            <button
              type="button"
              onClick={() => setTab("overview")}
              className={`flex w-full items-center gap-3 rounded-lg px-3.5 py-2.5 transition ${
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
              className={`flex w-full items-center justify-between rounded-lg px-3.5 py-2.5 transition ${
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
                <span className="text-[11px] font-bold text-[#B17C27]">
                  {pendingVendorsCount}
                </span>
              )}
            </button>

            <button
              type="button"
              onClick={() => setTab("reels")}
              className={`flex w-full items-center justify-between rounded-lg px-3.5 py-2.5 transition ${
                tab === "reels"
                  ? "bg-[#090E1A] text-white"
                  : "text-neutral-600 hover:bg-white hover:text-[#090E1A]"
              }`}
            >
              <span className="flex items-center gap-3">
                <Film className={`h-4 w-4 ${tab === "reels" ? "text-[#B17C27]" : ""}`} />
                Reels Moderation
              </span>
              {reelReports.filter((r) => r.status === "open").length > 0 && (
                <span className="text-[11px] font-bold text-[#B17C27]">
                  {reelReports.filter((r) => r.status === "open").length}
                </span>
              )}
            </button>
          </nav>

          <p className="mt-7 px-3 text-[10px] font-semibold uppercase tracking-wider text-neutral-400">
            Operations
          </p>
          <nav className="mt-2 space-y-1.5 text-xs font-semibold">
            <Link
              href="/support"
              className="flex items-center justify-between rounded-lg px-3.5 py-2.5 text-neutral-600 hover:bg-white hover:text-[#090E1A]"
            >
              <span className="flex items-center gap-3">
                <Headphones className="h-4 w-4" />
                Support Desk
              </span>
              {escalatedCount > 0 && (
                <span className="text-[11px] font-bold text-[#B17C27]">
                  {escalatedCount}
                </span>
              )}
            </Link>

            <Link
              href="/"
              className="flex items-center gap-3 rounded-lg px-3.5 py-2.5 text-neutral-600 hover:bg-white hover:text-[#090E1A]"
            >
              <LogOut className="h-4 w-4" />
              Back to Marketplace
            </Link>
          </nav>
        </div>

        <div className="rounded-xl border border-neutral-200 bg-white p-4">
          <div className="mb-2 flex items-center gap-2 text-[#090E1A]">
            <HelpCircle className="h-4 w-4 text-[#B17C27]" />
            <p className="text-xs font-bold">Escalations Desk</p>
          </div>
          <p className="text-[11px] text-neutral-500">
            {escalatedCount > 0
              ? `${escalatedCount} escalated case(s) waiting.`
              : "Review support tickets & disputes."}
          </p>
          <Link
            href="/support"
            className="mt-3 inline-flex w-full items-center justify-center rounded-lg bg-[#090E1A] py-2 text-[11px] font-semibold text-white hover:bg-[#141c30]"
          >
            Open Support →
          </Link>
        </div>
      </aside>

      {/* Main Content */}
      <div className="flex-1 overflow-x-hidden">
        <header className="flex flex-wrap items-center justify-between gap-4 border-b border-neutral-200 bg-white px-6 py-4">
          <div className="flex items-center gap-6">
            <h1 className="text-lg font-bold text-[#090E1A]">
              {tab === "vendors" ? "Vendor Management" : "Marketplace Oversight"}
            </h1>
            <div className="relative hidden sm:block w-64">
              <input
                value={globalSearch}
                onChange={(e) => setGlobalSearch(e.target.value)}
                placeholder="Search vendors or listings..."
                className="w-full rounded-lg border border-neutral-200 bg-[#F4F4F5] py-2 pl-3.5 pr-9 text-xs text-[#090E1A] placeholder:text-neutral-400 focus:bg-white focus:outline-none focus:ring-1 focus:ring-[#090E1A]"
              />
              <Search className="absolute right-3 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-neutral-400" />
            </div>
          </div>

          <div className="flex items-center gap-3">
            <button
              type="button"
              onClick={exportVendorsCsv}
              className="inline-flex items-center gap-1.5 rounded-lg border border-neutral-200 px-3.5 py-2 text-xs font-semibold text-[#090E1A] hover:bg-[#F4F4F5]"
            >
              <Download className="h-3.5 w-3.5 text-[#B17C27]" />
              Export CSV
            </button>
            <Link
              href="/support"
              className="relative rounded-lg border border-neutral-200 p-2 text-neutral-600 hover:bg-[#F4F4F5]"
              aria-label="Escalations"
            >
              <Bell className="h-4 w-4" />
              {escalatedCount > 0 && (
                <span className="absolute right-1.5 top-1.5 h-2 w-2 rounded-full bg-[#B17C27]" />
              )}
            </Link>
            <div className="flex items-center gap-2 pl-1">
              <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-[#090E1A] text-xs font-bold text-[#B17C27]">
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
            className={`rounded-lg px-3.5 py-1.5 text-xs font-semibold ${
              tab === "overview" ? "bg-[#090E1A] text-white" : "bg-[#F4F4F5] text-neutral-600"
            }`}
          >
            Oversight
          </button>
          <button
            type="button"
            onClick={() => setTab("vendors")}
            className={`rounded-lg px-3.5 py-1.5 text-xs font-semibold ${
              tab === "vendors" ? "bg-[#090E1A] text-white" : "bg-[#F4F4F5] text-neutral-600"
            }`}
          >
            Vendors
          </button>
          <Link
            href="/support"
            className="rounded-lg bg-[#F4F4F5] px-3.5 py-1.5 text-xs font-semibold text-neutral-600"
          >
            Support
          </Link>
        </div>

        <div className="p-6 sm:p-8 space-y-8">
          {/* Editorial Hero Banner */}
          <HeroEntrance>
            <div
              data-hero-item
              className="grid grid-cols-1 items-center gap-6 overflow-hidden rounded-2xl bg-[#090E1A] p-7 text-white lg:grid-cols-12"
            >
              <div className="lg:col-span-8">
                <p className="text-xs font-semibold uppercase tracking-widest text-[#B17C27]">
                  Platform Governance
                </p>
                <h2 className="mt-2 text-2xl font-bold tracking-tight">
                  Marketplace Health & Vendor Operations
                </h2>
                <p className="mt-2 max-w-xl text-xs leading-relaxed text-neutral-300 sm:text-sm">
                  Approve new storefronts, moderate catalog listings, and monitor 7.5% platform
                  commissions across all active vendors.
                </p>
                <div className="mt-5">
                  <button
                    type="button"
                    onClick={() => setTab("vendors")}
                    className="inline-flex items-center gap-2 rounded-lg bg-[#B17C27] px-5 py-2.5 text-xs font-semibold text-white hover:bg-[#996a1f]"
                  >
                    Review Vendors
                    <ArrowRight className="h-3.5 w-3.5" />
                  </button>
                </div>
              </div>
              <div className="relative hidden h-40 overflow-hidden rounded-xl lg:block lg:col-span-4">
                <Image
                  src="/images/hero-interior.jpg"
                  alt="HiveMind curated commerce"
                  fill
                  sizes="300px"
                  className="object-cover"
                />
              </div>
            </div>
          </HeroEntrance>

          {/* Clean Filter Tabs */}
          <div className="flex flex-wrap items-center justify-between gap-4 border-b border-neutral-200 pb-4">
            <div className="flex flex-wrap gap-2">
              {["all", "pending", "approved", "suspended"].map((st) => (
                <button
                  key={st}
                  type="button"
                  onClick={() => {
                    setVendorStatusFilter(st);
                    if (st !== "all") setTab("vendors");
                  }}
                  className={`rounded-lg px-4 py-2 text-xs font-semibold capitalize transition ${
                    vendorStatusFilter === st
                      ? "bg-[#090E1A] text-white"
                      : "border border-neutral-200 bg-white text-neutral-600 hover:text-[#090E1A]"
                  }`}
                >
                  {st === "all" ? "All Vendors" : st}
                </button>
              ))}
            </div>
          </div>

          {/* 3-Card Metric & Spotlight Row */}
          <StaggerGrid className="grid grid-cols-1 gap-5 md:grid-cols-12">
            <div className="flex flex-col justify-between rounded-2xl bg-[#F4F4F5] p-6 md:col-span-3">
              <p className="text-xs font-semibold uppercase tracking-wider text-neutral-500">
                Tracked GMV
              </p>
              <div className="mt-6">
                <p className="text-2xl font-bold text-[#090E1A]">{formatNaira(totalGmv)}</p>
                <p className="mt-1 text-xs text-neutral-500">
                  {vendors.length} registered vendors
                </p>
              </div>
            </div>

            <div className="flex flex-col justify-between rounded-2xl bg-[#FDF8EE] border border-[#B17C27]/20 p-6 md:col-span-3">
              <p className="text-xs font-semibold uppercase tracking-wider text-[#B17C27]">
                Platform Revenue
              </p>
              <div className="mt-6">
                <p className="text-2xl font-bold text-[#090E1A]">
                  {formatNaira(totalCommission)}
                </p>
                <p className="mt-1 text-xs text-neutral-600">
                  {products.filter((p) => p.status === "flagged").length} flagged listings
                </p>
              </div>
            </div>

            <div className="flex items-center justify-between gap-5 rounded-2xl bg-[#F4F4F5] p-6 md:col-span-6">
              <div className="flex flex-col justify-between h-full">
                <div>
                  <p className="text-xs font-semibold uppercase tracking-wider text-neutral-500">
                    Storefront Spotlight
                  </p>
                  <h3 className="mt-2 text-base font-bold text-[#090E1A]">
                    {vendors[0]?.businessName ?? "Zuri Lagos Atelier"}
                  </h3>
                  <p className="mt-1 text-xs text-neutral-600">
                    {pendingVendorsCount > 0
                      ? `${pendingVendorsCount} vendor application waiting for review.`
                      : "All vendor applications are up to date."}
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => setTab("vendors")}
                  className="mt-4 inline-flex w-fit items-center gap-2 rounded-lg bg-[#090E1A] px-4 py-2 text-xs font-semibold text-white hover:bg-[#141c30]"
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
          </StaggerGrid>

          {tab === "vendors" ? (
            <RevealSection className="grid grid-cols-1 gap-6 xl:grid-cols-3">
              <section className="overflow-hidden rounded-2xl border border-neutral-200 bg-white xl:col-span-2">
                <div className="overflow-x-auto">
                  <table className="w-full text-left text-xs">
                    <thead className="border-b border-neutral-200 bg-[#F4F4F5] text-neutral-500">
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
                              ? "bg-[#FAF8F5]"
                              : "hover:bg-[#FAF8F5]/60"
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
                          <td className="px-6 py-4 font-semibold capitalize text-[#090E1A]">
                            {v.status}
                          </td>
                          <td className="px-6 py-4 text-right">
                            <button
                              type="button"
                              onClick={(e) => {
                                e.stopPropagation();
                                updateVendorStatus(v.id, "approved");
                              }}
                              className="rounded-lg bg-[#090E1A] px-3 py-1.5 text-[11px] font-semibold text-white"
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

              <aside className="h-fit rounded-2xl border border-neutral-200 bg-[#F4F4F5] p-6 space-y-5">
                {selectedVendor ? (
                  <>
                    <div className="border-b border-neutral-200 pb-4">
                      <p className="text-[11px] font-semibold uppercase tracking-wide text-[#B17C27]">
                        Vendor Inspector
                      </p>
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
                      <div className="rounded-xl bg-white p-3.5 border border-neutral-200">
                        <p className="text-neutral-500">Storefront</p>
                        <p className="mt-1 font-semibold text-[#090E1A]">
                          {selectedVendor.storePublished ? "Published" : "Unpublished"}
                        </p>
                      </div>
                      <div className="rounded-xl bg-white p-3.5 border border-neutral-200">
                        <p className="text-neutral-500">Vendor GMV</p>
                        <p className="mt-1 font-semibold text-[#090E1A]">
                          {formatNaira(selectedVendor.gmvKobo ?? 0)}
                        </p>
                      </div>
                    </div>

                    {selectedVendor.storeSlug && selectedVendor.storePublished && (
                      <Link
                        href={`/store/${selectedVendor.storeSlug}`}
                        target="_blank"
                        className="inline-flex w-full items-center justify-center gap-1.5 rounded-lg border border-neutral-200 bg-white py-2.5 text-xs font-semibold text-[#090E1A] hover:bg-[#FAF8F5]"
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
                        className="rounded-lg bg-[#090E1A] py-2 text-[11px] font-semibold text-white hover:bg-[#141c30]"
                      >
                        Approve
                      </button>
                      <button
                        type="button"
                        onClick={() => updateVendorStatus(selectedVendor.id, "rejected")}
                        className="rounded-lg border border-neutral-200 bg-white py-2 text-[11px] font-semibold text-neutral-700"
                      >
                        Reject
                      </button>
                      <button
                        type="button"
                        onClick={() => updateVendorStatus(selectedVendor.id, "suspended")}
                        className="rounded-lg border border-red-200 bg-white py-2 text-[11px] font-semibold text-red-600"
                      >
                        Suspend
                      </button>
                    </div>
                  </>
                ) : (
                  <p className="text-xs text-neutral-500">Select a vendor to inspect.</p>
                )}
              </aside>
            </RevealSection>
          ) : (
            <RevealSection>
              <section className="overflow-hidden rounded-2xl border border-neutral-200 bg-white">
                <div className="overflow-x-auto">
                  <table className="w-full text-left text-xs">
                    <thead className="border-b border-neutral-200 bg-[#F4F4F5] text-neutral-500">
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
                        <tr key={p.id} className="hover:bg-[#FAF8F5]">
                          <td className="px-6 py-3.5">
                            <div className="flex items-center gap-3">
                              <div className="relative h-10 w-10 shrink-0 overflow-hidden rounded-lg bg-[#F4F4F5]">
                                <Image
                                  src={p.images?.[0] || "/images/products/adire-set.jpg"}
                                  alt={p.title}
                                  fill
                                  sizes="40px"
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
                          <td className="px-6 py-3.5 font-semibold capitalize text-[#090E1A]">
                            {p.status}
                          </td>
                          <td className="px-6 py-3.5 text-right">
                            <button
                              type="button"
                              onClick={() => toggleFlagProduct(p.id)}
                              className={`inline-flex items-center gap-1 rounded-lg px-3 py-1.5 text-[11px] font-semibold ${
                                p.status === "flagged"
                                  ? "bg-[#B17C27] text-white"
                                  : "border border-neutral-200 text-neutral-700 hover:bg-[#F4F4F5]"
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
            </RevealSection>
          )}

          {tab === "reels" && (
            <section className="overflow-hidden rounded-2xl border border-neutral-200 bg-white">
              <div className="flex items-center justify-between border-b border-neutral-200 px-6 py-4">
                <div>
                  <h2 className="text-sm font-bold text-[#090E1A]">
                    Reported Reels &amp; Stories Moderation
                  </h2>
                  <p className="text-xs text-neutral-500">
                    Review community reports and remove policy-violating reels with audit logging.
                  </p>
                </div>
              </div>

              {reelReports.length === 0 ? (
                <div className="p-10 text-center text-xs text-neutral-500">
                  No reported reels in the moderation queue.
                </div>
              ) : (
                <div className="overflow-x-auto">
                  <table className="w-full text-left text-xs">
                    <thead className="bg-[#F4F4F5] text-neutral-500">
                      <tr>
                        <th className="px-6 py-3 font-semibold">Vendor &amp; Caption</th>
                        <th className="px-6 py-3 font-semibold">Reason</th>
                        <th className="px-6 py-3 font-semibold">Reporter</th>
                        <th className="px-6 py-3 font-semibold">Status</th>
                        <th className="px-6 py-3 text-right font-semibold">Moderation</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-neutral-200">
                      {reelReports.map((rep) => (
                        <tr key={rep.id} className="hover:bg-[#F4F4F5]/60">
                          <td className="px-6 py-3.5 max-w-xs">
                            <p className="font-semibold text-[#090E1A]">{rep.vendorName}</p>
                            <p className="truncate text-neutral-500">{rep.storyCaption}</p>
                          </td>
                          <td className="px-6 py-3.5">
                            <p className="font-semibold capitalize text-[#090E1A]">{rep.reason}</p>
                            {rep.details && (
                              <p className="text-[11px] text-neutral-500">{rep.details}</p>
                            )}
                          </td>
                          <td className="px-6 py-3.5 text-neutral-600">{rep.reporterName}</td>
                          <td className="px-6 py-3.5 font-semibold capitalize text-[#090E1A]">
                            {rep.status}
                          </td>
                          <td className="px-6 py-3.5 text-right space-x-2">
                            {rep.status === "open" ? (
                              <>
                                <button
                                  type="button"
                                  onClick={async () => {
                                    const res = await fetch("/api/admin/reels", {
                                      method: "PATCH",
                                      headers: { "Content-Type": "application/json" },
                                      body: JSON.stringify({
                                        reportId: rep.id,
                                        action: "dismiss",
                                      }),
                                    });
                                    if (res.ok) {
                                      setReelReports((prev) =>
                                        prev.map((r) =>
                                          r.id === rep.id ? { ...r, status: "dismissed" } : r
                                        )
                                      );
                                    }
                                  }}
                                  className="rounded-lg border border-neutral-200 px-3 py-1.5 text-[11px] font-semibold text-neutral-700 hover:bg-[#F4F4F5]"
                                >
                                  Dismiss
                                </button>
                                <button
                                  type="button"
                                  onClick={async () => {
                                    const res = await fetch("/api/admin/reels", {
                                      method: "PATCH",
                                      headers: { "Content-Type": "application/json" },
                                      body: JSON.stringify({
                                        reportId: rep.id,
                                        action: "remove_reel",
                                      }),
                                    });
                                    if (res.ok) {
                                      setReelReports((prev) =>
                                        prev.map((r) =>
                                          r.storyId === rep.storyId
                                            ? { ...r, status: "actioned" }
                                            : r
                                        )
                                      );
                                    }
                                  }}
                                  className="rounded-lg bg-red-600 px-3 py-1.5 text-[11px] font-semibold text-white hover:bg-red-700"
                                >
                                  Remove Reel
                                </button>
                              </>
                            ) : (
                              <span className="text-[11px] text-neutral-400">Reviewed</span>
                            )}
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )}
            </section>
          )}
        </div>
      </div>
    </div>
  );
}
