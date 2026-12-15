import { NextResponse } from "next/server";
import { db, isDatabaseConfigured } from "@/db";
import { vendorStories, storyLikes, vendors, stores, products } from "@/db/schema";
import { and, eq, inArray } from "drizzle-orm";
import { getSession } from "@/lib/auth/session";
import { DEMO_PRODUCTS, DEMO_STORES, DEMO_VENDORS } from "@/lib/demo-data";

export interface StoryFeedItem {
  id: string;
  vendorId: string;
  storeName: string;
  storeSlug: string;
  storeLogoUrl: string | null;
  vendorVerified: boolean;
  mediaType: "image" | "video";
  mediaUrl: string;
  caption: string;
  durationSec: number;
  viewsCount: number;
  likesCount: number;
  likedByMe: boolean;
  score: number;
  createdAt: string;
  product: {
    id: string;
    title: string;
    slug: string;
    priceKobo: number;
    stockQty: number;
    imageUrl: string | null;
  } | null;
}

/**
 * Time-decay engagement ranking algorithm:
 * Balances interaction velocity (likes weighted 3x, views 0.5x, base 10)
 * against recency decay so fresh vendor drops stay discoverable while
 * high-engagement reels rise to the top.
 */
function computeEngagementScore(likesCount: number, viewsCount: number, createdAt: Date): number {
  const ageHours = Math.max(0, (Date.now() - createdAt.getTime()) / 3_600_000);
  const numerator = likesCount * 3 + viewsCount * 0.5 + 10;
  const denominator = Math.pow(ageHours + 2, 1.3);
  return Number((numerator / denominator).toFixed(4));
}

function buildDemoStories(): StoryFeedItem[] {
  const approvedVendors = new Map(
    DEMO_VENDORS.filter((v) => v.status === "approved").map((v) => [v.id, v])
  );
  const publishedStores = new Map(
    DEMO_STORES.filter((s) => s.isPublished).map((s) => [s.vendorId, s])
  );

  const items: StoryFeedItem[] = [];
  DEMO_PRODUCTS.forEach((p, idx) => {
    const vendor = approvedVendors.get(p.vendorId);
    const store = publishedStores.get(p.vendorId);
    if (!vendor || !store) return;

    const createdAt = new Date(Date.now() - (idx + 1) * 3_600_000 * 2);
    const viewsCount = 120 + (idx * 47) % 340;
    const likesCount = 18 + (idx * 13) % 65;

    items.push({
      id: `demo-story-${p.id}`,
      vendorId: vendor.id,
      storeName: store.name,
      storeSlug: store.slug,
      storeLogoUrl: store.logoUrl ?? null,
      vendorVerified: vendor.verified,
      mediaType: "image",
      mediaUrl: p.images[0] || "/images/placeholder-product.jpg",
      caption: `${p.title} — ${p.description}`,
      durationSec: 7,
      viewsCount,
      likesCount,
      likedByMe: false,
      score: computeEngagementScore(likesCount, viewsCount, createdAt),
      createdAt: createdAt.toISOString(),
      product: {
        id: p.id,
        title: p.title,
        slug: p.slug,
        priceKobo: p.priceKobo,
        stockQty: p.stockQty,
        imageUrl: p.images[0] ?? null,
      },
    });
  });

  return items.sort((a, b) => b.score - a.score);
}

function buildPaginatedResponse(
  allStories: StoryFeedItem[],
  offset: number,
  limit: number
) {
  const vendorMap = new Map<
    string,
    { vendorId: string; storeName: string; storeSlug: string; thumbnailUrl: string; mediaType: "image" | "video" }
  >();
  for (const s of allStories) {
    if (!vendorMap.has(s.vendorId)) {
      vendorMap.set(s.vendorId, {
        vendorId: s.vendorId,
        storeName: s.storeName,
        storeSlug: s.storeSlug,
        thumbnailUrl: s.storeLogoUrl || s.mediaUrl,
        mediaType: s.mediaType,
      });
    }
  }

  const stories = allStories.slice(offset, offset + limit);
  const nextOffset = offset + stories.length;
  const hasMore = nextOffset < allStories.length;

  return {
    stories,
    hasMore,
    nextOffset,
    total: allStories.length,
    vendors: Array.from(vendorMap.values()),
  };
}

export async function GET(request: Request) {
  const { searchParams } = new URL(request.url);
  const storeSlugFilter = searchParams.get("storeSlug");
  const offset = Math.max(0, Number(searchParams.get("offset") || 0) || 0);
  const limit = Math.min(20, Math.max(1, Number(searchParams.get("limit") || 5) || 5));
  const session = await getSession();

  if (isDatabaseConfigured()) {
    try {
      const conditions = [
        eq(vendorStories.isActive, true),
        eq(vendors.status, "approved"),
        eq(stores.isPublished, true),
      ];
      if (storeSlugFilter) {
        conditions.push(eq(stores.slug, storeSlugFilter));
      }

      const rows = await db
        .select({
          story: vendorStories,
          vendor: {
            id: vendors.id,
          },
          store: {
            name: stores.name,
            slug: stores.slug,
            logoUrl: stores.logoUrl,
          },
          product: {
            id: products.id,
            title: products.title,
            slug: products.slug,
            priceKobo: products.priceKobo,
            stockQty: products.stockQty,
            images: products.images,
          },
        })
        .from(vendorStories)
        .innerJoin(vendors, eq(vendorStories.vendorId, vendors.id))
        .innerJoin(stores, eq(stores.vendorId, vendors.id))
        .leftJoin(products, eq(vendorStories.productId, products.id))
        .where(and(...conditions));

      if (rows.length > 0) {
        let likedSet = new Set<string>();
        if (session?.userId) {
          const storyIds = rows.map((r) => r.story.id);
          const likes = await db
            .select({ storyId: storyLikes.storyId })
            .from(storyLikes)
            .where(
              and(
                eq(storyLikes.userId, session.userId),
                inArray(storyLikes.storyId, storyIds)
              )
            );
          likedSet = new Set(likes.map((l) => l.storyId));
        }

        const feed: StoryFeedItem[] = rows.map((row) => ({
          id: row.story.id,
          vendorId: row.vendor.id,
          storeName: row.store.name,
          storeSlug: row.store.slug,
          storeLogoUrl: row.store.logoUrl ?? null,
          vendorVerified: true,
          mediaType: row.story.mediaType === "video" ? "video" : "image",
          mediaUrl: row.story.mediaUrl,
          caption: row.story.caption,
          durationSec: row.story.durationSec,
          viewsCount: row.story.viewsCount,
          likesCount: row.story.likesCount,
          likedByMe: likedSet.has(row.story.id),
          score: computeEngagementScore(
            row.story.likesCount,
            row.story.viewsCount,
            row.story.createdAt
          ),
          createdAt: row.story.createdAt.toISOString(),
          product: row.product?.id
            ? {
                id: row.product.id,
                title: row.product.title,
                slug: row.product.slug,
                priceKobo: row.product.priceKobo,
                stockQty: row.product.stockQty,
                imageUrl: row.product.images?.[0] ?? null,
              }
            : null,
        }));

        feed.sort((a, b) => b.score - a.score);
        return NextResponse.json(buildPaginatedResponse(feed, offset, limit));
      }
    } catch (error) {
      console.error("[stories GET]", error);
    }
  }

  let demo = buildDemoStories();
  if (storeSlugFilter) {
    demo = demo.filter((s) => s.storeSlug === storeSlugFilter);
  }
  return NextResponse.json(buildPaginatedResponse(demo, offset, limit));
}
