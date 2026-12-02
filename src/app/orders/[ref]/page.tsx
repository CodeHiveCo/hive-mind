import { Suspense } from "react";
import Link from "next/link";
import { CheckCircle2, Package, Truck } from "lucide-react";
import { db, isDatabaseConfigured } from "@/db";
import { orders, orderItems, products, stores } from "@/db/schema";
import { eq } from "drizzle-orm";
import { formatNaira } from "@/lib/format";
import { ReportIssueButton } from "@/components/ReportIssueButton";

async function OrderConfirmationContent({
  params,
}: {
  params: Promise<{ ref: string }>;
}) {
  const { ref } = await params;

  let dbOrder: {
    status: string;
    totalKobo: number;
    items: { title: string; storeName: string; quantity: number; unitPriceKobo: number; fulfillmentStatus: string }[];
  } | null = null;

  if (isDatabaseConfigured()) {
    try {
      const [order] = await db
        .select()
        .from(orders)
        .where(eq(orders.paystackReference, ref));

      if (order) {
        const rows = await db
          .select({
            title: products.title,
            storeName: stores.name,
            quantity: orderItems.quantity,
            unitPriceKobo: orderItems.unitPriceKobo,
            fulfillmentStatus: orderItems.fulfillmentStatus,
          })
          .from(orderItems)
          .innerJoin(products, eq(orderItems.productId, products.id))
          .innerJoin(stores, eq(orderItems.vendorId, stores.vendorId))
          .where(eq(orderItems.orderId, order.id));

        dbOrder = {
          status: order.status,
          totalKobo: order.totalKobo,
          items: rows,
        };
      }
    } catch {
      // Fallback to static confirmation if DB unavailable
    }
  }

  return (
    <div className="mx-auto max-w-2xl px-4 py-14 sm:px-6">
      <div className="rounded-2xl border border-neutral-200 bg-white p-8 text-center">
        <CheckCircle2 className="mx-auto h-12 w-12 text-[#B17C27]" />
        <h1 className="mt-4 text-2xl font-bold text-[#090E1A]">Order Confirmed</h1>
        <p className="mt-2 text-sm text-neutral-600">
          Thank you for shopping on HiveMind Marketplace. Your payment reference is{" "}
          <span className="font-mono font-semibold text-[#090E1A]">{ref}</span>.
        </p>

        {dbOrder && (
          <div className="mt-6 rounded-xl border border-neutral-200 bg-[#F6F6F7] p-4 text-left text-xs">
            <div className="mb-2 flex justify-between font-semibold text-[#090E1A]">
              <span>Status: <span className="capitalize">{dbOrder.status.replace("_", " ")}</span></span>
              <span>Total: {formatNaira(dbOrder.totalKobo)}</span>
            </div>
            <div className="space-y-1.5 border-t border-neutral-200 pt-2">
              {dbOrder.items.map((item, idx) => (
                <div key={idx} className="flex justify-between text-neutral-600">
                  <span>{item.title} × {item.quantity} ({item.storeName})</span>
                  <span className="capitalize font-medium text-[#090E1A]">{item.fulfillmentStatus}</span>
                </div>
              ))}
            </div>
          </div>
        )}

        <div className="mt-8 grid grid-cols-3 gap-3 text-left text-xs">
          <div className="rounded-xl border border-[#090E1A] bg-[#090E1A] p-3 text-white">
            <CheckCircle2 className="h-4 w-4 text-[#B17C27]" />
            <p className="mt-1 font-semibold">Payment Verified</p>
            <p className="text-neutral-300">Paystack confirmed</p>
          </div>
          <div className="rounded-xl border border-neutral-200 bg-[#F6F6F7] p-3">
            <Package className="h-4 w-4 text-[#090E1A]" />
            <p className="mt-1 font-semibold text-[#090E1A]">Vendor Packing</p>
            <p className="text-neutral-500">Awaiting dispatch</p>
          </div>
          <div className="rounded-xl border border-neutral-200 bg-[#F6F6F7] p-3">
            <Truck className="h-4 w-4 text-neutral-400" />
            <p className="mt-1 font-semibold text-[#090E1A]">Out for Delivery</p>
            <p className="text-neutral-400">Pending pickup</p>
          </div>
        </div>

        <div className="mt-8 flex justify-center gap-3">
          <Link
            href="/search"
            className="rounded-full bg-[#090E1A] px-6 py-2.5 text-sm font-semibold text-white hover:bg-[#141c30]"
          >
            Continue Shopping
          </Link>
        </div>

        <ReportIssueButton orderRef={ref} />
      </div>
    </div>
  );
}

export default function OrderConfirmationPage({
  params,
}: {
  params: Promise<{ ref: string }>;
}) {
  return (
    <Suspense fallback={<div className="mx-auto max-w-2xl px-4 py-14 text-sm text-neutral-500">Loading order...</div>}>
      <OrderConfirmationContent params={params} />
    </Suspense>
  );
}
