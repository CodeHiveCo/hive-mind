import { NextResponse } from "next/server";
import { z } from "zod";
import { db, isDatabaseConfigured } from "@/db";
import { vendorStories, vendors, products } from "@/db/schema";
import { and, desc, eq } from "drizzle-orm";
import { getSession } from "@/lib/auth/session";

const createStorySchema = z.object({
  mediaType: z.enum(["image", "video"]),
  mediaUrl: z
    .string()
    .min(1)
    .max(1000)
    .refine(
      (u) =>
        u.startsWith("/uploads/") ||
        u.startsWith("https://") ||
        u.startsWith("http://"),
      "Invalid media URL"
    ),
  caption: z.string().trim().min(2, "Caption is required").max(300),
  productId: z.string().uuid().optional().nullable(),
  durationSec: z.number().int().min(3).max(120).optional().default(8),
});

export async function GET() {
  const session = await getSession();
  if (!session || (session.role !== "vendor" && session.role !== "admin")) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  if (!isDatabaseConfigured()) {
    return NextResponse.json({ stories: [] });
  }

  try {
    const [vendor] = await db
      .select()
      .from(vendors)
      .where(eq(vendors.userId, session.userId));

    if (!vendor) {
      return NextResponse.json({ stories: [] });
    }

    const rows = await db
      .select({
        id: vendorStories.id,
        vendorId: vendorStories.vendorId,
        productId: vendorStories.productId,
        mediaType: vendorStories.mediaType,
        mediaUrl: vendorStories.mediaUrl,
        caption: vendorStories.caption,
        durationSec: vendorStories.durationSec,
        viewsCount: vendorStories.viewsCount,
        likesCount: vendorStories.likesCount,
        isActive: vendorStories.isActive,
        createdAt: vendorStories.createdAt,
        productTitle: products.title,
        productPriceKobo: products.priceKobo,
      })
      .from(vendorStories)
      .leftJoin(products, eq(vendorStories.productId, products.id))
      .where(eq(vendorStories.vendorId, vendor.id))
      .orderBy(desc(vendorStories.createdAt));

    return NextResponse.json({ stories: rows });
  } catch (error) {
    console.error("[vendor stories GET]", error);
    return NextResponse.json({ error: "Failed to load stories" }, { status: 500 });
  }
}

export async function POST(request: Request) {
  const session = await getSession();
  if (!session || (session.role !== "vendor" && session.role !== "admin")) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  if (!isDatabaseConfigured()) {
    return NextResponse.json({ error: "Database not configured" }, { status: 503 });
  }

  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: "Invalid JSON body" }, { status: 400 });
  }

  const parsed = createStorySchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { error: parsed.error.issues[0]?.message ?? "Invalid story payload" },
      { status: 400 }
    );
  }

  try {
    const [vendor] = await db
      .select()
      .from(vendors)
      .where(eq(vendors.userId, session.userId));

    if (!vendor) {
      return NextResponse.json({ error: "Vendor profile not found" }, { status: 404 });
    }

    // Verify product ownership if productId is supplied
    let verifiedProductId: string | null = null;
    if (parsed.data.productId) {
      const [prod] = await db
        .select({ id: products.id })
        .from(products)
        .where(
          and(
            eq(products.id, parsed.data.productId),
            eq(products.vendorId, vendor.id)
          )
        );
      if (!prod) {
        return NextResponse.json(
          { error: "Selected product does not belong to your store" },
          { status: 403 }
        );
      }
      verifiedProductId = prod.id;
    }

    const [created] = await db
      .insert(vendorStories)
      .values({
        vendorId: vendor.id,
        productId: verifiedProductId,
        mediaType: parsed.data.mediaType,
        mediaUrl: parsed.data.mediaUrl,
        caption: parsed.data.caption,
        durationSec: parsed.data.durationSec,
      })
      .returning();

    return NextResponse.json({ story: created }, { status: 201 });
  } catch (error) {
    console.error("[vendor stories POST]", error);
    return NextResponse.json({ error: "Failed to publish story" }, { status: 500 });
  }
}

export async function DELETE(request: Request) {
  const session = await getSession();
  if (!session || (session.role !== "vendor" && session.role !== "admin")) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  if (!isDatabaseConfigured()) {
    return NextResponse.json({ error: "Database not configured" }, { status: 503 });
  }

  const { searchParams } = new URL(request.url);
  const storyId = searchParams.get("id");
  if (!storyId) {
    return NextResponse.json({ error: "Missing story id" }, { status: 400 });
  }

  try {
    const [vendor] = await db
      .select()
      .from(vendors)
      .where(eq(vendors.userId, session.userId));

    if (!vendor) {
      return NextResponse.json({ error: "Vendor profile not found" }, { status: 404 });
    }

    const deleted = await db
      .delete(vendorStories)
      .where(
        and(eq(vendorStories.id, storyId), eq(vendorStories.vendorId, vendor.id))
      )
      .returning({ id: vendorStories.id });

    if (deleted.length === 0) {
      return NextResponse.json({ error: "Story not found" }, { status: 404 });
    }

    return NextResponse.json({ ok: true, id: storyId });
  } catch (error) {
    console.error("[vendor stories DELETE]", error);
    return NextResponse.json({ error: "Failed to delete story" }, { status: 500 });
  }
}
