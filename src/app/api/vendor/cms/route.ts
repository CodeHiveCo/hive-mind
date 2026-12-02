import { NextResponse } from "next/server";
import { db, isDatabaseConfigured } from "@/db";
import { stores, storePages, vendors, vendorSubscriptions, subscriptionPlans } from "@/db/schema";
import { and, eq } from "drizzle-orm";
import { getSession } from "@/lib/auth/session";
import { storeSectionsSchema } from "@/lib/cms/blocks";

export async function PUT(request: Request) {
  const session = await getSession();
  if (!session || (session.role !== "vendor" && session.role !== "admin")) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  try {
    const body = await request.json();
    const parsed = storeSectionsSchema.safeParse(body.sections);
    if (!parsed.success) {
      return NextResponse.json({ error: "Invalid CMS block schema." }, { status: 400 });
    }

    if (isDatabaseConfigured()) {
      try {
        const [vendor] = await db
          .select()
          .from(vendors)
          .where(eq(vendors.userId, session.userId));

        if (vendor) {
          // Enforce tier-based allowedBlocks
          const [sub] = await db
            .select({ featureLimits: subscriptionPlans.featureLimits })
            .from(vendorSubscriptions)
            .innerJoin(subscriptionPlans, eq(vendorSubscriptions.planId, subscriptionPlans.id))
            .where(eq(vendorSubscriptions.vendorId, vendor.id));

          const allowed = sub?.featureLimits?.allowedBlocks;
          if (allowed && allowed.length > 0) {
            const disallowed = parsed.data.find((blk) => !allowed.includes(blk.type));
            if (disallowed) {
              return NextResponse.json(
                {
                  error: `Block type "${disallowed.type}" requires a Basic or Pro CMS plan.`,
                },
                { status: 403 }
              );
            }
          }

          const [store] = await db
            .select()
            .from(stores)
            .where(eq(stores.vendorId, vendor.id));

          if (store) {
            await db
              .update(storePages)
              .set({
                sections: parsed.data as unknown as Record<string, unknown>[],
                updatedAt: new Date(),
              })
              .where(and(eq(storePages.storeId, store.id), eq(storePages.slug, "home")));

            return NextResponse.json({ ok: true, sections: parsed.data });
          }
        }
      } catch {
        // Fallback below
      }
    }

    return NextResponse.json({ ok: true, sections: parsed.data, mode: "demo" });
  } catch {
    return NextResponse.json({ error: "Failed to save CMS sections." }, { status: 500 });
  }
}
