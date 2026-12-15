import { NextResponse } from "next/server";
import { db, isDatabaseConfigured } from "@/db";
import { vendorFollows, vendors } from "@/db/schema";
import { and, count, eq } from "drizzle-orm";
import { getSession } from "@/lib/auth/session";
import { checkRateLimit } from "@/lib/rate-limit";

export async function POST(
  _request: Request,
  context: { params: Promise<{ id: string }> }
) {
  const session = await getSession();
  if (!session) {
    return NextResponse.json({ error: "Sign in to follow stores" }, { status: 401 });
  }

  const rl = checkRateLimit(`follow:${session.userId}`, 30, 60_000);
  if (!rl.allowed) {
    return NextResponse.json(
      { error: "Too many follow requests" },
      { status: 429, headers: { "Retry-After": String(rl.retryAfterSec) } }
    );
  }

  const { id: vendorId } = await context.params;
  if (!vendorId) {
    return NextResponse.json({ error: "Missing vendorId" }, { status: 400 });
  }

  if (!isDatabaseConfigured()) {
    return NextResponse.json({ error: "Database not configured" }, { status: 503 });
  }

  try {
    const [vendor] = await db
      .select({ id: vendors.id })
      .from(vendors)
      .where(eq(vendors.id, vendorId));

    if (!vendor) {
      return NextResponse.json({ error: "Vendor not found" }, { status: 404 });
    }

    const [existing] = await db
      .select({ id: vendorFollows.id })
      .from(vendorFollows)
      .where(
        and(
          eq(vendorFollows.vendorId, vendorId),
          eq(vendorFollows.userId, session.userId)
        )
      );

    let following = false;
    if (existing) {
      await db.delete(vendorFollows).where(eq(vendorFollows.id, existing.id));
      following = false;
    } else {
      await db.insert(vendorFollows).values({
        vendorId,
        userId: session.userId,
      });
      following = true;
    }

    const [agg] = await db
      .select({ total: count() })
      .from(vendorFollows)
      .where(eq(vendorFollows.vendorId, vendorId));

    return NextResponse.json({
      ok: true,
      vendorId,
      following,
      followersCount: Number(agg?.total ?? 0),
    });
  } catch (error) {
    console.error("[vendor follow POST]", error);
    return NextResponse.json({ error: "Failed to toggle follow" }, { status: 500 });
  }
}
