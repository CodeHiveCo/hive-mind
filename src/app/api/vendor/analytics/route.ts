import { NextResponse } from "next/server";
import { db, isDatabaseConfigured } from "@/db";
import { analyticsEvents, stores, vendors, orderItems } from "@/db/schema";
import { eq } from "drizzle-orm";
import { getSession } from "@/lib/auth/session";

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
        const [store] = await db
          .select()
          .from(stores)
          .where(eq(stores.vendorId, vendor.id));

        const events = store
          ? await db
              .select()
              .from(analyticsEvents)
              .where(eq(analyticsEvents.storeId, store.id))
          : [];

        const items = await db
          .select()
          .from(orderItems)
          .where(eq(orderItems.vendorId, vendor.id));

        const storeViews = events.filter((e) => e.eventType === "store_view").length;
        const productViews = events.filter((e) => e.eventType === "product_view").length;
        const totalViews = storeViews + productViews;
        const conversionRate =
          totalViews > 0 ? Number(((items.length / totalViews) * 100).toFixed(1)) : 0;

        return NextResponse.json({
          storeViews,
          productViews,
          totalOrders: items.length,
          conversionRate,
        });
      }
    } catch {
      // Fallback
    }
  }

  return NextResponse.json({
    storeViews: 0,
    productViews: 0,
    totalOrders: 0,
    conversionRate: 0,
  });
}
