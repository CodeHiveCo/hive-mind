import { NextResponse } from "next/server";
import { z } from "zod";
import { db, isDatabaseConfigured } from "@/db";
import { notifications } from "@/db/schema";
import { and, desc, eq } from "drizzle-orm";
import { getSession } from "@/lib/auth/session";

const markReadSchema = z.object({
  notificationId: z.string().optional(),
  markAll: z.boolean().optional(),
});

export async function GET() {
  const session = await getSession();
  if (!session) {
    return NextResponse.json({ notifications: [], unreadCount: 0 });
  }

  if (isDatabaseConfigured()) {
    try {
      const rows = await db
        .select()
        .from(notifications)
        .where(eq(notifications.userId, session.userId))
        .orderBy(desc(notifications.createdAt))
        .limit(20);

      const unreadCount = rows.filter((r) => !r.isRead).length;
      return NextResponse.json({ notifications: rows, unreadCount });
    } catch {
      // Fallback
    }
  }

  return NextResponse.json({ notifications: [], unreadCount: 0 });
}

export async function PATCH(request: Request) {
  const session = await getSession();
  if (!session) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  try {
    const body = await request.json();
    const parsed = markReadSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json({ error: "Invalid request." }, { status: 400 });
    }

    if (isDatabaseConfigured()) {
      if (parsed.data.markAll) {
        await db
          .update(notifications)
          .set({ isRead: true })
          .where(eq(notifications.userId, session.userId));
      } else if (parsed.data.notificationId) {
        await db
          .update(notifications)
          .set({ isRead: true })
          .where(
            and(
              eq(notifications.id, parsed.data.notificationId),
              eq(notifications.userId, session.userId)
            )
          );
      }
    }

    return NextResponse.json({ ok: true });
  } catch {
    return NextResponse.json({ error: "Failed to update notifications." }, { status: 500 });
  }
}
