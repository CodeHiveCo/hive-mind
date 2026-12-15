import { NextResponse } from "next/server";
import { db, isDatabaseConfigured } from "@/db";
import {
  vendorStories,
  storyLikes,
  reelSaves,
  vendorFollows,
  vendors,
  stores,
  products,
} from "@/db/schema";
import { and, eq, inArray, isNull } from "drizzle-orm";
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
  thumbnailUrl: string | null;
  audioTitle: string | null;
  hashtags: string[];
  caption: string;
  durationSec: number;
  viewsCount: number;
  likesCount: number;
  savesCount: number;
  commentsCount: number;
  sharesCount: number;
  likedByMe: boolean;
  savedByMe: boolean;
  followingVendor: boolean;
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

function computeEngagementScore(
  item: {
    likesCount: number;
    savesCount: number;
    commentsCount: number;
    sharesCount: number;
    completionsCount: number;
    viewsCount: number;
    createdAt: Date;
  },
  mode: "recommended" | "trending"
): number {
  const ageHours = Math.max(0, (Date.now() - item.createdAt.getTime()) / 3_600_000);
  if (mode === "trending") {
    const num =
      item.likesCount * 4 +
      item.sharesCount * 5 +
      item.savesCount * 3 +
      item.viewsCount * 0.6 +
      10;
    return Number((num / Math.pow(ageHours + 1, 1.6)).toFixed(4));
  }
  const num =
    item.likesCount * 3 +
    item.savesCount * 4 +
    item.commentsCount * 2.5 +
    item.sharesCount * 3 +
    item.completionsCount * 4 +
    item.viewsCount * 0.4 +
    10;
  return Number((num / Math.pow(ageHours + 2, 1.25)).toFixed(4));
}

/**
 * Diversity interleaving: avoids back-to-back reels from the same vendor
 * when multiple vendors are present in the feed.
 */
