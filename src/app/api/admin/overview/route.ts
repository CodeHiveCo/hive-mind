import { NextResponse } from "next/server";
import { db, isDatabaseConfigured } from "@/db";
import {
  vendors,
  products,
  orders,
  orderItems,
  stores,
  supportTickets,
  vendorSubscriptions,
  subscriptionPlans,
} from "@/db/schema";
import { desc, eq } from "drizzle-orm";
import { getSession } from "@/lib/auth/session";
import { DEMO_ORDERS, DEMO_PRODUCTS, DEMO_STORES, DEMO_VENDORS } from "@/lib/demo-data";

export async function GET() {
  const session = await getSession();
  if (!session || session.role !== "admin") {
    return NextResponse.json({ error: "Forbidden" }, { status: 403 });
  }

  if (isDatabaseConfigured()) {
    try {
      const [dbVendors, dbStores, dbProducts, dbOrders, dbItems, dbEscalated, dbSubs] =
        await Promise.all([
          db.select().from(vendors).orderBy(desc(vendors.createdAt)),
          db.select().from(stores),
          db
            .select({
              id: products.id,
              vendorId: products.vendorId,
              title: products.title,
              slug: products.slug,
              description: products.description,
              priceKobo: products.priceKobo,
              stockQty: products.stockQty,
              images: products.images,
              status: products.status,
              storeName: stores.name,
              storeSlug: stores.slug,
            })
            .from(products)
            .innerJoin(vendors, eq(products.vendorId, vendors.id))
            .innerJoin(stores, eq(stores.vendorId, vendors.id))
            .orderBy(desc(products.createdAt)),
          db.select().from(orders),
          db.select().from(orderItems),
          db.select().from(supportTickets).where(eq(supportTickets.status, "escalated")),
          db
            .select({
              vendorId: vendorSubscriptions.vendorId,
              planCode: subscriptionPlans.code,
            })
            .from(vendorSubscriptions)
            .innerJoin(subscriptionPlans, eq(vendorSubscriptions.planId, subscriptionPlans.id)),
        ]);

      const storeByVendor = new Map(dbStores.map((s) => [s.vendorId, s]));
      const subByVendor = new Map(dbSubs.map((s) => [s.vendorId, s.planCode]));

      const totalGmvKobo = dbOrders.reduce((s, o) => s + o.totalKobo, 0);
      const totalCommissionKobo = dbItems.reduce((s, i) => s + i.commissionKobo, 0);

      return NextResponse.json({
        vendors: dbVendors.map((v) => {
          const st = storeByVendor.get(v.id);
          const vProducts = dbProducts.filter((p) => p.vendorId === v.id);
          const vItems = dbItems.filter((i) => i.vendorId === v.id);
          const vGmvKobo = vItems.reduce((s, i) => s + i.unitPriceKobo * i.quantity, 0);
          return {
            id: v.id,
            userId: v.userId,
            businessName: v.businessName,
            status: v.status,
            city: v.kycData?.city ?? "Lagos",
            state: v.kycData?.state ?? "Lagos",
            verified: v.status === "approved",
            storeSlug: st?.slug ?? null,
            storePublished: st?.isPublished ?? false,
            productCount: vProducts.length,
            gmvKobo: vGmvKobo,
            planCode: subByVendor.get(v.id) ?? "free",
          };
        }),
        products: dbProducts.map((p) => ({
          ...p,
          categoryId: "",
          categoryName: "Catalog",
        })),
        totalGmvKobo,
        totalCommissionKobo,
        escalatedCount: dbEscalated.length,
      });
    } catch {
      // Fallback
    }
  }

  return NextResponse.json({
    vendors: DEMO_VENDORS.map((v) => {
      const st = DEMO_STORES.find((s) => s.vendorId === v.id);
      return {
        ...v,
        storeSlug: st?.slug ?? null,
        storePublished: st?.isPublished ?? false,
        productCount: DEMO_PRODUCTS.filter((p) => p.vendorId === v.id).length,
        gmvKobo: 0,
        planCode: "basic",
      };
    }),
    products: DEMO_PRODUCTS,
    totalGmvKobo: DEMO_ORDERS.reduce((s, o) => s + o.totalKobo, 0),
    totalCommissionKobo: DEMO_ORDERS.reduce(
      (s, o) => s + o.items.reduce((acc, i) => acc + i.commissionKobo, 0),
      0
    ),
    escalatedCount: 0,
    mode: "demo",
  });
}
