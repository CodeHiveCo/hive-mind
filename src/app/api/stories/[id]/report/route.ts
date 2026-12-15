import { NextResponse } from "next/server";
import { z } from "zod";
import { db, isDatabaseConfigured } from "@/db";
import { reelReports, vendorStories } from "@/db/schema";
import { and, eq } from "drizzle-orm";
import { getSession } from "@/lib/auth/session";
import { checkRateLimit, sanitizeText } from "@/lib/rate-limit";

const reportSchema = z.object({
  reason: z.enum(["spam", "misleading", "inappropriate", "copyright", "other"]),
  details: z.string().max(400).optional(),
});

export async function POST(
  request: Request,
  context: { params: Promise<{ id: string }> }
) {
  const session = await getSession();
  if (!session) {
    return NextResponse.json({ error: "Sign in to report reels" }, { status: 401 });
  }

  const rl = checkRateLimit(`report:${session.userId}`, 10, 60_000);
  if (!rl.allowed) {
    return NextResponse.json(
      { error: "Too many reports submitted" },
      { status: 429, headers: { "Retry-After": String(rl.retryAfterSec) } }
    );
  }

  const { id: storyId } = await context.params;
  if (!storyId || storyId.startsWith("demo-story-")) {
    return NextResponse.json({ error: "Cannot report demo content" }, { status: 400 });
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

  const parsed = reportSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json({ error: "Invalid report reason" }, { status: 400 });
  }

  try {
    const [story] = await db
      .select({ id: vendorStories.id })
      .from(vendorStories)
      .where(eq(vendorStories.id, storyId));

    if (!story) {
      return NextResponse.json({ error: "Reel not found" }, { status: 404 });
    }

    const [existing] = await db
      .select({ id: reelReports.id })
      .from(reelReports)
      .where(
        and(
          eq(reelReports.storyId, storyId),
          eq(reelReports.reporterId, session.userId)
        )
      );

    if (existing) {
      return NextResponse.json(
        { ok: true, alreadyReported: true, message: "You already reported this reel." },
        { status: 200 }
      );
    }

    await db.insert(reelReports).values({
      storyId,
      reporterId: session.userId,
      reason: parsed.data.reason,
      details: parsed.data.details ? sanitizeText(parsed.data.details) : null,
      status: "open",
    });

    return NextResponse.json(
      { ok: true, message: "Report submitted for moderation review." },
      { status: 201 }
    );
  } catch (error) {
    console.error("[story report POST]", error);
    return NextResponse.json({ error: "Failed to submit report" }, { status: 500 });
  }
}
