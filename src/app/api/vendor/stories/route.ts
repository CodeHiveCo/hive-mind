import { NextResponse } from "next/server";
import { z } from "zod";
import { unlink } from "fs/promises";
import path from "path";
import { db, isDatabaseConfigured } from "@/db";
import { vendorStories, vendors, products } from "@/db/schema";
import { and, desc, eq, isNull, ne } from "drizzle-orm";
import { getSession } from "@/lib/auth/session";
import { checkRateLimit, normalizeHashtags, sanitizeText } from "@/lib/rate-limit";

const mediaUrlValidator = z
  .string()
  .min(1)
  .max(1000)
  .refine(
    (u) =>
      u.startsWith("/uploads/") ||
      u.startsWith("https://") ||
      u.startsWith("http://"),
    "Invalid media URL"
  );

const createStorySchema = z.object({
  mediaType: z.enum(["image", "video"]),
  mediaUrl: mediaUrlValidator,
  thumbnailUrl: mediaUrlValidator.optional().nullable(),
  audioTitle: z.string().max(120).optional().nullable(),
  hashtags: z.union([z.array(z.string()), z.string()]).optional(),
  caption: z.string().trim().min(2, "Caption is required").max(300),
  productId: z.string().uuid().optional().nullable(),
  durationSec: z.number().int().min(3).max(120).optional().default(8),
  status: z.enum(["draft", "published"]).optional().default("published"),
});

const updateStorySchema = z.object({
  id: z.string().uuid(),
  caption: z.string().trim().min(2).max(300).optional(),
  productId: z.string().uuid().optional().nullable(),
  audioTitle: z.string().max(120).optional().nullable(),
  hashtags: z.union([z.array(z.string()), z.string()]).optional(),
  status: z.enum(["draft", "published"]).optional(),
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
        thumbnailUrl: vendorStories.thumbnailUrl,
        audioTitle: vendorStories.audioTitle,
        hashtags: vendorStories.hashtags,
        caption: vendorStories.caption,
        durationSec: vendorStories.durationSec,
        status: vendorStories.status,
        viewsCount: vendorStories.viewsCount,
        likesCount: vendorStories.likesCount,
        savesCount: vendorStories.savesCount,
        commentsCount: vendorStories.commentsCount,
        sharesCount: vendorStories.sharesCount,
        isActive: vendorStories.isActive,
        createdAt: vendorStories.createdAt,
        productTitle: products.title,
        productPriceKobo: products.priceKobo,
      })
      .from(vendorStories)
      .leftJoin(products, eq(vendorStories.productId, products.id))
      .where(
        and(eq(vendorStories.vendorId, vendor.id), isNull(vendorStories.deletedAt))
      )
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

  const rl = checkRateLimit(`vendor-story:${session.userId}`, 20, 60_000);
  if (!rl.allowed) {
    return NextResponse.json(
      { error: "Rate limit exceeded" },
      { status: 429, headers: { "Retry-After": String(rl.retryAfterSec) } }
    );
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

    const hashtags = parsed.data.hashtags
      ? normalizeHashtags(parsed.data.hashtags)
      : [];

    const [created] = await db
      .insert(vendorStories)
      .values({
        vendorId: vendor.id,
        productId: verifiedProductId,
        mediaType: parsed.data.mediaType,
        mediaUrl: parsed.data.mediaUrl,
        thumbnailUrl: parsed.data.thumbnailUrl ?? null,
        audioTitle: parsed.data.audioTitle ? sanitizeText(parsed.data.audioTitle) : null,
        hashtags,
        caption: sanitizeText(parsed.data.caption),
        durationSec: parsed.data.durationSec,
        status: parsed.data.status,
      })
      .returning();

    return NextResponse.json({ story: created }, { status: 201 });
  } catch (error) {
    console.error("[vendor stories POST]", error);
    return NextResponse.json({ error: "Failed to publish story" }, { status: 500 });
  }
}

export async function PATCH(request: Request) {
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

  const parsed = updateStorySchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json({ error: "Invalid update payload" }, { status: 400 });
  }

  try {
    const [vendor] = await db
      .select()
      .from(vendors)
      .where(eq(vendors.userId, session.userId));

    if (!vendor) {
      return NextResponse.json({ error: "Vendor profile not found" }, { status: 404 });
    }

    const [existing] = await db
      .select()
      .from(vendorStories)
      .where(
        and(
          eq(vendorStories.id, parsed.data.id),
          eq(vendorStories.vendorId, vendor.id),
          isNull(vendorStories.deletedAt)
        )
      );

    if (!existing) {
      return NextResponse.json({ error: "Story not found" }, { status: 404 });
    }

    let verifiedProductId = existing.productId;
    if (parsed.data.productId !== undefined) {
      if (parsed.data.productId === null) {
        verifiedProductId = null;
      } else {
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
            { error: "Product does not belong to your store" },
            { status: 403 }
          );
        }
        verifiedProductId = prod.id;
      }
    }

    const [updated] = await db
      .update(vendorStories)
      .set({
        caption: parsed.data.caption
          ? sanitizeText(parsed.data.caption)
          : existing.caption,
        productId: verifiedProductId,
        audioTitle:
          parsed.data.audioTitle !== undefined
            ? parsed.data.audioTitle
              ? sanitizeText(parsed.data.audioTitle)
              : null
            : existing.audioTitle,
        hashtags:
          parsed.data.hashtags !== undefined
            ? normalizeHashtags(parsed.data.hashtags)
            : existing.hashtags,
        status: parsed.data.status ?? existing.status,
      })
      .where(eq(vendorStories.id, existing.id))
      .returning();

    return NextResponse.json({ story: updated });
  } catch (error) {
    console.error("[vendor stories PATCH]", error);
    return NextResponse.json({ error: "Failed to update story" }, { status: 500 });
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

    const [deleted] = await db
      .update(vendorStories)
      .set({
        deletedAt: new Date(),
        isActive: false,
        status: "removed",
      })
      .where(
        and(eq(vendorStories.id, storyId), eq(vendorStories.vendorId, vendor.id))
      )
      .returning({ id: vendorStories.id, mediaUrl: vendorStories.mediaUrl });

    if (!deleted) {
      return NextResponse.json({ error: "Story not found" }, { status: 404 });
    }

    // Cleanup local upload if no other active story references the same file
    if (deleted.mediaUrl.startsWith("/uploads/")) {
      const [otherRef] = await db
        .select({ id: vendorStories.id })
        .from(vendorStories)
        .where(
          and(
            eq(vendorStories.mediaUrl, deleted.mediaUrl),
            ne(vendorStories.id, deleted.id),
            isNull(vendorStories.deletedAt)
          )
        );
      if (!otherRef) {
        const safeName = path.basename(deleted.mediaUrl);
        await unlink(path.join(process.cwd(), "public", "uploads", safeName)).catch(
          () => {}
        );
      }
    }

    return NextResponse.json({ ok: true, id: storyId });
  } catch (error) {
    console.error("[vendor stories DELETE]", error);
    return NextResponse.json({ error: "Failed to delete story" }, { status: 500 });
  }
}
