import { NextResponse } from "next/server";
import { z } from "zod";
import { db, isDatabaseConfigured } from "@/db";
import { orderItems, orders, products, vendors } from "@/db/schema";
import { and, desc, eq } from "drizzle-orm";
import { getSession } from "@/lib/auth/session";
import { DEMO_ORDERS } from "@/lib/demo-data";

const updateFulfillmentSchema = z.object({
  orderItemId: z.string(),
  fulfillmentStatus: z.enum(["pending", "packed", "shipped", "delivered"]),
});

export async function GET() {
  const session = await getSession();
  if (!session || (session.role !== "vendor" && session.role !== "admin")) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  if (isDatabaseConfigured()) {
    try {
      const [vendor] = await db
        .select()
        .from(vendors)
        .where(eq(vendors.userId, session.userId));

      if (vendor) {
        const rows = await db
          .select({
            id: orderItems.id,
            orderId: orderItems.orderId,
            productTitle: products.title,
            quantity: orderItems.quantity,
            unitPriceKobo: orderItems.unitPriceKobo,
            commissionKobo: orderItems.commissionKobo,
            fulfillmentStatus: orderItems.fulfillmentStatus,
            orderStatus: orders.status,
            paystackReference: orders.paystackReference,
            createdAt: orders.createdAt,
          })
          .from(orderItems)
          .innerJoin(orders, eq(orderItems.orderId, orders.id))
          .innerJoin(products, eq(orderItems.productId, products.id))
          .where(eq(orderItems.vendorId, vendor.id))
          .orderBy(desc(orders.createdAt));

        return NextResponse.json({ items: rows });
      }
    } catch {
      // Fallback below
    }
  }

  return NextResponse.json({
    items: DEMO_ORDERS.flatMap((o) =>
      o.items.map((i, idx) => ({
        id: `${o.id}-${idx}`,
        orderId: o.id,
        productTitle: i.productTitle,
        quantity: i.quantity,
        unitPriceKobo: i.unitPriceKobo,
        commissionKobo: i.commissionKobo,
        fulfillmentStatus: i.fulfillmentStatus,
        orderStatus: o.status,
        paystackReference: o.paystackReference,
        createdAt: o.createdAt,
      }))
    ),
    mode: "demo",
  });
}

export async function PATCH(request: Request) {
  const session = await getSession();
  if (!session || (session.role !== "vendor" && session.role !== "admin")) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  try {
    const body = await request.json();
    const parsed = updateFulfillmentSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json({ error: "Invalid fulfillment status." }, { status: 400 });
    }

    if (isDatabaseConfigured()) {
      try {
        const [vendor] = await db
          .select()
          .from(vendors)
          .where(eq(vendors.userId, session.userId));

        if (vendor) {
          await db
            .update(orderItems)
            .set({ fulfillmentStatus: parsed.data.fulfillmentStatus })
            .where(
              and(
                eq(orderItems.id, parsed.data.orderItemId),
                eq(orderItems.vendorId, vendor.id)
              )
            );
          return NextResponse.json({ ok: true });
        }
      } catch {
        // Fallback
      }
    }

    return NextResponse.json({ ok: true, mode: "demo" });
  } catch {
    return NextResponse.json({ error: "Failed to update fulfillment." }, { status: 500 });
  }
}
