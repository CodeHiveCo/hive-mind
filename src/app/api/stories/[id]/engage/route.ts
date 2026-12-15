import { NextResponse } from "next/server";
import { z } from "zod";
import { db, isDatabaseConfigured } from "@/db";
import { vendorStories, storyLikes } from "@/db/schema";
import { and, eq, sql } from "drizzle-orm";
import { getSession } from "@/lib/auth/session";

const engageSchema = z.object({
  action: z.enum(["view", "like"]),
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

  const { action } = parsed.data;

  // Handle fallback demo stories gracefully without DB mutation
  if (storyId.startsWith("demo-story-")) {
    if (action === "like") {
      const session = await getSession();
      if (!session) {
        return NextResponse.json({ error: "Sign in to like stories" }, { status: 401 });
      }
    }
    return NextResponse.json({ ok: true, storyId, action, demo: true });
  }

  if (!isDatabaseConfigured()) {
    return NextResponse.json({ error: "Database not configured" }, { status: 503 });
  }

  if (action === "view") {
    try {
      const [updated] = await db
        .update(vendorStories)
        .set({ viewsCount: sql`${vendorStories.viewsCount} + 1` })
        .where(eq(vendorStories.id, storyId))
        .returning({ viewsCount: vendorStories.viewsCount });

      if (!updated) {
        return NextResponse.json({ error: "Story not found" }, { status: 404 });
      }
      return NextResponse.json({
        ok: true,
        storyId,
        action: "view",
        viewsCount: updated.viewsCount,
      });
    } catch (error) {
      console.error("[stories engage view]", error);
      return NextResponse.json({ error: "Failed to record view" }, { status: 500 });
    }
  }

  // Action === "like" requires authenticated user + atomic transaction
  const session = await getSession();
  if (!session) {
    return NextResponse.json({ error: "Sign in to like stories" }, { status: 401 });
  }

  try {
    const result = await db.transaction(async (tx) => {
      const [existingStory] = await tx
        .select({ id: vendorStories.id })
        .from(vendorStories)
        .where(eq(vendorStories.id, storyId));

      if (!existingStory) {
        return null;
      }

      const [existingLike] = await tx
        .select({ id: storyLikes.id })
        .from(storyLikes)
        .where(
          and(
            eq(storyLikes.storyId, storyId),
            eq(storyLikes.userId, session.userId)
          )
        );

      if (existingLike) {
        await tx.delete(storyLikes).where(eq(storyLikes.id, existingLike.id));
        const [updated] = await tx
          .update(vendorStories)
          .set({
            likesCount: sql`GREATEST(0, ${vendorStories.likesCount} - 1)`,
          })
          .where(eq(vendorStories.id, storyId))
          .returning({ likesCount: vendorStories.likesCount });

        return {
          likedByMe: false,
          likesCount: updated?.likesCount ?? 0,
        };
      }

      await tx.insert(storyLikes).values({
        storyId,
        userId: session.userId,
      });

      const [updated] = await tx
        .update(vendorStories)
        .set({
          likesCount: sql`${vendorStories.likesCount} + 1`,
        })
        .where(eq(vendorStories.id, storyId))
        .returning({ likesCount: vendorStories.likesCount });

      return {
        likedByMe: true,
        likesCount: updated?.likesCount ?? 1,
      };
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