function diversifyByVendor(items: StoryFeedItem[]): StoryFeedItem[] {
  if (items.length <= 2) return items;
  const pool = [...items];
  const result: StoryFeedItem[] = [];
  let lastVendorId: string | null = null;

  while (pool.length > 0) {
    const idx = pool.findIndex((item) => item.vendorId !== lastVendorId);
    const chosenIdx = idx >= 0 ? idx : 0;
    const [chosen] = pool.splice(chosenIdx, 1);
    result.push(chosen);
    lastVendorId = chosen.vendorId;
  }
  return result;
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
    const viewsCount = 120 + ((idx * 47) % 340);
    const likesCount = 18 + ((idx * 13) % 65);
    const savesCount = 7 + ((idx * 5) % 24);
    const commentsCount = 3 + ((idx * 3) % 12);
    const sharesCount = 2 + ((idx * 2) % 9);

    items.push({
      id: `demo-story-${p.id}`,
      vendorId: vendor.id,
      storeName: store.name,
      storeSlug: store.slug,
      storeLogoUrl: store.logoUrl ?? null,
      vendorVerified: vendor.verified,
      mediaType: "image",
      mediaUrl: p.images[0] || "/images/placeholder-product.jpg",
      thumbnailUrl: p.images[0] ?? null,
      audioTitle: `${store.name} Original Showcase`,
      hashtags: [p.categoryName.toLowerCase().replace(/[^a-z0-9]/g, ""), "hivemind", "nigeria"],
      caption: `${p.title} — ${p.description}`,
      durationSec: 7,
      viewsCount,
      likesCount,
      savesCount,
      commentsCount,
      sharesCount,
      likedByMe: false,
      savedByMe: false,
      followingVendor: false,
      score: computeEngagementScore(
        {
          likesCount,
          savesCount,
          commentsCount,
          sharesCount,
          completionsCount: Math.floor(viewsCount * 0.4),
          viewsCount,
          createdAt,
        },
        "recommended"
      ),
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
  limit: number,
  traySource?: StoryFeedItem[]
) {
  const vendorMap = new Map<
    string,
    {
      vendorId: string;
      storeName: string;
      storeSlug: string;
      thumbnailUrl: string;
      mediaType: "image" | "video";
    }
  >();

  for (const s of traySource ?? allStories) {
    if (!vendorMap.has(s.vendorId)) {
      vendorMap.set(s.vendorId, {
        vendorId: s.vendorId,
        storeName: s.storeName,
        storeSlug: s.storeSlug,
        thumbnailUrl: s.storeLogoUrl || s.thumbnailUrl || s.mediaUrl,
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
  const tab = (searchParams.get("tab") || "recommended") as
    | "recommended"
    | "following"
    | "trending"
    | "saved";
  const hashtagFilter = searchParams.get("hashtag")?.replace(/^#+/, "").toLowerCase();
  const queryFilter = searchParams.get("q")?.trim().toLowerCase();
  const offset = Math.max(0, Number(searchParams.get("offset") || 0) || 0);
  const limit = Math.min(20, Math.max(1, Number(searchParams.get("limit") || 5) || 5));
  const session = await getSession();

  if (isDatabaseConfigured()) {
    try {
      const conditions = [
        eq(vendorStories.isActive, true),
        eq(vendorStories.status, "published"),
        isNull(vendorStories.deletedAt),
        eq(vendors.status, "approved"),
        eq(stores.isPublished, true),
      ];
      if (storeSlugFilter) {
        conditions.push(eq(stores.slug, storeSlugFilter));
      }

      const rows = await db
        .select({
          story: vendorStories,
          vendor: { id: vendors.id },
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
        let savedSet = new Set<string>();
        let followingSet = new Set<string>();

        if (session?.userId) {
          const storyIds = rows.map((r) => r.story.id);
          const [likes, saves, follows] = await Promise.all([
            db
              .select({ storyId: storyLikes.storyId })
              .from(storyLikes)
              .where(
                and(
                  eq(storyLikes.userId, session.userId),
                  inArray(storyLikes.storyId, storyIds)
                )
              ),
            db
              .select({ storyId: reelSaves.storyId })
              .from(reelSaves)
              .where(
                and(
                  eq(reelSaves.userId, session.userId),
                  inArray(reelSaves.storyId, storyIds)
                )
              ),
            db
              .select({ vendorId: vendorFollows.vendorId })
              .from(vendorFollows)
              .where(eq(vendorFollows.userId, session.userId)),
          ]);
          likedSet = new Set(likes.map((l) => l.storyId));
          savedSet = new Set(saves.map((s) => s.storyId));
          followingSet = new Set(follows.map((f) => f.vendorId));
        }

        const scoreMode = tab === "trending" ? "trending" : "recommended";
        const allItems: StoryFeedItem[] = rows.map((row) => ({
          id: row.story.id,
          vendorId: row.vendor.id,
          storeName: row.store.name,
          storeSlug: row.store.slug,
          storeLogoUrl: row.store.logoUrl ?? null,
          vendorVerified: true,
          mediaType: row.story.mediaType === "video" ? "video" : "image",
          mediaUrl: row.story.mediaUrl,
          thumbnailUrl: row.story.thumbnailUrl ?? null,
          audioTitle: row.story.audioTitle ?? null,
          hashtags: Array.isArray(row.story.hashtags) ? row.story.hashtags : [],
          caption: row.story.caption,
          durationSec: row.story.durationSec,
          viewsCount: row.story.viewsCount,
          likesCount: row.story.likesCount,
          savesCount: row.story.savesCount,
          commentsCount: row.story.commentsCount,
          sharesCount: row.story.sharesCount,
          likedByMe: likedSet.has(row.story.id),
          savedByMe: savedSet.has(row.story.id),
          followingVendor: followingSet.has(row.vendor.id),
          score: computeEngagementScore(
            {
              likesCount: row.story.likesCount,
              savesCount: row.story.savesCount,
              commentsCount: row.story.commentsCount,
              sharesCount: row.story.sharesCount,
              completionsCount: row.story.completionsCount,
              viewsCount: row.story.viewsCount,
              createdAt: row.story.createdAt,
            },
            scoreMode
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

        let filtered = allItems;
        if (tab === "following") {
          filtered = filtered.filter((s) => s.followingVendor);
        } else if (tab === "saved") {
          filtered = filtered.filter((s) => s.savedByMe);
        }
        if (hashtagFilter) {
          filtered = filtered.filter((s) => s.hashtags.includes(hashtagFilter));
        }
        if (queryFilter) {
          filtered = filtered.filter(
            (s) =>
              s.caption.toLowerCase().includes(queryFilter) ||
              s.storeName.toLowerCase().includes(queryFilter) ||
              s.hashtags.some((h) => h.includes(queryFilter)) ||
              (s.product?.title.toLowerCase().includes(queryFilter) ?? false)
          );
        }

        if (tab === "following" || tab === "saved") {
          filtered.sort(
            (a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime()
          );
        } else {
          filtered.sort((a, b) => b.score - a.score);
          if (tab === "recommended" && !storeSlugFilter) {
            filtered = diversifyByVendor(filtered);
          }
        }

        return NextResponse.json(
          buildPaginatedResponse(filtered, offset, limit, allItems)
        );
      }
    } catch (error) {
      console.error("[stories GET]", error);
    }
  }

  let demo = buildDemoStories();
  if (storeSlugFilter) demo = demo.filter((s) => s.storeSlug === storeSlugFilter);
  if (tab === "following" || tab === "saved") demo = [];
  if (hashtagFilter) demo = demo.filter((s) => s.hashtags.includes(hashtagFilter));
  if (queryFilter) {
    demo = demo.filter(
      (s) =>
        s.caption.toLowerCase().includes(queryFilter) ||
        s.storeName.toLowerCase().includes(queryFilter)
    );
  }
  return NextResponse.json(buildPaginatedResponse(demo, offset, limit));
}
