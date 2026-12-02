"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import {
  AlertTriangle,
  CheckCircle2,
  Headphones,
  LayoutDashboard,
  LogOut,
  Search,
  Send,
  User,
  ShoppingBag,
  Store,
} from "lucide-react";
import { DEMO_ORDERS, DEMO_TICKETS, DEMO_VENDORS, type DemoTicket } from "@/lib/demo-data";
import { formatNaira } from "@/lib/format";

interface SupportOrderContext {
  id: string;
  paystackReference: string;
  totalKobo: number;
  status: string;
}

interface SupportVendorContext {
  id: string;
  businessName: string;
  status: string;
}

const CANNED_REPLIES = [
  "We have confirmed with the vendor that your order is packed and awaiting dispatch pickup.",
  "Your Paystack payment has been verified. A tracking update will follow shortly.",
  "We are escalating this case to our Platform Admin team for priority review.",
];

export function SupportDesk() {
  const [tickets, setTickets] = useState<DemoTicket[]>(DEMO_TICKETS);
  const [orders, setOrders] = useState<SupportOrderContext[]>(
    DEMO_ORDERS.map((o) => ({
      id: o.id,
      paystackReference: o.paystackReference,
      totalKobo: o.totalKobo,
      status: o.status,
    }))
  );
  const [vendors, setVendors] = useState<SupportVendorContext[]>(DEMO_VENDORS);
  const [userRole, setUserRole] = useState<string>("support");
  const [selectedId, setSelectedId] = useState<string>(DEMO_TICKETS[0]?.id ?? "");
  const [search, setSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState<string>("all");
  const [contextLookup, setContextLookup] = useState("");
  const [reply, setReply] = useState("");
  const [isInternal, setIsInternal] = useState(true);

  useEffect(() => {
    fetch("/api/auth/me")
      .then((r) => (r.ok ? r.json() : null))
      .then((d) => {
        if (d?.user?.role) setUserRole(d.user.role);
      })
      .catch(() => {});

    fetch("/api/support/tickets")
      .then((r) => (r.ok ? r.json() : null))
      .then((data) => {
        if (!data) return;
        if (Array.isArray(data.tickets) && data.tickets.length > 0) {
          setTickets(data.tickets);
          setSelectedId(data.tickets[0].id);
        }
        if (Array.isArray(data.orders)) setOrders(data.orders);
        if (Array.isArray(data.vendors)) setVendors(data.vendors);
      })
      .catch(() => {});
  }, []);

  const filtered = tickets.filter((t) => {
    if (statusFilter !== "all" && t.status !== statusFilter) return false;
    const q = search.toLowerCase();
    return (
      t.subject.toLowerCase().includes(q) ||
      t.reporterName.toLowerCase().includes(q) ||
      (t.orderId ?? "").toLowerCase().includes(q)
    );
  });

  const selected = tickets.find((t) => t.id === selectedId) ?? filtered[0];

  const matchedOrders = orders.filter(
    (o) =>
      !contextLookup ||
      o.paystackReference.toLowerCase().includes(contextLookup.toLowerCase()) ||
      o.id.toLowerCase().includes(contextLookup.toLowerCase())
  );

  const matchedVendors = vendors.filter(
    (v) =>
      !contextLookup ||
      v.businessName.toLowerCase().includes(contextLookup.toLowerCase())
  );

  const handleSendNote = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selected || !reply.trim()) return;
    const body = reply.trim();
    setTickets((prev) =>
      prev.map((t) =>
        t.id === selected.id
          ? {
              ...t,
              messages: [
                ...t.messages,
                {
                  id: `msg-${Date.now()}`,
                  authorName: userRole === "admin" ? "Admin" : "Amaka (Support)",
                  isInternalNote: isInternal,
                  body,
                  createdAt: new Date().toISOString(),
                },
              ],
            }
          : t
      )
    );
    setReply("");
    await fetch("/api/support/tickets", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ ticketId: selected.id, body, isInternalNote: isInternal }),
    });
  };

  const updateTicketStatus = async (status: DemoTicket["status"]) => {
    if (!selected) return;
    setTickets((prev) =>
      prev.map((t) => (t.id === selected.id ? { ...t, status } : t))
    );
    await fetch("/api/support/tickets", {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ ticketId: selected.id, status }),
    });
  };

  const openCount = tickets.filter((t) => t.status === "open").length;
  const inProgressCount = tickets.filter((t) => t.status === "in_progress").length;
  const escalatedCount = tickets.filter((t) => t.status === "escalated").length;
  const resolvedCount = tickets.filter(
    (t) => t.status === "resolved" || t.status === "closed"
  ).length;

  return (
    <div className="flex min-h-screen bg-[#FAF8F5] text-[#090E1A]">
      {/* Sidebar — Preserves Admin Navigation when signed in as Admin */}
      <aside className="hidden w-64 shrink-0 flex-col justify-between bg-[#090E1A] p-5 text-white lg:flex">
        <div>
          <Link href="/" className="block px-2">
            <span className="text-lg font-bold tracking-tight text-white">
              HiveMind<span className="text-[#B17C27]">.</span>
            </span>
            <span className="block text-[11px] text-neutral-400">
              {userRole === "admin" ? "Admin Console" : "Support & Ops"}
            </span>
          </Link>

          <nav className="mt-8 space-y-1 text-xs font-semibold">
            {userRole === "admin" && (
              <Link
                href="/admin"
                className="flex items-center gap-3 rounded-xl px-3.5 py-2.5 text-neutral-300 hover:bg-white/10 hover:text-white"
              >
                <LayoutDashboard className="h-4 w-4" />
                Admin & Vendors
              </Link>
            )}

            <div className="flex items-center justify-between rounded-xl bg-[#B17C27] px-3.5 py-2.5 text-white">
              <span className="flex items-center gap-3">
                <Headphones className="h-4 w-4" />
                Support Desk
              </span>
              {escalatedCount > 0 && (
                <span className="rounded-full bg-white px-2 py-0.5 text-[10px] font-bold text-[#090E1A]">
                  {escalatedCount}
                </span>
              )}
            </div>
          </nav>
        </div>

        <Link
          href="/"
          className="flex items-center gap-2 px-3 py-2 text-xs font-medium text-neutral-400 hover:text-white"
        >
          <LogOut className="h-4 w-4" />
          Back to Marketplace
        </Link>
      </aside>

      <div className="flex-1 p-6 sm:p-8 space-y-6">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div>
            <p className="text-xs font-semibold uppercase tracking-wide text-[#B17C27]">
              Support & Operations Desk
            </p>
            <h1 className="text-2xl font-bold text-[#090E1A]">Case Management & Resolution</h1>
          </div>
          {userRole === "admin" && (
            <Link
              href="/admin"
              className="rounded-full border border-neutral-200 bg-white px-4 py-2 text-xs font-semibold text-[#090E1A] lg:hidden"
            >
              Admin Oversight
            </Link>
          )}
        </div>

        {/* Support KPI Row */}
        <div className="grid grid-cols-2 gap-4 lg:grid-cols-4">
          <div className="rounded-2xl border border-neutral-200 bg-white p-4">
            <p className="text-xs text-neutral-500">Open Cases</p>
            <p className="mt-1.5 text-2xl font-bold text-[#090E1A]">{openCount}</p>
          </div>
          <div className="rounded-2xl border border-neutral-200 bg-white p-4">
            <p className="text-xs text-neutral-500">In Progress</p>
            <p className="mt-1.5 text-2xl font-bold text-[#090E1A]">{inProgressCount}</p>
          </div>
          <div className="rounded-2xl border border-neutral-200 bg-white p-4">
            <p className="text-xs text-neutral-500">Escalated to Admin</p>
            <p className="mt-1.5 text-2xl font-bold text-[#B17C27]">{escalatedCount}</p>
          </div>
          <div className="rounded-2xl border border-neutral-200 bg-white p-4">
            <p className="text-xs text-neutral-500">Resolved</p>
            <p className="mt-1.5 text-2xl font-bold text-[#090E1A]">{resolvedCount}</p>
          </div>
        </div>

        {/* 3-Pane Support Workspace */}
        <div className="grid grid-cols-1 gap-6 xl:grid-cols-12">
          {/* Left: Searchable & Filterable Queue */}
          <div className="space-y-3 rounded-2xl border border-neutral-200 bg-white p-4 xl:col-span-4">
            <div className="relative">
              <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-neutral-400" />
              <input
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder="Search user, order ID, subject..."
                className="w-full rounded-full bg-[#F6F6F7] py-2 pl-9 pr-3 text-xs text-[#090E1A] focus:bg-white focus:outline-none focus:ring-1 focus:ring-[#090E1A]"
              />
            </div>

            <div className="flex flex-wrap gap-1.5">
              {["all", "open", "in_progress", "escalated", "resolved"].map((st) => (
                <button
                  key={st}
                  type="button"
                  onClick={() => setStatusFilter(st)}
                  className={`rounded-full px-2.5 py-1 text-[11px] font-semibold capitalize ${
                    statusFilter === st
                      ? "bg-[#090E1A] text-white"
                      : "bg-[#F6F6F7] text-neutral-600 hover:text-[#090E1A]"
                  }`}
                >
                  {st.replace("_", " ")}
                </button>
              ))}
            </div>

            <div className="space-y-2">
              {filtered.map((t) => (
                <button
                  key={t.id}
                  type="button"
                  onClick={() => setSelectedId(t.id)}
                  className={`w-full rounded-xl border p-3 text-left transition ${
                    selected?.id === t.id
                      ? "border-[#090E1A] bg-[#F6F6F7]"
                      : "border-neutral-200 hover:bg-[#F6F6F7]/50"
                  }`}
                >
                  <div className="flex items-center justify-between text-[11px]">
                    <span className="font-mono text-neutral-500">{t.id.slice(0, 8)}</span>
                    <div className="flex items-center gap-1.5">
                      <span className="rounded-full bg-[#B17C27]/15 px-2 py-0.5 text-[10px] font-semibold capitalize text-[#B17C27]">
                        {t.priority}
                      </span>
                      <span className="rounded-full border border-neutral-200 bg-white px-2 py-0.5 text-[10px] font-semibold capitalize text-[#090E1A]">
                        {t.status.replace("_", " ")}
                      </span>
                    </div>
                  </div>
                  <p className="mt-1.5 text-xs font-semibold text-[#090E1A]">{t.subject}</p>
                  <p className="mt-0.5 text-[11px] text-neutral-500">
                    {t.reporterName} • {t.vendorName ?? "Marketplace"}
                  </p>
                </button>
              ))}
            </div>
          </div>

          {/* Center: Conversation & Resolution */}
          <div className="rounded-2xl border border-neutral-200 bg-white p-6 xl:col-span-5">
            {selected ? (
              <div className="space-y-5">
                <div className="flex flex-wrap items-start justify-between gap-3 border-b border-neutral-200 pb-4">
                  <div>
                    <h2 className="text-base font-bold text-[#090E1A]">{selected.subject}</h2>
                    <p className="mt-1 text-xs text-neutral-500">
                      {selected.reporterName} ({selected.reporterEmail})
                    </p>
                  </div>
                  <div className="flex gap-2">
                    <button
                      type="button"
                      onClick={() => updateTicketStatus("escalated")}
                      className="inline-flex items-center gap-1 rounded-full border border-[#B17C27] px-3 py-1.5 text-xs font-semibold text-[#B17C27]"
                    >
                      <AlertTriangle className="h-3.5 w-3.5" />
                      Escalate
                    </button>
                    <button
                      type="button"
                      onClick={() => updateTicketStatus("resolved")}
                      className="inline-flex items-center gap-1 rounded-full bg-[#090E1A] px-3 py-1.5 text-xs font-semibold text-white hover:bg-[#141c30]"
                    >
                      <CheckCircle2 className="h-3.5 w-3.5 text-[#B17C27]" />
                      Resolve
                    </button>
                  </div>
                </div>

                <div className="max-h-72 space-y-3 overflow-y-auto pr-1">
                  {selected.messages.map((m) => (
                    <div
                      key={m.id}
                      className={`rounded-xl border p-3.5 text-xs ${
                        m.isInternalNote
                          ? "border-[#B17C27]/40 bg-[#B17C27]/5"
                          : "border-neutral-200 bg-[#F6F6F7]"
                      }`}
                    >
                      <div className="mb-1 font-semibold text-[#090E1A]">
                        {m.authorName}
                        {m.isInternalNote && " (Internal Note)"}
                      </div>
                      <p className="leading-relaxed text-neutral-700">{m.body}</p>
                    </div>
                  ))}
                </div>

                <div className="space-y-2 border-t border-neutral-200 pt-4">
                  <p className="text-[11px] font-semibold uppercase tracking-wide text-neutral-400">
                    Quick Responses
                  </p>
                  <div className="flex flex-wrap gap-1.5">
                    {CANNED_REPLIES.map((txt, idx) => (
                      <button
                        key={idx}
                        type="button"
                        onClick={() => setReply(txt)}
                        className="rounded-full bg-[#F6F6F7] px-3 py-1 text-[11px] font-medium text-[#090E1A] hover:bg-neutral-200"
                      >
                        Template {idx + 1}
                      </button>
                    ))}
                  </div>
                </div>

                <form onSubmit={handleSendNote} className="space-y-3">
                  <label className="inline-flex items-center gap-2 text-xs font-medium text-[#090E1A]">
                    <input
                      type="checkbox"
                      checked={isInternal}
                      onChange={(e) => setIsInternal(e.target.checked)}
                    />
                    Internal Support Note
                  </label>
                  <textarea
                    rows={3}
                    value={reply}
                    onChange={(e) => setReply(e.target.value)}
                    placeholder="Add resolution update or internal note..."
                    className="w-full rounded-xl bg-[#F6F6F7] p-3 text-sm text-[#090E1A] focus:bg-white focus:outline-none focus:ring-1 focus:ring-[#090E1A]"
                  />
                  <button
                    type="submit"
                    className="inline-flex items-center gap-1.5 rounded-full bg-[#090E1A] px-5 py-2 text-xs font-semibold text-white hover:bg-[#141c30]"
                  >
                    <Send className="h-3.5 w-3.5 text-[#B17C27]" />
                    Post Update
                  </button>
                </form>
              </div>
            ) : (
              <p className="text-sm text-neutral-500">Select a ticket to view details.</p>
            )}
          </div>

          {/* Right: User, Order & Vendor Context Lookup */}
          <div className="space-y-4 rounded-2xl border border-neutral-200 bg-white p-5 xl:col-span-3">
            <h3 className="text-sm font-bold text-[#090E1A]">Context & Record Lookup</h3>

            <div className="relative">
              <Search className="absolute left-3 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-neutral-400" />
              <input
                value={contextLookup}
                onChange={(e) => setContextLookup(e.target.value)}
                placeholder="Lookup order ref or vendor..."
                className="w-full rounded-full bg-[#F6F6F7] py-1.5 pl-8 pr-3 text-xs text-[#090E1A] focus:bg-white focus:outline-none focus:ring-1 focus:ring-[#090E1A]"
              />
            </div>

            {selected && (
              <div className="rounded-xl border border-neutral-200 bg-[#F6F6F7] p-3.5 text-xs space-y-1.5">
                <div className="flex items-center gap-1.5 font-bold text-[#090E1A]">
                  <User className="h-3.5 w-3.5 text-[#B17C27]" />
                  Reporter Context
                </div>
                <p className="font-medium text-[#090E1A]">{selected.reporterName}</p>
                <p className="text-neutral-500">{selected.reporterEmail}</p>
                <p className="text-neutral-500">
                  Order: <span className="font-mono text-[#090E1A]">{selected.orderId ?? "N/A"}</span>
                </p>
              </div>
            )}

            <div className="space-y-2">
              <p className="flex items-center gap-1.5 text-xs font-bold text-[#090E1A]">
                <ShoppingBag className="h-3.5 w-3.5 text-[#B17C27]" />
                Recent Orders ({matchedOrders.length})
              </p>
              <div className="space-y-1.5 max-h-36 overflow-y-auto">
                {matchedOrders.slice(0, 4).map((o) => (
                  <div
                    key={o.id}
                    className="flex items-center justify-between rounded-lg border border-neutral-200 px-3 py-2 text-[11px]"
                  >
                    <span className="font-mono font-medium text-[#090E1A] truncate max-w-[110px]">
                      {o.paystackReference}
                    </span>
                    <span className="font-semibold">{formatNaira(o.totalKobo)}</span>
                  </div>
                ))}
              </div>
            </div>

            <div className="space-y-2">
              <p className="flex items-center gap-1.5 text-xs font-bold text-[#090E1A]">
                <Store className="h-3.5 w-3.5 text-[#B17C27]" />
                Vendors ({matchedVendors.length})
              </p>
              <div className="space-y-1.5 max-h-36 overflow-y-auto">
                {matchedVendors.slice(0, 4).map((v) => (
                  <div
                    key={v.id}
                    className="flex items-center justify-between rounded-lg border border-neutral-200 px-3 py-2 text-[11px]"
                  >
                    <span className="font-medium text-[#090E1A] truncate">{v.businessName}</span>
                    <span className="capitalize text-neutral-500">{v.status}</span>
                  </div>
                ))}
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
