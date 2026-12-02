import { Suspense } from "react";
import Link from "next/link";
import { Package } from "lucide-react";
import { db, isDatabaseConfigured } from "@/db";
import { orders } from "@/db/schema";
import { desc, eq } from "drizzle-orm";
import { getSession } from "@/lib/auth/session";
import { formatNaira } from "@/lib/format";

async function BuyerOrdersContent() {
  const session = await getSession();

  let userOrders: {
    id: string;
    totalKobo: number;
    status: string;
    paystackReference: string;
    createdAt: Date;
  }[] = [];

  if (session && isDatabaseConfigured()) {
    try {
      userOrders = await db
        .select({
          id: orders.id,
          totalKobo: orders.totalKobo,
          status: orders.status,
          paystackReference: orders.paystackReference,
          createdAt: orders.createdAt,
        })
        .from(orders)
        .where(eq(orders.buyerId, session.userId))
        .orderBy(desc(orders.createdAt));
    } catch {
      // Fallback
    }
  }

  return (
    <div className="mx-auto max-w-4xl px-4 py-10 sm:px-6 space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold text-[#090E1A]">My Orders</h1>
          <p className="text-xs text-neutral-500">
            Track your purchases and fulfillment updates across HiveMind stores.
          </p>
        </div>
        <Link
          href="/search"
          className="rounded-full bg-[#090E1A] px-4 py-2 text-xs font-semibold text-white hover:bg-[#141c30]"
        >
          Continue Shopping
        </Link>
      </div>

      {!session ? (
        <div className="rounded-2xl border border-neutral-200 bg-white p-8 text-center">
          <p className="text-sm font-semibold text-[#090E1A]">Sign in to view your orders</p>
          <Link
            href="/login"
            className="mt-4 inline-block rounded-full bg-[#090E1A] px-5 py-2 text-xs font-semibold text-white"
          >
            Sign In
          </Link>
        </div>
      ) : userOrders.length === 0 ? (
        <div className="rounded-2xl border border-neutral-200 bg-white p-10 text-center">
          <Package className="mx-auto h-10 w-10 text-neutral-300" />
          <p className="mt-3 text-sm font-semibold text-[#090E1A]">No orders placed yet</p>
          <p className="mt-1 text-xs text-neutral-500">
            Your completed checkouts will appear here with live tracking.
          </p>
        </div>
      ) : (
        <div className="space-y-3">
          {userOrders.map((order) => (
            <Link
              key={order.id}
              href={`/orders/${order.paystackReference}`}
              className="flex items-center justify-between rounded-2xl border border-neutral-200 bg-white p-5 transition hover:border-[#090E1A]"
            >
              <div>
                <p className="font-mono text-xs font-semibold text-[#090E1A]">
                  {order.paystackReference}
                </p>
                <p className="mt-1 text-xs text-neutral-500">
                  {order.createdAt.toLocaleDateString()}
                </p>
              </div>
              <div className="text-right">
                <p className="text-sm font-bold text-[#090E1A]">
                  {formatNaira(order.totalKobo)}
                </p>
                <span className="mt-1 inline-block rounded-full bg-[#F6F6F7] px-2.5 py-0.5 text-[11px] font-semibold capitalize text-[#090E1A]">
                  {order.status.replace("_", " ")}
                </span>
              </div>
            </Link>
          ))}
        </div>
      )}
    </div>
  );
}

export default function BuyerOrdersPage() {
  return (
    <Suspense fallback={<div className="mx-auto max-w-4xl px-4 py-10 text-sm text-neutral-500">Loading orders...</div>}>
      <BuyerOrdersContent />
    </Suspense>
  );
}
