import { NextResponse } from "next/server";
import { z } from "zod";
import { db, isDatabaseConfigured } from "@/db";
import {
  reelReports,
  vendorStories,
  vendors,
  users,
  auditLogs,
} from "@/db/schema";
import { desc, eq } from "drizzle-orm";
import { getSession } from "@/lib/auth/session";

const moderateSchema = z.object({
  reportId: z.string().uuid(),
  action: z.enum(["dismiss", "remove_reel"]),
});

export async function GET() {
  const session = await getSession();
  if (!session || (session.role !== "admin" && session.role !== "support")) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  if (!isDatabaseConfigured()) {
    return NextResponse.json({ reports: [] });
  }

  try {
    const rows = await db
      .select({
        id: reelReports.id,
        storyId: reelReports.storyId,
        reason: reelReports.reason,
        details: reelReports.details,
        status: reelReports.status,
        createdAt: reelReports.createdAt,
        reporterName: users.name,
        storyCaption: vendorStories.caption,
        storyMediaUrl: vendorStories.mediaUrl,
        storyMediaType: vendorStories.mediaType,
        storyStatus: vendorStories.status,
        vendorName: vendors.businessName,
      })
      .from(reelReports)
      .innerJoin(users, eq(reelReports.reporterId, users.id))
      .innerJoin(vendorStories, eq(reelReports.storyId, vendorStories.id))
      .innerJoin(vendors, eq(vendorStories.vendorId, vendors.id))
      .orderBy(desc(reelReports.createdAt))
      .limit(50);

    return NextResponse.json({ reports: rows });
  } catch (error) {
    console.error("[admin reels GET]", error);
    return NextResponse.json({ error: "Failed to load reported reels" }, { status: 500 });
  }
}

export async function PATCH(request: Request) {
  const session = await getSession();
  if (!session || (session.role !== "admin" && session.role !== "support")) {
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

  const parsed = moderateSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json({ error: "Invalid moderation action" }, { status: 400 });
  }

  try {
    const [report] = await db
      .select()
      .from(reelReports)
      .where(eq(reelReports.id, parsed.data.reportId));

    if (!report) {
      return NextResponse.json({ error: "Report not found" }, { status: 404 });
    }

    await db.transaction(async (tx) => {
      if (parsed.data.action === "remove_reel") {
        await tx
          .update(vendorStories)
          .set({
            status: "removed",
            isActive: false,
            deletedAt: new Date(),
          })
          .where(eq(vendorStories.id, report.storyId));

        await tx
          .update(reelReports)
          .set({ status: "actioned", reviewedBy: session.userId })
          .where(eq(reelReports.storyId, report.storyId));
      } else {
        await tx
          .update(reelReports)
          .set({ status: "dismissed", reviewedBy: session.userId })
          .where(eq(reelReports.id, report.id));
      }

      await tx.insert(auditLogs).values({
        actorId: session.userId,
        action:
          parsed.data.action === "remove_reel"
            ? "reel_removed_moderation"
            : "reel_report_dismissed",
        targetType: "vendor_story",
        targetId: report.storyId,
        metadata: { reportId: report.id, reason: report.reason },
      });
    });

    return NextResponse.json({ ok: true, action: parsed.data.action });
  } catch (error) {
    console.error("[admin reels PATCH]", error);
    return NextResponse.json({ error: "Failed to moderate reel" }, { status: 500 });
  }
}
