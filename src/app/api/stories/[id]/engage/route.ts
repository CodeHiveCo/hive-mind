import { NextResponse } from "next/server";
import { z } from "zod";
import { db, isDatabaseConfigured } from "@/db";
import {
  vendorStories,
  storyLikes,
  reelSaves,
  reelViews,
  vendors,
  notifications,
} from "@/db/schema";
import { and, eq, sql } from "drizzle-orm";
import { getSession } from "@/lib/auth/session";
import { checkRateLimit } from "@/lib/rate-limit";

const engageSchema = z.object({
  action: z.enum(["view", "like", "save", "share"]),
  watchSec: z.number().int().min(0).max(600).optional(),
  completed: z.boolean().optional(),
});

export async function POST(
  request: Request,
  context: { params: Promise<{ id: string }> }
) {
  const { id: storyId } = await context.params;
  if (!storyId) {
    return NextResponse.json({ error: "Missing story id" }, { status: 400 });
  }

  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: "Invalid JSON body" }, { status: 400 });
  }

  const parsed = engageSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json({ error: "Invalid action" }, { status: 400 });
  }

  const { action, watchSec = 0, completed = false } = parsed.data;
  const session = await getSession();

  // Rate-limit per user or IP-less fallback bucket
  const rlKey = `engage:${action}:${session?.userId ?? "anon"}:${storyId}`;
  const rl = checkRateLimit(rlKey, action === "view" ? 20 : 30, 60_000);
  if (!rl.allowed) {
    return NextResponse.json(
      { error: "Too many requests. Please slow down." },
      { status: 429, headers: { "Retry-After": String(rl.retryAfterSec) } }
    );
  }

  if (storyId.startsWith("demo-story-")) {
    if ((action === "like" || action === "save") && !session) {
      return NextResponse.json(
        { error: "Sign in to interact with stories" },
        { status: 401 }
      );
    }
    return NextResponse.json({ ok: true, storyId, action, demo: true });
  }

  if (!isDatabaseConfigured()) {
    return NextResponse.json({ error: "Database not configured" }, { status: 503 });
  }

  if (action === "view") {
    try {
      const result = await db.transaction(async (tx) => {
        const [updated] = await tx
          .update(vendorStories)
          .set({
            viewsCount: sql`${vendorStories.viewsCount} + 1`,
            totalWatchSec: sql`${vendorStories.totalWatchSec} + ${watchSec}`,
            completionsCount: completed
              ? sql`${vendorStories.completionsCount} + 1`
              : vendorStories.completionsCount,
          })
          .where(eq(vendorStories.id, storyId))
          .returning({ viewsCount: vendorStories.viewsCount });

        if (!updated) return null;

        await tx.insert(reelViews).values({
          storyId,
          userId: session?.userId ?? null,
          watchSec,
          completed,
        });

        return updated;
      });

      if (!result) {
        return NextResponse.json({ error: "Story not found" }, { status: 404 });
      }
      return NextResponse.json({
        ok: true,
        storyId,
        action: "view",
        viewsCount: result.viewsCount,
      });
    } catch (error) {
      console.error("[stories engage view]", error);
      return NextResponse.json({ error: "Failed to record view" }, { status: 500 });
    }
  }

  if (action === "share") {
    try {
      const [updated] = await db
        .update(vendorStories)
        .set({ sharesCount: sql`${vendorStories.sharesCount} + 1` })
        .where(eq(vendorStories.id, storyId))
        .returning({ sharesCount: vendorStories.sharesCount });

      if (!updated) {
        return NextResponse.json({ error: "Story not found" }, { status: 404 });
      }
      return NextResponse.json({
        ok: true,
        storyId,
        action: "share",
        sharesCount: updated.sharesCount,
      });
    } catch (error) {
      console.error("[stories engage share]", error);
      return NextResponse.json({ error: "Failed to record share" }, { status: 500 });
    }
  }

  // Like & Save require authenticated session
  if (!session) {
    return NextResponse.json(
      { error: "Sign in to interact with stories" },
      { status: 401 }
    );
  }

  if (action === "save") {
    try {
      const result = await db.transaction(async (tx) => {
        const [story] = await tx
          .select({ id: vendorStories.id })
          .from(vendorStories)
          .where(eq(vendorStories.id, storyId));
        if (!story) return null;

        const [existing] = await tx
          .select({ id: reelSaves.id })
          .from(reelSaves)
          .where(
            and(eq(reelSaves.storyId, storyId), eq(reelSaves.userId, session.userId))
          );

        if (existing) {
          await tx.delete(reelSaves).where(eq(reelSaves.id, existing.id));
          const [updated] = await tx
            .update(vendorStories)
            .set({ savesCount: sql`GREATEST(0, ${vendorStories.savesCount} - 1)` })
            .where(eq(vendorStories.id, storyId))
            .returning({ savesCount: vendorStories.savesCount });
          return { savedByMe: false, savesCount: updated?.savesCount ?? 0 };
        }

        await tx.insert(reelSaves).values({ storyId, userId: session.userId });
        const [updated] = await tx
          .update(vendorStories)
          .set({ savesCount: sql`${vendorStories.savesCount} + 1` })
          .where(eq(vendorStories.id, storyId))
          .returning({ savesCount: vendorStories.savesCount });
        return { savedByMe: true, savesCount: updated?.savesCount ?? 1 };
      });

      if (!result) {
        return NextResponse.json({ error: "Story not found" }, { status: 404 });
      }
      return NextResponse.json({
        ok: true,
        storyId,
        action: "save",
        savedByMe: result.savedByMe,
        savesCount: result.savesCount,
      });
    } catch (error) {
      console.error("[stories engage save]", error);
      return NextResponse.json({ error: "Failed to toggle save" }, { status: 500 });
    }
  }

  // action === "like"
  try {
    const result = await db.transaction(async (tx) => {
      const [story] = await tx
        .select({
          id: vendorStories.id,
          vendorId: vendorStories.vendorId,
          caption: vendorStories.caption,
        })
        .from(vendorStories)
        .where(eq(vendorStories.id, storyId));

      if (!story) return null;

      const [existingLike] = await tx
        .select({ id: storyLikes.id })
        .from(storyLikes)
        .where(
          and(eq(storyLikes.storyId, storyId), eq(storyLikes.userId, session.userId))
        );

      if (existingLike) {
        await tx.delete(storyLikes).where(eq(storyLikes.id, existingLike.id));
        const [updated] = await tx
          .update(vendorStories)
          .set({ likesCount: sql`GREATEST(0, ${vendorStories.likesCount} - 1)` })
          .where(eq(vendorStories.id, storyId))
          .returning({ likesCount: vendorStories.likesCount });

        return { likedByMe: false, likesCount: updated?.likesCount ?? 0 };
      }

      await tx.insert(storyLikes).values({ storyId, userId: session.userId });
      const [updated] = await tx
        .update(vendorStories)
        .set({ likesCount: sql`${vendorStories.likesCount} + 1` })
        .where(eq(vendorStories.id, storyId))
        .returning({ likesCount: vendorStories.likesCount });

      // Notify vendor owner (skip if liking own reel)
      const [vendorOwner] = await tx
        .select({ userId: vendors.userId })
        .from(vendors)
        .where(eq(vendors.id, story.vendorId));

      if (vendorOwner && vendorOwner.userId !== session.userId) {
        await tx.insert(notifications).values({
          userId: vendorOwner.userId,
          title: "New Reel Like",
          body: `${session.name} liked your reel: "${story.caption.slice(0, 60)}"`,
          type: "system",
          href: "/vendor",
        });
      }

      return { likedByMe: true, likesCount: updated?.likesCount ?? 1 };
    });

    if (!result) {
      return NextResponse.json({ error: "Story not found" }, { status: 404 });
    }

    return NextResponse.json({
      ok: true,
      storyId,
      action: "like",
      likedByMe: result.likedByMe,
      likesCount: result.likesCount,
    });
  } catch (error) {
    console.error("[stories engage like]", error);
    return NextResponse.json({ error: "Failed to toggle like" }, { status: 500 });
  }
}
