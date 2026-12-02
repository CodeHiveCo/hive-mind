import { NextResponse } from "next/server";
import { z } from "zod";
import { db, isDatabaseConfigured } from "@/db";
import { analyticsEvents, stores } from "@/db/schema";
import { eq } from "drizzle-orm";

const trackSchema = z.object({
  storeSlug: z.string(),
  productId: z.string().optional(),
  eventType: z.enum(["store_view", "product_view", "add_to_cart", "checkout_start"]),
});

export async function POST(request: Request) {
  try {
    const body = await request.json();
    const parsed = trackSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json({ error: "Invalid event." }, { status: 400 });
    }

    if (isDatabaseConfigured()) {
      try {
        const [store] = await db
          .select({ id: stores.id })
          .from(stores)
          .where(eq(stores.slug, parsed.data.storeSlug));

        if (store) {
          await db.insert(analyticsEvents).values({
            storeId: store.id,
            productId: parsed.data.productId ?? null,
            eventType: parsed.data.eventType,
          });
        }
      } catch {
        // Never fail UX on analytics ingestion
      }
    }

    return NextResponse.json({ ok: true });
  } catch {
    return NextResponse.json({ ok: true });
  }
}
