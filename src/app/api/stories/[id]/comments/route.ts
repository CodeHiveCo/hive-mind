import { NextResponse } from "next/server";
import { z } from "zod";
import { db, isDatabaseConfigured } from "@/db";
import {
  reelComments,
  vendorStories,
  users,
  vendors,
  notifications,
} from "@/db/schema";
import { and, asc, eq, sql } from "drizzle-orm";
import { getSession } from "@/lib/auth/session";
import { checkRateLimit, sanitizeText } from "@/lib/rate-limit";

const createCommentSchema = z.object({
  body: z.string().min(1).max(400),
  parentId: z.string().uuid().optional().nullable(),
});

export async function GET(
  _request: Request,
  context: { params: Promise<{ id: string }> }
) {
  const { id: storyId } = await context.params;
  if (!storyId || storyId.startsWith("demo-story-") || !isDatabaseConfigured()) {
    return NextResponse.json({ comments: [] });
  }

  try {
    const rows = await db
      .select({
        id: reelComments.id,
        storyId: reelComments.storyId,
        userId: reelComments.userId,
        parentId: reelComments.parentId,
        body: reelComments.body,
        createdAt: reelComments.createdAt,
        authorName: users.name,
        authorRole: users.role,
      })
      .from(reelComments)
      .innerJoin(users, eq(reelComments.userId, users.id))
      .where(
        and(eq(reelComments.storyId, storyId), eq(reelComments.isDeleted, false))
      )
      .orderBy(asc(reelComments.createdAt))
      .limit(100);

    return NextResponse.json({ comments: rows });
  } catch (error) {
    console.error("[story comments GET]", error);
    return NextResponse.json({ error: "Failed to load comments" }, { status: 500 });
  }
}

export async function POST(
  request: Request,
  context: { params: Promise<{ id: string }> }
) {
  const session = await getSession();
  if (!session) {
    return NextResponse.json({ error: "Sign in to comment" }, { status: 401 });
  }

  const rl = checkRateLimit(`comment:${session.userId}`, 15, 60_000);
  if (!rl.allowed) {
    return NextResponse.json(
      { error: "Commenting too fast. Please wait a moment." },
      { status: 429, headers: { "Retry-After": String(rl.retryAfterSec) } }
    );
  }

  const { id: storyId } = await context.params;
  if (!storyId || storyId.startsWith("demo-story-")) {
    return NextResponse.json(
      { error: "Comments are enabled on live vendor reels." },
      { status: 400 }
    );
  }

  if (!isDatabaseConfigured()) {
    return NextResponse.json({ error: "Database not configured" }, { status: 503 });
  }

  let rawBody: unknown;
  try {
    rawBody = await request.json();
  } catch {
    return NextResponse.json({ error: "Invalid JSON body" }, { status: 400 });
  }

  const parsed = createCommentSchema.safeParse(rawBody);
  if (!parsed.success) {
    return NextResponse.json({ error: "Comment cannot be empty" }, { status: 400 });
  }

  const cleanBody = sanitizeText(parsed.data.body);
  if (cleanBody.length < 1) {
    return NextResponse.json({ error: "Comment cannot be empty" }, { status: 400 });
  }

  try {
    const result = await db.transaction(async (tx) => {
      const [story] = await tx
        .select({ id: vendorStories.id, vendorId: vendorStories.vendorId })
        .from(vendorStories)
        .where(eq(vendorStories.id, storyId));

      if (!story) return null;

      let validParentId: string | null = null;
      if (parsed.data.parentId) {
        const [parent] = await tx
          .select({ id: reelComments.id })
          .from(reelComments)
          .where(
            and(
              eq(reelComments.id, parsed.data.parentId),
              eq(reelComments.storyId, storyId),
              eq(reelComments.isDeleted, false)
            )
          );
        if (parent) validParentId = parent.id;
      }

      const [created] = await tx
        .insert(reelComments)
        .values({
          storyId,
          userId: session.userId,
          parentId: validParentId,
          body: cleanBody,
        })
        .returning();

      const [updated] = await tx
        .update(vendorStories)
        .set({ commentsCount: sql`${vendorStories.commentsCount} + 1` })
        .where(eq(vendorStories.id, storyId))
        .returning({ commentsCount: vendorStories.commentsCount });

      const [vendorOwner] = await tx
        .select({ userId: vendors.userId })
        .from(vendors)
        .where(eq(vendors.id, story.vendorId));

      if (vendorOwner && vendorOwner.userId !== session.userId) {
        await tx.insert(notifications).values({
          userId: vendorOwner.userId,
          title: "New Reel Comment",
          body: `${session.name} commented: "${cleanBody.slice(0, 70)}"`,
          type: "system",
          href: "/reels",
        });
      }

      return {
        comment: {
          ...created,
          authorName: session.name,
          authorRole: session.role,
        },
        commentsCount: updated?.commentsCount ?? 1,
      };
    });

    if (!result) {
      return NextResponse.json({ error: "Story not found" }, { status: 404 });
    }

    return NextResponse.json(result, { status: 201 });
  } catch (error) {
    console.error("[story comments POST]", error);
    return NextResponse.json({ error: "Failed to post comment" }, { status: 500 });
  }
}

export async function DELETE(
  request: Request,
  context: { params: Promise<{ id: string }> }
) {
  const session = await getSession();
  if (!session) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const { id: storyId } = await context.params;
  const { searchParams } = new URL(request.url);
  const commentId = searchParams.get("commentId");
  if (!commentId) {
    return NextResponse.json({ error: "Missing commentId" }, { status: 400 });
  }

  if (!isDatabaseConfigured()) {
    return NextResponse.json({ error: "Database not configured" }, { status: 503 });
  }

  try {
    const [existing] = await db
      .select({
        id: reelComments.id,
        userId: reelComments.userId,
        storyId: reelComments.storyId,
      })
      .from(reelComments)
      .where(
        and(eq(reelComments.id, commentId), eq(reelComments.storyId, storyId))
      );

    if (!existing) {
      return NextResponse.json({ error: "Comment not found" }, { status: 404 });
    }

    if (existing.userId !== session.userId && session.role !== "admin") {
      return NextResponse.json({ error: "Forbidden" }, { status: 403 });
    }

    const updated = await db.transaction(async (tx) => {
      await tx
        .update(reelComments)
        .set({ isDeleted: true })
        .where(eq(reelComments.id, commentId));

      const [story] = await tx
        .update(vendorStories)
        .set({
          commentsCount: sql`GREATEST(0, ${vendorStories.commentsCount} - 1)`,
        })
        .where(eq(vendorStories.id, storyId))
        .returning({ commentsCount: vendorStories.commentsCount });

      return story?.commentsCount ?? 0;
    });

    return NextResponse.json({ ok: true, commentsCount: updated });
  } catch (error) {
    console.error("[story comments DELETE]", error);
    return NextResponse.json({ error: "Failed to delete comment" }, { status: 500 });
  }
}
