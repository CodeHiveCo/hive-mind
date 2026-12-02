"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { ShieldCheck, Lock } from "lucide-react";
import { useCart } from "@/components/CartProvider";
import { formatNaira } from "@/lib/format";

export default function CheckoutPage() {
  const router = useRouter();
  const { items, subtotalKobo, clearCart } = useCart();
  const [fullName, setFullName] = useState("");
  const [email, setEmail] = useState("");
  const [phone, setPhone] = useState("");
  const [street, setStreet] = useState("");
  const [city, setCity] = useState("Lagos");
  const [state, setState] = useState("Lagos");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  const handleCheckout = async (e: React.FormEvent) => {
    e.preventDefault();
    if (items.length === 0) return;
    setError("");
    setLoading(true);

    const uniqueStores = Array.from(new Set(items.map((i) => i.storeSlug)));
    uniqueStores.forEach((storeSlug) => {
      fetch("/api/analytics/track", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ storeSlug, eventType: "checkout_start" }),
      }).catch(() => {});
    });

    try {
      const res = await fetch("/api/checkout", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          email,
          shippingAddress: { fullName, phone, street, city, state },
          items: items.map((i) => ({ productId: i.productId, quantity: i.quantity })),
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        setError(data.error ?? "Could not initialize checkout.");
        return;
      }

      clearCart();
      if (data.authorizationUrl) {
        window.location.href = data.authorizationUrl;
      } else {
        router.push(`/orders/${data.reference}`);
      }
    } catch {
      setError("Network error while initializing payment.");
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="mx-auto max-w-5xl px-4 py-10 sm:px-6">
      <h1 className="mb-6 text-2xl font-bold text-slate-900">Secure Checkout</h1>

      <div className="grid grid-cols-1 gap-8 lg:grid-cols-3">
        <form onSubmit={handleCheckout} className="space-y-4 lg:col-span-2 rounded-2xl border border-slate-200 bg-white p-6">
          <h2 className="text-base font-bold text-slate-900">Delivery Details</h2>

          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1">Full Name</label>
              <input
                required
                value={fullName}
                onChange={(e) => setFullName(e.target.value)}
                placeholder="Tunde Bakare"
                className="w-full rounded-lg border border-slate-200 px-3 py-2 text-sm focus:border-teal-600 focus:outline-none"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1">Email (for receipt)</label>
              <input
                type="email"
                required
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="tunde@example.ng"
                className="w-full rounded-lg border border-slate-200 px-3 py-2 text-sm focus:border-teal-600 focus:outline-none"
              />
            </div>
          </div>

          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1">Phone Number</label>
              <input
                required
                value={phone}
                onChange={(e) => setPhone(e.target.value)}
                placeholder="+234 803 000 0000"
                className="w-full rounded-lg border border-slate-200 px-3 py-2 text-sm focus:border-teal-600 focus:outline-none"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1">State</label>
              <input
                required
                value={state}
                onChange={(e) => setState(e.target.value)}
                className="w-full rounded-lg border border-slate-200 px-3 py-2 text-sm focus:border-teal-600 focus:outline-none"
              />
            </div>
          </div>

          <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
            <div className="sm:col-span-2">
              <label className="block text-xs font-medium text-slate-700 mb-1">Street Address</label>
              <input
                required
                value={street}
                onChange={(e) => setStreet(e.target.value)}
                placeholder="14 Admiralty Way, Lekki Phase 1"
                className="w-full rounded-lg border border-slate-200 px-3 py-2 text-sm focus:border-teal-600 focus:outline-none"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1">City</label>
              <input
                required
                value={city}
                onChange={(e) => setCity(e.target.value)}
                className="w-full rounded-lg border border-slate-200 px-3 py-2 text-sm focus:border-teal-600 focus:outline-none"
              />
            </div>
          </div>

          {error && (
            <p className="rounded-lg bg-red-50 px-3 py-2 text-xs font-medium text-red-700">
              {error}
            </p>
          )}

          <button
            type="submit"
            disabled={loading || items.length === 0}
            className="mt-2 flex w-full items-center justify-center gap-2 rounded-full bg-[#090E1A] py-3 text-sm font-semibold text-white hover:bg-[#141c30] disabled:opacity-50"
          >
            <Lock className="h-4 w-4" />
            {loading ? "Initializing Paystack..." : `Pay ${formatNaira(subtotalKobo)} with Paystack`}
          </button>
        </form>

        <div className="h-fit rounded-2xl border border-slate-200 bg-slate-50 p-6">
          <h2 className="text-base font-bold text-slate-900">Items ({items.length})</h2>
          <div className="mt-4 space-y-3 border-b border-slate-200 pb-4">
            {items.map((i) => (
              <div key={i.productId} className="flex justify-between text-xs">
                <span className="text-slate-600">
                  {i.title} × {i.quantity}
                </span>
                <span className="font-semibold text-slate-900">
                  {formatNaira(i.priceKobo * i.quantity)}
                </span>
              </div>
            ))}
          </div>
          <div className="mt-4 flex justify-between text-base font-bold text-slate-900">
            <span>Total</span>
            <span>{formatNaira(subtotalKobo)}</span>
          </div>
          <div className="mt-4 flex items-center gap-2 text-xs text-neutral-500">
            <ShieldCheck className="h-4 w-4 text-[#B17C27] shrink-0" />
            <span>256-bit SSL encrypted Paystack payment</span>
          </div>
        </div>
      </div>
    </div>
  );
}
