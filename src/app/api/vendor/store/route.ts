import { NextResponse } from "next/server";
import { z } from "zod";
import { db, isDatabaseConfigured } from "@/db";
import {
  vendors,
  stores,
  storePages,
  vendorSubscriptions,
  subscriptionPlans,
  vendorAddons,
  addons,
} from "@/db/schema";
import { and, eq } from "drizzle-orm";
import { getSession } from "@/lib/auth/session";
import { DEMO_STORES, DEMO_VENDORS } from "@/lib/demo-data";

const updateStoreSchema = z.object({
  name: z.string().min(2).max(100).optional(),
  tagline: z.string().max(200).optional(),
  logoUrl: z.string().optional(),
  isPublished: z.boolean().optional(),
  primaryColor: z.string().regex(/^#[0-9a-fA-F]{6}$/).optional(),
  metaTitle: z.string().max(120).optional(),
  metaDescription: z.string().max(260).optional(),
  city: z.string().max(80).optional(),
  state: z.string().max(80).optional(),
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
        const [store] = await db
          .select()
          .from(stores)
          .where(eq(stores.vendorId, vendor.id));

        const [homePage] = store
          ? await db
              .select()
              .from(storePages)
              .where(and(eq(storePages.storeId, store.id), eq(storePages.slug, "home")))
          : [null];

        const [sub] = await db
          .select({ code: subscriptionPlans.code, status: vendorSubscriptions.status })
          .from(vendorSubscriptions)
          .innerJoin(subscriptionPlans, eq(vendorSubscriptions.planId, subscriptionPlans.id))
          .where(eq(vendorSubscriptions.vendorId, vendor.id));

        const activeAddons = await db
          .select({ code: addons.code })
          .from(vendorAddons)
          .innerJoin(addons, eq(vendorAddons.addonId, addons.id))
          .where(and(eq(vendorAddons.vendorId, vendor.id), eq(vendorAddons.isActive, true)));

        return NextResponse.json({
          vendor,
          store,
          sections: homePage?.sections ?? [],
          activePlan: sub?.code ?? "free",
          activeAddons: activeAddons.map((a) => a.code),
        });
      }
    } catch {
      // Fallback
    }
  }

  return NextResponse.json({
    vendor: DEMO_VENDORS[0],
    store: DEMO_STORES[0],
    sections: DEMO_STORES[0].sections,
    activePlan: "basic",
    activeAddons: ["meta-pixel-sync"],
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
    const parsed = updateStoreSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json({ error: "Invalid store settings." }, { status: 400 });
    }

    if (isDatabaseConfigured()) {
      try {
        const [vendor] = await db
          .select()
          .from(vendors)
          .where(eq(vendors.userId, session.userId));

        if (vendor) {
          if (parsed.data.city || parsed.data.state) {
            await db
              .update(vendors)
              .set({
                kycData: {
                  ...(vendor.kycData ?? {}),
                  city: parsed.data.city ?? vendor.kycData?.city,
                  state: parsed.data.state ?? vendor.kycData?.state,
                },
              })
              .where(eq(vendors.id, vendor.id));
          }

          const [store] = await db
            .select()
            .from(stores)
            .where(eq(stores.vendorId, vendor.id));

          if (store) {
            await db
              .update(stores)
              .set({
                name: parsed.data.name ?? store.name,
                tagline: parsed.data.tagline ?? store.tagline,
                logoUrl: parsed.data.logoUrl !== undefined ? parsed.data.logoUrl : store.logoUrl,
                isPublished: parsed.data.isPublished ?? store.isPublished,
                themeConfig: parsed.data.primaryColor
                  ? { ...store.themeConfig, primaryColor: parsed.data.primaryColor }
                  : store.themeConfig,
                seoConfig:
                  parsed.data.metaTitle !== undefined || parsed.data.metaDescription !== undefined
                    ? {
                        ...store.seoConfig,
                        metaTitle: parsed.data.metaTitle ?? store.seoConfig.metaTitle,
                        metaDescription:
                          parsed.data.metaDescription ?? store.seoConfig.metaDescription,
                      }
                    : store.seoConfig,
              })
              .where(eq(stores.id, store.id));
          }

          return NextResponse.json({ ok: true });
        }
      } catch {
        // Fallback
      }
    }

    return NextResponse.json({ ok: true, mode: "demo" });
  } catch {
    return NextResponse.json({ error: "Failed to update store." }, { status: 500 });
  }
}
